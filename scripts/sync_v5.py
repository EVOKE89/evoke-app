"""EVOKE V5.1: independent public RSS and Showpass Discovery API adapters.
No external Python dependencies. No proxy, challenge handling, or browser scraping.
"""
import argparse
import copy
import datetime as dt
import html
import json
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter
from pathlib import Path
from zoneinfo import ZoneInfo
from rss import parse as parse_rss
from mb_artwork import enrich as enrich_mb_artwork

ROOT = Path(__file__).resolve().parents[1]
RSS = 'https://www.manitobamusic.com/livemusic.rss'
DISCOVERY = 'https://www.showpass.com/api/public/discovery/'
LOCAL = ZoneInfo('America/Winnipeg')
UTC = dt.timezone.utc
MAX_BYTES = 8_000_000

class SourceBlocked(Exception):
    pass

class SourceLimited(Exception):
    pass


def clean(value, maxlen=2000):
    if not isinstance(value, str):
        return ''
    return ' '.join(html.unescape(re.sub(r'<[^>]+>', ' ', value)).split())[:maxlen]


def norm(value):
    return ''.join(c for c in unicodedata.normalize('NFKD', str(value)).casefold() if c.isalnum())


def safe_url(value):
    if not isinstance(value, str) or not value or len(value) > 2048 or re.search(r'[\s\x00-\x1f<>"\'`]', value):
        return ''
    try:
        u = urllib.parse.urlsplit(value)
        if u.scheme == 'https' and u.hostname and '.' in u.hostname and not u.username and not u.password and u.port in (None, 443):
            return value
    except ValueError:
        pass
    return ''


def stamp(now=None):
    return (now or dt.datetime.now(UTC)).isoformat(timespec='seconds').replace('+00:00', 'Z')


def get(url, accept):
    req = urllib.request.Request(url, headers={'User-Agent': 'EVOKE/5.1 (public event directory; https://myevoke.com/)', 'Accept': accept})
    try:
        with urllib.request.urlopen(req, timeout=25) as response:
            raw = response.read(MAX_BYTES + 1)
            if len(raw) > MAX_BYTES:
                raise ValueError('Response exceeded size limit')
            return raw
    except urllib.error.HTTPError as error:
        if error.code in (401, 403):
            raise SourceBlocked(f'HTTP {error.code}: access denied; source paused') from None
        if error.code == 429:
            raise SourceLimited('HTTP 429: rate limited; stop for this run') from None
        raise RuntimeError(f'HTTP {error.code}') from None


def read_json(path):
    return json.loads(Path(path).read_text(encoding='utf-8-sig'))


def local_datetime(value):
    if not isinstance(value, str):
        raise ValueError('Missing date')
    value = dt.datetime.fromisoformat(value.replace('Z', '+00:00'))
    if value.tzinfo is None:
        raise ValueError('Missing timezone')
    return value.astimezone(LOCAL)


def strings(items):
    if not isinstance(items, list):
        return []
    return list(dict.fromkeys(clean(x, 100) for x in items if clean(x, 100)))[:15]


def category(tags, title='', description='', venue=''):
    # Broad Showpass media category is not a film classification by itself.
    specific = ' '.join([title, venue, *tags]).replace('_', ' ').casefold()
    context = description.casefold()
    if re.search(r'\b(comedy|comedian|stand[ -]?up|improv)\b', specific) or re.search(r'\b(stand[ -]?up comedy|comedy club|comedy performance)\b', context):
        return 'Comedy'
    for key, pattern in [('Festival', r'\bfestival\b'), ('Music', r'\b(music|concert|jazz|rock|hip.hop|country|classical|live.band|dj|orchestra)\b'), ('Film', r'\b(cinema|movie|film screening|film festival|documentary)\b'), ('Art', r'\b(art|theatre|theater|dance|exhibition|gallery)\b')]:
        if re.search(pattern, specific):
            return key
    return 'Film' if any(t.casefold() == 'film' for t in tags) else 'Community'


