import datetime as dt
import json
import unittest
from pathlib import Path
from unittest.mock import patch
import sync_v5 as sync

NOW = dt.datetime(2026, 12, 7, 18, tzinfo=dt.timezone.utc)
START = NOW.date()
END = START + dt.timedelta(days=365)


def settings():
    s = sync.read_json(Path(__file__).with_name('sync-settings.json'))
    s['approvedArtwork'] = {}
    return s


def raw_event(item=123, title='Example Music Concert', venue='Example Theatre', city='Winnipeg', province='Manitoba', starts='2026-12-09T01:30:00Z'):
    # Synthetic fixture, not a live Showpass listing.
    return dict(type='event', item_id=item, name=title, starts_on=starts,
                ends_on='2026-12-09T03:30:00Z', timezone='America/Winnipeg',
                location=dict(city=city, name=venue, province=province, country='Canada', street_name='Example address'),
                frontend_details_url=f'https://www.showpass.com/test-fixture-{item}/', status='sp_event_active',
                image='https://example.com/test-artwork.png', image_banner='https://example.com/test-banner.png',
                thumbnail='https://example.com/test-artwork.png', categories=['music'], tags=['live'],
                sold_out=False, description_without_html='Synthetic test only')


def mb_event(title='Example Music Concert: Performer', ident='100', date='2026-12-08', venue='Example Theatre', city='Winnipeg'):
    return dict(id=f'mbmusic-{ident}-{date}', source='Manitoba Music', title=title, shortTitle=title,
                date=date, startDate=date, venue=venue, city=city, category='Music', description='Existing data', tags=['Music'],
                sourceUrl=f'https://www.manitobamusic.com/livemusic/display,event/{ident}', imported=True, soldOut=False)


def normalized(raw=None):
    return sync.showpass_event(raw or raw_event(), START, END)


