import sys,json,re,html,datetime,xml.etree.ElementTree as ET,urllib.request
from pathlib import Path
from zoneinfo import ZoneInfo

def clean(s):
 return ' '.join(html.unescape(re.sub(r'<[^>]*>',' ',re.sub(r'<!--.*?-->','',s,flags=re.S))).split())
def norm(s): return ''.join(c for c in s.casefold() if c.isalnum())
def parse(raw):
 root=ET.fromstring(raw); items=root.findall('./channel/item'); out={}; failures=0; duplicates=0
 for item in items:
  try:
   title=clean(item.findtext('title','')); url=item.findtext('link',''); desc=item.findtext('description','')
   ident=re.fullmatch(r'https://www\.manitobamusic\.com/livemusic/display,event/(\d+)(?:/[^?#]*)?',url).group(1)
   date=datetime.datetime.strptime(clean(re.search(r'<p>(.*?)</p>',desc,re.S).group(1)),'%d %b %y').date().isoformat()
   v=re.search(r'<h2>Venue</h2>\s*<p>(.*?)</p>',desc,re.S|re.I); parts=[clean(x) for x in re.split(r'<br\s*/?>',v.group(1),flags=re.I)]; venue=parts[0]; city=parts[-1] if len(parts)>1 else 'Manitoba'; address=', '.join(parts[1:-1]); body=clean(re.sub(r'<h2>Promoters</h2>\s*<ul>.*?</ul>','',desc[v.end():],flags=re.S|re.I)); sold=bool(re.search(r'\bsold out\b',body,re.I)); tags=['Music','Sold out' if sold else 'Live'];
   if not title or not venue: raise ValueError('missing field')
   e=dict(id=f'mbmusic-{ident}-{date}',title=title,shortTitle=title,category='Music',date=date,startDate=date,venue=venue,city=city,address=address,description=body[:420] or f'Live music at {venue}. See original listing for details.',tags=tags,source='Manitoba Music',sourceUrl=url,imported=True,soldOut=sold)
   key=(norm(title),date,norm(venue),norm(city));
   if key in out: duplicates+=1; continue
   out[key]=e
  except (AttributeError,ValueError,IndexError): failures+=1
 if not out: raise ValueError('No valid RSS events; preserving previous snapshot')
 return dict(events=sorted(out.values(),key=lambda e:(e['date'],e['title'])),discovered=len(items),failures=failures,duplicates=duplicates)
if __name__ == '__main__':
    import subprocess

    if len(sys.argv) > 1:
        raw = Path(sys.argv[1]).read_bytes()
    else:
        url = 'https://www.manitobamusic.com/livemusic.rss'

        print('Downloading Manitoba Music RSS...',
              file=sys.stderr, flush=True)

        result = subprocess.run(
            [
                'curl',
                '--location',
                '--silent',
                '--show-error',
                '--connect-timeout', '15',
                '--max-time', '60',
                '--header', 'Accept: application/rss+xml, application/xml, text/xml',
                '--write-out', '\n%{http_code}',
                url
            ],
            capture_output=True,
            timeout=70
        )

        if result.returncode != 0:
            print(result.stderr.decode(errors='replace'),
                  file=sys.stderr, flush=True)
            raise RuntimeError(
                f'Curl error: {result.returncode}'
            )

        raw, status = result.stdout.rsplit(b'\n', 1)

        print(f'HTTP STATUS: {status.decode()}',
              file=sys.stderr, flush=True)

        if status != b'200':
            print(raw[:500].decode(errors='replace'),
                  file=sys.stderr, flush=True)
            raise RuntimeError(
                f'Manitoba Music HTTP {status.decode()}'
            )

        print(f'Downloaded {len(raw)} bytes',
              file=sys.stderr, flush=True)

    if len(raw) > 8_000_000:
        raise ValueError('Feed too large')

    data = parse(raw)

    print(f"Parsed {len(data['events'])} events",
          file=sys.stderr, flush=True)

    print(json.dumps(data, ensure_ascii=False))