def showpass_event(raw, start, end, artwork_enabled=True):
    if not isinstance(raw, dict) or raw.get('type') != 'event':
        return None
    loc = raw.get('location')
    if not isinstance(loc, dict):
        return None
    if norm(loc.get('province', '')) not in ('mb', 'manitoba') or (loc.get('country') and norm(loc['country']) not in ('ca', 'canada')):
        return None
    if raw.get('is_recurring_parent') and raw.get('child_count'):
        return None
    if raw.get('date_time_to_be_determined'):
        return None
    item_id = raw.get('item_id')
    if not isinstance(item_id, int) or isinstance(item_id, bool) or item_id <= 0:
        return None
    title = clean(raw.get('name'), 300)
    venue = clean(loc.get('name'), 200)
    city = clean(loc.get('city'), 100)
    source_url = safe_url(raw.get('frontend_details_url'))
    if not title or not city or not venue or not source_url or urllib.parse.urlsplit(source_url).hostname not in ('www.showpass.com', 'showpass.com'):
        return None
    try:
        starts = local_datetime(raw.get('starts_on'))
    except (ValueError, TypeError):
        return None
    if not start <= starts.date() <= end:
        return None
    status = str(raw.get('status') or '').lower()
    cancelled = 'cancelled' in status or 'canceled' in status
    if status and status not in ('sp_event_active', 'active', 'published') and not cancelled:
        return None
    tags = strings(raw.get('categories')) + strings(raw.get('tags'))
    cat = category(tags, title, clean(raw.get('description_without_html'), 2000), venue)
    tags = list(dict.fromkeys([cat] + tags))[:12]
    artists = [clean(a.get('name'), 150) for a in raw.get('artists', []) if isinstance(a, dict)] if isinstance(raw.get('artists'), list) else []
    sold = any(raw.get(k) is True for k in ('sold_out', 'public_inventory_sold_out', 'inventory_sold_out'))
    day = starts.date().isoformat()
    result = dict(id=f'showpass-{item_id}', showpassId=str(item_id), title=title, shortTitle=title,
                  category=cat, date=day, startDate=day, startTime=starts.strftime('%H:%M'),
                  startsAt=starts.isoformat(), venue=venue, city=city, address=clean(loc.get('street_name'), 200),
                  description=clean(raw.get('description_without_html'), 1200) or 'See the original event listing for details.',
                  tags=tags, artists=[a for a in artists if a], source='Showpass', sourceUrl=source_url,
                  ticketUrl=source_url, imported=True, soldOut=sold, cancelled=cancelled)
    try:
        ends = local_datetime(raw.get('ends_on'))
        if ends >= starts:
            result.update(endsAt=ends.isoformat(), endTime=ends.strftime('%H:%M'))
    except (ValueError, TypeError):
        pass
    if cancelled:
        result['tags'] = list(dict.fromkeys(['Cancelled'] + tags))
    elif sold:
        result['tags'] = list(dict.fromkeys(['Sold out'] + tags))
    # The API's displayed event assets are not necessarily full textual posters.
    # Keep source, type and original URLs; do not download or manufacture artwork.
    if artwork_enabled:
        artwork = []
        for field, kind in [('image', 'event artwork'), ('image_banner', 'event banner'), ('thumbnail', 'event thumbnail')]:
            url = safe_url(raw.get(field))
            if url and not any(a['url'] == url for a in artwork):
                artwork.append(dict(url=url, kind=kind, source='Showpass', sourceUrl=source_url))
        if artwork:
            result.update(image=artwork[0]['url'], artwork=artwork, imageSource='Showpass')
    # Use the provider's source link rather than guessing ticket types, fees or prices.
    return result


def showpass_pages(settings, start, end):
    rows = {}
    pages = 0
    capped = []
    terms = settings['showpassSearchTerms']
    for term in terms:
        for page in range(1, settings['maxPagesPerSearch'] + 1):
            params = {'search_string': term, 'starts_on__gte': stamp(dt.datetime.combine(start, dt.time.min, LOCAL).astimezone(UTC)),
                      'starts_on__lte': stamp(dt.datetime.combine(end, dt.time(23, 59, 59), LOCAL).astimezone(UTC)),
                      'ordering': 'starts_on', 'page_size': settings['pageSize'], 'page': page,
                      'only_parents': 'false'}
            try:
                payload = json.loads(get(DISCOVERY + '?' + urllib.parse.urlencode(params), 'application/json'))
                if not isinstance(payload, dict) or not isinstance(payload.get('results'), list):
                    raise ValueError('Unexpected Discovery response')
            except Exception as error:
                if not pages or isinstance(error, SourceBlocked):
                    raise
                return list(rows.values()), {'pages': pages, 'partial': True, 'detail': str(error), 'cappedSearches': capped}
            pages += 1
            for row in payload['results']:
                if isinstance(row, dict) and isinstance(row.get('item_id'), int):
                    rows[row['item_id']] = row
            print(f'Showpass {term}: page {page}, {len(payload["results"])} raw records', flush=True)
            more = bool(payload.get('next') or payload.get('next_page_number') or (isinstance(payload.get('num_pages'), int) and page < payload['num_pages']))
            if not more:
                break
            if page == settings['maxPagesPerSearch']:
                capped.append(term)
            time.sleep(settings['requestDelaySeconds'])
        time.sleep(settings['requestDelaySeconds'])
    return list(rows.values()), {'pages': pages, 'partial': bool(capped), 'cappedSearches': capped}


