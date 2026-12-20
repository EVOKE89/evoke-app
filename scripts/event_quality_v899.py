"""Conservative EVOKE event quality checks. No network or database access."""
import argparse
import copy
import csv
import datetime as dt
import json
import re
import unicodedata
from collections import defaultdict
from pathlib import Path
from zoneinfo import ZoneInfo

LOCAL = ZoneInfo('America/Winnipeg')
MAX_FUTURE_DAYS = 730
MAX_FINDINGS = 250
CITY_NAMES = {s.casefold(): s for s in (
    'Winnipeg', 'Gimli', 'Portage la Prairie', 'Dauphin', 'Brandon', 'Steinbach',
    'Selkirk', 'Morden', 'Winkler', 'Thompson', 'Flin Flon', 'The Pas', 'Altona',
    'Niverville', 'Stonewall', 'Onanole', 'Clear Lake', 'Manitoba')}
VENUE = 'Canadian Museum for Human Rights'
ADDRESS = '85 Israel Asper Way'
VENUE_EVIDENCE = 'https://humanrights.ca/visit'


def today():
    return dt.datetime.now(LOCAL).date()


def text(value):
    return ' '.join(value.split()) if isinstance(value, str) else ''


def key(value):
    return text(unicodedata.normalize('NFKC', text(value))).casefold()


def address_like(value):
    return bool(re.match(r'^\d+[A-Za-z]?\s+\S', text(value)))


def museum_address(value):
    return bool(re.fullmatch(r'85 israel asper (?:wy\.?|way)', key(value)))


def normalize_location(row):
    """Only case/whitespace of known cities and a verified exact venue/address.
    No geocoding, no guessing from postal codes, no schedule or identity edits.
    """
    changes = []
    city, addr = text(row.get('city')), text(row.get('address'))
    known = CITY_NAMES.get(city.casefold())
    new_city = known if known else city
    new_addr = row.get('address')
    if key(row.get('venue')) == key(VENUE) and (museum_address(city) or (city.casefold() in ('', 'manitoba') and museum_address(addr))):
        # Do not overwrite conflicting independent street-address data.
        if not addr or museum_address(addr):
            new_city, new_addr = 'Winnipeg', ADDRESS
    if isinstance(row.get('city'), str) and row['city'] != new_city and new_city:
        changes.append({'field': 'city', 'before': row['city'], 'after': new_city})
        row['city'] = new_city
    elif not city and new_city:
        changes.append({'field': 'city', 'before': city, 'after': new_city})
        row['city'] = new_city
    if new_addr is not None and row.get('address') != new_addr:
        changes.append({'field': 'address', 'before': row.get('address', ''), 'after': new_addr})
        row['address'] = new_addr
    return changes


def iso(value):
    if not isinstance(value, str) or not re.fullmatch(r'\d{4}-\d{2}-\d{2}', value):
        raise ValueError('Expected ISO date')
    return dt.date.fromisoformat(value)


def dates(row):
    start = iso(row.get('startDate') or row.get('date'))
    end = iso(row.get('endDate') or start.isoformat())
    if row.get('date') and iso(row['date']) != start:
        raise ValueError('date and startDate disagree')
    if end < start:
        raise ValueError('end before start')
    return start, end


def date_issue(row, as_of):
    try:
        start, end = dates(row)
    except (TypeError, ValueError):
        return 'invalid_schedule'
    occurrence = re.fullmatch(r'mbmusic-\d+-(\d{4}-\d{2}-\d{2})', str(row.get('id','')))
    if occurrence and occurrence.group(1) != start.isoformat():
        return 'invalid_schedule'
    if max(start, end) > as_of + dt.timedelta(days=MAX_FUTURE_DAYS):
        return 'far_future_date'
    return None


def row_map(snapshot):
    if not isinstance(snapshot, dict) or not isinstance(snapshot.get('events'), list):
        raise ValueError('Expected an events.json object with events array')
    result = {}
    for row in snapshot['events']:
        if not isinstance(row, dict) or not isinstance(row.get('id'), str) or not row['id'].strip():
            raise ValueError('Invalid event identity')
        if row['id'] in result:
            raise ValueError('Repeated event ID in snapshot: '+row['id'])
        result[row['id']] = row
    if not result:
        raise ValueError('Empty event snapshot; retaining existing catalogue')
    return result


def audit(snapshot, as_of=None):
    as_of = as_of or today()
    rows = row_map(snapshot)
    groups = defaultdict(list)
    findings = []
    flags = defaultdict(set)
    counts = defaultdict(int)
    def add(kind, ids, detail=None):
        counts[kind] += 1
        for event_id in ids:
            flags[event_id].add(kind)
        if len(findings) < MAX_FINDINGS:
            findings.append(dict(kind=kind, ids=ids, **({'detail': detail} if detail else {})))
    for event_id, row in rows.items():
        issue = date_issue(row, as_of)
        if issue:
            add(issue, [event_id])
        if address_like(row.get('city')):
            add('address_in_city', [event_id])
        if not text(row.get('city')) or key(row.get('city')) == 'manitoba':
            add('city_unconfirmed', [event_id])
        sample = copy.deepcopy(row)
        if normalize_location(sample):
            add('location_normalization_available', [event_id])
        if row.get('duplicateOf'):
            # Existing aliases are deliberately excluded from duplicate candidate grouping.
            continue
        try:
            start, end = dates(row)
        except ValueError:
            continue
        if row.get('cancelled') or not all(text(row.get(x)) for x in ('title','venue','city')):
            continue
        groups[(key(row['title']), start.isoformat(), end.isoformat(), key(row['venue']), key(row['city']))].append(row)
    for members in groups.values():
        if len(members) < 2:
            continue
        # Distinct explicitly stated times are separate performances, not merge candidates.
        by_time = defaultdict(list)
        for row in members:
            t = row.get('startTime')
            by_time[t if isinstance(t, str) and re.fullmatch(r'(?:[01]\d|2[0-3]):[0-5]\d', t) else ''].append(row)
        if '' in by_time:
            candidate_groups = [members]
        else:
            candidate_groups = [bucket for bucket in by_time.values() if len(bucket)>1]
        for bucket in candidate_groups:
            add('possible_duplicate', [r['id'] for r in bucket], 'Compare source IDs and actual showtimes. No automatic merge.')
    return dict(version='8.9.9', asOf=as_of.isoformat(), total=len(rows), counts=dict(sorted(counts.items())), findings=findings, truncated=sum(counts.values())>len(findings)), flags


