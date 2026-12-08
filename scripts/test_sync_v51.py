"""V5.1 regression tests; all network operations mocked."""
import json
import unittest
from unittest.mock import patch
import sync_v5 as sync
import mb_artwork
from test_sync_v5 import mb_event, raw_event, normalized, settings, NOW, START, END

class V51Tests(unittest.TestCase):
    def test_existing_real_case_ids_preserved(self):
        title='Best of Bands as Bands w/ Amyl and the Sniffers, Arctic Monkeys & Steely Dan'
        m=mb_event(title=title+': Show Pony, The Love Letters, VVonder',ident='113446',date='2026-12-18',venue='Park Theatre')
        s=normalized(raw_event(item=1577191,title=title,venue='The Park Theatre',starts='2026-12-19T02:00:00Z'))
        records,stats=sync.merge_events([m,s],[],[s])
        byid={e['id']:e for e in records}
        self.assertEqual(set(byid),{m['id'],s['id']})
        self.assertEqual(byid[s['id']]['duplicateOf'],m['id'])
        self.assertEqual(byid[m['id']]['imageSource'],'Showpass')
        self.assertEqual(stats['reconciledDuplicates'],1)
        records,stats=sync.merge_events(records,[m],[s])
        self.assertEqual(stats['reconciledDuplicates'],1)
        self.assertEqual(len(records),2)

    def test_existing_ambiguous_sessions_visible(self):
        m=mb_event()
        a=normalized()
        b=normalized(raw_event(item=124,starts='2026-12-09T02:30:00Z'))
        records,stats=sync.merge_events([m,a,b],[],[])
        self.assertEqual(stats['reconciledDuplicates'],0)
        self.assertFalse(any(e.get('duplicateOf') for e in records))

    def test_distinct_venue_or_date_or_time(self):
        m=mb_event();m['startTime']='20:30'
        self.assertFalse(sync.cross_match(m,normalized()))
        self.assertFalse(sync.cross_match(mb_event(venue='Park Theatre'),normalized(raw_event(venue='Park Alleys'))))
        self.assertFalse(sync.cross_match(mb_event(date='2026-12-09'),normalized()))

    def test_comedy_not_film(self):
        raw=raw_event(title='Ben Albert - Friday 6:00 PM',venue='The Basement Winnipeg')
        raw.update(categories=['film_media_and_entertainment'],tags=['live comedy night'],description_without_html='Live stand-up comedy performance.')
        e=normalized(raw)
        self.assertEqual(e['category'],'Comedy')
        e.update(category='Film',tags=['Film','film_media_and_entertainment','live comedy night'])
        sync.fix_existing_categories([e]);self.assertEqual(e['category'],'Comedy')
        self.assertNotIn('Film',e['tags'])
        self.assertEqual(sync.category(['film'],'Film screening'),'Film')

    def test_targeted_artwork_search_and_rotation(self):
        m=mb_event();cfg=settings();cfg['targetedArtworkSearchesPerRun']=1
        with patch.object(sync.time,'sleep'):
            with patch.object(sync,'get',return_value=json.dumps({'results':[raw_event(),raw_event(item=124,venue='Different venue')]}).encode()) as fetch:
                rows,cursor,meta=sync.missing_artwork_search([m],cfg,START,END)
        self.assertEqual(len(rows),1);self.assertEqual(meta['requests'],1);self.assertEqual(meta['matches'],1)
        self.assertIn('search_string=Example+Music+Concert',fetch.call_args.args[0]);self.assertTrue(cursor.endswith(m['id']))

    def test_targeted_ambiguous_or_more_pages(self):
        m=mb_event();cfg=settings();cfg['targetedArtworkSearchesPerRun']=1
        for payload in [{'results':[raw_event(),raw_event(item=124)]},{'results':[raw_event()],'next':'page2'}]:
            with patch.object(sync.time,'sleep'),patch.object(sync,'get',return_value=json.dumps(payload).encode()):
                rows,_,meta=sync.missing_artwork_search([m],cfg,START,END)
            self.assertEqual(rows,[])
            self.assertEqual(meta['matches'],0)

    def test_targeted_block_stops(self):
        with patch.object(sync,'get',side_effect=sync.SourceBlocked('HTTP 403')) as f:
            _,_,meta=sync.missing_artwork_search([mb_event(),mb_event(ident='101')],settings(),START,END)
        self.assertTrue(meta['blocked']);self.assertEqual(f.call_count,1)

    def test_mb_image_exact_id_date_venue(self):
        m=mb_event();page='<title>Event</title><meta property="og:title" content="Example Music Concert"><meta property="og:description" content="When: Tuesday, Dec 8, 2026 at 7:30pm. Where: Example Theatre"><meta property="og:image" content="/uploads/event/event_primary_photo_100.jpg?t=1">'
        parse=lambda h,e=m:mb_artwork.parse_event_image(h,e,sync.safe_url,sync.norm,sync.titles_match)
        self.assertEqual(parse(page)['url'],'https://www.manitobamusic.com/uploads/event/event_primary_photo_100.jpg?t=1')
        for wrong in [page.replace('photo_100','photo_999'),page.replace('/uploads/event/event_primary_photo_100','/uploads/organization/organization_primary_photo_100'),page.replace('Dec 8','Dec 9'),page.replace('Example Theatre','Other venue')]:
            self.assertIsNone(parse(wrong))
        with self.assertRaises(PermissionError):parse('<title>Just a moment...</title>')

    def test_mb_artwork_permission_default(self):
        m=mb_event();m.update(image='https://example.com/image.jpg',artwork=[{'url':'https://example.com/image.jpg'}],imageSource='Manitoba Music artwork')
        with patch.object(sync,'get') as f:
            data=sync.apply_artwork_settings([m],settings())
            state=mb_artwork.enrich(data,settings(),{},START,END,f,sync.safe_url,sync.norm,sync.titles_match,sync.stamp)
        self.assertNotIn('artwork',data[0]);self.assertEqual(state['status'],'disabled');f.assert_not_called()

    def test_mb_robots_block_no_event_requests(self):
        cfg=settings();cfg['manitobaMusicArtworkEnabled']=True
        with patch.object(sync,'get',return_value=b'User-agent: *\nDisallow: /livemusic/') as f:
            state=mb_artwork.enrich([mb_event()],cfg,{},START,END,f,sync.safe_url,sync.norm,sync.titles_match,sync.stamp)
        self.assertEqual(state['status'],'blocked');self.assertEqual(f.call_count,1)

if __name__=='__main__':unittest.main(verbosity=2)