def titles_match(a, b):
    # Exact title, or exact event title before a Manitoba Music performer suffix.
    at, bt = norm(a.get('title', '')), norm(b.get('title', ''))
    if at and at == bt:
        return True
    left = norm(str(a.get('title', '')).split(':', 1)[0])
    right = norm(str(b.get('title', '')).split(':', 1)[0])
    return len(left) >= 12 and len(right) >= 12 and (left == bt or right == at)


def venue_key(value):
    # Only normalize a leading article; do not merge merely similar venues.
    return norm(re.sub(r'^the\s+', '', str(value).strip(), flags=re.I))


def cross_match(a, b):
    return (a.get('date') == b.get('date') and bool(norm(a.get('venue', ''))) and
            venue_key(a.get('venue', '')) == venue_key(b.get('venue', '')) and
            norm(a.get('city', '')) == norm(b.get('city', '')) and titles_match(a, b) and
            (not a.get('startTime') or not b.get('startTime') or a['startTime'] == b['startTime']))


def attach_showpass(base, sp):
    merged = dict(base)
    merged['showpassId'] = sp['showpassId']
    merged['showpassUrl'] = sp['sourceUrl']
    if not merged.get('description') or merged['description'].startswith('Live music at '):
        merged['description'] = sp.get('description') or merged.get('description','')
    if not cross_match(base, sp):
        merged.update(scheduleConflict=True, ticketUrl=sp['sourceUrl'])
        return merged
    merged.pop('scheduleConflict', None)
    for field in ('ticketUrl', 'startTime', 'endTime', 'startsAt', 'endsAt', 'soldOut', 'cancelled'):
        if field in sp:
            merged[field] = sp[field]
    if merged.get('imageSource') not in ('Approved artwork','Manitoba Music artwork'):
        if sp.get('artwork'):
            merged.update(image=sp['image'], imageSource='Showpass', artwork=sp['artwork'])
        elif merged.get('imageSource') == 'Showpass':
            for key in ('image', 'imageSource', 'artwork'):
                merged.pop(key, None)
    return merged


def merge_events(old, mb, sp):
    events = {e['id']: copy.deepcopy(e) for e in old}
    # Stable IDs preserve reviews and stories. Match only uniquely in both directions.
    for e in mb:
        if e['id'] in events:
            events[e['id']].update(e)
        else:
            candidates = [s for s in events.values() if s.get('source') == 'Showpass' and cross_match(e, s)]
            if len(candidates) == 1 and sum(cross_match(m, candidates[0]) for m in mb) == 1:
                existing = candidates[0]
                existing.update(manitobaMusicId=e['id'], manitobaMusicUrl=e['sourceUrl'])
            else:
                events[e['id']] = copy.deepcopy(e)
    matched, added, ambiguous = 0, 0, 0
    for s in sp:
        existing = [e for e in events.values() if e.get('showpassId') == s['showpassId'] or e['id'] == s['id']]
        if existing:
            for e in existing:
                if e['id'] == s['id']:
                    preserved = dict(e)
                    preserved.update(s)
                    if e.get('imageSource') == 'Showpass' and not s.get('artwork'):
                        for key in ('image', 'imageSource', 'artwork'):
                            preserved.pop(key, None)
                    if e.get('imageSource') == 'Approved artwork':
                        preserved.update(image=e['image'], imageSource=e['imageSource'], artwork=e['artwork'])
                    events[e['id']] = preserved
                else:
                    events[e['id']] = attach_showpass(e, s)
            continue
        matches = [e for e in events.values() if e.get('source') == 'Manitoba Music' and cross_match(e, s)]
        if len(matches) == 1 and sum(cross_match(matches[0], candidate) for candidate in sp) == 1 and not matches[0].get('showpassId'):
            events[matches[0]['id']] = attach_showpass(matches[0], s)
            matched += 1
        elif matches:
            # Keep the Manitoba event and the independently identified Showpass listing;
            # never attach uncertain artwork. Potential duplicates remain for review.
            if not s.get('cancelled'):
                events[s['id']] = dict(s, possibleDuplicate=True)
                added += 1
                ambiguous += 1
        elif not s.get('cancelled'):
            events[s['id']] = copy.deepcopy(s)
            added += 1
    reconciled = reconcile_existing(events)
    return sorted(events.values(), key=lambda e: (e.get('date', ''), e.get('title', ''), e['id'])), dict(matched=matched, addedShowpass=added, ambiguous=ambiguous, reconciledDuplicates=reconciled)