def corrected_snapshot(snapshot, as_of=None):
    """Read-only input; only approved location normalization plus review metadata."""
    result=copy.deepcopy(snapshot)
    row_map(result)
    changes=[]
    for row in result['events']:
        for change in normalize_location(row):
            changes.append(dict(id=row['id'], **change))
    report, flags = audit(result, as_of)
    report['locationChanges'] = changes[:MAX_FINDINGS]
    report['locationChangeCount'] = len(changes)
    for row in result['events']:
        if flags.get(row['id']):
            row['evokeQualityV899'] = sorted(flags[row['id']])
        else:
            row.pop('evokeQualityV899', None)
    result['qualityReviewV899'] = report
    return result


def preserve_identity(before, after, as_of=None):
    """Fail closed on dropped IDs or changed established aliases/provider identities.
    Reject newly introduced invalid/far-future rows (retain old rows for review).
    Never restore removed artwork, permissions or other revocable metadata.
    """
    as_of = as_of or today()
    old, new = row_map(before), row_map(after)
    if set(old)-set(new):
        raise ValueError('Importer dropped existing event IDs; refusing publication')
    result=copy.deepcopy(after)
    kept=[]; rejected=[]; restored=[]
    for row in result['events']:
        event_id=row['id']; previous=old.get(event_id)
        if previous is not None:
            merged=copy.deepcopy(row)
            # Omission or explicit change of an established alias is a conflict.
            # Do not restore stale links or removed artwork.
            if merged.get('duplicateOf') != previous.get('duplicateOf'):
                raise ValueError(f'Canonical identity changed for {event_id}; review explicitly')
            for field in ('showpassId','manitobaMusicId'):
                if previous.get(field) and merged.get(field)!=previous[field]:
                    raise ValueError(f'Provider identity changed for {event_id}; review explicitly')
            if date_issue(merged,as_of) and not date_issue(previous,as_of):
                restored.append(event_id)
                # Retain only the last valid schedule, not revoked artwork or other metadata.
                for field in ('date','startDate','endDate','startTime','endTime','startsAt','endsAt'):
                    if field in previous:
                        merged[field]=copy.deepcopy(previous[field])
                    else:
                        merged.pop(field,None)
                merged['scheduleConflict']=True
            kept.append(merged)
        elif date_issue(row,as_of):
            rejected.append({'id':event_id, 'reason':date_issue(row,as_of)})
        else:
            # New aliases can only point at a retained, valid event; no cycles.
            if row.get('duplicateOf'):
                raise ValueError(f'New canonical mapping for {event_id}; manual review required')
            kept.append(row)
    result['events']=kept
    result=corrected_snapshot(result,as_of)
    if isinstance(result.get('syncStats'), dict):
        result['syncStats']['total'] = len(kept)
        result['syncStats']['visibleTotal'] = sum(not row.get('duplicateOf') for row in kept)
    result['qualityReviewV899'].update(rejectedNewRows=rejected[:MAX_FINDINGS], rejectedNewRowCount=len(rejected), restoredScheduleCount=len(restored), restoredSchedules=restored[:MAX_FINDINGS])
    return result


def read_snapshot(path):
    return json.loads(Path(path).read_text(encoding='utf-8-sig'))


def csv_snapshot(path):
    with Path(path).open(encoding='utf-8-sig',newline='') as f:
        rows=list(csv.DictReader(f))
    # Public summary export deliberately has no start-time field.
    return {'events':[{'id':r['Event ID'],'title':r['Event'],'date':r['Start date'],'startDate':r['Start date'],'endDate':r['End date'],'venue':r['Venue'],'city':r['City'],'sourceUrl':r['Source URL']} for r in rows]}


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('snapshot',type=Path)
    p.add_argument('--as-of',type=iso)
    p.add_argument('--output',type=Path,help='Optional separate JSON audit report; never changes source')
    args=p.parse_args()
    data=csv_snapshot(args.snapshot) if args.snapshot.suffix.lower()=='.csv' else read_snapshot(args.snapshot)
    corrected=corrected_snapshot(data,args.as_of)
    output=json.dumps(corrected['qualityReviewV899'],ensure_ascii=False,indent=2)+'\n'
    if args.output:
        if args.output.resolve()==args.snapshot.resolve(): p.error('Output must not overwrite input')
        args.output.write_text(output,encoding='utf-8')
    print(output,end='')

if __name__=='__main__': main()
