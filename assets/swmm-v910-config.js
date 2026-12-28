/* Event-specific configuration. Replace provisional values with organizer-approved assets. */
globalThis.EVOKE_SWMM_CONFIG = Object.freeze({
  eventId: 'swmm-2027',
  organizer: 'Manitoba Music',
  title: 'Sound Waves Music Meeting',
  edition: '2027',
  // Verified from the supplied saved Manitoba Music event page.
  official: {
    venue: 'The Forks Event Space',
    address: '1 Forks Market Road, Winnipeg, MB',
    artworkReference: "https://www.manitobamusic.com/uploads/event/event_primary_photo_113220.jpg?t=1791409123", // Reference only; not downloaded or approved for reuse.
    programmeStatus: 'Detailed programme not published in the supplied official listing.',
    source: 'Manitoba Music official workshop page (saved copy)'
  },
  brand: {
    approved: false,
    // Sampled from supplied SWMM 2027 poster. Organizer approval is still pending.
    primary: '#302B33',
    accent: '#3DB8FE',
    onAccent: '#302B33',
    paper: '#FFFFFF',
    ink: '#302B33',
    muted: '#686161',
    link: '#713A92',
    violet: '#AE64CD',
    // Use only organizer-approved artwork here; the built-in illustration is original EVOKE art.
    artwork: ''
  },
  links: {
    program: 'https://www.manitobamusic.com/workshops/display,workshop/113220/sound-waves-music-meeting',
    organizer: 'https://www.manitobamusic.com/swmm',
    announcement: 'https://www.factor.ca/news-and-events/manitoba-music-sound-waves-music-meeting/',
    dateConfirmation: 'https://www.mbfilmmusic.ca/news/136/mfm-newsletter-november-2026',
    registration: '', // Fill ONLY after verification with Manitoba Music.
    accessibility: 'https://www.manitobamusic.com/accessibility',
    accessibilityResources: 'https://www.manitobamusic.com/accessibility_resources',
    consultations: 'https://www.manitobamusic.com/consultations',
    directions: 'https://www.google.com/maps/search/?api=1&query=The%20Forks%20Event%20Space%2C%201%20Forks%20Market%20Road%2C%20Winnipeg%2C%20MB%2C%20Canada'
  },
  // Confirmed conference dates come from the existing canonical EVOKE event, not here.
  // Add only source-linked program items after Manitoba Music supplies its current agenda.
  // Each must use a stable unique id, kind: conference or related, status: confirmed.
  // Confirmed means the listing exists; time, lineup, and attendance may still be unconfirmed.
  // No separate EVOKE event IDs or Supabase registrations are created by this module.
  sessions: [{
    id: 'swmm-related-113303', kind: 'related', status: 'confirmed',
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