class SyncTests(unittest.TestCase):
    def test_timezone_and_artwork(self):
        event = normalized()
        self.assertEqual((event['date'],event['startTime']), ('2026-12-08','19:30'))
        self.assertEqual(event['id'], 'showpass-123')
        self.assertEqual(len(event['artwork']),2)
        self.assertEqual(event['imageSource'],'Showpass')

    def test_geography_and_non_events(self):
        self.assertIsNone(normalized(raw_event(province='Alberta')))
        self.assertIsNone(normalized({**raw_event(), 'type':'membership'}))
        self.assertIsNone(normalized({**raw_event(), 'is_recurring_parent':True,'child_count':2}))
        self.assertIsNone(normalized({**raw_event(), 'starts_on':'bad'}))

    def test_url_filter(self):
        raw = {**raw_event(),'image':'javascript:alert(1)','image_banner':'http://example.com/a','thumbnail':'https://example.com/\"bad'}
        self.assertNotIn('image',normalized(raw))
        self.assertIsNone(normalized({**raw_event(),'frontend_details_url':'https://evil.example/'}))

    def test_match_preserves_id(self):
        old = mb_event()
        records, stats = sync.merge_events([old], [], [normalized()])
        self.assertEqual(len(records), 1)
        self.assertEqual(records[0]['id'], old['id'])
        self.assertEqual(stats['matched'],1)
        self.assertEqual(records[0]['imageSource'],'Showpass')
        self.assertEqual(records[0]['showpassId'],'123')
        self.assertEqual(old.get('showpassId'),None)
        # Later RSS refresh must not erase already matched artwork.
        records, _ = sync.merge_events(records, [mb_event()], [])
        self.assertEqual(records[0]['imageSource'],'Showpass')

    def test_no_match_wrong_date_or_venue(self):
        for old in [mb_event(date='2026-12-09'),mb_event(venue='Different venue')]:
            records, stats = sync.merge_events([old], [], [normalized()])
            self.assertEqual(len(records),2)
            self.assertEqual(stats['matched'],0)

    def test_ambiguous_match_never_attaches_artwork(self):
        other=normalized(raw_event(item=124,starts='2026-12-09T02:30:00Z'))
        records, stats=sync.merge_events([mb_event()],[],[normalized(),other])
        self.assertEqual(stats['matched'],0)
        self.assertEqual(stats['ambiguous'],2)
        mb=next(e for e in records if e['source']=='Manitoba Music')
        self.assertNotIn('image',mb)

    def test_cancellation_and_artwork_removal(self):
        first,_=sync.merge_events([mb_event()],[],[normalized()])
        second,_=sync.merge_events(first,[],[normalized({**raw_event(),'status':'sp_event_cancelled','image':None,'image_banner':None,'thumbnail':None})])
        self.assertTrue(second[0]['cancelled'])
        self.assertNotIn('image',second[0])

    def test_conflicting_schedule(self):
        first,_=sync.merge_events([mb_event()],[],[normalized()])
        second,_=sync.merge_events(first,[],[normalized(raw_event(starts='2026-12-10T01:30:00Z'))])
        self.assertTrue(second[0]['scheduleConflict'])
        self.assertEqual(second[0]['date'],'2026-12-08')

    def test_independent_failures_and_pause(self):
        old={'events':[mb_event()],'lastSuccess':'2026-12-06T00:00:00Z'}
        def denied(): raise sync.SourceBlocked('HTTP 403')
        def success(*args): return [raw_event()], {'pages':1,'partial':False}
        data=sync.run(old,settings(),NOW,fetch_rss=denied,fetch_showpass=success)
        self.assertEqual(data['sourceStatus']['Manitoba Music']['status'],'blocked')
        self.assertEqual(data['sourceStatus']['Showpass']['status'],'ok')
        self.assertEqual(data['events'][0]['imageSource'],'Showpass')
        def unexpected(): self.fail('Paused source was retried')
        data=sync.run(data,settings(),NOW,fetch_rss=unexpected,fetch_showpass=success)
        self.assertEqual(data['sourceStatus']['Manitoba Music']['status'],'blocked')
        self.assertEqual(len(data['events']),1)

    def test_both_fail_snapshot_retained(self):
        old={'events':[mb_event()],'lastSuccess':'2026-12-06T00:00:00Z'}
        def failed(*args): raise RuntimeError('unavailable')
        data=sync.run(old,settings(),NOW,fetch_rss=failed,fetch_showpass=failed)
        self.assertEqual(data['events'],old['events'])
        self.assertEqual(data['lastSuccess'],old['lastSuccess'])
        self.assertEqual(data['failures'],2)

    def test_approved_artwork_control(self):
        event=mb_event()
        s=settings()
        s['approvedArtwork'][event['id']]={'approved':True,'url':'https://example.com/approved.png','sourceUrl':event['sourceUrl'],'source':'Organizer'}
        data=sync.apply_artwork_settings([event],s)
        self.assertEqual(data[0]['imageSource'],'Approved artwork')
        s['approvedArtwork'][event['id']]['approved']=False
        self.assertNotIn('image',sync.apply_artwork_settings(data,s)[0])
        s['showpassArtworkEnabled']=False
        self.assertNotIn('image',sync.apply_artwork_settings([normalized()],s)[0])

    def test_pagination_bound(self):
        s=settings();s.update(showpassSearchTerms=['Winnipeg'],maxPagesPerSearch=2,requestDelaySeconds=0)
        pages=[{'results':[raw_event()], 'next_page_number':2},{'results':[raw_event(item=124)],'next_page_number':3}]
        with patch.object(sync,'get', side_effect=[json.dumps(p).encode() for p in pages]) as fetch:
            records,meta=sync.showpass_pages(s,START,END)
        self.assertEqual(fetch.call_count,2)
        self.assertTrue(meta['partial'])
        self.assertEqual(len(records),2)
        self.assertEqual(meta['cappedSearches'],['Winnipeg'])

    def test_existing_database_ids_remain(self):
        old=sync.read_json(sync.ROOT/'events.json')
        def failed(*args): raise RuntimeError('offline test')
        result=sync.run(old,settings(),NOW,fetch_rss=failed,fetch_showpass=failed)
        self.assertEqual({e['id'] for e in old['events']},{e['id'] for e in result['events']})


if __name__=='__main__':
    unittest.main(verbosity=2)