def reconcile_existing(events):
    """Hide a duplicate only if match is unique in both directions. Keep all IDs.
    Include already linked provider IDs in uniqueness checks, and never merge
    different sessions merely because their names are similar.
    """
    mb = [e for e in events.values() if e.get('source') == 'Manitoba Music']
    sp = [e for e in events.values() if e.get('source') == 'Showpass']
    for e in sp:
        e.pop('duplicateOf', None)
    pairs = {s['id']: [m for m in mb if cross_match(m, s)] for s in sp}
    reverse = Counter(m['id'] for matches in pairs.values() for m in matches)
    count = 0
    for s in sp:
        matches = pairs[s['id']]
        if len(matches) != 1:
            continue
        m = matches[0]
        if reverse[m['id']] != 1 or (m.get('showpassId') and m['showpassId'] != s.get('showpassId')) or not s.get('showpassId'):
            continue
        # An independently linked Manitoba record with the same provider ID is ambiguous.
        if any(other['id'] != m['id'] and other.get('showpassId') == s['showpassId'] for other in mb):
            continue
        events[m['id']] = attach_showpass(m, s)
        s['duplicateOf'] = m['id']
        s.pop('possibleDuplicate', None)
        count += 1
    return count


def fix_existing_categories(events):
    for e in events:
        if e.get('source') != 'Showpass':
            continue
        tags = e.get('tags', [])
        if not isinstance(tags, list):
            tags = []
        cat = category(tags, e.get('title',''), e.get('description',''), e.get('venue',''))
        if cat == 'Comedy' or e.get('category') == 'Film' and cat != 'Film':
            previous = e.get('category')
            e['category'] = cat
            e['tags'] = list(dict.fromkeys([cat] + [t for t in tags if t != previous and t != 'film_media_and_entertainment']))[:12]
    return events


def missing_artwork_search(events, settings, start, end, cursor='', fetch=None):
    """Bounded title searches augment broad city discovery, using the same API.
    Never attach a result with uncertain date, city, venue or session matching.
    """
    limit = min(12, max(0, int(settings.get('targetedArtworkSearchesPerRun', 6))))
    eligible = sorted((e for e in events if e.get('source') == 'Manitoba Music' and not e.get('artwork') and not e.get('duplicateOf') and not e.get('cancelled') and not e.get('showpassId') and start.isoformat() <= e.get('date','') <= end.isoformat()), key=lambda e: (e['date'],e['id']))
    if not eligible or not limit or not settings.get('showpassArtworkEnabled'):
        return [], cursor, {'requests':0, 'matches':0}
    key = lambda e: e['date'] + '/' + e['id']
    ordered = [e for e in eligible if key(e)>cursor] + [e for e in eligible if key(e)<=cursor]
    found = {}
    meta = {'requests':0, 'matches':0}
    for e in ordered[:limit]:
        title = e['title'].split(':',1)[0].strip()
        if len(norm(title)) < 12:
            title = e['title']
        day = dt.date.fromisoformat(e['date'])
        params = dict(search_string=title[:180], starts_on__gte=stamp(dt.datetime.combine(day,dt.time.min,LOCAL).astimezone(UTC)), starts_on__lte=stamp(dt.datetime.combine(day,dt.time(23,59,59),LOCAL).astimezone(UTC)), page_size=20, page=1, only_parents='false')
        meta['requests'] += 1
        try:
            payload = json.loads((fetch or get)(DISCOVERY+'?'+urllib.parse.urlencode(params), 'application/json'))
            if not isinstance(payload,dict) or not isinstance(payload.get('results'),list):
                raise ValueError('Unexpected targeted response')
        except Exception as error:
            meta['detail'] = str(error)[:200]
            meta['blocked'] = isinstance(error, SourceBlocked)
            break
        cursor = key(e)
        candidates = [s for row in payload['results'] if (s := showpass_event(row,start,end,True)) and cross_match(e,s)]
        if not payload.get('next') and not payload.get('next_page_number') and not (isinstance(payload.get('num_pages'),int) and payload['num_pages']>1):
            candidates = list({s['id']:s for s in candidates}.values())
            if len(candidates)==1 and candidates[0].get('artwork'):
                found[candidates[0]['id']] = candidates[0]
                meta['matches'] += 1
        time.sleep(max(1,settings.get('requestDelaySeconds',1)))
    return list(found.values()), cursor, meta



