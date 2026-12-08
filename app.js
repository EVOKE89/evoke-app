/* EVOKE PWA prototype — local-only demo, no backend required. */
(() => {
  'use strict';

  const STORAGE = {
    reviews: 'evoke.reviews.v1',
    stories: 'evoke.stories.v1',
    saved: 'evoke.saved.v1'
  };

  const image = (id, width = 1000) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=82`;
  const baseEvents = [
    { id: "swmm-2027", title: "Sound Waves Music Meeting 2027", shortTitle: "SWMM 2027", category: "Music", date: "January 21–23, 2027", city: "Winnipeg, Manitoba", venue: "Venue to be confirmed", image: image("photo-1516280440614-37939bbacd81"), description: "Music industry conference focused on community connections and career development.", tags: ["Music", "Conference", "Upcoming"], source: "FACTOR / Manitoba Film and Music", sourceUrl: "https://www.factor.ca/news-and-events/manitoba-music-sound-waves-music-meeting/" },
    { id: "swmm-2026", title: "Sound Waves Music Meeting 2026", shortTitle: "SWMM 2026", category: "Music", date: "January 22–24, 2026", city: "Winnipeg, Manitoba", venue: "The Forks", image: "assets/swmm-2026.svg", description: "Manitoba Music’s industry conference connects Manitoba artists with more than ten visiting music professionals from Canada, the US and beyond. Conference programming at The Forks and a showcase in partnership with Winterruption. Past event; exact showcase date was not confirmed in the notice.", tags: ["Music", "Conference", "Past event"], source: "Manitoba Music", sourceUrl: "https://www.manitobamusic.com/news/read,article/9265/showcase-opportunity-sound-waves-music-meeting-swmm" },
    {
      id: 'juno-2027', title: 'JUNO Week — Winnipeg', shortTitle: 'JUNO Week', category: 'Music',
      date: 'April 1–4, 2027', venue: 'Various venues', city: 'Winnipeg, Manitoba',
      image: image('photo-1516280440614-37939bbacd81', 1400),
      description: 'A city-wide celebration of Canadian music, creativity and community. This sample event page is inspired by the Winnipeg JUNO host-city story in your reference diary.',
      tags: ['Music', 'Art', 'Community'], isDemo: true
    },
    {
      id: 'best-film-2026', title: 'BEST Film Festival Gala', shortTitle: 'BEST Film Gala', category: 'Film',
      date: 'October 3–4, 2026', venue: 'Winnipeg Art Gallery', city: 'Winnipeg, Manitoba',
      image: image('photo-1518998053901-5348d3961a04', 1200),
      description: 'A film and arts celebration bringing emerging screen talent, creative voices and the local community together. Sample content based on the supplied Cadillac Edition reference.',
      tags: ['Film', 'Art', 'Gala'], isDemo: true
    },
    {
      id: 'gallery-after-hours', title: 'Gallery After Hours', shortTitle: 'Gallery After Hours', category: 'Art',
      date: 'Sample listing · Date to be confirmed', venue: 'Winnipeg', city: 'Winnipeg, Manitoba',
      image: image('photo-1577083552431-6e5fd01aa342', 1000),
      description: 'A sample art-night listing used to demonstrate browsing and event pages in the EVOKE prototype.',
      tags: ['Art', 'Exhibition', 'Community'], isDemo: true
    },
    {
      id: 'prairie-sounds', title: 'Prairie Sounds Live', shortTitle: 'Prairie Sounds', category: 'Festival',
      date: 'Sample listing · Date to be confirmed', venue: 'Winnipeg', city: 'Winnipeg, Manitoba',
      image: image('photo-1501386761578-eac5c94b800a', 1000),
      description: 'A sample live-music event showing how festival listings, attendee feedback and personal stories could appear.',
      tags: ['Music', 'Festival', 'Live'], isDemo: true
    },
    {
      id: 'makers-market', title: 'The Makers Market', shortTitle: 'Makers Market', category: 'Community',
      date: 'Sample listing · Date to be confirmed', venue: 'Winnipeg', city: 'Winnipeg, Manitoba',
      image: image('photo-1528698827591-e19ccd7bc23d', 1000),
      description: 'A fictional sample community event for exploring the EVOKE interface. Not an actual event listing.',
      tags: ['Community', 'Art', 'Local'], isDemo: true
    }
  ];

  const manualKey = 'evoke.manualEvents.v1';
  function manualEvents() { try { const data = JSON.parse(localStorage.getItem(manualKey) || '[]'); return Array.isArray(data) ? data : []; } catch { return []; } }
  const syncKey = 'evoke.importedEvents.v3';
  let snapshot; try { snapshot=JSON.parse(localStorage.getItem(syncKey)||'null'); } catch {}
  const coverKinds = ['classical','jazz','country','rock','holiday','karaoke','folk','electronic','festival','art','film','community','music'];
  function coverKind(e) {
    const t = (e.title || '').toLowerCase();
    const rules = [['classical',/symphony|orchestra|chamber|candlelight|classical|quartet/],['jazz',/jazz|swing|blues/],['country',/country|cowboy|honky tonk/],['rock',/rock|punk|hardcore|metal|emo/],['karaoke',/karaoke|open mic|sing.along|choir/],['holiday',/christmas|holiday|winter classic|season/],['folk',/folk|acoustic|songwriter/],['electronic',/\bdj\b|electronic|dance/],['festival',/festival|showcase|conference/]];
    return rules.find(([k,r])=>r.test(t))?.[0] || (coverKinds.includes((e.category||'').toLowerCase()) ? e.category.toLowerCase() : 'music');
  }
  const fallbackCover = e => 'assets/covers/'+coverKind(e)+'.svg';
  function httpsUrl(value) {
    if(typeof value !== 'string' || /[\s<>"'`]/.test(value)) return '';
    try { const u=new URL(value); return u.protocol==='https:' && u.hostname.includes('.') && !u.username && !u.password && (!u.port || u.port==='443') ? value : ''; } catch { return ''; }
  }
  function validImported(e) {
    if(!e || typeof e.title!=='string' || typeof e.date!=='string' || typeof e.venue!=='string' || typeof e.city!=='string') return false;
    if(e.id==='swmm-2026') return e.sourceUrl===baseEvents[1].sourceUrl;
    if(typeof e.id!=='string' || !httpsUrl(e.sourceUrl) || !/^\d{4}-\d{2}-\d{2}$/.test(e.date)) return false;
    if(/^mbmusic-\d+(?:-\d{4}-\d{2}-\d{2})?$/.test(e.id)) return /^https:\/\/www\.manitobamusic\.com\/livemusic\/display,event\/\d+(?:\/[^?#]*)?$/.test(e.sourceUrl);
    if(/^showpass-\d+$/.test(e.id)) return ['www.showpass.com','showpass.com'].includes(new URL(e.sourceUrl).hostname);
    return false;
  }
  function normalizeImported(e) {
    const allArt = ['Showpass','Approved artwork','Manitoba Music artwork'].includes(e.imageSource) && Array.isArray(e.artwork) ? e.artwork.filter(a=>a && httpsUrl(a.url) && httpsUrl(a.sourceUrl) && typeof a.source==='string') : [];
    const official = e.officialArtwork && httpsUrl(e.officialArtwork.url) && httpsUrl(e.officialArtwork.sourceUrl) && typeof e.officialArtwork.source==='string' ? e.officialArtwork : null;
    const orderedArt = official && e.imageSource!=='Approved artwork' ? [official,...allArt] : allArt;
    const primaryArt = orderedArt.filter(a=>a.kind!=='event thumbnail');
    const artwork = [...new Map((primaryArt.length?primaryArt:orderedArt).map(a=>[a.url,a])).values()].slice(0,3);
    const legacy = e.id==='swmm-2026' && /^https:\/\/www\.manitobamusic\.com\//.test(httpsUrl(e.image));
    const tags=Array.isArray(e.tags)?e.tags.filter(t=>typeof t==='string'):['Music','Live'];
    // Correct old cached comedy listings before their first V5.1 refresh.
    const comedy=e.source==='Showpass' && /\b(comedy|comedian|stand[ -]?up|improv)\b/i.test([e.title,e.venue,...tags].join(' ')) || e.source==='Showpass' && /\b(stand[ -]?up comedy|comedy club|comedy performance)\b/i.test(e.description||'');
    if(comedy){e={...e,category:'Comedy'};for(let i=tags.length-1;i>=0;i--)if(['Film','film_media_and_entertainment'].includes(tags[i]))tags.splice(i,1);if(!tags.includes('Comedy'))tags.unshift('Comedy');}
    if(e.cancelled && !tags.includes('Cancelled'))tags.unshift('Cancelled');
    else if(e.soldOut && !tags.includes('Sold out'))tags.unshift('Sold out');
    return {...e, artwork, image: artwork[0]?.url || (legacy?e.image:(e.id==='swmm-2026'?'assets/swmm-2026.svg':fallbackCover(e))), tags,
      ticketUrl:httpsUrl(e.ticketUrl), showpassUrl:httpsUrl(e.showpassUrl), manitobaMusicUrl:httpsUrl(e.manitobaMusicUrl)};
  }
  const hasArtwork = e => Array.isArray(e.artwork) && e.artwork.length>0;
  const artworkCredit = e => hasArtwork(e) ? (e.artwork[0].kind==='official poster'?'Official poster via ':'Event artwork via ')+e.artwork[0].source : (e.id==='swmm-2026' && e.image.startsWith('https://www.manitobamusic.com/') ? 'Source image' : 'Illustrative cover image');
  const winnipegToday = () => new Intl.DateTimeFormat('en-CA',{timeZone:'America/Winnipeg',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).filter(p=>p.type!=='literal').reduce((a,p)=>(a[p.type]=p.value,a),{});
  function todayISO(){const p=winnipegToday();return `${p.year}-${p.month}-${p.day}`;}
  const isoDate = e => /^\d{4}-\d{2}-\d{2}$/.test(e.startDate||e.date) ? (e.startDate||e.date) : ({'swmm-2026':'2026-01-22','swmm-2027':'2027-01-21','juno-2027':'2027-04-01','best-film-2026':'2026-10-03'}[e.id]||'');
  const isPast = e => !!isoDate(e) && (e.endDate||isoDate(e))<todayISO();
  function eventDateText(e) {
    const day = /^\d{4}-\d{2}-\d{2}$/.test(e.date) ? new Intl.DateTimeFormat('en-CA',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(e.date+'T12:00:00Z')) : e.date;
    if(!/^\d{2}:\d{2}$/.test(e.startTime||''))return day;
    const [h,m]=e.startTime.split(':').map(Number);
    return day+' · '+(h%12||12)+':'+String(m).padStart(2,'0')+' '+(h<12?'AM':'PM')+' CT';
  }
  function sourceUpdateText(data) {
    if(!data.sourceStatus) return data.lastSuccess ? 'Last source update: '+new Date(data.lastSuccess).toLocaleString() : 'Waiting for first scheduled import.';
    const labels={ok:'updated',partial:'partial update',blocked:'access denied / paused',error:'unavailable',rate_limited:'rate limited',disabled:'disabled'};
    return Object.entries(data.sourceStatus).map(([name,st])=>name+': '+(labels[st.status]||'unknown')+(Number.isInteger(st.records)?' · '+st.records+' records':'')+(st.lastSuccess?' · last successful '+new Date(st.lastSuccess).toLocaleString():'')).join(' | ');
  }
  document.addEventListener('error', ev => {
    const img=ev.target;
    if(img.tagName!=='IMG')return;
    if(img.hasAttribute('data-artwork-gallery-image')){img.closest('figure')?.setAttribute('hidden','');return;}
    if(!img.dataset.fallback || img.dataset.retried)return;
    let alternate=[];try{alternate=JSON.parse(img.dataset.alternates||'[]').filter(httpsUrl);}catch{}
    if(alternate.length){img.src=alternate.shift();img.dataset.alternates=JSON.stringify(alternate);return;}
    img.dataset.retried='1';img.src=img.dataset.fallback;
    const parent=img.closest('.event-cover, .event-art, .featured-art');
    if(parent){parent.classList.remove('has-event-artwork');const credit=parent.parentElement.querySelector('[data-artwork-credit]');if(credit)credit.textContent='Illustrative cover · source image unavailable';}
  },true);

  const events = [...new Map([...baseEvents, ...manualEvents(), ...(Array.isArray(snapshot?.events)?snapshot.events:[]).filter(validImported).map(normalizeImported)].map(e=>[e.id,e])).values()];
  let syncing=false;
  async function refreshEvents(){
    if(syncing)return; syncing=true;
    const button=document.getElementById('refreshEvents'), status=document.getElementById('syncStatus');
    button.disabled=true; status.textContent='Checking event directory...';
    try{
      const r=await fetch('./events.json',{cache:'no-store'});if(!r.ok)throw Error('Unavailable');
      const data=await r.json();if(!Array.isArray(data.events))throw Error('Invalid response');
      const valid=data.events.filter(validImported);
      if(!valid.length && data.events.length) throw Error('Invalid event records');
      const merged=new Map((Array.isArray(snapshot?.events)?snapshot.events:[]).filter(validImported).map(e=>[e.id,e]));valid.forEach(e=>merged.set(e.id,e));snapshot={...data,events:[...merged.values()]};
      try{localStorage.setItem(syncKey,JSON.stringify(snapshot));}catch{}
      for(const e of snapshot.events){const i=events.findIndex(x=>x.id===e.id);if(i<0)events.push(normalizeImported(e));else events[i]=normalizeImported(e);}
      status.textContent=sourceUpdateText(data);
      renderDiscover();
    }catch{status.textContent='Could not refresh. Saved listings retained.'+(snapshot?.lastSuccess?' Last update: '+new Date(snapshot.lastSuccess).toLocaleString():'');}
    finally{syncing=false;button.disabled=false;}
  }
  const moodTags = ['Inspiring', 'Electric', 'Welcoming', 'Joyful', 'Emotional', 'Immersive', 'Relaxing', 'Energetic', 'Unexpected', 'Unforgettable', 'Mixed feelings', 'Disappointing'];
  let currentView = 'discover';
  let selectedEventId = events[0].id;
  let activeCategory = 'All';
  let dateFilter = 'upcoming';
  let artworkFirst = false;
  let searchQuery = '';
  let selectedRating = 0;
  let selectedMoods = [];
  let reviewPhotos = [];
  let storyPhotos = [];
  let storyDraft = null;
  let videoBusy = false;
  let previewGeneration = 0;
  const videoUrls = new Set();
  const VIDEO_DB = 'evoke.storyMedia.v1';
  const VIDEO_LIMIT = 25 * 1024 * 1024;
  const MAX_CLIPS = 3;
  const chapterLayouts = [['split','Editorial split'],['hero','Full-page photograph'],['collage','Photo collage'],['quote','Quote / reflection']];
  const newMediaId = () => 'clip-' + (globalThis.crypto?.randomUUID?.() || Date.now()+'-'+Math.random().toString(36).slice(2));
  function openVideoDb() {
    return new Promise((resolve,reject) => {
      if (!window.indexedDB) { reject(new Error('Video storage is unavailable in this browser.')); return; }
      const req=indexedDB.open(VIDEO_DB,1);
      req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('clips'))req.result.createObjectStore('clips');};
      req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(new Error('Close other EVOKE tabs and try again.'));
    });
  }
  async function clipStore(mode, action) {
    const db=await openVideoDb();
    try { return await new Promise((resolve,reject)=>{
      const tx=db.transaction('clips',mode); const request=action(tx.objectStore('clips'));
      tx.oncomplete=()=>resolve(request.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('Video storage operation cancelled.'));
    }); } finally {db.close();}
  }
  function clearVideoPreviews() {
    previewGeneration++;
    $$('#view-preview video').forEach(v=>{v.pause();v.removeAttribute('src');v.load();});
    videoUrls.forEach(u=>URL.revokeObjectURL(u));videoUrls.clear();
  }
  function inspectClip(file) {
    return new Promise((resolve,reject)=>{
      const video=document.createElement('video'); const url=URL.createObjectURL(file);
      let settled=false;let timer;
      const finish=(error,result)=>{if(settled)return;settled=true;clearTimeout(timer);video.onloadedmetadata=null;video.onloadeddata=null;video.onerror=null;video.removeAttribute('src');video.load();URL.revokeObjectURL(url);error?reject(error):resolve(result);};
      timer=setTimeout(()=>finish(new Error('Could not read the video. Try an MP4 (H.264) or WebM clip.')),15000);
      video.preload='auto';video.muted=true;video.playsInline=true;
      video.onerror=()=>finish(new Error('This video cannot be played in your browser. Try MP4 (H.264) or WebM.'));
      video.onloadedmetadata=()=>{if(!Number.isFinite(video.duration)||video.duration<=0||video.duration>30.05)finish(new Error('Choose a video no longer than 30 seconds.'));};
      video.onloadeddata=()=>{
        if(!Number.isFinite(video.duration)||video.duration<=0||video.duration>30.05){finish(new Error('Choose a video no longer than 30 seconds.'));return;}
        try { const c=document.createElement('canvas'), scale=Math.min(1,640/Math.max(video.videoWidth,video.videoHeight)); c.width=Math.max(1,Math.round(video.videoWidth*scale)); c.height=Math.max(1,Math.round(video.videoHeight*scale));c.getContext('2d').drawImage(video,0,0,c.width,c.height);
          finish(null,{duration:video.duration,width:video.videoWidth,height:video.videoHeight,poster:c.toDataURL('image/jpeg',.65)});
        } catch {finish(new Error('Could not capture a video preview. Try another clip.'));}
      };
      video.src=url;
    });
  }
  async function addStoryVideo(input) {
    const file=input.files?.[0];input.value=''; if(!file||!storyDraft||videoBusy)return;
    const draft=storyDraft;
    if(draft.clips.length>=MAX_CLIPS){toast('Add up to three short videos.');return;}
    if(file.size>VIDEO_LIMIT){toast('Video must be 25 MB or smaller.');return;}
    if(!/^video\/(mp4|webm|quicktime|x-m4v)$/i.test(file.type||'') && !/\.(mp4|webm|mov|m4v)$/i.test(file.name)){toast('Choose an MP4, WebM or compatible MOV video.');return;}
    videoBusy=true;input.disabled=true;toast('Checking video and saving to device…');
    try {
      const meta=await inspectClip(file), id=newMediaId();
      if(storyDraft!==draft)return;
      await clipStore('readwrite',store=>store.put(file,id));
      if(storyDraft!==draft){await clipStore('readwrite',store=>store.delete(id));return;}
      draft.clips.push({id,name:file.name,caption:'',...meta});
      renderStoryClips();toast('Video ready. Save draft to keep it in your story.');
    } catch(e){toast(e?.message||'Could not save this video. Check device storage.');}
    finally{videoBusy=false;input.disabled=(storyDraft===draft && draft.clips.length>=MAX_CLIPS);}
  }
  function renderStoryClips() {
    const el=$('#storyClipList');if(!el||!storyDraft)return;
    el.innerHTML=storyDraft.clips.map((clip,i)=>`<div class="studio-clip"><img src="${escapeHtml(clip.poster)}" alt="Video still"><div><strong>Clip ${i+1} · ${Math.round(clip.duration)} sec</strong><small>${escapeHtml(clip.name)}</small><input type="text" data-clip-caption="${i}" maxlength="180" aria-label="Clip ${i+1} caption" placeholder="Caption for this moment" value="${escapeHtml(clip.caption||'')}"></div><button type="button" class="studio-icon" data-remove-clip="${i}" aria-label="Remove clip ${i+1}">×</button></div>`).join('');
    if($('#storyVideoInput'))$('#storyVideoInput').disabled=storyDraft.clips.length>=MAX_CLIPS;
  }
  function renderChapters() {
    const el=$('#storyChapterList');if(!el||!storyDraft)return;
    el.innerHTML=storyDraft.chapters.map((chapter,i)=>`<div class="studio-chapter"><div class="studio-chapter-head"><strong>Extra page ${i+1}</strong><div><button type="button" class="studio-icon" data-chapter-move="${i}" data-direction="-1" ${i===0?'disabled':''} aria-label="Move page earlier">↑</button><button type="button" class="studio-icon" data-chapter-move="${i}" data-direction="1" ${i===storyDraft.chapters.length-1?'disabled':''} aria-label="Move page later">↓</button><button type="button" class="studio-icon" data-chapter-remove="${i}" aria-label="Remove page">×</button></div></div><div class="field"><label>Headline<input data-chapter-field="title" data-chapter="${i}" maxlength="70" value="${escapeHtml(chapter.title||'')}" placeholder="A small detail, a big feeling"></label></div><div class="field"><label>Text<textarea data-chapter-field="text" data-chapter="${i}" maxlength="700" placeholder="Write your memory…">${escapeHtml(chapter.text||'')}</textarea></label></div><div class="studio-chapter-options"><label>Layout<select data-chapter-field="layout" data-chapter="${i}">${chapterLayouts.map(([k,label])=>`<option value="${k}" ${chapter.layout===k?'selected':''}>${label}</option>`).join('')}</select></label><label>Photo<select data-chapter-field="photo" data-chapter="${i}"><option value="-1" ${chapter.photo===-1?'selected':''}>No photo</option>${storyPhotos.map((_,j)=>`<option value="${j}" ${chapter.photo===j?'selected':''}>Photo ${j+1}</option>`).join('')}</select></label></div></div>`).join('');
  }
  async function hydrateStoryVideos() {
    const gen=previewGeneration;
    for (const video of $$('#view-preview video[data-clip-id]')) {
      try {const blob=await clipStore('readonly',store=>store.get(video.dataset.clipId));if(gen!==previewGeneration||!video.isConnected)return;if(!(blob instanceof Blob))throw new Error('Video not found');const u=URL.createObjectURL(blob);videoUrls.add(u);video.src=u;video.addEventListener('error',()=>{const status=video.parentElement?.querySelector('.studio-video-status');if(status)status.textContent='This video cannot be played in this browser.';},{once:true});}
      catch {if(gen===previewGeneration){const status=video.parentElement?.querySelector('.studio-video-status');if(status)status.textContent='Video not available on this device. The saved still is shown.';}}
    }
  }
  let toastTimer = null;
  let deferredInstallPrompt = null;

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  function canonicalEvent(id){
    const item=events.find(e=>e.id===id)||events.find(e=>e.manitobaMusicId===id);
    return item?.duplicateOf ? events.find(e=>e.id===item.duplicateOf)||item : item;
  }
  const getEvent = id => canonicalEvent(id) || events[0];
  const sameEvent = (id,event) => canonicalEvent(id)?.id===event.id;
  const visibleEvents = () => events.filter(e=>!e.duplicateOf || !events.some(other=>other.id===e.duplicateOf));
  const read = key => { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; } };
  const write = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (error) { console.warn('Local save failed:', error); toast('Device storage is full. Remove a few photos and try again.'); return false; }
  };
  const dateLabel = iso => {
    try { return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }); }
    catch { return 'Recently'; }
  };
  const toast = message => {
    const node = $('#toast');
    if (!node) return;
    node.textContent = message;
    node.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.classList.remove('show'), 2600);
  };
  const showView = name => {
    if (currentView === 'preview' && name !== 'preview') clearVideoPreviews();
    currentView = name;
    document.body.classList.toggle('studio-reading',name==='preview');
    $$('.view').forEach(view => view.classList.toggle('active', view.id === `view-${name}`));
    $$('.nav-item').forEach(item => item.classList.toggle('active', item.dataset.nav === name || (name === 'preview' && item.dataset.nav === 'library')));
    $('#appMain').focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const openEvent = id => { selectedEventId = getEvent(id).id; renderEvent(); showView('event'); };
  const coverStyle = (url, extra = '') => `style="background-image:linear-gradient(0deg,rgba(20,20,18,.48),transparent 60%),url('${url}');${extra}"`;
  const stars = value => value ? '★'.repeat(value) + '☆'.repeat(5 - value) : 'No rating';

  function renderDiscover() {
    const available=visibleEvents();
    const featured=available.filter(e=>e.imported && !e.cancelled && !isPast(e) && hasArtwork(e)).sort((a,b)=>a.date.localeCompare(b.date))[0] || getEvent('swmm-2026');
    $('#featuredEvent').innerHTML = `
      <article class="featured-card" data-event="${escapeHtml(featured.id)}" tabindex="0" role="button" aria-label="Open ${escapeHtml(featured.title)}">
        <div class="featured-art ${hasArtwork(featured)?'has-event-artwork':''}"><img referrerpolicy="no-referrer" src="${escapeHtml(featured.image)}" data-fallback="${fallbackCover(featured)}" alt="${escapeHtml(featured.title)} artwork" loading="lazy"></div>
        <div class="featured-copy"><p class="eyebrow">${isPast(featured)?'FROM THE ARCHIVE':'FEATURED EVENT'} · ${escapeHtml(featured.city)}</p><h3>${escapeHtml(featured.title)}</h3><p class="featured-description">${escapeHtml(featured.description)}</p><div class="featured-meta"><span>◷ ${escapeHtml(eventDateText(featured))}</span><span>⌖ ${escapeHtml(featured.venue)}</span></div><button class="button button-light button-small" data-event="${escapeHtml(featured.id)}">Explore event</button></div>
      </article>`;
    const filtered = available.filter(event => {
      const matchesCategory = activeCategory === 'All' || event.category === activeCategory;
      const matchesDate = dateFilter === 'all' || (dateFilter === 'past' ? isPast(event) : !isPast(event) && !event.isDemo && !event.cancelled);
      const text = `${event.title} ${event.category} ${event.venue} ${event.city} ${event.tags.join(' ')}`.toLowerCase();
      return matchesCategory && matchesDate && text.includes(searchQuery.toLowerCase());
    });
    filtered.sort((a,b)=>{
      const art=Number(hasArtwork(b))-Number(hasArtwork(a));
      const da=isoDate(a)||'9999-12-31',db=isoDate(b)||'9999-12-31';
      const day=dateFilter==='past'?db.localeCompare(da):da.localeCompare(db);
      return (artworkFirst?art:0)||day||art||String(a.startTime||'99:99').localeCompare(String(b.startTime||'99:99'))||a.title.localeCompare(b.title);
    });
    $('#eventCount').textContent = `${filtered.length} ${filtered.length === 1 ? 'event' : 'events'}`;
    $('#eventGrid').innerHTML = filtered.map(event => `
      <article class="event-card" data-event="${escapeHtml(event.id)}" tabindex="0" role="button" aria-label="Open ${escapeHtml(event.title)}">
        <div class="event-art ${hasArtwork(event)?'has-event-artwork':''}"><img referrerpolicy="no-referrer" src="${escapeHtml(event.image)}" data-alternates="${escapeHtml(JSON.stringify((event.artwork||[]).slice(1).map(a=>a.url)))}" data-fallback="${fallbackCover(event)}" alt="${escapeHtml(event.title)} event cover" loading="lazy"></div>
        <div class="event-info"><div class="event-card-kicker"><span>${escapeHtml(event.category)}</span>${event.cancelled?'<span class="event-state">Cancelled</span>':event.soldOut?'<span class="event-state">Sold out</span>':''}</div><h3 title="${escapeHtml(event.title)}">${escapeHtml(event.title)}</h3><p class="event-card-date">${escapeHtml(eventDateText(event))}</p><p class="event-card-venue" title="${escapeHtml(event.venue)}">${escapeHtml(event.venue)}</p><p class="event-card-city">${escapeHtml(event.city)}</p><div class="event-card-bottom"><span data-artwork-credit>${escapeHtml(hasArtwork(event)?artworkCredit(event):event.manual?'Added locally':'Illustrative cover')}</span><span class="event-open-label">View event ↗</span></div></div>
      </article>`).join('');
    $('#emptySearch').hidden = filtered.length > 0;
    $('#eventGrid').hidden = filtered.length === 0;
    $('#discoverStories').innerHTML = renderStoryHighlights();
  }

  function renderStoryHighlights() {
    const stories = read(STORAGE.stories).filter(story => story.visibility === 'public' && story.status === 'published');
    const examples = [
      { id: 'demo-art-diary', title: 'My JUNO Art Diary', subtitle: 'A scrapbook of music, people and moments.', template: 'art', author: 'EVOKE sample', cover: image('photo-1516280440614-37939bbacd81', 500), demo: true },
      { id: 'demo-gallery-night', title: 'The Night at the Gallery', subtitle: 'An evening told through a cinematic lens.', template: 'luxury', author: 'EVOKE sample', cover: image('photo-1518998053901-5348d3961a04', 500), demo: true }
    ];
    return [...stories.slice(0, 2), ...examples].slice(0, 3).map(story => `
      <article class="story-highlight" data-story="${story.id}" tabindex="0" role="button">
        <div class="story-cover ${story.template === 'luxury' ? 'luxury-cover' : 'art-cover'}" style="background-image:linear-gradient(0deg,rgba(0,0,0,.18),transparent),url('${story.cover || (story.photos && story.photos[0]) || ''}')"><span>${story.template === 'luxury' ? 'THE EVOKE EDITION' : 'A PERSONAL DIARY'}</span></div>
        <div><h3>${escapeHtml(story.title)}</h3><p>${escapeHtml(story.subtitle || 'A story worth remembering.')}</p><div class="story-byline">${escapeHtml(story.author || 'EVOKE member')}</div></div>
      </article>`).join('');
  }

  function renderEvent() {
    const event = getEvent(selectedEventId);
    const reviews = read(STORAGE.reviews).filter(review => sameEvent(review.eventId,event) && review.visibility === 'public' && review.status !== 'draft');
    const stories = read(STORAGE.stories).filter(story => sameEvent(story.eventId,event) && story.visibility === 'public' && story.status === 'published');
    const avg = reviews.filter(r => r.rating).length ? (reviews.filter(r => r.rating).reduce((sum, r) => sum + r.rating, 0) / reviews.filter(r => r.rating).length).toFixed(1) : null;
    $('#view-event').innerHTML = `
      <div class="screen-header"><button class="back-button" data-nav="discover" aria-label="Back">←</button><div><h1>Event details</h1><p>Explore the event and its experiences</p></div></div>
      <div class="event-cover ${hasArtwork(event)?'has-event-artwork':''}"><img referrerpolicy="no-referrer" src="${escapeHtml(event.image)}" data-alternates="${escapeHtml(JSON.stringify((event.artwork||[]).slice(1).map(a=>a.url)))}" data-fallback="${fallbackCover(event)}" alt="${escapeHtml(event.title)}"><div class="event-cover-copy"><p class="eyebrow">${escapeHtml(event.category)} · ${escapeHtml(event.city)}</p><h1>${escapeHtml(event.title)}</h1></div></div>
      <div class="event-detail-meta"><span>◷ ${escapeHtml(eventDateText(event))}</span><span>⌖ ${escapeHtml(event.venue)}</span></div>
      <p class="event-description">${escapeHtml(event.description)}</p>
      <p class="tiny-note">${escapeHtml(event.source || (event.manual ? 'USER-ADDED · LOCAL ONLY' : 'SAMPLE EVENT CONTENT · PROTOTYPE ONLY'))} · <span data-artwork-credit>${escapeHtml(artworkCredit(event))}</span></p>
      ${event.address?`<p class="tiny-note">${escapeHtml(event.address)} · ${escapeHtml(event.city)}</p>`:''}
      ${event.cancelled?'<p class="evoke-event-notice">Cancelled according to the source. Check the original listing.</p>':event.scheduleConflict?'<p class="evoke-event-notice">Source schedule differs from the saved listing. Confirm the date with the ticket provider.</p>':event.soldOut?'<p class="evoke-event-notice">Sold out according to the source. Check for changes.</p>':''}
      <div class="evoke-source-links">${httpsUrl(event.sourceUrl)?`<a href="${escapeHtml(event.sourceUrl)}" target="_blank" rel="noopener noreferrer">Original event source ↗</a>`:''}${event.ticketUrl&&!event.cancelled?`<a class="button button-outline button-small" href="${escapeHtml(event.ticketUrl)}" target="_blank" rel="noopener noreferrer">Tickets / availability ↗</a>`:''}${event.manitobaMusicUrl?`<a href="${escapeHtml(event.manitobaMusicUrl)}" target="_blank" rel="noopener noreferrer">Manitoba Music listing ↗</a>`:''}${httpsUrl(event.officialListing?.url)&&event.officialListing.url!==event.sourceUrl?`<a href="${escapeHtml(event.officialListing.url)}" target="_blank" rel="noopener noreferrer">Official organizer listing ↗</a>`:''}</div>
      ${hasArtwork(event)?`<section class="evoke-artwork-gallery"><div class="section-heading"><div><p class="eyebrow">FROM THE EVENT SOURCE</p><h2>Event artwork</h2></div></div><div class="evoke-artwork-grid">${event.artwork.map(a=>`<figure><a href="${escapeHtml(a.url)}" target="_blank" rel="noopener noreferrer"><img src="${escapeHtml(a.url)}" data-artwork-gallery-image referrerpolicy="no-referrer" alt="${escapeHtml(a.kind+' for '+event.title)}" loading="lazy"></a><figcaption><a href="${escapeHtml(a.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(a.source)}</a> · <a href="${escapeHtml(a.url)}" target="_blank" rel="noopener noreferrer">View full size ↗</a></figcaption></figure>`).join('')}</div></section>`:''}
      <div class="action-row"><button class="button" data-action="write-review" data-event-id="${event.id}">Write a review</button><button class="button button-outline" data-action="create-story" data-event-id="${event.id}">Create a story</button></div>
      <section class="content-section"><div class="section-heading"><div><p class="eyebrow">THE COMMUNITY</p><h2>Attendee reviews</h2></div><span class="muted small">${reviews.length} ${reviews.length === 1 ? 'review' : 'reviews'}</span></div>
        ${avg ? `<p class="muted small">${avg} average rating · Based on ${reviews.filter(r=>r.rating).length} rated reviews</p>` : ''}
        <div class="review-list">${reviews.length ? reviews.map(review => reviewCard(review)).join('') : `<div class="review-empty"><h3>Be the first to share how it felt.</h3><p>Reviews help others know what to expect from an event.</p><button class="button button-outline button-small" data-action="write-review" data-event-id="${event.id}">Write the first review</button></div>`}</div>
      </section>
      <section class="content-section"><div class="section-heading"><div><p class="eyebrow">MORE THAN A REVIEW</p><h2>Attendee stories</h2></div><span class="muted small">${stories.length} ${stories.length === 1 ? 'story' : 'stories'}</span></div>
        ${stories.length ? `<div class="story-list-grid">${stories.map(story => storyCard(story)).join('')}</div>` : `<div class="review-empty"><h3>This event is waiting for its first story.</h3><p>Create a personal diary or editorial-style magazine about your experience.</p><button class="button button-outline button-small" data-action="create-story" data-event-id="${event.id}">Create a story</button></div>`}
      </section>`;
  }

  function reviewCard(review) {
    return `<article class="review-card"><div class="review-user"><span class="user-dot">${escapeHtml((review.author || 'Y').slice(0,1).toUpperCase())}</span><div><strong>${escapeHtml(review.author || 'EVOKE member')}</strong><small>${review.status === 'draft' ? 'Draft · saved on this device' : dateLabel(review.createdAt)}</small></div>${review.status === 'draft' ? '<span class="tiny-note">DRAFT</span>' : (review.rating ? `<span class="stars">${stars(review.rating)}</span>` : '')}</div><h3>${escapeHtml(review.title || 'My experience')}</h3><p>${escapeHtml(review.text)}</p>${review.moods?.length ? `<div class="event-tags">${review.moods.map(tag => `<span class="mini-tag">${escapeHtml(tag)}</span>`).join('')}</div>` : ''}${review.photos?.length ? `<div class="review-photo-row">${review.photos.slice(0,4).map(src => `<img src="${src}" alt="Attendee photo" loading="lazy">`).join('')}</div>` : ''}</article>`;
  }

  function storyCard(story) {
    const cover = story.photos?.[0] || '';
    return `<article class="story-list-card" data-story="${story.id}" tabindex="0" role="button"><div class="story-cover ${story.template === 'luxury' ? 'luxury-cover' : 'art-cover'}" style="background-image:linear-gradient(0deg,rgba(0,0,0,.25),transparent),url('${cover}')"><span>${story.template === 'luxury' ? 'THE EVOKE EDITION' : 'A PERSONAL DIARY'}</span><strong>${escapeHtml(story.title)}</strong></div><h3>${escapeHtml(story.title)}</h3><p>By ${escapeHtml(story.author || 'EVOKE member')} · ${story.template === 'luxury' ? 'Luxury Editorial' : 'Art Diary'}</p></article>`;
  }

  function renderReviewForm() {
    const event = getEvent(selectedEventId);
    selectedRating = 0; selectedMoods = []; reviewPhotos = [];
    $('#view-review').innerHTML = `
      <div class="screen-header"><button class="back-button" data-nav="event">←</button><div><h1>Write a review</h1><p>Share how the event felt</p></div></div>
      <form id="reviewForm" class="form-shell">
        <div class="form-card"><p class="eyebrow">YOUR EXPERIENCE</p><h2>${escapeHtml(event.title)}</h2><p class="form-hint">${escapeHtml(event.date)} · ${escapeHtml(event.city)}</p>
          <div class="field"><span class="field-label">Overall rating <span class="muted">(optional)</span></span><div class="rating-row" id="ratingPicker" role="group" aria-label="Select a star rating">${[1,2,3,4,5].map(n=>`<button class="rating-star" type="button" data-rating="${n}" aria-label="${n} stars">★</button>`).join('')}</div><small class="muted" id="ratingLabel">No rating selected</small></div>
          <div class="field"><span class="field-label">What did it feel like? <span class="muted">(choose up to 5)</span></span><div class="tag-picker" id="moodPicker">${moodTags.map(tag=>`<button type="button" class="tag-chip" data-mood="${escapeHtml(tag)}">${escapeHtml(tag)}</button>`).join('')}</div></div>
          <div class="field"><label for="reviewTitle">Review title <span class="muted">(optional)</span></label><input id="reviewTitle" maxlength="70" placeholder="A night to remember"></div>
          <div class="field"><label for="reviewText">Your review</label><textarea id="reviewText" required minlength="10" maxlength="2000" placeholder="What stood out? How was the atmosphere? What would you tell a friend?"></textarea><small class="counter"><span id="reviewCharCount">0</span>/2000</small></div>
        </div>
        <div class="form-card"><h2>Add photos</h2><p class="form-hint">Show the moments that made the event special. Up to 5 photos in this prototype.</p><label class="upload-zone"><span>＋</span><span><strong>Choose photos</strong><small>JPG, PNG or WEBP · Stored on this device</small></span><input id="reviewPhotoInput" type="file" accept="image/*" multiple></label><div id="reviewPhotoPreview" class="photo-preview-grid"></div></div>
        <div class="form-card"><h2>Visibility</h2><p class="form-hint">Choose who can see this review.</p><div class="radio-row"><label class="radio-card"><input type="radio" name="reviewVisibility" value="public" checked><span><strong>Public</strong><br>Visible on the event page</span></label><label class="radio-card"><input type="radio" name="reviewVisibility" value="private"><span><strong>Private</strong><br>Only saved on this device</span></label></div></div>
        <div class="form-actions"><button class="button button-outline" type="button" data-action="save-review-draft">Save draft</button><button class="button" type="submit">Publish review</button></div>
      </form>`;
    $('#reviewText').addEventListener('input', e => $('#reviewCharCount').textContent = e.target.value.length);
    showView('review');
  }

  function renderPhotoPreviews(target, photos, removeAction) {
    target.innerHTML = photos.map((src, index) => `<div class="photo-preview"><img src="${src}" alt="Selected photo ${index+1}"><button type="button" data-remove-photo="${index}" data-remove-target="${removeAction}" aria-label="Remove photo">×</button></div>`).join('');
  }

  async function compressImage(file, maxEdge = 1200) {
    if (!file.type.startsWith('image/')) throw new Error('Please choose an image file.');
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('This image could not be read.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('This image format is not supported.'));
        img.onload = () => {
          const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', .72));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function startStory(eventId = selectedEventId, existing = null) {
    selectedEventId = eventId;
    storyPhotos = existing?.photos ? [...existing.photos] : [];
    storyDraft = existing ? { ...existing, photos: [...(existing.photos || [])] } : {
      id: `story-${Date.now()}`, eventId, title: '', subtitle: '', intro: '', highlight: '', closing: '',
      template: 'art', layout: 'image-text', visibility: 'private', photos: [], author: 'You', status: 'draft'
    };
    storyDraft.clips = (existing?.clips || []).map(c=>({...c}));
    storyDraft.chapters = (existing?.chapters || []).map(c=>({...c}));
    storyDraft.contents = existing?.contents ?? true;
    renderStoryCreator();
    showView('story');
  }

  function renderStoryCreator() {
    storyDraft.clips ||= [];storyDraft.chapters ||= [];storyDraft.contents ??= true;
    const event = getEvent(storyDraft.eventId);
    $('#view-story').innerHTML = `
      <div class="screen-header"><button class="back-button" data-nav="library">←</button><div><h1>Story Studio</h1><p>Make a living magazine from your experience.</p></div></div>
      <div class="form-shell">
        <div class="step-caption"><span>YOUR STORY</span><span>Magazine editor · Saved on this device</span></div><div class="stepper"><span class="step-dot active"></span><span class="step-dot active"></span><span class="step-dot active"></span><span class="step-dot"></span></div>
        <div class="form-card"><p class="eyebrow">01 · EVENT</p><h2>${escapeHtml(event.title)}</h2><p class="form-hint">${escapeHtml(event.date)} · ${escapeHtml(event.city)}</p><button class="button button-outline button-small" data-action="select-story-event">Choose another event</button></div>
        <div class="form-card"><p class="eyebrow">02 · THE STORY</p><h2>Give your story a title</h2>
          <div class="field"><label for="storyTitle">Title</label><input id="storyTitle" maxlength="70" placeholder="My JUNO Art Diary" value="${escapeHtml(storyDraft.title)}"></div>
          <div class="field"><label for="storySubtitle">Subtitle</label><input id="storySubtitle" maxlength="120" placeholder="A night I'll remember" value="${escapeHtml(storyDraft.subtitle)}"></div>
          <div class="field"><label for="storyIntro">Introduction</label><textarea id="storyIntro" maxlength="1200" placeholder="What brought you here? Set the scene for your story…">${escapeHtml(storyDraft.intro)}</textarea></div>
          <div class="field"><label for="storyHighlight">A moment worth keeping</label><textarea id="storyHighlight" maxlength="700" placeholder="What moment do you keep thinking about?">${escapeHtml(storyDraft.highlight)}</textarea></div>
          <div class="field"><label for="storyClosing">Closing reflection</label><textarea id="storyClosing" maxlength="700" placeholder="What will you remember most?">${escapeHtml(storyDraft.closing)}</textarea></div>
        </div>
        <div class="form-card"><p class="eyebrow">03 · PHOTOGRAPHS</p><h2>Bring your memories to life</h2><p class="form-hint">Choose up to 8 photos. Images are resized and saved locally in this prototype.</p><label class="upload-zone"><span>＋</span><span><strong>Add photographs</strong><small>Choose images from your device</small></span><input id="storyPhotoInput" type="file" accept="image/*" multiple></label><div id="storyPhotoPreview" class="photo-preview-grid"></div></div>
        <div class="form-card"><p class="eyebrow">04 · MOTION</p><h2>Let the moment move</h2><p class="form-hint">Add up to 3 clips, each 30 seconds or less and up to 25 MB. MP4 (H.264) or WebM recommended. Videos play in your digital story and appear as stills in the PDF.</p><label class="upload-zone"><span>▶</span><span><strong>Add a short video</strong><small>From your phone or computer</small></span><input id="storyVideoInput" type="file" accept="video/mp4,video/webm,video/quicktime,video/x-m4v,.mov,.mp4,.webm,.m4v"></label><div id="storyClipList" class="studio-clip-list"></div></div>
        <div class="form-card"><p class="eyebrow">05 · DESIGN</p><h2>Choose your visual style</h2><p class="form-hint">You can change the style later without rewriting your story.</p>
          <div class="template-choices">
            <button type="button" class="template-choice ${storyDraft.template === 'art' ? 'selected' : ''}" data-template="art"><div class="template-swatch art"><span class="swatch-kicker">VOL. 01 · YOUR CITY</span><span class="swatch-diary">My Art<br><em>Diary</em></span><i class="swatch-paper-photo"></i><span class="swatch-note">A moment worth keeping ★</span></div><strong>Art Diary</strong><small>Paper · Handwriting · Taped photos</small></button>
            <button type="button" class="template-choice ${storyDraft.template === 'luxury' ? 'selected' : ''}" data-template="luxury"><div class="template-swatch luxury"><span class="swatch-kicker">VOL. 01 · EVOKE</span><span class="swatch-masthead">The Edition</span><i class="swatch-cinema-photo"></i><span class="swatch-headline">A night<br><em>to remember.</em></span></div><strong>Luxury Editorial</strong><small>Full bleed · Ink · Champagne gold</small></button>
          </div>
          <div class="field"><label>Page layout</label><div class="layout-options">${[['image-text','Editorial split'],['collage','Photo collage'],['quote','Quote page'],['hero','Full-page photo']].map(([id,label])=>`<button type="button" class="layout-option ${storyDraft.layout===id?'selected':''}" data-layout="${id}"><div class="layout-mini"><span></span><span class="${id==='collage'?'half':'big'}"></span>${id!=='quote'?'<span></span>':''}</div><strong>${label}</strong></button>`).join('')}</div></div>
        </div>
        <div class="form-card"><p class="eyebrow">06 · EXTRA PAGES</p><h2>Build your own issue</h2><p class="form-hint">Your cover, opening, highlight and closing are included automatically. Add up to 8 extra pages, with your own headlines, text and photos.</p><label class="studio-contents"><input id="storyContents" type="checkbox" ${storyDraft.contents?'checked':''}> Include a contents page</label><div id="storyChapterList"></div><button class="button button-outline button-small" type="button" data-action="add-chapter">＋ Add a page</button></div>
        <div class="form-card"><h2>Publishing</h2><p class="form-hint">Keep your story private or publish it on this device. This prototype does not upload or share your content.</p><div class="radio-row"><label class="radio-card"><input type="radio" name="storyVisibility" value="private" ${storyDraft.visibility==='private'?'checked':''}><span><strong>Private</strong><br>Only you can see it</span></label><label class="radio-card"><input type="radio" name="storyVisibility" value="public" ${storyDraft.visibility==='public'?'checked':''}><span><strong>Public</strong><br>Show on this device’s event page</span></label></div></div>
        <div class="form-actions"><button class="button button-outline" type="button" data-action="save-story">Save draft</button><button class="button" type="button" data-action="preview-story">Preview story →</button></div>
      </div>`;
    renderPhotoPreviews($('#storyPhotoPreview'), storyPhotos, 'story');
    renderStoryClips();renderChapters();
    wireStoryInputs();
  }

  function wireStoryInputs() {
    const fields = ['storyTitle','storySubtitle','storyIntro','storyHighlight','storyClosing'];
    fields.forEach(id => { const node = $(`#${id}`); node?.addEventListener('input', () => { storyDraft[fieldFor(id)] = node.value; }); });
    $('#storyContents')?.addEventListener('change',e=>storyDraft.contents=e.target.checked);
    $$('input[name="storyVisibility"]').forEach(node => node.addEventListener('change', () => { storyDraft.visibility = node.value; }));
  }
  const fieldFor = id => ({storyTitle:'title',storySubtitle:'subtitle',storyIntro:'intro',storyHighlight:'highlight',storyClosing:'closing'})[id];

  function saveStory(showMessage = true) {
    if (!storyDraft || videoBusy) return false;
    storyDraft.photos = [...storyPhotos];
    storyDraft.updatedAt = new Date().toISOString();
    storyDraft.status = storyDraft.status === 'published' ? 'published' : 'draft';
    const stories = read(STORAGE.stories);
    const index = stories.findIndex(item => item.id === storyDraft.id);
    if (index >= 0) stories[index] = { ...stories[index], ...storyDraft };
    else stories.unshift({ ...storyDraft });
    const oldClips = read(STORAGE.stories).find(item=>item.id===storyDraft.id)?.clips || [];
    const saved = write(STORAGE.stories, stories);
    if(saved) for(const clip of oldClips) if(!(storyDraft.clips||[]).some(c=>c.id===clip.id))clipStore('readwrite',store=>store.delete(clip.id)).catch(()=>{});
    if (saved && showMessage) toast('Story draft saved on this device.');
    return saved;
  }

  function buildPublicationPages(story) {
    const event=getEvent(story.eventId), photos=story.photos||[], clips=story.clips||[], chapters=story.chapters||[];
    const theme=story.template==='luxury'?'luxury':'art', luxury=theme==='luxury';
    const title=story.title||'Untitled story', subtitle=story.subtitle||event.title;
    const sections=[]; const date=eventDateText(event);
    const ph=(src,cls='',caption='')=>src?`<figure class="studio-photo ${cls}"><img src="${escapeHtml(src)}" alt="${escapeHtml(caption||'Story photograph')}" data-fallback="${fallbackCover(event)}">${caption?`<figcaption>${escapeHtml(caption)}</figcaption>`:''}</figure>`:'';
    const body=t=>t?`<p class="studio-body">${escapeHtml(t)}</p>`:'';
    const headline=t=>`<h2 class="studio-headline">${escapeHtml(t)}</h2>`;
    const quote=t=>t?`<blockquote class="studio-quote">${escapeHtml(t)}</blockquote>`:'';
    const coverPhoto=photos[0];
    const coverImage=coverPhoto||event.image||fallbackCover(event);
    const gallery=items=>`<div class="studio-gallery ${items.length===1?'solo':''}">${items.map((src,i)=>ph(src,'gallery-photo',`Memory ${i+1}`)).join('')}</div>`;
    const add=(name,cls,inner)=>sections.push({name,cls,inner});
    const cover=luxury?`<div class="studio-cover-media">${ph(coverImage)}<div class="studio-cover-shade"></div></div><div class="studio-cover-top"><span>VOL. 01</span><span>THE EVOKE EDITION</span></div><div class="studio-masthead">EVOKE<span>THE EDITION</span></div><div class="studio-cover-copy"><span class="studio-overline">${escapeHtml(event.category)} · ${escapeHtml(event.city)}</span>${headline(title)}<p class="studio-subtitle">${escapeHtml(subtitle)}</p><p class="studio-overline">${escapeHtml(date)}</p>${!coverPhoto?'<span class="studio-media-credit">Event cover · not a personal photograph</span>':''}</div>`:
      `<div class="studio-cover-top"><span>VOL. 01 · PERSONAL DIARY</span><span>EVOKE</span></div><div class="studio-diary-mark">My event <i>diary</i></div>${headline(title)}<p class="studio-subtitle">${escapeHtml(subtitle)}</p><div class="studio-art-cover-grid"><div><span class="studio-overline">INSIDE THIS DIARY</span><p class="studio-cover-context">${escapeHtml(event.title)}</p><p>${escapeHtml(event.city)}<br>${escapeHtml(date)}</p><span class="studio-doodle">✳</span></div>${ph(coverImage,'taped cover-polaroid',coverPhoto?'A moment to keep':'Event cover · not a personal photograph')}</div><div class="studio-note">Capture the feeling.<br>Create the story.</div>`;
    add('Cover','studio-cover-page',cover);
    const introPhoto=photos[1]||photos[0];
    add('The beginning','studio-opening',`${luxury&&introPhoto?ph(introPhoto,'wide-photo'):''}<div class="studio-overline">01 · THE BEGINNING</div>${headline('The beginning')}${!luxury&&introPhoto?ph(introPhoto,'taped wide-photo'):''}<div class="studio-opening-copy">${body(story.intro)}<div class="studio-side-note"><span>${escapeHtml(event.venue)}</span><br>${escapeHtml(date)}</div></div>`);
    const highlightPhoto=photos[2]||photos[1]||photos[0];
    const sectionLayout=(layout,t,txt,pic,items=[])=>{
      const h=headline(t), frame=ph(pic,luxury?'':'taped');
      if(layout==='quote')return `${h}${quote(txt)}${frame}`;
      if(layout==='collage')return `${h}${items.length?gallery(items):frame}${body(txt)}`;
      if(layout==='hero'&&pic)return `<div class="studio-hero-image">${ph(pic)}<div class="studio-cover-shade"></div></div><div class="studio-hero-copy">${h}${body(txt)}</div>`;
      return `<div class="studio-split ${!pic?'no-media':''}">${frame}<div>${h}${body(txt)}</div></div>`;
    };
    add('The highlight',`studio-feature ${story.layout==='hero'&&highlightPhoto?'studio-hero':''}`,sectionLayout(story.layout||'image-text','Moments worth keeping',story.highlight,highlightPhoto,photos.slice(0,4)));
    chapters.forEach((c,i)=>{const pic=photos[c.photo], name=c.title||`Extra page ${i+1}`;add(name,`studio-feature ${c.layout==='hero'&&pic?'studio-hero':''}`,sectionLayout(c.layout,name,c.text,pic,c.photo>=0?photos.slice(c.photo,c.photo+4):[]));});
    // Include all uploaded photos, not just the first four used by the old template.
    if(photos.length>3)for(let i=3;i<photos.length;i+=4)add('The photo diary','studio-gallery-page',`${headline(i===3?'The photo diary':'More memories')}${gallery(photos.slice(i,i+4))}`);
    clips.forEach((c,i)=>add(`In motion ${i+1}`,'studio-motion',`<span class="studio-overline">MOTION · ${String(i+1).padStart(2,'0')} · ${Math.round(c.duration)} SEC</span>${headline('In motion')}<div class="studio-video-wrap"><video controls playsinline preload="metadata" data-clip-id="${escapeHtml(c.id)}" poster="${escapeHtml(c.poster||'')}"></video><p class="studio-video-status" role="status">Press play to relive the moment.</p><div class="studio-video-print"><img src="${escapeHtml(c.poster||'')}" alt="Still frame from short video"><p>Video moment · ${Math.round(c.duration)} seconds · still image in print</p></div></div>${body(c.caption)}`));
    add('The last page','studio-ending',`<div class="studio-end-mark">${luxury?'◇':'✳'}</div><span class="studio-overline">THE LAST PAGE</span>${headline('Until next time.')}${quote(story.closing)}<div class="studio-ending-sign">${escapeHtml(story.author||'You')} <span>· EVOKE</span></div>`);
    if(story.contents){const contents=sections.slice(1).map((sec,i)=>`<div><span>${String(i+3).padStart(2,'0')}</span><span>${escapeHtml(sec.name)}</span></div>`).join('');sections.splice(1,0,{name:'Contents',cls:'studio-contents-page',inner:`<span class="studio-overline">IN THIS ISSUE</span>${headline('Contents')}<div class="studio-toc">${contents}</div><div class="studio-from-editor"><span class="studio-overline">FROM THE AUTHOR</span><p>${escapeHtml(subtitle)}</p><p>${escapeHtml(story.author||'You')} · ${escapeHtml(event.city)}</p></div>`});}
    return sections.map((sec,i)=>`<article id="story-page-${i+1}" class="publication-page studio-page ${theme} ${sec.cls}"><div class="studio-page-inner">${sec.inner}</div><footer class="studio-footer"><span>EVOKE · ${escapeHtml(title)}</span><span>${String(i+1).padStart(2,'0')}</span></footer></article>`);
  }

  function renderPreview() {
    clearVideoPreviews();
    const pages = buildPublicationPages(storyDraft);
    $('#view-preview').innerHTML = `<div class="preview-toolbar print-hide"><div class="studio-toolbar-left"><button class="button button-outline button-small" data-nav="story">← Edit</button><button class="button button-outline button-small" data-nav="library">My stories</button></div><div><span class="muted small">${pages.length} pages · ${storyDraft.template === 'luxury' ? 'Luxury Editorial' : 'Art Diary'}</span></div><button class="button button-small" data-action="export-pdf">Export PDF</button></div><div class="studio-page-nav print-hide" aria-label="Jump to page">${pages.map((_,i)=>`<button type="button" data-page-jump="${i+1}" aria-label="Go to page ${i+1}">${String(i+1).padStart(2,'0')}</button>`).join('')}</div><div class="preview-book">${pages.join('')}</div><div class="form-actions print-hide"><button class="button button-outline" data-action="save-story">Save draft</button><button class="button" data-action="publish-story">${storyDraft.visibility === 'public' ? 'Publish locally' : 'Save privately'}</button></div><p class="muted small print-hide" style="text-align:center">Digital stories play your videos. PDF export includes a still frame for each video, not playback. Choose “Save as PDF” in the print dialog.</p>`;
    showView('preview');hydrateStoryVideos();
  }

  function renderLibrary() {
    const stories = read(STORAGE.stories);
    const reviews = read(STORAGE.reviews);
    $('#view-library').innerHTML = `<div class="screen-header"><div><p class="eyebrow">YOUR PERSONAL COLLECTION</p><h1>My Stories</h1><p>Drafts, memories and finished publications.</p></div></div>
      <div class="section-heading"><div><h2>Stories</h2><p class="muted small">${stories.length} saved on this device</p></div><button class="button button-small" data-action="create-story">＋ New story</button></div>
      ${stories.length ? `<div class="library-grid">${stories.map(story=>`<article class="library-card" data-edit-story="${story.id}" tabindex="0" role="button"><div class="story-cover ${story.template==='luxury'?'luxury-cover':'art-cover'}" style="background-image:linear-gradient(0deg,rgba(0,0,0,.25),transparent),url('${story.photos?.[0]||''}')"><span>${story.template==='luxury'?'THE EVOKE EDITION':'A PERSONAL DIARY'}</span><strong>${escapeHtml(story.title||'Untitled story')}</strong></div><h3>${escapeHtml(story.title||'Untitled story')}</h3><p>${story.status==='published'?'Published':'Draft'} · ${story.template==='luxury'?'Luxury':'Art Diary'}</p></article>`).join('')}</div>` : `<div class="empty-state"><div class="empty-icon">✳</div><h3>Your first story is waiting.</h3><p>Choose an event, add your photographs and create a publication that feels like you.</p><button class="button" data-action="create-story">Create your first story</button></div>`}
      <section class="content-section"><div class="section-heading"><div><h2>Your reviews</h2><p class="muted small">${reviews.length} saved reviews</p></div></div>${reviews.length ? `<div class="review-list">${reviews.map(review=>reviewCard(review)).join('')}</div>` : `<div class="review-empty"><p>Your event reviews will appear here.</p></div>`}</section>`;
  }

  function renderProfile() {
    const stories = read(STORAGE.stories); const reviews = read(STORAGE.reviews);
    $('#view-profile').innerHTML = `<div class="screen-header"><div><p class="eyebrow">YOUR EVOKE SPACE</p><h1>Profile</h1><p>Your account and creative activity.</p></div></div><div class="profile-panel"><div class="profile-avatar">M</div><h2>EVOKE Explorer</h2><p class="muted small">Local prototype profile · Not connected to an account</p><div class="profile-stats"><div class="profile-stat"><strong>${reviews.length}</strong><span>Reviews</span></div><div class="profile-stat"><strong>${stories.length}</strong><span>Stories</span></div><div class="profile-stat"><strong>${stories.filter(s=>s.status==='published').length}</strong><span>Published</span></div></div><button class="button button-outline button-full" data-action="edit-profile">Profile settings (demo)</button></div><div class="form-card" style="margin-top:18px"><h2>About this prototype</h2><p class="form-hint">EVOKE is currently a local-first PWA prototype. Your reviews, stories and compressed photographs are stored in this browser. Short video files use local IndexedDB storage. They are not uploaded or shared with other users.</p><button class="button button-outline button-small" data-action="clear-demo">Clear local prototype data</button></div>`;
  }

  function openCreateMenu() {
    $('#modalRoot').innerHTML = `<div class="modal-backdrop" data-close-modal><div class="modal" role="dialog" aria-modal="true" aria-labelledby="createMenuTitle"><button class="modal-close" data-close-modal aria-label="Close">×</button><p class="eyebrow">MAKE SOMETHING</p><h2 id="createMenuTitle">What would you like to create?</h2><p>Choose a quick review or a personal visual story.</p><div class="modal-actions"><button class="button button-full" data-action="choose-create-review">✎ &nbsp; Write a review</button><button class="button button-outline button-full" data-action="choose-create-story">▤ &nbsp; Create a story</button></div></div></div>`;
  }

  function openEventPicker() {
    $('#modalRoot').innerHTML = `<div class="modal-backdrop" data-close-modal><div class="modal" role="dialog" aria-modal="true"><button class="modal-close" data-close-modal>×</button><p class="eyebrow">SELECT AN EVENT</p><h2>Where did it happen?</h2><div class="modal-actions">${visibleEvents().map(event=>`<button class="button button-outline button-full" data-pick-event="${event.id}">${escapeHtml(event.title)} <span class="muted">· ${escapeHtml(event.category)}</span></button>`).join('')}</div></div></div>`;
  }

  function openSuggestEvent() {
    $('#modalRoot').innerHTML = `<div class="modal-backdrop" data-close-modal><div class="modal" role="dialog" aria-modal="true" aria-labelledby="addEventTitle"><button class="modal-close" data-close-modal aria-label="Close">×</button><h2 id="addEventTitle">Add an event</h2><p>Save a missing event to this device and start reviewing or creating stories.</p><form id="manualEventForm"><div class="field"><label for="suggestName">Event name *</label><input id="suggestName" required maxlength="150"></div><div class="field"><label for="suggestCity">City *</label><input id="suggestCity" required maxlength="100" value="Winnipeg, Manitoba"></div><div class="field"><label for="eventDate">Start date *</label><input id="eventDate" type="date" required></div><div class="field"><label for="eventEnd">End date (optional)</label><input id="eventEnd" type="date"></div><div class="field"><label for="eventVenue">Venue</label><input id="eventVenue" maxlength="150"></div><div class="field"><label for="eventCategory">Category</label><select id="eventCategory">${['Music','Comedy','Art','Film','Festival','Community','Other'].map(x=>`<option>${x}</option>`).join('')}</select></div><div class="field"><label for="eventDescription">Description</label><textarea id="eventDescription" maxlength="2000"></textarea></div><div class="field"><label for="eventUrl">Official website (optional)</label><input id="eventUrl" type="url" placeholder="https://"></div><div class="modal-actions"><button type="submit" class="button button-full">Add event</button></div></form></div></div>`;
    $('#suggestName').focus();
  }
  function addManualEvent(form) {
    if (!form.reportValidity()) return;
    const name = $('#suggestName').value.trim(), city = $('#suggestCity').value.trim(), start = $('#eventDate').value, end = $('#eventEnd').value;
    if (!name || !city || (end && end < start)) { toast('Enter a name, city and valid date range.'); return; }
    let url = $('#eventUrl').value.trim();
    if (url && !/^https?:\/\//i.test(url)) { toast('Use an HTTP or HTTPS website address.'); return; }
    const format = d => new Date(d+'T12:00:00').toLocaleDateString('en-CA',{year:'numeric',month:'long',day:'numeric'});
    const date = format(start) + (end && end !== start ? ' – '+format(end) : '');
    if(events.some(e=>e.title.toLowerCase()===name.toLowerCase() && e.city.toLowerCase()===city.toLowerCase() && e.date===date)) { toast('This event already exists.'); return; }
    const category = $('#eventCategory').value;
    const entry = {id:'manual-'+Date.now()+'-'+Math.random().toString(36).slice(2,8),title:name,shortTitle:name,city,date,startDate:start,endDate:end||start,venue:$('#eventVenue').value.trim() || 'Venue not provided',category,tags:[category],description:$('#eventDescription').value.trim() || 'No description provided.',image:fallbackCover({title:name,category}),manual:true,sourceUrl:url};
    if(!write(manualKey,[...manualEvents(),entry])) return;
    events.push(entry); closeModal(); activeCategory='All'; dateFilter='all'; if($('#dateFilter'))$('#dateFilter').value='all'; searchQuery=''; $('#eventSearch').value=''; $$('.filter-chip').forEach(n=>n.classList.toggle('selected',n.dataset.category==='All')); renderDiscover(); openEvent(entry.id); toast('Event added on this device.');
  }
  document.addEventListener('submit', e=>{if(e.target.id==='manualEventForm'){e.preventDefault();addManualEvent(e.target);}});

  function closeModal() { $('#modalRoot').innerHTML = ''; }

  async function onReviewSubmit(form) {
    const text = $('#reviewText').value.trim();
    if (text.length < 10) { toast('Please add a little more about your experience.'); $('#reviewText').focus(); return; }
    const review = {
      id: `review-${Date.now()}`, eventId: selectedEventId, author: 'You', title: $('#reviewTitle').value.trim(),
      rating: selectedRating, moods: [...selectedMoods], text,
      visibility: $('input[name="reviewVisibility"]:checked').value, photos: [...reviewPhotos], status: 'published', createdAt: new Date().toISOString()
    };
    const reviews = read(STORAGE.reviews); reviews.unshift(review);
    if (!write(STORAGE.reviews, reviews)) return;
    toast(review.visibility === 'public' ? 'Your review is published on this device.' : 'Your private review was saved.');
    renderEvent(); showView('event');
  }

  async function handleFileInput(input, target, current, maxCount, removeTarget) {
    const remaining = maxCount - current.length;
    if (remaining <= 0) { toast(`You can add up to ${maxCount} photos.`); input.value = ''; return current; }
    const files = [...input.files].slice(0, remaining);
    if (!files.length) return current;
    toast('Preparing your photos…');
    for (const file of files) {
      try { current.push(await compressImage(file)); }
      catch (error) { toast(error.message); }
    }
    renderPhotoPreviews(target, current, removeTarget);
    input.value = '';
    toast(`${current.length} photo${current.length===1?'':'s'} ready.`);
    return current;
  }

  function startReview(id) { selectedEventId = id || selectedEventId; renderReviewForm(); }

  function navigate(name) {
    if(videoBusy){toast('Video is still being prepared.');return;}
    if (name === 'event') { renderEvent(); showView('event'); }
    else if (name === 'library') { renderLibrary(); showView('library'); }
    else if (name === 'profile') { renderProfile(); showView('profile'); }
    else if (name === 'story') { renderStoryCreator(); showView('story'); }
    else if (name === 'discover') { renderDiscover(); showView('discover'); }
  }

  document.addEventListener('click', async event => {
    const nav = event.target.closest('[data-nav]');
    if (nav) { navigate(nav.dataset.nav); return; }
    const eventTarget = event.target.closest('[data-event]');
    if (eventTarget) { openEvent(eventTarget.dataset.event); return; }
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action) {
      switch (action) {
        case 'create-menu': openCreateMenu(); break;
        case 'write-review': startReview(event.target.closest('[data-event-id]')?.dataset.eventId || selectedEventId); break;
        case 'create-story': startStory(event.target.closest('[data-event-id]')?.dataset.eventId || selectedEventId); break;
        case 'choose-create-review': closeModal(); openEventPicker(); $('#modalRoot').dataset.next = 'review'; break;
        case 'choose-create-story': closeModal(); storyDraft=null;storyPhotos=[];openEventPicker(); $('#modalRoot').dataset.next = 'story'; break;
        case 'select-story-event': openEventPicker(); $('#modalRoot').dataset.next = 'story'; break;
        case 'suggest-event': openSuggestEvent(); break;
        case 'save-event-suggestion': {
          const name = $('#suggestName')?.value.trim(); const city = $('#suggestCity')?.value.trim();
          if (!name) { toast('Please enter an event name.'); break; }
          const suggestions = read('evoke.eventSuggestions.v1'); suggestions.unshift({ name, city, createdAt: new Date().toISOString() });
          write('evoke.eventSuggestions.v1', suggestions); closeModal(); toast('Suggestion saved locally for this prototype.'); break;
        }
        case 'save-review-draft': {
          const draft = { id: `review-${Date.now()}`, eventId: selectedEventId, author: 'You', title: $('#reviewTitle')?.value.trim() || '', rating: selectedRating, moods: [...selectedMoods], text: $('#reviewText')?.value.trim() || '', visibility: 'private', photos: [...reviewPhotos], status: 'draft', createdAt: new Date().toISOString() };
          const reviews = read(STORAGE.reviews); reviews.unshift(draft);
          if (write(STORAGE.reviews, reviews)) { toast('Review draft saved on this device.'); renderLibrary(); showView('library'); }
          break;
        }
        case 'add-chapter': if(storyDraft.chapters.length>=8){toast('You can add up to eight extra pages.');break;} storyDraft.chapters.push({title:'',text:'',layout:'split',photo:storyPhotos.length?0:-1});renderChapters();break;
        case 'save-story': if(videoBusy){toast('Video is still being prepared.');break;} saveStory(); break;
        case 'preview-story': {
          if(videoBusy){toast('Video is still being prepared.');break;}
          storyDraft.title = $('#storyTitle')?.value.trim() ?? storyDraft.title;
          storyDraft.subtitle = $('#storySubtitle')?.value.trim() ?? storyDraft.subtitle;
          storyDraft.intro = $('#storyIntro')?.value.trim() ?? storyDraft.intro;
          storyDraft.highlight = $('#storyHighlight')?.value.trim() ?? storyDraft.highlight;
          storyDraft.closing = $('#storyClosing')?.value.trim() ?? storyDraft.closing;
          storyDraft.photos = [...storyPhotos];
          if (!storyDraft.title) { toast('Give your story a title first.'); $('#storyTitle').focus(); break; }
          if(saveStory(false))renderPreview(); break;
        }
        case 'export-pdf': window.print(); break;
        case 'publish-story': {
          storyDraft.status = storyDraft.visibility === 'public' ? 'published' : 'draft';
          if (!saveStory(false)) break;
          toast(storyDraft.visibility === 'public' ? 'Story published locally in this prototype.' : 'Story saved privately on this device.');
          renderLibrary(); showView('library'); break;
        }
        case 'edit-profile': toast('Account profiles will be connected when the backend is added.'); break;
        case 'clear-demo': {
          if (confirm('Delete all reviews, stories and suggestions saved by this prototype on this device?')) {
            if(videoBusy){toast('Wait for video preparation to finish.');break;}
            try{await clipStore('readwrite',store=>store.clear());}catch(e){console.warn('Video storage clear failed',e);toast('Could not clear video storage. Try again.');break;}
            Object.values(STORAGE).forEach(key => localStorage.removeItem(key));
            storyDraft=null;storyPhotos=[];clearVideoPreviews();
            localStorage.removeItem('evoke.eventSuggestions.v1'); localStorage.removeItem(manualKey); events.splice(0, events.length, ...baseEvents); selectedEventId=events[0].id;
            renderProfile(); toast('Local prototype data cleared.');
          }
          break;
        }
      }
      return;
    }
    const jump=event.target.closest('[data-page-jump]');if(jump){$('#story-page-'+jump.dataset.pageJump)?.scrollIntoView({behavior:'smooth',block:'start'});return;}
    const clipRemove=event.target.closest('[data-remove-clip]');if(clipRemove&&storyDraft){const clip=storyDraft.clips.splice(Number(clipRemove.dataset.removeClip),1)[0];if(clip&&!read(STORAGE.stories).some(s=>(s.clips||[]).some(c=>c.id===clip.id)))clipStore('readwrite',store=>store.delete(clip.id)).catch(()=>{});renderStoryClips();return;}
    const chapterRemove=event.target.closest('[data-chapter-remove]');if(chapterRemove&&storyDraft){storyDraft.chapters.splice(Number(chapterRemove.dataset.chapterRemove),1);renderChapters();return;}
    const chapterMove=event.target.closest('[data-chapter-move]');if(chapterMove&&storyDraft){const a=Number(chapterMove.dataset.chapterMove),b=a+Number(chapterMove.dataset.direction);if(b>=0&&b<storyDraft.chapters.length){[storyDraft.chapters[a],storyDraft.chapters[b]]=[storyDraft.chapters[b],storyDraft.chapters[a]];renderChapters();}return;}
    const template = event.target.closest('[data-template]');
    if (template && storyDraft) {
      storyDraft.template = template.dataset.template;
      $$('.template-choice').forEach(node => node.classList.toggle('selected', node === template));
      return;
    }
    const layout = event.target.closest('[data-layout]');
    if (layout && storyDraft) {
      storyDraft.layout = layout.dataset.layout;
      $$('.layout-option').forEach(node => node.classList.toggle('selected', node === layout));
      return;
    }
    const rating = event.target.closest('[data-rating]');
    if (rating) {
      selectedRating = Number(rating.dataset.rating);
      $$('.rating-star').forEach(node => node.classList.toggle('active', Number(node.dataset.rating) <= selectedRating));
      $('#ratingLabel').textContent = `${selectedRating} out of 5`;
      return;
    }
    const mood = event.target.closest('[data-mood]');
    if (mood) {
      const value = mood.dataset.mood;
      if (selectedMoods.includes(value)) selectedMoods = selectedMoods.filter(item => item !== value);
      else if (selectedMoods.length < 5) selectedMoods.push(value);
      else { toast('Choose up to 5 feeling tags.'); return; }
      $$('.tag-chip').forEach(node => node.classList.toggle('selected', selectedMoods.includes(node.dataset.mood)));
      return;
    }
    const remove = event.target.closest('[data-remove-photo]');
    if (remove) {
      const index = Number(remove.dataset.removePhoto);
      if (remove.dataset.removeTarget === 'review') { reviewPhotos.splice(index,1); renderPhotoPreviews($('#reviewPhotoPreview'), reviewPhotos, 'review'); }
      else { storyPhotos.splice(index,1);storyDraft.chapters.forEach(c=>{if(c.photo===index)c.photo=-1;else if(c.photo>index)c.photo--;});renderPhotoPreviews($('#storyPhotoPreview'), storyPhotos, 'story');renderChapters(); }
      return;
    }
    const picked = event.target.closest('[data-pick-event]');
    if (picked) {
      const destination = $('#modalRoot').dataset.next || 'story';
      const id = picked.dataset.pickEvent; closeModal(); selectedEventId = id;
      if (destination === 'review') startReview(id); else if (storyDraft) { storyDraft.eventId = id; renderStoryCreator(); showView('story'); } else startStory(id);
      return;
    }
    const editStory = event.target.closest('[data-edit-story]');
    if (editStory) {
      const story = read(STORAGE.stories).find(item => item.id === editStory.dataset.editStory);
      if (story) startStory(story.eventId, story);
      return;
    }
    const openStory = event.target.closest('[data-story]');
    if (openStory) {
      const story = read(STORAGE.stories).find(item => item.id === openStory.dataset.story);
      if (story) { storyDraft = {...story,clips:(story.clips||[]).map(c=>({...c})),chapters:(story.chapters||[]).map(c=>({...c}))}; storyPhotos=[...(story.photos||[])]; renderPreview(); }
      else toast('This is an example story cover. Create your own story to try the editor.');
      return;
    }
    if (event.target.matches('[data-close-modal]')) closeModal();
  });

  document.addEventListener('keydown', event => {
    if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('[data-event], [data-story], [data-edit-story]')) {
      event.preventDefault(); event.target.click();
    }
    if (event.key === 'Escape') closeModal();
  });

  document.addEventListener('input', event => {
    const t=event.target;
    if(storyDraft && t.dataset.clipCaption!==undefined){const c=storyDraft.clips[Number(t.dataset.clipCaption)];if(c)c.caption=t.value;}
    if(storyDraft && t.dataset.chapterField!==undefined){const c=storyDraft.chapters[Number(t.dataset.chapter)];if(c)c[t.dataset.chapterField]=t.dataset.chapterField==='photo'?Number(t.value):t.value;}
    if (event.target.id === 'eventSearch') {
      searchQuery = event.target.value;
      $('#clearSearch').hidden = !searchQuery;
      renderDiscover();
      const input = $('#eventSearch'); input.focus(); input.setSelectionRange(searchQuery.length, searchQuery.length);
    }
  });

  document.addEventListener('click', event => {
    if (event.target.id === 'clearSearch') { searchQuery = ''; $('#eventSearch').value = ''; $('#clearSearch').hidden = true; renderDiscover(); }
    const category = event.target.closest('[data-category]');
    if (category) {
      activeCategory = category.dataset.category;
      $$('.filter-chip').forEach(node => node.classList.toggle('selected', node === category));
      renderDiscover();
    }
  });

  document.addEventListener('change', async event => {
    if (event.target.id === 'reviewPhotoInput') reviewPhotos = await handleFileInput(event.target, $('#reviewPhotoPreview'), reviewPhotos, 5, 'review');
    if (event.target.id === 'storyPhotoInput') {storyPhotos = await handleFileInput(event.target, $('#storyPhotoPreview'), storyPhotos, 8, 'story');renderChapters();}
    if (event.target.id === 'storyVideoInput') await addStoryVideo(event.target);
    const t=event.target;if(storyDraft&&t.dataset.chapterField!==undefined){const c=storyDraft.chapters[Number(t.dataset.chapter)];if(c)c[t.dataset.chapterField]=t.dataset.chapterField==='photo'?Number(t.value):t.value;}
  });

  document.addEventListener('submit', event => {
    if (event.target.id === 'reviewForm') { event.preventDefault(); onReviewSubmit(event.target); }
  });

  $('#installButton').addEventListener('click', async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      if (choice.outcome === 'accepted') toast('EVOKE installation started.');
      deferredInstallPrompt = null;
      $('#installButton').hidden = true;
    } else {
      openInstallHelp();
    }
  });

  function openInstallHelp() {
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const text = isIOS
      ? 'In Safari, tap the Share button, scroll down and choose “Add to Home Screen”. Then tap Add.'
      : 'Open your browser menu and choose “Install app” or “Add to Home screen”. The option appears when EVOKE is served from a secure website.';
    $('#modalRoot').innerHTML = `<div class="modal-backdrop" data-close-modal><div class="modal" role="dialog" aria-modal="true"><button class="modal-close" data-close-modal>×</button><p class="eyebrow">INSTALL EVOKE</p><h2>Add EVOKE to your home screen</h2><p>${escapeHtml(text)}</p><div class="modal-actions"><button class="button button-full" data-close-modal>Got it</button></div></div></div>`;
  }

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault(); deferredInstallPrompt = event;
    $('#installButton').title = 'Install EVOKE';
  });
  window.addEventListener('appinstalled', () => toast('EVOKE has been installed.'));
  window.addEventListener('online', () => { $('#offlineBanner').hidden = true; toast('You are back online.'); });
  window.addEventListener('offline', () => { $('#offlineBanner').hidden = false; });

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./service-worker.js').catch(error => console.warn('Service worker registration failed:', error)));
  }

  // Initial data, event list, and view. Add V5.1 controls without replacing index.html.
  const comedyChip=document.createElement('button');comedyChip.className='filter-chip';comedyChip.dataset.category='Comedy';comedyChip.textContent='Comedy';
  $('#categoryFilters').insertBefore(comedyChip,$('#categoryFilters [data-category="Film"]'));
  const browseTools=document.createElement('div');browseTools.className='browse-tools';
  browseTools.innerHTML=`<label>Dates<select id="dateFilter"><option value="upcoming">Upcoming</option><option value="all">All dates</option><option value="past">Past events</option></select></label><label>Sort<select id="artworkSort"><option value="date">By date</option><option value="artwork">Artwork first</option></select></label>`;
  $('#syncStatus').after(browseTools);
  $('#dateFilter').addEventListener('change',e=>{dateFilter=e.target.value;renderDiscover();});
  $('#artworkSort').addEventListener('change',e=>{artworkFirst=e.target.value==='artwork';renderDiscover();});
  renderDiscover();
  $('#refreshEvents').addEventListener('click', refreshEvents);
  refreshEvents();
  setInterval(refreshEvents, 15*60*1000);
})();
