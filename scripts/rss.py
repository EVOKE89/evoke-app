"""EVOKE RSS reader: stable occurrence IDs, explicit date parsing, conservative quality gates.
Compatible with both the standalone Node adapter and Python sync_v5.parse_rss(raw).
"""
import sys
import json
import re
import html
import datetime
import xml.etree.ElementTree as ET
import urllib.request
from pathlib import Path
from event_quality_v899 import today, normalize_location, address_like, MAX_FUTURE_DAYS

MAX_BYTES=8_000_000
MONTHS={name.casefold(): i for i, names in enumerate((('Jan','January'),('Feb','February'),('Mar','March'),('Apr','April'),('May',),('Jun','June'),('Jul','July'),('Aug','August'),('Sep','Sept','September'),('Oct','October'),('Nov','November'),('Dec','December')),1) for name in names}
WEEKDAYS={name.casefold(): i for i,names in enumerate((('Mon','Monday'),('Tue','Tues','Tuesday'),('Wed','Wednesday'),('Thu','Thurs','Thursday'),('Fri','Friday'),('Sat','Saturday'),('Sun','Sunday'))) for name in names}


def clean(s):
    return ' '.join(html.unescape(re.sub(r'<[^>]*>',' ',re.sub(r'<!--.*?-->','',s,flags=re.S))).split())


def norm(s):
    return ''.join(c for c in s.casefold() if c.isalnum())


def parse_date(value):
    # Parse only an explicit date in the event's date paragraph, never pubDate,
    # copyright year, free-form description, missing year, or current-year guess.
    value=clean(value).strip()
    if re.fullmatch(r'\d{4}-\d{2}-\d{2}',value):
        return datetime.date.fromisoformat(value)
    m=re.fullmatch(r'(?:(?P<weekday>[A-Za-z]+)\.?\s*,?\s+)?(?P<day>\d{1,2})\s+(?P<month>[A-Za-z]+)\.?\s+(?P<year>\d{4}|\d{2})',value)
    if not m: raise ValueError('Unsupported explicit event date')
    month=MONTHS.get(m['month'].casefold())
    if not month: raise ValueError('Unknown month')
    y=int(m['year'])
    if len(m['year'])==2: y += 2000 if y<=68 else 1900  # preserve legacy strptime %y identity
    date=datetime.date(y,month,int(m['day']))
    if m['weekday'] and WEEKDAYS.get(m['weekday'].casefold()) != date.weekday():
        raise ValueError('Weekday conflicts with explicit date')
    return date


def parse(raw, as_of=None):
    as_of=as_of or today()
    if len(raw)>MAX_BYTES: raise ValueError('Feed too large')
    # RSS is a bounded public feed. Refuse DTD/entity declarations.
    if re.search(br'<!\s*(?:DOCTYPE|ENTITY)\b',raw,re.I): raise ValueError('Unsupported XML declaration')
    root=ET.fromstring(raw); items=root.findall('./channel/item')
    out={}; conflicted=set(); failures=0; duplicates=0; issues=[]
    for item in items:
        url=''; event_id=''
        try:
            title=clean(item.findtext('title','')); url=item.findtext('link','').strip(); desc=item.findtext('description','')
            match=re.fullmatch(r'https://(?:www\.)?manitobamusic\.com/livemusic/display,event/(\d+)(?:/[^?#\s]*)?',url)
            if not match: raise ValueError('Unsupported source URL')
            ident=match.group(1)
            paragraph=re.search(r'<p\b[^>]*>(.*?)</p\s*>',desc,re.S|re.I)
            if not paragraph: raise ValueError('Missing explicit event date')
            parsed=parse_date(paragraph.group(1)); date=parsed.isoformat(); event_id=f'mbmusic-{ident}-{date}'
            if parsed>as_of+datetime.timedelta(days=MAX_FUTURE_DAYS): raise ValueError('Date exceeds 730-day review horizon')
            v=re.search(r'<h2\b[^>]*>\s*Venue\s*</h2\s*>\s*<p\b[^>]*>(.*?)</p\s*>',desc,re.S|re.I)
            if not v: raise ValueError('Missing venue')
            parts=[x for x in (clean(x) for x in re.split(r'<br\s*/?>',v.group(1),flags=re.I)) if x]
            if not title or not parts: raise ValueError('Missing title or venue')
            venue=parts[0]; tail=parts[1:]; city='Manitoba'; address=''
            if tail:
                if address_like(tail[-1]):
                    address=', '.join(tail)
                else:
                    city=tail[-1]; address=', '.join(tail[:-1])
            body=clean(re.sub(r'<h2\b[^>]*>\s*Promoters\s*</h2\s*>\s*<ul\b[^>]*>.*?</ul>','',desc[v.end():],flags=re.S|re.I)); sold=bool(re.search(r'\bsold out\b',body,re.I)); tags=['Music','Sold out' if sold else 'Live']
            e=dict(id=event_id,title=title,shortTitle=title,category='Music',date=date,startDate=date,venue=venue,city=city,address=address,description=body[:420] or f'Live music at {venue}. See original listing for details.',tags=tags,source='Manitoba Music',sourceUrl=url,imported=True,soldOut=sold)
            normalize_location(e)
            if event_id in conflicted:
                failures+=1; continue
            if event_id in out:
                # Ignore exact repeated occurrence only. Different source IDs
                # and recurring dates stay separate. If same ID contains different
                # details, do not choose a winner or invent a new ID.
                if out[event_id]==e:
                    duplicates+=1; continue
                out.pop(event_id); conflicted.add(event_id)
                raise ValueError('Conflicting records for same source occurrence ID')
            out[event_id]=e
        except (AttributeError,ValueError,IndexError,TypeError) as error:
            failures+=1
            if len(issues)<250: issues.append({'id':event_id,'sourceUrl':url if len(url)<2048 else '', 'reason':str(error)[:200]})
    if not out: raise ValueError('No valid RSS events; preserving previous snapshot')
    return dict(events=sorted(out.values(),key=lambda e:(e['date'],e['title'],e['id'])),discovered=len(items),failures=failures,duplicates=duplicates,rssQualityIssues=issues)


if __name__=='__main__':
    if len(sys.argv)>1: raw=Path(sys.argv[1]).read_bytes()
    else:
        req=urllib.request.Request('https://www.manitobamusic.com/livemusic.rss',headers={'User-Agent':'EVOKE RSS reader (https://myevoke.com/)','Accept':'application/rss+xml, application/xml, text/xml'})
        with urllib.request.urlopen(req,timeout=25) as r: raw=r.read(MAX_BYTES+1)
    print(json.dumps(parse(raw),ensure_ascii=False))