def apply_artwork_settings(events, settings):
    for event in events:
        if not settings.get('manitobaMusicArtworkEnabled') and event.get('imageSource') == 'Manitoba Music artwork':
            for key in ('image','imageSource','artwork'):
                event.pop(key,None)
        # Revocable setting: remove previously linked Showpass artwork when disabled.
        if not settings['showpassArtworkEnabled'] and event.get('imageSource') == 'Showpass':
            for key in ('image', 'imageSource', 'artwork'):
                event.pop(key, None)
        approved = settings.get('approvedArtwork', {}).get(event['id'])
        if isinstance(approved, dict) and approved.get('approved') is True:
            url, page = safe_url(approved.get('url')), safe_url(approved.get('sourceUrl'))
            if url and page:
                event.update(image=url, imageSource='Approved artwork', artwork=[dict(url=url, kind='event artwork', source=clean(approved.get('source'), 100) or 'Organizer', sourceUrl=page)])
        elif event.get('imageSource') == 'Approved artwork':
            for key in ('image', 'imageSource', 'artwork'):
                event.pop(key, None)
    return events


def run(old, settings, now=None, rss_file=None, showpass_file=None, fetch_rss=None, fetch_showpass=None):
    now = now or dt.datetime.now(UTC)
    start = now.astimezone(LOCAL).date()
    end = start + dt.timedelta(days=settings['lookAheadDays'])
    previous = old.get('sourceStatus', {})
    statuses = {}
    mb, sp = [], []
    for name, enabled, fixture in [('Manitoba Music', settings['manitobaMusicEnabled'], rss_file), ('Showpass', settings['showpassEnabled'], showpass_file)]:
        prev = previous.get(name, {})
        last = prev.get('lastSuccess') or (old.get('lastSuccess') if name == 'Manitoba Music' and not previous else None)
        state = {'lastSuccess': last, 'lastAttempt': prev.get('lastAttempt')}
        if not enabled:
            state.update(status='disabled', detail='Disabled in sync-settings.json')
        elif prev.get('status') == 'blocked' and not settings['retryBlockedSources'] and not fixture:
            state = dict(prev, detail='Access denied previously; paused until authorized retry is enabled')
        else:
            state['lastAttempt'] = stamp(now)
            try:
                if name == 'Manitoba Music':
                    raw = Path(fixture).read_bytes() if fixture else (fetch_rss or (lambda: get(RSS, 'application/rss+xml, application/xml, text/xml')))()
                    parsed = parse_rss(raw)
                    mb = parsed['events']
                    state.update(status='ok' if not parsed.get('failures') else 'partial', records=len(mb), skipped=parsed.get('failures', 0), lastSuccess=stamp(now))
                else:
                    if fixture:
                        payload = read_json(fixture)
                        raw = payload['results'] if isinstance(payload, dict) else payload
                        detail = {'pages': 1, 'partial': False}
                    else:
                        raw, detail = (fetch_showpass or showpass_pages)(settings, start, end)
                    sp = [e for row in raw if (e := showpass_event(row, start, end, settings['showpassArtworkEnabled']))]
                    sp = list({e['id']: e for e in sp}.values())
                    # No matches can be a valid empty search, not proof of complete coverage.
                    state.update(status='partial' if detail.get('partial') else 'ok', records=len(sp), rawRecords=len(raw), pages=detail.get('pages', 0), cappedSearches=detail.get('cappedSearches', []), lastSuccess=stamp(now))
                    if detail.get('detail'):
                        state['detail'] = detail['detail']
            except SourceBlocked as error:
                state.update(status='blocked', detail=str(error))
            except SourceLimited as error:
                state.update(status='rate_limited', detail=str(error))
            except Exception as error:
                state.update(status='error', detail=f'{type(error).__name__}: {error}'[:300])
        statuses[name] = state
        print(f'{name}: {state["status"]}, {state.get("records", 0)} records; {state.get("detail", "")}', flush=True)
    events, stats = merge_events(old['events'], mb, sp)
    cursor = old.get('artworkSearchCursor','')
    if statuses['Showpass']['status'] == 'ok' and not showpass_file and fetch_showpass is None:
        targeted, cursor, meta = missing_artwork_search(events, settings, start, end, cursor)
        if targeted:
            events, extra = merge_events(events, [], targeted)
            for k in ('matched','addedShowpass','ambiguous'):
                stats[k] += extra[k]
            stats['reconciledDuplicates'] = extra['reconciledDuplicates']
        statuses['Showpass']['artworkSearch'] = meta
        if meta.get('detail'):
            statuses['Showpass'].update(status='blocked' if meta.get('blocked') else 'partial', detail=meta['detail'])
        print('Showpass targeted artwork: '+json.dumps(meta),flush=True)
    events = fix_existing_categories(events)
    events = apply_artwork_settings(events, settings)
    if not rss_file and not showpass_file and fetch_rss is None and fetch_showpass is None and (settings.get('manitobaMusicArtworkEnabled') or previous.get('Manitoba Music artwork')):
        statuses['Manitoba Music artwork'] = enrich_mb_artwork(events, settings, previous.get('Manitoba Music artwork',{}), start, end, get, safe_url, norm, titles_match, stamp)
        print('Manitoba Music artwork: '+json.dumps(statuses['Manitoba Music artwork']),flush=True)
    # The complete database retains original IDs; the public list hides linked duplicates.
    visible = [e for e in events if not e.get('duplicateOf')]

    success = any(statuses[n]['status'] in ('ok','partial') for n in ('Manitoba Music','Showpass'))
    return dict(old, events=events, sourceStatus=statuses, lastAttempt=stamp(now),
                lastSuccess=stamp(now) if success else old.get('lastSuccess'),
                failures=sum(s['status'] not in ('ok', 'disabled') for s in statuses.values()),
                syncVersion='5.1', artworkSearchCursor=cursor, syncStats=dict(stats, total=len(events), visibleTotal=len(visible), eventArtwork=sum(bool(e.get('artwork')) for e in visible), sourceCounts=dict(Counter(e.get('source', 'Unknown') for e in events))))


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--database', default=str(ROOT / 'events.json'))
    p.add_argument('--settings', default=str(ROOT / 'scripts/sync-settings.json'))
    p.add_argument('--rss-file', help='Offline fixture; requires --showpass-file or --offline')
    p.add_argument('--showpass-file', help='Offline JSON fixture')
    p.add_argument('--offline', action='store_true', help='Disable sources without a fixture')
    p.add_argument('--output', help='Write review snapshot to another path')
    args = p.parse_args()
    if (args.rss_file or args.showpass_file or args.offline) and not args.output:
        p.error('Fixture/offline mode requires --output to protect the live database')
    if args.output and Path(args.output).resolve() == Path(args.database).resolve():
        p.error('Review output must differ from the live database')
    settings = read_json(args.settings)
    if args.offline or args.rss_file or args.showpass_file:
        settings['manitobaMusicEnabled'] = bool(args.rss_file)
        settings['showpassEnabled'] = bool(args.showpass_file)
        settings['manitobaMusicArtworkEnabled'] = False
    old = read_json(args.database)
    if not isinstance(old.get('events'), list) or not old['events']:
        raise ValueError('Existing snapshot is missing or invalid; refusing replacement')
    data = run(old, settings, rss_file=args.rss_file, showpass_file=args.showpass_file)
    path = Path(args.output or args.database)
    tmp = path.with_suffix(path.suffix + '.tmp')
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    tmp.replace(path)
    print(json.dumps(data['syncStats'], ensure_ascii=False), flush=True)
    for name, state in data['sourceStatus'].items():
        if state['status'] not in ('ok', 'disabled'):
            print(f'::warning::{name}: {state["status"]}; existing records retained. See sourceStatus in events.json.', flush=True)


if __name__ == '__main__':
    main()
