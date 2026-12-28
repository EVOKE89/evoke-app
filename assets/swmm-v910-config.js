/* Event-specific configuration. Replace provisional values with organizer-approved assets. */
globalThis.EVOKE_SWMM_CONFIG = Object.freeze({
  eventId: 'swmm-2027',
  organizer: 'Manitoba Music',
  title: 'Sound Waves Music Meeting',
  edition: '2027',
  brand: {
    approved: false,
    // Preview only: these are NOT verified Manitoba Music / SWMM brand colours.
    primary: '#17233C',
    accent: '#8EE8F2',
    onAccent: '#17233C',
    paper: '#F6F8F7',
    ink: '#17233C',
    muted: '#46576C',
    link: '#15566A',
    // Optional: organizer-approved file under assets/ (e.g. assets/swmm-approved.png).
    artwork: ''
  },
  links: {
    program: 'https://www.manitobamusic.com/workshops/display,workshop/113220/sound-waves-music-meeting',
    organizer: 'https://www.manitobamusic.com/swmm',
    announcement: 'https://www.factor.ca/news-and-events/manitoba-music-sound-waves-music-meeting/',
    dateConfirmation: 'https://www.mbfilmmusic.ca/news/136/mfm-newsletter-november-2026',
    registration: '', // Fill ONLY after verification with Manitoba Music.
    accessibility: 'https://www.manitobamusic.com/accessibility'
  },
  // Confirmed conference dates come from the existing canonical EVOKE event, not here.
  // Add only source-linked program items after Manitoba Music supplies its current agenda.
  // No separate EVOKE event IDs or Supabase registrations are created by this module.
  sessions: [{
    date: '2027-01-22', time: 'Doors 6:30 PM CT', category: 'Related showcase',
    title: 'Winterruption: Sound Waves Music Meeting Showcase',
    venue: 'The Handsome Daughter, 61 Sherbrook Street, Winnipeg',
    speakers: '',
    description: 'A separate Winterruption showcase already listed in the EVOKE directory. The secondary listing gives a 6:30 PM door time; lineup and set time are not verified. Confirm details and entry requirements with the organizer before attending.',
    relatedEventId: 'mbmusic-113303-2027-01-22',
    originalListing: 'https://www.manitobamusic.com/livemusic/display,event/113303/winterruption-sound-waves-music-meeting-showcase',
    source: 'Winnipeg After Hours (secondary listing)',
    url: 'https://www.winnipegafterhours.com/events/2027-01-22/winterruption-sound-waves-music-meeting-showcase/'
  }]
});
