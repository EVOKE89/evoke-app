"""Bounded, opt-in extraction of event-specific Manitoba Music image references.
Requires authorization for both automated access and artwork display.
Does not solve browser challenges, evade access controls, or download image files.
"""
import datetime as dt
import html
import re
import time
import urllib.parse as u
import urllib.robotparser as robots
from html.parser import HTMLParser

ORIGIN = 'https://www.manitobamusic.com'
EVENT_PATH = re.compile(r'^/livemusic/display,event/(\d+)(?:/[^?#]*)?$')


class Metadata(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.meta = {}
        self.images = []
        self.title = ''
        self.in_title = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'meta':
            key = a.get('property') or a.get('name') or ''
            self.meta[key.lower()] = a.get('content') or ''
        elif tag == 'img':
            self.images.extend(a.get(k) or '' for k in ('src', 'data-src', 'data-lazy-src'))
        elif tag == 'title':
            self.in_title = True

    def handle_endtag(self, tag):
        if tag == 'title':
            self.in_title = False

    def handle_data(self, data):
        if self.in_title:
            self.title += data


def event_id(url):
    try:
        parsed = u.urlsplit(url)
        if parsed.scheme != 'https' or parsed.netloc != 'www.manitobamusic.com':
            return None
        match = EVENT_PATH.fullmatch(parsed.path)
        return match.group(1) if match else None
    except (ValueError, TypeError):
        return None


def parse_event_image(raw, event, safe_url, norm, titles_match):
    """Use the exact source event ID, event title, date, and venue as safeguards."""
    ident = event_id(event.get('sourceUrl',''))
    if not ident:
        return None
    page = Metadata()
    page.feed(raw.decode('utf-8',errors='replace') if isinstance(raw,bytes) else raw)
    if re.search(r'just a moment|attention required|access denied',page.title,re.I):
        raise PermissionError('Unexpected access challenge; artwork source paused')
    title = page.meta.get('og:title','')
    description = html.unescape(page.meta.get('og:description','') or page.meta.get('description',''))
    if not title or not titles_match(event,{'title':title}):
        return None
    # Dates in the event page metadata are local dates, not feed publication dates.
    day = dt.date.fromisoformat(event['date'])
    date_pattern = rf'\b{day.strftime("%b")}\w*\s+0?{day.day},?\s+{day.year}\b'
    if not re.search(date_pattern,description,re.I) or not norm(event.get('venue','')) or norm(event['venue']) not in norm(description):
        return None
    pattern = re.compile(rf'^/uploads/event/event_primary_photo_{ident}(?:\.\d+)?\.(?:png|jpe?g|webp)$',re.I)
    for value in [page.meta.get('og:image',''),page.meta.get('og:image:secure_url',''),*page.images]:
        url = safe_url(u.urljoin(ORIGIN+'/',value)) if value else ''
        if url:
            parsed = u.urlsplit(url)
            if parsed.netloc == 'www.manitobamusic.com' and pattern.fullmatch(parsed.path):
                return {'url':url,'kind':'event-specific artwork','source':'Manitoba Music','sourceUrl':event['sourceUrl']}
    return None


def enrich(events, settings, previous, start, end, get, safe_url, norm, titles_match, stamp):
    enabled = settings.get('manitobaMusicArtworkEnabled') is True
    if not enabled:
        for e in events:
            if e.get('imageSource') == 'Manitoba Music artwork':
                for key in ('image','imageSource','artwork'):
                    e.pop(key,None)
        return {'status':'disabled','detail':'Opt-in requires automated access and artwork display permission'}
    if previous.get('status')=='blocked' and not settings.get('retryBlockedSources'):
        return dict(previous,detail='Access denied previously; paused until authorized retry is enabled')
    state = {'status':'ok','lastAttempt':stamp(),'lastSuccess':previous.get('lastSuccess'), 'cursor':previous.get('cursor',''), 'requests':0, 'records':0}
    groups = {}
    for e in events:
        ident = event_id(e.get('sourceUrl',''))
        if ident and e.get('source')=='Manitoba Music' and not e.get('artwork') and not e.get('duplicateOf') and not e.get('cancelled') and start.isoformat()<=e.get('date','')<=end.isoformat():
            groups.setdefault(ident,[]).append(e)
    if not groups:
        return state
    # One request per source ID even for recurring performances.
    ordered=sorted(groups,key=lambda k:min(e['date'] for e in groups[k])+'/'+k)
    key=lambda k:min(e['date'] for e in groups[k])+'/'+k
    ordered=[k for k in ordered if key(k)>state['cursor']]+[k for k in ordered if key(k)<=state['cursor']]
    try:
        raw=get(ORIGIN+'/robots.txt','text/plain')
        txt=raw.decode('utf-8',errors='replace')
        if not re.search(r'^\s*user-agent\s*:',txt,re.M|re.I):
            raise PermissionError('robots.txt could not be verified')
        rules=robots.RobotFileParser();rules.parse(txt.splitlines())
    except Exception as error:
        return dict(state,status='blocked',detail='Artwork scan paused: '+str(error)[:200])
    limit=min(12,max(0,int(settings.get('manitobaMusicArtworkPagesPerRun',6))))
    for ident in ordered[:limit]:
        group=groups[ident]
        url=group[0]['sourceUrl']
        if not rules.can_fetch('EVOKE',url):
            return dict(state,status='blocked',detail='robots.txt disallows event-page access')
        try:
            time.sleep(max(3,settings.get('requestDelaySeconds',1),rules.crawl_delay('EVOKE') or 0))
            state['requests']+=1
            raw=get(url,'text/html')
            for e in group:
                image=parse_event_image(raw,e,safe_url,norm,titles_match)
                if image:
                    e.update(image=image['url'],imageSource='Manitoba Music artwork',artwork=[image])
                    state['records']+=1
            state['cursor']=key(ident)
        except Exception as error:
            return dict(state,status='blocked' if isinstance(error,PermissionError) or error.__class__.__name__=='SourceBlocked' else 'partial',detail=str(error)[:200])
    state['lastSuccess']=stamp()
    return state
