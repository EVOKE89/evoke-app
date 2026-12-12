/* EVOKE V8.1 - optional AI writing and intelligent local Story Studio with independent online editions. */
(() => {
  'use strict';

  let cloudUid=''; // Empty means the original V6.x guest storage.
  const scopedKey=(scope,key)=>scope?'evoke.account.v7.'+scope+'.'+key:key;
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
  function manualEvents() { try { const data = JSON.parse(localStorage.getItem(scopedKey(cloudUid,manualKey)) || '[]'); return Array.isArray(data) ? data : []; } catch { return []; } }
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
  // Reviewed organizer listings are an independent live feed, never written into events.json.
  const organizerUUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  function normalizeOrganizer(row){
    const api=window.EvokeOrganizers;
    if(!api||!row||!organizerUUID.test(row.id)||!organizerUUID.test(row.organizer_id)||!/^\d{4}-\d{2}-\d{2}$/.test(row.starts)||!/^\d{4}-\d{2}-\d{2}$/.test(row.ends)||typeof row.title!=='string'||!row.title.trim())return null;
    const sourceUrl=api.safeUrl(row.source_url);if(!sourceUrl)return null;
    const e={id:'organizer-'+row.id,organizerId:row.organizer_id,organizerEventId:row.id,title:row.title.slice(0,150),category:['Music','Comedy','Art','Film','Festival','Community','Other'].includes(row.category)?row.category:'Other',date:row.starts,startDate:row.starts,endDate:row.ends,startTime:/^\d{2}:\d{2}$/.test(row.start_time||'')?row.start_time:'',city:String(row.city||'').slice(0,80)+', Manitoba',venue:String(row.venue||'').slice(0,150),description:String(row.description||'').slice(0,2000),source:'Organizer submission · reviewed by EVOKE',sourceUrl,ticketUrl:api.safeUrl(row.ticket_url),tags:[String(row.organizer_name||'').slice(0,100),'Organizer'],imported:true,brief:!!row.brief};
    const poster=api.safeImage(row.poster);e.image=poster||fallbackCover(e);e.artwork=poster?[{url:poster,source:String(row.organizer_name||'Organizer').slice(0,100),sourceUrl,kind:'organizer-supplied poster'}]:[];return e;
  }
  let orgRefreshing=false;
  async function refreshOrganizerEvents(){
    if(orgRefreshing||!window.EvokeOrganizers)return;orgRefreshing=true;
    const status=document.getElementById('organizerSyncStatus');let next=[],error=false;
    try{next=(await window.EvokeOrganizers.discover()).map(normalizeOrganizer).filter(Boolean);
      if(currentView==='event'&&selectedEventId.startsWith('organizer-')&&!next.some(e=>e.id===selectedEventId)){
        const detail=normalizeOrganizer(await window.EvokeOrganizers.eventById(selectedEventId.slice(10)));if(detail)next.push(detail);
      }
    }catch{error=true;}
    finally{
      for(let i=events.length-1;i>=0;i--)if(events[i].organizerId)events.splice(i,1);
      events.push(...next);orgRefreshing=false;
      if(status)status.textContent=error?'Organizer feed unavailable. Existing imported events remain available.':`${next.length} reviewed organizer listing${next.length===1?'':'s'} loaded · up to 40 upcoming. Browse Organizers for all listings.`;
      renderDiscover();
      if(currentView==='event'&&selectedEventId.startsWith('organizer-')){if(!canonicalEvent(selectedEventId)){showView('discover');toast('Organizer listing is no longer available.');}else renderEvent();}
    }
  }
  let syncing=false;
  async function refreshEvents(){
    if(syncing)return; syncing=true;void refreshOrganizerEvents();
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
  let exportBusy = false;
  let preparedMagazine = null;
  let previewGeneration = 0;
  const videoUrls = new Set();
  const VIDEO_DB = 'evoke.storyMedia.v1';
  const VIDEO_LIMIT = 25 * 1024 * 1024;
  const MAX_CLIPS = 3;
  const chapterLayouts = [['split','Editorial split'],['hero','Full-page photograph'],['collage','Photo collage'],['quote','Quote / reflection'],['text','Text / essay'],['caption','Photo + caption']];
  const collections = {
    art:{name:'Art Diary',subtitle:'Paper · handwriting · taped photographs',mast:'PERSONAL DIARY',cover:'My Art Diary',base:'art'},
    luxury:{name:'Luxury Editorial',subtitle:'Full bleed · ink · champagne gold',mast:'THE EVOKE EDITION',cover:'The Edition',base:'luxury'},
    travel:{name:'Travel Journal',subtitle:'Postcards · passport stamps · coastal blue',mast:'FIELD NOTES',cover:'Somewhere new.',base:'art'},
    sound:{name:'Sound & Culture',subtitle:'Bold type · electric colour · gig photography',mast:'SOUND & CULTURE',cover:'After dark.',base:'luxury'},
    taste:{name:'Taste & Experience',subtitle:'Warm ivory · olive · elegant details',mast:'TASTE & EXPERIENCE',cover:'At the table.',base:'art'},
    professional:{name:'Professional Edition',subtitle:'Architectural grid · navy · clean typography',mast:'PROFESSIONAL EDITION',cover:'Ideas in focus.',base:'art'}
  };
  const collectionId = value => Object.hasOwn(collections,value) ? value : 'art';
  const collection = value => collections[collectionId(value)];
  const pageId = () => 'page-'+(globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2));
  let selectedDesignPage='cover';
  function normalizeDesign(story){
    story.template=collectionId(story.template);
    story.chapters ||= [];story.chapters.forEach(c=>{if(!c.uid)c.uid=pageId();});
    story.pageOrder=Array.isArray(story.pageOrder)?story.pageOrder:[];
    story.pageDesign=story.pageDesign&&typeof story.pageDesign==='object'&&!Array.isArray(story.pageDesign)?story.pageDesign:{};
    story.coverPhoto=Number.isInteger(story.coverPhoto)?story.coverPhoto:0;
  }
  const newMediaId = () => 'clip-' + (globalThis.crypto?.randomUUID?.() || Date.now()+'-'+Math.random().toString(36).slice(2));
  function openVideoDb() {
    return new Promise((resolve,reject) => {
      if (!window.indexedDB) { reject(new Error('Video storage is unavailable in this browser.')); return; }
      const req=indexedDB.open(VIDEO_DB,1);
      req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('clips'))req.result.createObjectStore('clips');};
      req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(new Error('Close other EVOKE tabs and try again.'));
    });
  }
  async function clipStoreAt(scope,mode, action) {
    const db=await openVideoDb();
    try { return await new Promise((resolve,reject)=>{
      const tx=db.transaction('clips',mode); const raw=tx.objectStore('clips'), key=id=>scope?'account:'+scope+':'+id:id; const request=action({get:id=>raw.get(key(id)),put:(blob,id)=>raw.put(blob,key(id)),delete:id=>raw.delete(key(id))});
      tx.oncomplete=()=>resolve(request.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('Video storage operation cancelled.'));
    }); } finally {db.close();}
  }
  const clipStore=(mode,action)=>clipStoreAt(cloudUid,mode,action);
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
    const draft=storyDraft, mediaScope=cloudUid;
    if(draft.clips.length>=MAX_CLIPS){toast('Add up to three short videos.');return;}
    if(file.size>VIDEO_LIMIT){toast('Video must be 25 MB or smaller.');return;}
    if(!/^video\/(mp4|webm|quicktime|x-m4v)$/i.test(file.type||'') && !/\.(mp4|webm|mov|m4v)$/i.test(file.name)){toast('Choose an MP4, WebM or compatible MOV video.');return;}
    videoBusy=true;input.disabled=true;toast('Checking video and saving to device…');
    try {
      const meta=await inspectClip(file), id=newMediaId();
      if(storyDraft!==draft)return;
      await clipStoreAt(mediaScope,'readwrite',store=>store.put(file,id));
      if(storyDraft!==draft||cloudUid!==mediaScope){await clipStoreAt(mediaScope,'readwrite',store=>store.delete(id));return;}
      draft.clips.push({id,name:file.name,caption:'',...meta});
      renderStoryClips();renderPageDesigner();renderComposeCounts();toast('Video ready. Save draft to keep it in your story.');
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
    el.innerHTML=storyDraft.chapters.map((chapter,i)=>`<div class="studio-chapter"><div class="studio-chapter-head"><strong>Extra page ${i+1}</strong><div><button type="button" class="studio-icon" data-chapter-move="${i}" data-direction="-1" ${i===0?'disabled':''} aria-label="Move page earlier">↑</button><button type="button" class="studio-icon" data-chapter-move="${i}" data-direction="1" ${i===storyDraft.chapters.length-1?'disabled':''} aria-label="Move page later">↓</button><button type="button" class="studio-icon" data-chapter-remove="${i}" aria-label="Remove page">×</button><button type="button" class="studio-icon" data-chapter-copy="${i}" aria-label="Duplicate page" title="Duplicate page">＋</button></div></div><div class="field"><label>Headline<input data-chapter-field="title" data-chapter="${i}" maxlength="70" value="${escapeHtml(chapter.title||'')}" placeholder="A small detail, a big feeling"></label></div><div class="field"><label>Text<textarea data-chapter-field="text" data-chapter="${i}" maxlength="700" placeholder="Write your memory…">${escapeHtml(chapter.text||'')}</textarea></label></div><div class="studio-chapter-options"><label>Layout<select data-chapter-field="layout" data-chapter="${i}">${chapterLayouts.map(([k,label])=>`<option value="${k}" ${chapter.layout===k?'selected':''}>${label}</option>`).join('')}</select></label><label>Photo<select data-chapter-field="photo" data-chapter="${i}"><option value="-1" ${chapter.photo===-1?'selected':''}>No photo</option>${storyPhotos.map((_,j)=>`<option value="${j}" ${chapter.photo===j?'selected':''}>Photo ${j+1}</option>`).join('')}</select></label></div></div>`).join('');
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
  const eventSnapshot = e => Object.fromEntries(['id','title','category','city','venue','date','startDate','endDate','startTime','endTime','image','source','sourceUrl'].filter(k=>typeof e[k]==='string').map(k=>[k,e[k]]));
  const storyEvent = s => s.eventSnapshot?.title ? s.eventSnapshot : (canonicalEvent(s.eventId) || {id:s.eventId,title:'Original event',category:'Memory',city:'',venue:'',date:'',image:'assets/covers/music.svg'});
  function savedPlans(){const v=read(STORAGE.saved);return Array.isArray(v)?v.map(x=>typeof x==='string'?{id:x}:x).filter(x=>x&&typeof x.id==='string'):[];}
  function planMatches(p,id){return p.id===id || (canonicalEvent(p.id)&&canonicalEvent(p.id)?.id===canonicalEvent(id)?.id);}
  function isSaved(id){return savedPlans().some(p=>planMatches(p,id));}
  function togglePlan(id){const e=canonicalEvent(id), plans=savedPlans();if(!e)return;const exists=isSaved(id);const next=exists?plans.filter(p=>!planMatches(p,id)):[{id:e.id,event:eventSnapshot(e),savedAt:new Date().toISOString()},...plans];if(write(STORAGE.saved,next)){toast(exists?'Event removed from your plans.':'Event saved to your plans.');if(currentView==='event')renderEvent();else if(currentView==='library')renderLibrary();}}
  const visibleEvents = () => events.filter(e=>!e.duplicateOf || !events.some(other=>other.id===e.duplicateOf));
  const readAt=(scope,key)=>{try{const a=JSON.parse(localStorage.getItem(scopedKey(scope,key))||'[]');return Array.isArray(a)?a:[];}catch{return [];}};
  const read = key=>readAt(cloudUid,key);
  const write = (key, value) => {
    try { localStorage.setItem(scopedKey(cloudUid,key), JSON.stringify(value)); return true; }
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
        <div class="event-info"><div class="event-card-kicker"><span>${escapeHtml(event.category)}</span>${event.cancelled?'<span class="event-state">Cancelled</span>':event.soldOut?'<span class="event-state">Sold out</span>':''}</div><h3 title="${escapeHtml(event.title)}">${escapeHtml(event.title)}</h3><p class="event-card-date">${escapeHtml(eventDateText(event))}</p><p class="event-card-venue" title="${escapeHtml(event.venue)}">${escapeHtml(event.venue)}</p><p class="event-card-city">${escapeHtml(event.city)}</p><div class="event-card-bottom"><span data-artwork-credit>${escapeHtml(hasArtwork(event)?artworkCredit(event):event.organizerId?'Reviewed organizer listing':event.manual?'Added locally':'Illustrative cover')}</span><span class="event-open-label">View event ↗</span></div></div>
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
        <div class="story-cover ${collection(story.template).base==='luxury'?'luxury-cover':'art-cover'} collection-${collectionId(story.template)}" style="background-image:linear-gradient(0deg,rgba(0,0,0,.18),transparent),url('${story.cover || (story.coverPhoto!==-1 && story.photos && story.photos[story.coverPhoto||0]) || ''}')"><span>${escapeHtml(collection(story.template).mast)}</span></div>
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
      ${event.organizerId?`<section class="org-event-source"><p class="eyebrow">DIRECT FROM THE ORGANIZER</p><p>Reviewed listing${event.brief?' · creator opportunity available':''}. Confirm details and tickets with the organizer.</p><a class="button button-outline button-small" href="${escapeHtml(organizerHref({event:event.organizerEventId}))}">Organizer event & collaboration ↗</a></section>`:''}
      ${hasArtwork(event)&&!event.organizerId?`<section class="evoke-artwork-gallery"><div class="section-heading"><div><p class="eyebrow">FROM THE EVENT SOURCE</p><h2>Event artwork</h2></div></div><div class="evoke-artwork-grid">${event.artwork.map(a=>`<figure><a href="${escapeHtml(a.url)}" target="_blank" rel="noopener noreferrer"><img src="${escapeHtml(a.url)}" data-artwork-gallery-image referrerpolicy="no-referrer" alt="${escapeHtml(a.kind+' for '+event.title)}" loading="lazy"></a><figcaption><a href="${escapeHtml(a.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(a.source)}</a> · <a href="${escapeHtml(a.url)}" target="_blank" rel="noopener noreferrer">View full size ↗</a></figcaption></figure>`).join('')}</div></section>`:''}
      <section class="journey-event"><p class="eyebrow">MAKE IT YOUR MEMORY</p><h2>Experience it. Tell your story.</h2><p>Save an event for later, or turn the moments you experienced into a living magazine.</p><div class="action-row"><button class="button" data-action="remember-event" data-event-id="${escapeHtml(event.id)}">Create my magazine →</button><button class="button button-outline" data-action="toggle-plan" data-event-id="${escapeHtml(event.id)}" aria-pressed="${isSaved(event.id)}">${isSaved(event.id)?'✓ Saved to my plans':'＋ Save event'}</button><button class="button button-outline" data-action="write-review" data-event-id="${escapeHtml(event.id)}">Write a review</button></div></section>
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
    const cover = story.coverPhoto===-1?'':story.photos?.[story.coverPhoto||0]||'';
    return `<article class="story-list-card" data-story="${story.id}" tabindex="0" role="button"><div class="story-cover ${collection(story.template).base==='luxury'?'luxury-cover':'art-cover'} collection-${collectionId(story.template)}" style="background-image:linear-gradient(0deg,rgba(0,0,0,.25),transparent),url('${cover}')"><span>${escapeHtml(collection(story.template).mast)}</span><strong>${escapeHtml(story.title)}</strong></div><h3>${escapeHtml(story.title)}</h3><p>By ${escapeHtml(story.author || 'EVOKE member')} · ${escapeHtml(collection(story.template).name)}</p></article>`;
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

  // V8.0: an entirely local editorial proposal. No upload, save or publication is implicit.
  let composePending=null,composeUndo=null,composeRun=0,photoBusy=false;
  const composeApi=()=>window.EvokeCompose;
  function composeSnapshot(){return {...storyDraft,photos:[...storyPhotos]};}
  function composeSignature(){return storyDraft?JSON.stringify(composeSnapshot()):'';}
  function clearCompose(){invalidateAI();aiUndo=null;composePending=null;composeUndo=null;composeRun++;}
  function renderComposeCounts(){const el=$('#composeMediaCount');if(el&&storyDraft)el.textContent=`${storyPhotos.length}/8 photographs · ${(storyDraft.clips||[]).length}/3 short videos`;}
  function scrollToComposerMedia(id){const input=$('#'+id);if(!input)return;input.closest('.form-card')?.scrollIntoView({behavior:'smooth',block:'center'});input.focus({preventScroll:true});}
  function composerCard(){return `<section class="form-card compose-card" id="smartComposer"><div class="compose-hero"><div><p class="eyebrow">V8.1 · INTELLIGENT STORY STUDIO</p><h2>Memories in. <em>Magazine out.</em></h2><p>Add your photographs and short clips, then share a few thoughts. EVOKE will suggest a collection, cover, page layouts and a story sequence for you to review.</p></div><div class="compose-emblem" aria-hidden="true"><i></i><b>e.</b><span>THE EDITION</span></div></div><p class="compose-count" id="composeMediaCount">${storyPhotos.length}/8 photographs · ${(storyDraft.clips||[]).length}/3 short videos</p><div class="compose-actions"><button type="button" class="button button-outline button-small" data-action="compose-add-photos">＋ Photos</button><button type="button" class="button button-outline button-small" data-action="compose-add-video">▶ Video</button><button type="button" class="button" data-action="compose-open">Compose automatically →</button><button type="button" class="button button-outline" data-action="ai-open">✦ AI writing assistant</button>${aiUndo?.id===storyDraft.id&&aiUndo.scope===cloudUid?'<button type="button" class="button button-outline button-small" data-action="ai-undo">Undo AI writing</button>':''}${composeUndo?.id===storyDraft.id&&composeUndo.scope===cloudUid?'<button type="button" class="button button-outline button-small" data-action="compose-undo">Undo composition</button>':''}</div><p class="form-hint compose-privacy">Automatic composition stays on this device. Optional AI writing is separate and never publishes automatically.</p></section>`;}
  // V8.1: separate opt-in writing proposal. V8.0 layout composition stays local.
  let aiReview=null,aiRun=0,aiController=null,aiUndo=null;
  const aiApi=()=>window.EvokeAI;
  const aiLabels={title:'Title',subtitle:'Subtitle',intro:'Introduction',highlight:'Highlight',closing:'Closing reflection'};
  function invalidateAI(){aiRun++;aiReview=null;aiController?.abort();aiController=null;}
  function aiInput(){return aiApi().input($('#aiContext')?.checked?storyEvent(storyDraft):{},$('#aiNotes')?.value,$('#aiTone')?.value,$('#aiLanguage')?.value);}
  function aiSignature(){return JSON.stringify([aiInput(),!!$('#aiConsent')?.checked]);}
  function aiStatus(message){const s=$('#aiStatus');if(s)s.textContent=message;}
  function openAI(){
    if(!storyDraft||currentView!=='story'||photoBusy||videoBusy)return;
    if(!aiApi()){toast('Refresh EVOKE to load the writing assistant.');return;}
    invalidateAI();composeRun++;composePending=null;
    const integrated=!!window.EVOKE_AI_CONFIG?.enabled&&!!cloudUser&&!!cloudClient;
    const ev=storyEvent(storyDraft);
    $('#modalRoot').innerHTML=`<div class="modal-backdrop" data-close-modal><div class="modal compose-modal ai-modal" role="dialog" aria-modal="true" aria-labelledby="aiTitle"><button class="modal-close" data-close-modal aria-label="Close">×</button><p class="eyebrow">V8.1 · THE WRITING DESK</p><h2 id="aiTitle">Your memories, in your words.</h2><p>Get optional AI writing suggestions. Nothing is applied, saved or published automatically.</p><div class="field"><label for="aiNotes">Your own notes *</label><textarea id="aiNotes" rows="5" maxlength="2400" placeholder="Describe what really happened, what you noticed and what you want to remember."></textarea></div><div class="compose-option-grid"><div class="field"><label for="aiTone">Writing voice</label><select id="aiTone"><option value="personal">Personal</option><option value="editorial">Editorial</option><option value="cinematic">Cinematic</option><option value="journalistic">Journalistic</option></select></div><div class="field"><label for="aiLanguage">Language (optional)</label><input id="aiLanguage" maxlength="40" placeholder="Same as notes"></div></div><label class="ai-check"><input type="checkbox" id="aiContext" checked> Include experience title, category, date, city and venue</label><p class="form-hint">${escapeHtml([ev.title,ev.category,ev.date,ev.city,ev.venue].filter(Boolean).join(' · '))}</p><div class="ai-method"><h3>Generate in EVOKE · Groq free-tier pilot</h3><p class="form-hint">${integrated?'Only your notes and selected experience context are sent to Groq through EVOKE’s secure server. No photos, videos or account email are sent. Free-tier limits apply; no paid fallback. Provider data policies apply.':'Sign in and activate the free Groq pilot to generate here. Copy and paste and the free local composer remain available.'}</p>${integrated?`<label class="ai-check"><input type="checkbox" id="aiConsent"> I agree to send the selected text to Groq for this request. I have permission to share it.</label><button class="button" type="button" data-action="ai-generate">Generate writing with Groq</button>`:''}</div><div class="ai-method"><h3>Copy &amp; paste · no EVOKE API charges</h3><p class="form-hint">Prepare a prompt, copy it into your preferred AI chat, then paste the JSON reply below. Only share information you are comfortable sending to that provider.</p><button class="button button-outline" type="button" data-action="ai-prepare">Prepare prompt</button><textarea id="aiPrompt" rows="4" readonly hidden aria-label="Prepared AI prompt"></textarea><button class="button button-outline button-small" type="button" data-action="ai-copy" id="aiCopy" hidden>Copy prompt</button><div class="field"><label for="aiReply">Paste the AI JSON response</label><textarea id="aiReply" rows="3" maxlength="16000" placeholder="Paste the complete response"></textarea></div><button class="button button-outline" type="button" data-action="ai-import">Review imported suggestions</button></div><p id="aiStatus" class="form-hint" role="status" aria-live="polite"></p><div id="aiResult" hidden></div></div></div>`;
    $('#aiNotes')?.focus();
  }
  function aiPrepare(){try{const p=$('#aiPrompt');p.value=aiApi().prompt(aiInput());p.hidden=false;$('#aiCopy').hidden=false;aiStatus('Review the prompt before sharing it.');}catch(e){aiStatus(e.message);}}
  async function aiCopy(){const p=$('#aiPrompt');try{if(!p.value||p.value!==aiApi().prompt(aiInput()))throw Error('Your notes changed. Prepare the prompt again.');await navigator.clipboard.writeText(p.value);aiStatus('Prompt copied. Paste it into your AI chat.');}catch(e){p.focus();p.select();aiStatus('Select and copy the prompt manually, or prepare it again if notes changed.');}}
  function showAI(result,run,signature,draft,scope,inputSig){const el=$('#aiResult');if(!el||currentView!=='story'||run!==aiRun||draft!==storyDraft||scope!==cloudUid||signature!==composeSignature()||inputSig!==aiSignature())return;
    aiReview={result,run,signature,draft,scope,inputSig};el.hidden=false;el.innerHTML=`<section class="compose-proposal"><p class="eyebrow">REVIEW BEFORE APPLYING</p><h3>Choose what belongs in your story.</h3><p class="form-hint">Check only the suggestions you want to replace. Verify every detail; AI can make mistakes. Unselected writing and all media, layouts and event links remain unchanged.</p>${Object.entries(aiLabels).filter(([k])=>result[k]).map(([k,label])=>`<div class="ai-suggestion"><label class="ai-check"><input type="checkbox" data-ai-field="${k}"> ${label}</label>${draft[k]?`<p class="ai-old"><strong>Current:</strong> ${escapeHtml(draft[k])}</p>`:''}<p>${escapeHtml(result[k])}</p></div>`).join('')}${result.photoObservation?`<div class="ai-suggestion"><strong>Photo observation (reference only)</strong><p>${escapeHtml(result.photoObservation)}</p></div>`:''}<button type="button" class="button" data-action="ai-apply">Apply selected writing</button></section>`;aiStatus('Suggestions ready. Your original draft is unchanged.');}
  function aiImport(){try{invalidateAI();$('#aiResult').hidden=true;const sig=aiSignature();showAI(aiApi().parse($('#aiReply').value),aiRun,composeSignature(),storyDraft,cloudUid,sig);}catch(e){aiStatus('Could not import: '+(e.message||'invalid JSON'));}}
  async function aiGenerate(){const button=$('[data-action=ai-generate]');if(!button||button.disabled||!$('#aiConsent')?.checked){aiStatus('Confirm consent before sending your information.');return;}let run;try{const data=aiInput(),inputSig=aiSignature(),signature=composeSignature(),draft=storyDraft,scope=cloudUid;invalidateAI();run=aiRun;$('#aiResult').hidden=true;button.disabled=true;aiController=new AbortController();const controller=aiController,signal=controller.signal;const timer=setTimeout(()=>controller.abort(),60000);try{if(run!==aiRun||scope!==cloudUid||signature!==composeSignature()||inputSig!==aiSignature())throw Error('Your draft or choices changed. Start again.');aiStatus('Requesting Groq writing suggestions…');const result=await aiApi().request(window.EVOKE_AI_CONFIG,cloudClient,scope,data,signal);showAI(result,run,signature,draft,scope,inputSig);if(run===aiRun&&!aiReview)aiStatus('Your choices changed. Generate again.');}finally{clearTimeout(timer);}}catch(e){if(run===undefined||run===aiRun)aiStatus(e.name==='AbortError'?'Request canceled or timed out. Your draft is unchanged.':e.message||'AI unavailable.');}finally{if(button.isConnected)button.disabled=false;}}
  function aiApply(){const p=aiReview;try{if(!p||p.run!==aiRun||p.scope!==cloudUid||p.draft!==storyDraft||p.signature!==composeSignature()||p.inputSig!==aiSignature()||photoBusy||videoBusy||currentView!=='story')throw Error('Your draft or choices changed. Review suggestions again.');const keys=$$('[data-ai-field]:checked').map(el=>el.dataset.aiField);if(!keys.length)throw Error('Choose at least one writing suggestion.');const before=JSON.parse(p.signature);storyDraft=aiApi().apply(storyDraft,p.result,keys);aiUndo={scope:cloudUid,id:storyDraft.id,before,after:composeSignature()};closeModal();renderStoryCreator();toast('Selected writing applied to your unsaved draft.');}catch(e){aiStatus(e.message);}}
  function undoAI(){const u=aiUndo;if(!u||u.scope!==cloudUid||u.id!==storyDraft?.id||u.after!==composeSignature()){toast('The draft has changed. Keep your newer edits.');return;}storyDraft=u.before;storyPhotos=[...storyDraft.photos];aiUndo=null;renderStoryCreator();toast('Previous writing restored.');}

  function composeOptions(){return {notes:$('#composeNotes')?.value||'',style:$('#composeStyle')?.value||'auto',density:$('#composeDensity')?.value||'balanced'};}
  function openComposer(){
    if(!storyDraft||currentView!=='story')return;
    if(videoBusy||photoBusy){toast('Finish preparing your media first.');return;}
    if(!composeApi()){toast('The composer is not loaded. Refresh EVOKE; the manual editor still works.');return;}
    composePending=null;composeRun++;
    const event=storyEvent(storyDraft),rec=composeApi().recommend(event);
    $('#modalRoot').innerHTML=`<div class="modal-backdrop" data-close-modal><div class="modal compose-modal" role="dialog" aria-modal="true" aria-labelledby="composeTitle"><button class="modal-close" data-close-modal aria-label="Close">×</button><p class="eyebrow">EVOKE · YOUR CREATIVE DIRECTOR</p><h2 id="composeTitle">Tell us a little about the experience.</h2><p class="compose-context">${escapeHtml(event.title)} · ${storyPhotos.length} photos · ${storyDraft.clips.length} videos</p><div class="field"><label for="composeNotes">Personal notes (optional)</label><textarea id="composeNotes" maxlength="2400" rows="6" placeholder="What brought you here?&#10;What stood out?&#10;What will you remember?&#10;Write one thought per line, in your own words."></textarea><small class="form-hint">Up to 2,400 characters. Notes fill empty story fields or become extra pages; existing text is preserved. No facts or quotations are invented.</small></div><div class="compose-option-grid"><div class="field"><label for="composeStyle">Visual collection</label><select id="composeStyle"><option value="auto">Automatic · ${escapeHtml(collection(rec.id).name)} suggested</option>${Object.entries(collections).map(([id,c])=>`<option value="${id}">${escapeHtml(c.name)}</option>`).join('')}</select></div><div class="field"><label for="composeDensity">Editorial pace</label><select id="composeDensity"><option value="compact">Essential · no extra photo features</option><option value="balanced" selected>Balanced · up to one extra photo feature</option><option value="feature">Feature issue · up to three extra photo features</option></select></div></div><p class="form-hint">Composition may change collection, main layout and cover selection. Existing page text, custom headlines, styles and page ordering are retained. The next step is a preview, not a save.</p><div class="compose-actions"><button class="button" type="button" data-action="compose-generate">Compose a draft →</button><button class="button button-outline" type="button" data-close-modal>Cancel</button></div><p id="composeStatus" class="form-hint" role="status" aria-live="polite"></p><div id="composeResult" hidden></div></div></div>`;
    $('#composeNotes')?.focus();
  }
  async function generateComposition(){
    const root=$('#composeResult'),status=$('#composeStatus'),button=$('[data-action=compose-generate]');
    if(!root||!status||!button||!storyDraft||videoBusy||photoBusy||!composeApi())return;
    const draft=storyDraft,scope=cloudUid,signature=composeSignature(),opts=composeOptions(),optionSignature=JSON.stringify(opts),run=++composeRun;
    composePending=null;root.hidden=true;root.innerHTML='';button.disabled=true;status.textContent='Reviewing your photographs and assembling an editorial sequence…';
    try{
      const snap=JSON.parse(signature),metrics=await Promise.all(snap.photos.map(src=>composeApi().inspectPhoto(src)));
      if(run!==composeRun||scope!==cloudUid||draft!==storyDraft||!root.isConnected)return;
      if(signature!==composeSignature()||optionSignature!==JSON.stringify(composeOptions()))throw Error('Your draft or choices changed. Compose again to review the latest version.');
      const proposal=composeApi().plan(snap,storyEvent(snap),opts,metrics);
      const pages=buildPublicationPages(proposal.draft,true,true),cover=buildPublicationPages(proposal.draft,true)[0].replace('id="story-page-1"','');
      composePending={proposal,signature,optionSignature,draft,scope,run};
      const previewNotes=[['Introduction',proposal.draft.intro],['Highlight',proposal.draft.highlight],...proposal.draft.chapters.filter(c=>c.text).map(c=>[c.title,c.text]),['Closing',proposal.draft.closing]].filter(([,v])=>v);
      root.innerHTML=`<section class="compose-proposal"><p class="eyebrow">YOUR PROPOSED EDITION</p><h3>${escapeHtml(proposal.styleName)} · ${pages.length} pages</h3><div class="compose-result-grid"><div class="v62-page-preview compose-cover-preview" aria-label="Proposed magazine cover">${cover}</div><div class="compose-outline"><p>${escapeHtml(proposal.reason)}.</p><p><strong>${proposal.cover<0?'Event illustration':`Photo ${proposal.cover+1} selected for the cover`}</strong><br><span class="form-hint">${escapeHtml(proposal.coverReason)}</span></p><ol>${pages.map(p=>`<li>${escapeHtml(p.name)}</li>`).join('')}</ol></div></div><p class="compose-count">${proposal.notesUsed} note segment${proposal.notesUsed===1?'':'s'} placed · ${proposal.newPages} extra page${proposal.newPages===1?'':'s'} added · ${proposal.photos} photo${proposal.photos===1?'':'s'} and ${proposal.videos} video${proposal.videos===1?'':'s'} retained</p>${previewNotes.length?`<details class="compose-notes-review"><summary>Review the proposed writing</summary>${previewNotes.map(([k,v])=>`<p><strong>${escapeHtml(k)}</strong><br>${escapeHtml(v)}</p>`).join('')}</details>`:''}<p class="form-hint">Nothing has been saved yet. Apply the proposal, then edit any page or save privately using the existing Story Studio.</p><div class="compose-actions"><button class="button" type="button" data-action="compose-apply">Apply to my draft</button><button class="button button-outline" type="button" data-close-modal>Keep current draft</button></div></section>`;
      root.hidden=false;status.textContent='Your proposed magazine is ready to review.';root.scrollIntoView({behavior:'smooth',block:'start'});
    }catch(e){if(root.isConnected&&run===composeRun)status.textContent=e?.message||'Composition could not be completed. Your draft is unchanged.';}
    finally{if(button.isConnected&&run===composeRun)button.disabled=false;}
  }
  function applyComposition(){
    const p=composePending;if(!p||p.run!==composeRun||p.scope!==cloudUid||p.draft!==storyDraft||photoBusy||videoBusy||p.signature!==composeSignature()||p.optionSignature!==JSON.stringify(composeOptions())){const s=$('#composeStatus');if(s)s.textContent='Your draft or choices changed. Compose again before applying.';return;}
    const before=JSON.parse(p.signature),after=p.proposal.draft;
    storyDraft=after;storyPhotos=[...after.photos];normalizeDesign(storyDraft);selectedDesignPage='cover';
    composeUndo={id:storyDraft.id,scope:cloudUid,before,after:composeSignature()};closeModal();renderStoryCreator();$('#smartComposer')?.scrollIntoView({behavior:'smooth',block:'start'});toast('Composition applied. Edit or save your private draft when ready.');
  }
  function undoComposition(){
    const u=composeUndo;if(!u||u.scope!==cloudUid||u.id!==storyDraft?.id||u.after!==composeSignature()){toast('Your draft has changed since composition. Use the page editor to keep your newer edits.');return;}
    storyDraft=u.before;storyPhotos=[...storyDraft.photos];composeUndo=null;selectedDesignPage='cover';renderStoryCreator();$('#smartComposer')?.scrollIntoView({behavior:'smooth',block:'start'});toast('The previous draft design has been restored.');
  }
  function openPersonalStory(){
    $('#modalRoot').innerHTML=`<div class="modal-backdrop" data-close-modal><div class="modal" role="dialog" aria-modal="true" aria-labelledby="personalStoryTitle"><button class="modal-close" data-close-modal aria-label="Close">×</button><p class="eyebrow">EVOKE · BEYOND EVENTS</p><h2 id="personalStoryTitle">Your own experience.</h2><p>Create a private magazine from a trip, meal, family memory or other experience that is not listed in Discover.</p><form id="personalStoryForm"><div class="field"><label for="personalTitle">Experience name *</label><input id="personalTitle" maxlength="70" required placeholder="A weekend away"></div><div class="field"><label for="personalCategory">Type of experience</label><select id="personalCategory">${['Personal','Travel','Music','Art','Gala','Food','Conference','Community','Other'].map(v=>`<option>${v}</option>`).join('')}</select></div><div class="field"><label for="personalCity">Location (optional)</label><input id="personalCity" maxlength="100"></div><div class="field"><label for="personalDate">Date (optional)</label><input id="personalDate" type="date"></div><button class="button button-full" type="submit">Start my magazine →</button></form></div></div>`;
    $('#personalTitle')?.focus();
  }
  function startPersonalStory(){
    const name=$('#personalTitle')?.value.trim();if(!name){toast('Enter the experience name.');return;}
    const id='personal-'+(globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2));
    const event={id,title:name,category:$('#personalCategory')?.value||'Personal',city:$('#personalCity')?.value.trim()||'',venue:'',date:$('#personalDate')?.value||'Date not specified',image:'assets/covers/community.svg',source:'Personal experience'};
    closeModal();startStory(id,null,event);
  }

  function startStory(eventId = selectedEventId, existing = null, personalEvent = null) {
    clearCompose();
    selectedEventId = eventId;
    storyPhotos = existing?.photos ? [...existing.photos] : [];
    storyDraft = existing ? { ...existing, photos: [...(existing.photos || [])] } : {
      id: `story-${globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2)}`, eventId, title: '', subtitle: '', intro: '', highlight: '', closing: '',
      template: 'art', layout: 'image-text', visibility: 'private', photos: [], author: 'You', status: 'draft'
    };
    storyDraft.clips = (existing?.clips || []).map(c=>({...c}));
    storyDraft.chapters = (existing?.chapters || []).map(c=>({...c}));
    storyDraft.contents = existing?.contents ?? true;
    selectedDesignPage="cover";normalizeDesign(storyDraft);
    storyDraft.eventSnapshot = personalEvent || existing?.eventSnapshot || eventSnapshot(storyEvent(storyDraft));
    if(personalEvent)storyDraft.title=personalEvent.title;
    renderStoryCreator();
    showView('story');
  }

  function renderPageDesigner(){
    const root=$('#pageDesigner');if(!root||!storyDraft)return;
    storyDraft.photos=[...storyPhotos];normalizeDesign(storyDraft);
    const pages=buildPublicationPages(storyDraft,false,true), index=pages.findIndex(p=>p.key===selectedDesignPage);
    if(index<0)selectedDesignPage='cover';
    const active=pages.find(p=>p.key===selectedDesignPage), pos=pages.indexOf(active), interior=pages.filter(p=>!['cover','contents','ending'].includes(p.key)), j=interior.indexOf(active), d=storyDraft.pageDesign[active.key]||{};
    const opts=(entries,val)=>entries.map(([v,l])=>`<option value="${escapeHtml(v)}" ${String(v)===String(val)?'selected':''}>${escapeHtml(l)}</option>`).join('');
    const customHeadline=!['cover','contents'].includes(active.key)&&!storyDraft.chapters.some(c=>c.uid===active.key);
    const coverOptions=[[-1,'Event cover / EVOKE illustration'],...storyPhotos.map((_,i)=>[i,`Photo ${i+1}`])];
    root.innerHTML=`<div class="v62-designer-grid"><div class="v62-page-controls"><div class="field"><label for="designPageSelect">Page (${pages.length} total)</label><select id="designPageSelect">${opts(pages.map((p,i)=>[p.key,`${String(i+1).padStart(2,'0')} · ${p.name}`]),active.key)}</select></div><div class="v62-order-actions"><button class="button button-outline button-small" type="button" data-page-move="-1" ${j<=0?'disabled':''}>↑ Earlier</button><button class="button button-outline button-small" type="button" data-page-move="1" ${j<0||j===interior.length-1?'disabled':''}>↓ Later</button></div>${active.key==='cover'?`<div class="field"><label for="designCoverPhoto">Cover photograph</label><select id="designCoverPhoto">${opts(coverOptions,storyPhotos.length?storyDraft.coverPhoto:-1)}</select></div>`:''}${customHeadline?`<div class="field"><label for="designHeadline">Custom headline</label><input id="designHeadline" maxlength="90" value="${escapeHtml(d.headline||'')}" placeholder="Use default headline"></div>`:''}${!['cover','contents'].includes(active.key)&&!active.cls.includes('studio-hero')?`<div class="field"><label for="designTone">Page tone</label><select id="designTone">${opts([['default','Collection default'],['paper','Light paper'],['ink','Dark ink']],d.tone||'default')}</select></div>`:''}${active.key!=='contents'?`<div class="field"><label for="designFit">Photo framing</label><select id="designFit">${opts([['default','Default crop'],['contain','Fit entire photo'],['top','Crop towards top'],['bottom','Crop towards bottom']],d.fit||'default')}</select></div>`:''}<button type="button" class="text-button" data-action="reset-page-design">Reset page styling</button><p class="form-hint">Preview uses video stills. Use Preview story to play clips or export.</p></div><div class="v62-page-preview" aria-label="Selected page preview">${buildPublicationPages(storyDraft)[pos].replace('id="story-page-'+(pos+1)+'"','').replace(/<video[^>]*><\/video>/g,'')}</div></div>`;
  }
  // Text-field blur should not replace a page-design input about to receive focus.
  function updatePageDesignerPreview(){
    const root=$('#pageDesigner');if(!root||!storyDraft)return;
    storyDraft.photos=[...storyPhotos];const pages=buildPublicationPages(storyDraft,false,true),pos=pages.findIndex(p=>p.key===selectedDesignPage),preview=$('.v62-page-preview',root),select=$('#designPageSelect',root);
    if(pos<0||!preview||!select)return;
    preview.innerHTML=buildPublicationPages(storyDraft)[pos].replace('id="story-page-'+(pos+1)+'"','').replace(/<video[^>]*><\/video>/g,'');
    for(const opt of select.options){const i=pages.findIndex(p=>p.key===opt.value);if(i>=0)opt.textContent=String(i+1).padStart(2,'0')+' · '+pages[i].name;}
  }
  function renderStoryCreator() {
    storyDraft.clips ||= [];storyDraft.chapters ||= [];storyDraft.contents ??= true;normalizeDesign(storyDraft);
    const event = storyEvent(storyDraft);
    $('#view-story').innerHTML = `
      <div class="screen-header"><button class="back-button" data-nav="library">←</button><div><h1>Story Studio</h1><p>Make a living magazine from your experience.</p></div></div>
      <div class="form-shell">
        <div class="step-caption"><span>YOUR STORY</span><span>Magazine editor · Saved on this device</span></div><div class="stepper"><span class="step-dot active"></span><span class="step-dot active"></span><span class="step-dot active"></span><span class="step-dot"></span></div>
        ${composerCard()}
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
          <div class="template-choices v62-collections">${Object.entries(collections).map(([id,c])=>`<button type="button" class="template-choice ${storyDraft.template===id?'selected':''}" data-template="${id}" aria-pressed="${storyDraft.template===id}"><div class="template-swatch collection-${id}"><span class="swatch-kicker">EVOKE · ${escapeHtml(c.mast)}</span><strong class="v62-mini-title">${escapeHtml(c.cover)}</strong><i class="v62-mini-photo"></i><span class="swatch-kicker">VOL. 01 · YOUR STORY</span></div><strong>${escapeHtml(c.name)}</strong><small>${escapeHtml(c.subtitle)}</small></button>`).join('')}</div>
          <div class="field"><label>Page layout</label><div class="layout-options">${[['image-text','Editorial split'],['collage','Photo collage'],['quote','Quote page'],['hero','Full-page photo'],['text','Text / essay'],['caption','Photo + caption']].map(([id,label])=>`<button type="button" class="layout-option ${storyDraft.layout===id?'selected':''}" data-layout="${id}"><div class="layout-mini"><span></span><span class="${id==='collage'?'half':'big'}"></span>${id!=='quote'?'<span></span>':''}</div><strong>${label}</strong></button>`).join('')}</div></div>
        </div>
        <div class="form-card"><p class="eyebrow">06 · EXTRA PAGES</p><h2>Build your own issue</h2><p class="form-hint">Your cover, opening, highlight and closing are included automatically. Add up to 8 extra pages, with your own headlines, text and photos.</p><label class="studio-contents"><input id="storyContents" type="checkbox" ${storyDraft.contents?'checked':''}> Include a contents page</label><div id="storyChapterList"></div><button class="button button-outline button-small" type="button" data-action="add-chapter">＋ Add a page</button></div>
        <div class="form-card v62-designer"><p class="eyebrow">07 · PAGE DESIGNER</p><h2>Compose your magazine</h2><p class="form-hint">Reorder the inside pages, choose the cover photo, change page headlines and adjust the photo framing. The cover, contents and closing stay in place.</p><div id="pageDesigner"></div></div>
        <div class="form-card"><p class="eyebrow">08 · PUBLISH & SHARE</p><h2>Every story deserves an audience.</h2><p class="form-hint">Your draft stays private. Preview your magazine to export a portable copy or publish an independent online edition. Nothing goes online automatically.</p></div>
        <div class="form-actions"><button class="button button-outline" type="button" data-action="save-story">Save draft</button>${cloudUser?'<button class="button button-outline" type="button" data-action="cloud-save-current">Save to cloud</button>':''}<button class="button" type="button" data-action="preview-story">Preview story →</button></div>
      </div>`;
    renderPhotoPreviews($('#storyPhotoPreview'), storyPhotos, 'story');
    renderStoryClips();renderChapters();renderPageDesigner();
    wireStoryInputs();
  }

  function wireStoryInputs() {
    const fields = ['storyTitle','storySubtitle','storyIntro','storyHighlight','storyClosing'];
    fields.forEach(id => { const node = $(`#${id}`); node?.addEventListener('input', () => { storyDraft[fieldFor(id)] = node.value; }); });
    $('#storyContents')?.addEventListener('change',e=>{storyDraft.contents=e.target.checked;renderPageDesigner();});
    ['storyTitle','storySubtitle','storyIntro','storyHighlight','storyClosing'].forEach(id=>$('#'+id)?.addEventListener('change',updatePageDesignerPreview));
    $$('input[name="storyVisibility"]').forEach(node => node.addEventListener('change', () => { storyDraft.visibility = node.value; }));
  }
  const fieldFor = id => ({storyTitle:'title',storySubtitle:'subtitle',storyIntro:'intro',storyHighlight:'highlight',storyClosing:'closing'})[id];

  function saveStory(showMessage = true) {
    if (!storyDraft || videoBusy || photoBusy) return false;
    storyDraft.photos = [...storyPhotos];
    storyDraft.updatedAt = new Date().toISOString();
    storyDraft.status = 'draft';storyDraft.visibility = 'private';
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

  function buildPublicationPages(story, portable = false, describe = false) {
    normalizeDesign(story);
    const event=storyEvent(story), photos=story.photos||[], clips=story.clips||[], chapters=story.chapters||[];
    const cid=collectionId(story.template), design=collection(cid), theme=design.base, luxury=theme==='luxury';
    const title=story.title||'Untitled story', subtitle=story.subtitle||event.title;
    const sections=[]; const date=eventDateText(event);
    const ph=(src,cls='',caption='')=>src?`<figure class="studio-photo ${cls}"><img src="${escapeHtml(src)}" alt="${escapeHtml(caption||'Story photograph')}" data-fallback="${fallbackCover(event)}">${caption?`<figcaption>${escapeHtml(caption)}</figcaption>`:''}</figure>`:'';
    const body=t=>t?`<p class="studio-body">${escapeHtml(t)}</p>`:'';
    const headline=t=>`<h2 class="studio-headline">${escapeHtml(t)}</h2>`;
    const quote=t=>t?`<blockquote class="studio-quote">${escapeHtml(t)}</blockquote>`:'';
    const coverPhoto=story.coverPhoto===-1?null:photos[story.coverPhoto]||photos[0];
    const coverImage=coverPhoto||(portable?portableCover():event.image||fallbackCover(event));
    const gallery=items=>`<div class="studio-gallery ${items.length===1?'solo':''}">${items.map((src,i)=>ph(src,'gallery-photo',`Memory ${i+1}`)).join('')}</div>`;
    const add=(key,name,cls,inner)=>sections.push({key,name,cls,inner});
    const settings=key=>story.pageDesign[key]||{};
    const heading=(key,defaultTitle)=>String(settings(key).headline||defaultTitle).slice(0,90);
    const newCover=()=>`<div class="studio-cover-top"><span>VOL. 01 · ${escapeHtml(design.mast)}</span><span>EVOKE</span></div><div class="collection-masthead">${escapeHtml(design.name)}</div><div class="collection-cover-main">${ph(coverImage,'collection-cover-photo',coverPhoto?'':(portable?'EVOKE illustration · not a personal photograph':'Event cover · not a personal photograph'))}<div class="collection-cover-copy"><span class="studio-overline">${escapeHtml(event.city)} · ${escapeHtml(date)}</span>${headline(title)}<p class="studio-subtitle">${escapeHtml(subtitle)}</p></div></div><div class="collection-cover-end"><span>${escapeHtml(event.category||'Experience')} / 01</span><span>CAPTURE THE FEELING.</span></div>`;
    const cover=luxury?`<div class="studio-cover-media">${ph(coverImage)}<div class="studio-cover-shade"></div></div><div class="studio-cover-top"><span>VOL. 01</span><span>THE EVOKE EDITION</span></div><div class="studio-masthead">EVOKE<span>THE EDITION</span></div><div class="studio-cover-copy"><span class="studio-overline">${escapeHtml(event.category)} · ${escapeHtml(event.city)}</span>${headline(title)}<p class="studio-subtitle">${escapeHtml(subtitle)}</p><p class="studio-overline">${escapeHtml(date)}</p>${!coverPhoto?`<span class="studio-media-credit">${portable?'EVOKE illustration':'Event cover'} · not a personal photograph</span>`:''}</div>`:
      `<div class="studio-cover-top"><span>VOL. 01 · PERSONAL DIARY</span><span>EVOKE</span></div><div class="studio-diary-mark">My event <i>diary</i></div>${headline(title)}<p class="studio-subtitle">${escapeHtml(subtitle)}</p><div class="studio-art-cover-grid"><div><span class="studio-overline">INSIDE THIS DIARY</span><p class="studio-cover-context">${escapeHtml(event.title)}</p><p>${escapeHtml(event.city)}<br>${escapeHtml(date)}</p><span class="studio-doodle">✳</span></div>${ph(coverImage,'taped cover-polaroid',coverPhoto?'A moment to keep':(portable?'EVOKE illustration · not a personal photograph':'Event cover · not a personal photograph'))}</div><div class="studio-note">Capture the feeling.<br>Create the story.</div>`;
    add('cover','Cover','studio-cover-page', ['art','luxury'].includes(cid)?cover:newCover());
    const introPhoto=photos[1]||photos[0];
    add('opening',heading('opening','The beginning'),'studio-opening',`${luxury&&introPhoto?ph(introPhoto,'wide-photo'):''}<div class="studio-overline">01 · THE BEGINNING</div>${headline(heading('opening','The beginning'))}${!luxury&&introPhoto?ph(introPhoto,'taped wide-photo'):''}<div class="studio-opening-copy">${body(story.intro)}<div class="studio-side-note"><span>${escapeHtml(event.venue)}</span><br>${escapeHtml(date)}</div></div>`);
    const highlightPhoto=photos[2]||photos[1]||photos[0];
    const sectionLayout=(layout,t,txt,pic,items=[])=>{
      const h=headline(t), frame=ph(pic,luxury?'':'taped');
      if(layout==='text')return `<div class="studio-essay">${h}${body(txt)}</div>`;
      if(layout==='caption')return `${h}${pic?ph(pic,'wide-photo',txt):body(txt)}`;
      if(layout==='quote')return `${h}${quote(txt)}${frame}`;
      if(layout==='collage')return `${h}${items.length?gallery(items):frame}${body(txt)}`;
      if(layout==='hero'&&pic)return `<div class="studio-hero-image">${ph(pic)}<div class="studio-cover-shade"></div></div><div class="studio-hero-copy">${h}${body(txt)}</div>`;
      return `<div class="studio-split ${!pic?'no-media':''}">${frame}<div>${h}${body(txt)}</div></div>`;
    };
    add('highlight',heading('highlight','Moments worth keeping'),`studio-feature ${story.layout==='hero'&&highlightPhoto?'studio-hero':''}`,sectionLayout(story.layout||'image-text',heading('highlight','Moments worth keeping'),story.highlight,highlightPhoto,photos.slice(0,4)));
    chapters.forEach((c,i)=>{const pic=photos[c.photo], name=c.title||`Extra page ${i+1}`;add(c.uid,name,`studio-feature ${c.layout==='hero'&&pic?'studio-hero':''}`,sectionLayout(c.layout,name,c.text,pic,c.photo>=0?photos.slice(c.photo,c.photo+4):[]));});
    // Include all uploaded photos, not just the first four used by the old template.
    if(photos.length>3)for(let i=3;i<photos.length;i+=4)add('gallery-'+i,heading('gallery-'+i,i===3?'The photo diary':'More memories'),'studio-gallery-page',`${headline(heading('gallery-'+i,i===3?'The photo diary':'More memories'))}${gallery(photos.slice(i,i+4))}`);
    clips.forEach((c,i)=>add('motion-'+c.id,heading('motion-'+c.id,`In motion ${i+1}`),'studio-motion',`<span class="studio-overline">MOTION · ${String(i+1).padStart(2,'0')} · ${Math.round(c.duration)} SEC</span>${headline(heading('motion-'+c.id,'In motion'))}<div class="studio-video-wrap"><video controls playsinline preload="metadata" data-clip-id="${escapeHtml(c.id)}" poster="${escapeHtml(c.poster||'')}"></video><p class="studio-video-status" role="status">Press play to relive the moment.</p><div class="studio-video-print"><img src="${escapeHtml(c.poster||'')}" alt="Still frame from short video"><p>Video moment · ${Math.round(c.duration)} seconds · still image in print</p></div></div>${body(c.caption)}`));
    // Retain every existing section; only move the interior pages, never the cover or ending.
    const interior=sections.splice(1), byKey=new Map(interior.map(sec=>[sec.key,sec]));
    for(const key of story.pageOrder){if(byKey.has(key)){sections.push(byKey.get(key));byKey.delete(key);}}
    sections.push(...byKey.values());
    add('ending',heading('ending','The last page'),'studio-ending',`<div class="studio-end-mark">${luxury?'◇':'✳'}</div><span class="studio-overline">THE LAST PAGE</span>${headline(heading('ending','Until next time.'))}${quote(story.closing)}<div class="studio-ending-sign">${escapeHtml(story.author||'You')} <span>· EVOKE</span></div>`);
    if(story.contents){const contents=sections.slice(1).map((sec,i)=>`<div><span>${String(i+3).padStart(2,'0')}</span><span>${escapeHtml(sec.name)}</span></div>`).join('');sections.splice(1,0,{key:'contents',name:'Contents',cls:'studio-contents-page',inner:`<span class="studio-overline">IN THIS ISSUE</span>${headline('Contents')}<div class="studio-toc">${contents}</div><div class="studio-from-editor"><span class="studio-overline">FROM THE AUTHOR</span><p>${escapeHtml(subtitle)}</p><p>${escapeHtml(story.author||'You')} · ${escapeHtml(event.city)}</p></div>`});}
    if(describe)return sections.map(({key,name,cls})=>({key,name,cls}));
    return sections.map((sec,i)=>{const d=settings(sec.key), tone=['paper','ink'].includes(d.tone)&&!['cover','contents'].includes(sec.key)&&!sec.cls.includes('studio-hero')?`tone-${d.tone}`:'', fit=['contain','top','bottom'].includes(d.fit)?`fit-${d.fit}`:'';return `<article id="story-page-${i+1}" class="publication-page studio-page ${theme} collection-${cid} ${sec.cls} ${tone} ${fit}"><div class="studio-page-inner">${sec.inner}</div><footer class="studio-footer"><span>EVOKE · ${escapeHtml(title)}</span><span>${String(i+1).padStart(2,'0')}</span></footer></article>`;});
  }

  const PORTABLE_CSS = ":root {\n  --paper: #f5f1e9;\n  --surface: #fffdf9;\n  --ink: #242521;\n  --muted: #77766f;\n  --line: #e5dfd4;\n  --terracotta: #ad674b;\n  --terracotta-dark: #8e5039;\n  --gold: #c4a36c;\n  --green: #536a55;\n  --shadow: 0 14px 34px rgba(42, 36, 28, .08);\n  --radius: 20px;\n  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif;\n  color: var(--ink);\n  background: var(--paper);\n  font-synthesis: none;\n  text-rendering: optimizeLegibility;\n}\n* { box-sizing: border-box; }\nhtml { min-width: 320px; scroll-behavior: smooth; background: var(--paper); }\nbody { margin: 0; min-height: 100vh; background: var(--paper); }\nbutton, input, textarea, select { font: inherit; }\nbutton { cursor: pointer; }\nbutton:focus-visible, input:focus-visible, textarea:focus-visible, select:focus-visible { outline: 3px solid rgba(173, 103, 75, .28); outline-offset: 2px; }\n[hidden] { display: none !important; }\n.app-frame { min-height: 100vh; padding-bottom: calc(86px + env(safe-area-inset-bottom)); }\n.topbar { position: sticky; z-index: 20; top: 0; height: 68px; padding: 0 max(22px, calc((100vw - 1040px)/2)); display: flex; align-items: center; justify-content: space-between; background: rgba(245, 241, 233, .92); backdrop-filter: blur(16px); border-bottom: 1px solid rgba(229, 223, 212, .72); }\n.brand { border: 0; background: transparent; display: flex; align-items: center; gap: 9px; padding: 4px 0; color: var(--ink); font-weight: 850; letter-spacing: .18em; font-size: 15px; }\n.brand-mark { display: grid; place-items: center; width: 29px; height: 29px; border-radius: 50%; background: var(--ink); color: #f9f2e6; font-family: Georgia, serif; font-style: italic; font-size: 23px; font-weight: 400; letter-spacing: 0; }\n.topbar-actions { display: flex; gap: 10px; align-items: center; }\n.icon-button, .avatar-button { width: 38px; height: 38px; border: 1px solid var(--line); border-radius: 50%; background: var(--surface); display: grid; place-items: center; color: var(--ink); }\n.icon-button svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }\n.avatar-button { border: 0; background: #dfcbb8; color: #5a4335; font-weight: 750; }\nmain { width: min(100% - 40px, 1040px); margin: 0 auto; padding: 34px 0 42px; }\n.view { display: none; animation: fadeIn .22s ease both; }\n.view.active { display: block; }\n@keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }\n.hero-intro { padding: 24px 0 25px; }\n.eyebrow { margin: 0 0 9px; text-transform: uppercase; letter-spacing: .17em; font-size: 10px; font-weight: 800; color: var(--terracotta); }\nh1, h2, h3, p { margin-top: 0; }\nh1 { font-size: clamp(38px, 7vw, 62px); line-height: .99; letter-spacing: -.055em; margin: 0 0 16px; font-weight: 740; }\nh1 em { color: var(--terracotta); font-family: Georgia, \"Times New Roman\", serif; font-weight: 400; }\nh2 { font-size: clamp(22px, 3vw, 28px); letter-spacing: -.035em; margin: 0; }\nh3 { font-size: 19px; letter-spacing: -.025em; margin: 0 0 8px; }\n.lead { color: var(--muted); font-size: 16px; line-height: 1.65; max-width: 540px; margin: 0; }\n.search-box { display: flex; align-items: center; gap: 12px; min-height: 54px; padding: 0 16px; background: var(--surface); border: 1px solid var(--line); border-radius: 15px; box-shadow: 0 4px 14px rgba(41, 36, 29, .025); }\n.search-box svg { width: 19px; height: 19px; stroke: var(--muted); stroke-width: 1.7; fill: none; stroke-linecap: round; }\n.search-box input { border: 0; outline: 0; flex: 1; min-width: 0; background: transparent; color: var(--ink); font-size: 14px; }\n.search-clear { border: 0; background: #eee8de; color: var(--muted); width: 25px; height: 25px; border-radius: 50%; font-size: 18px; line-height: 1; }\n.chip-row { display: flex; gap: 8px; overflow-x: auto; padding: 17px 0 4px; scrollbar-width: none; }\n.chip-row::-webkit-scrollbar { display: none; }\n.filter-chip, .tag-chip { border: 1px solid var(--line); border-radius: 999px; background: rgba(255,253,249,.72); color: #64635d; white-space: nowrap; padding: 9px 14px; font-size: 12px; font-weight: 650; }\n.filter-chip.selected, .tag-chip.selected { background: var(--ink); color: #fffaf1; border-color: var(--ink); }\n.section-block { margin-top: 38px; }\n.section-heading { display: flex; align-items: end; justify-content: space-between; gap: 16px; margin-bottom: 16px; }\n.section-heading .eyebrow { margin-bottom: 5px; }\n.tiny-note { font-size: 9px; color: #9a8e7d; letter-spacing: .12em; font-weight: 800; white-space: nowrap; }\n.muted { color: var(--muted); }\n.small { font-size: 12px; }\n.text-button { border: 0; background: transparent; color: var(--terracotta-dark); font-size: 12px; font-weight: 750; padding: 8px 0; }\n.featured-card { display: grid; grid-template-columns: 1.1fr .9fr; min-height: 276px; overflow: hidden; border-radius: 22px; background: #272823; color: #fffaf1; box-shadow: var(--shadow); cursor: pointer; }\n.featured-art { position: relative; min-height: 260px; overflow: hidden; background: linear-gradient(130deg,#9b6c50,#2e3330 50%,#bc9a6e); }\n.featured-art img, .event-art img, .event-cover img, .story-cover img { width: 100%; height: 100%; object-fit: cover; display: block; }\n.featured-art::after { content: \"\"; position: absolute; inset: 0; background: linear-gradient(0deg,rgba(16,18,16,.45),transparent 55%); }\n.featured-copy { display: flex; flex-direction: column; justify-content: center; align-items: flex-start; padding: clamp(20px,4vw,40px); }\n.featured-copy .eyebrow { color: #d8bc8e; }\n.featured-copy h3 { font: 400 clamp(27px,4vw,38px)/1.02 Georgia, serif; letter-spacing: -.035em; margin: 4px 0 12px; }\n.featured-copy p { color: #e0dcd4; font-size: 13px; line-height: 1.6; margin-bottom: 16px; }\n.featured-meta { display: flex; flex-wrap: wrap; gap: 7px 14px; color: #cbc7bf; font-size: 11px; margin-bottom: 19px; }\n.featured-meta span { display: flex; align-items: center; gap: 5px; }\n.button { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 46px; padding: 0 18px; border: 1px solid var(--ink); border-radius: 12px; background: var(--ink); color: white; text-decoration: none; font-size: 13px; font-weight: 730; transition: transform .15s ease, background .15s ease; }\n.button:active { transform: scale(.98); }\n.button:hover { background: #393a34; }\n.button-outline { color: var(--ink); background: transparent; border-color: #d8d0c4; }\n.button-outline:hover { background: #eee8de; }\n.button-light { color: var(--ink); background: #f6f1e8; border-color: #f6f1e8; }\n.button-small { min-height: 38px; padding: 0 13px; font-size: 12px; }\n.button-full { width: 100%; }\n.event-grid { display: grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap: 16px; }\n.event-card { background: var(--surface); border: 1px solid var(--line); border-radius: 17px; overflow: hidden; cursor: pointer; transition: transform .18s ease, box-shadow .18s ease; }\n.event-card:hover { transform: translateY(-3px); box-shadow: var(--shadow); }\n.event-art { height: 155px; position: relative; background: linear-gradient(135deg,#d7c3a8,#7b8172); overflow: hidden; }\n.event-art .art-label { position: absolute; bottom: 10px; left: 11px; z-index: 1; color: white; font-size: 9px; letter-spacing: .13em; text-transform: uppercase; font-weight: 850; text-shadow: 0 1px 5px #333; }\n.event-info { padding: 14px; }\n.event-info h3 { font-size: 15px; margin-bottom: 5px; }\n.event-info p { color: var(--muted); font-size: 11px; margin: 0; line-height: 1.5; }\n.event-tags { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 10px; }\n.mini-tag { background: #f0ebe2; color: #756b5d; border-radius: 99px; padding: 5px 8px; font-size: 9px; font-weight: 700; }\n.story-highlight-row { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 14px; }\n.story-highlight { display: grid; grid-template-columns: 105px 1fr; gap: 13px; align-items: center; padding: 11px; border-radius: 16px; background: var(--surface); border: 1px solid var(--line); cursor: pointer; }\n.story-cover { min-height: 127px; overflow: hidden; border-radius: 9px; display: grid; place-items: center; text-align: center; padding: 10px; }\n.story-cover.art { background: #e9dec9; color: #3a2c22; font: italic 19px Georgia,serif; }\n.story-cover.luxury { background: #1c1d1b; color: #e6d2ac; font: 22px Georgia,serif; }\n.story-highlight h3 { font-size: 14px; margin-bottom: 6px; }\n.story-highlight p { font-size: 11px; line-height: 1.5; color: var(--muted); margin: 0 0 7px; }\n.story-highlight .story-byline { font-size: 9px; letter-spacing: .08em; text-transform: uppercase; color: #9a8d7d; }\n.empty-state { border: 1px dashed #d5cbbb; border-radius: 18px; padding: 36px 20px; text-align: center; }\n.empty-icon { font: 42px Georgia,serif; color: var(--terracotta); margin-bottom: 10px; }\n.empty-state p { color: var(--muted); font-size: 13px; max-width: 360px; margin: 0 auto 18px; line-height: 1.6; }\n\n/* Shared screen headers */\n.screen-header { display: flex; align-items: center; gap: 12px; margin-bottom: 24px; }\n.back-button { width: 40px; height: 40px; flex: 0 0 40px; border: 1px solid var(--line); background: var(--surface); border-radius: 50%; font-size: 20px; color: var(--ink); }\n.screen-header h1 { font-size: clamp(27px,5vw,39px); margin: 0; }\n.screen-header p { color: var(--muted); font-size: 12px; margin: 4px 0 0; }\n.event-cover { height: 300px; position: relative; overflow: hidden; border-radius: 22px; background: linear-gradient(120deg,#343c36,#a77d5d); }\n.event-cover::after { content: \"\"; position: absolute; inset: 35% 0 0; background: linear-gradient(0deg,rgba(0,0,0,.68),transparent); }\n.event-cover-copy { position: absolute; z-index: 1; bottom: 23px; left: 25px; right: 25px; color: white; }\n.event-cover-copy .eyebrow { color: #e2cda9; }\n.event-cover-copy h1 { font: 400 clamp(31px,5vw,48px)/1 Georgia,serif; letter-spacing: -.035em; margin: 0; }\n.event-detail-meta { display: flex; flex-wrap: wrap; gap: 10px 20px; margin: 17px 0 13px; color: var(--muted); font-size: 12px; }\n.event-detail-meta span { display: inline-flex; align-items: center; gap: 6px; }\n.event-description { max-width: 760px; line-height: 1.75; color: #5f5e57; font-size: 14px; }\n.action-row { display: flex; gap: 10px; margin: 20px 0 27px; }\n.action-row .button { flex: 1; }\n.content-section { margin-top: 31px; }\n.content-section > .section-heading { margin-bottom: 13px; }\n.review-list { display: grid; gap: 12px; }\n.review-card { background: var(--surface); border: 1px solid var(--line); border-radius: 17px; padding: 16px; }\n.review-user { display: flex; align-items: center; gap: 10px; }\n.user-dot { display: grid; place-items: center; width: 36px; height: 36px; flex: 0 0 36px; border-radius: 50%; background: #e6d8c8; color: #694c39; font-weight: 800; font-size: 12px; }\n.review-user strong { display: block; font-size: 12px; }\n.review-user small { color: var(--muted); font-size: 10px; }\n.stars { margin-left: auto; color: #b98b4e; letter-spacing: 2px; font-size: 13px; }\n.review-card h3 { margin: 13px 0 6px; font-size: 15px; }\n.review-card p { color: #68675f; font-size: 13px; line-height: 1.65; margin: 0; }\n.review-photo-row { display: flex; gap: 7px; margin-top: 12px; }\n.review-photo-row img { width: 76px; height: 76px; border-radius: 9px; object-fit: cover; }\n.review-empty { text-align: center; padding: 24px; background: #eee9df; border-radius: 16px; }\n.review-empty p { color: var(--muted); font-size: 13px; }\n.story-list-grid { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 13px; }\n.story-list-card { background: var(--surface); border: 1px solid var(--line); border-radius: 16px; padding: 10px; cursor: pointer; }\n.story-list-card .story-cover { aspect-ratio: 4/5; min-height: unset; margin-bottom: 10px; }\n.story-list-card h3 { font-size: 14px; margin-bottom: 4px; }\n.story-list-card p { color: var(--muted); font-size: 10px; margin: 0; }\n\n/* Forms */\n.form-shell { max-width: 720px; margin: 0 auto; }\n.form-card { background: var(--surface); border: 1px solid var(--line); border-radius: 20px; padding: clamp(18px,4vw,28px); margin-bottom: 16px; }\n.form-card h2 { font-size: 18px; margin-bottom: 5px; }\n.form-hint { color: var(--muted); font-size: 12px; line-height: 1.6; margin: 0 0 17px; }\n.field { display: grid; gap: 7px; margin-top: 17px; }\n.field label, .field-label { font-size: 12px; font-weight: 760; }\n.field input, .field textarea, .field select { width: 100%; min-height: 47px; padding: 12px 13px; border: 1px solid var(--line); border-radius: 11px; background: #fffefa; color: var(--ink); outline: none; font-size: 14px; }\n.field textarea { resize: vertical; min-height: 130px; line-height: 1.6; }\n.field .counter { text-align: right; font-size: 10px; color: #9b968d; }\n.rating-row { display: flex; gap: 8px; align-items: center; margin-top: 11px; }\n.rating-star { border: 0; background: transparent; color: #d8d0c4; font-size: 32px; padding: 0 2px; line-height: 1; }\n.rating-star.active { color: #bb8a4c; }\n.tag-picker { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }\n.tag-chip { padding: 9px 12px; }\n.upload-zone { display: flex; align-items: center; justify-content: center; gap: 10px; min-height: 100px; padding: 16px; background: #faf7f1; border: 1px dashed #d6cbbb; border-radius: 14px; color: #777064; cursor: pointer; text-align: center; }\n.upload-zone strong { display: block; color: var(--ink); font-size: 12px; }\n.upload-zone small { display: block; font-size: 10px; margin-top: 4px; }\n.upload-zone input { display: none; }\n.photo-preview-grid { display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 8px; margin-top: 10px; }\n.photo-preview { position: relative; aspect-ratio: 1; border-radius: 10px; overflow: hidden; background: #e5ddd1; }\n.photo-preview img { width: 100%; height: 100%; object-fit: cover; }\n.photo-preview button { position: absolute; top: 4px; right: 4px; width: 23px; height: 23px; border: 0; border-radius: 50%; color: white; background: rgba(0,0,0,.65); }\n.radio-row { display: flex; gap: 10px; flex-wrap: wrap; }\n.radio-card { flex: 1; min-width: 150px; padding: 12px; background: #faf7f1; border: 1px solid var(--line); border-radius: 12px; display: flex; gap: 8px; align-items: flex-start; font-size: 12px; }\n.form-actions { display: flex; gap: 10px; margin-top: 18px; }\n.form-actions .button { flex: 1; }\n\n/* Story creator */\n.stepper { display: flex; align-items: center; gap: 5px; margin: 0 0 22px; }\n.step-dot { flex: 1; height: 4px; border-radius: 9px; background: #e4ddd1; }\n.step-dot.active { background: var(--terracotta); }\n.step-caption { display: flex; justify-content: space-between; color: #898277; font-size: 10px; margin-bottom: 8px; }\n.template-choices { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 14px; }\n.template-choice { border: 2px solid transparent; padding: 8px; border-radius: 15px; background: var(--surface); text-align: left; }\n.template-choice.selected { border-color: var(--terracotta); box-shadow: 0 0 0 3px rgba(173,103,75,.1); }\n.template-swatch { aspect-ratio: 3/4; display: flex; align-items: center; justify-content: center; text-align: center; padding: 15px; border-radius: 9px; margin-bottom: 10px; overflow: hidden; }\n.template-swatch.art { background: #e9ddc6; color: #30261f; font: italic 28px/1.08 Georgia,serif; border: 1px solid #d5c8b1; }\n.template-swatch.luxury { background: #1e201e; color: #d9c39c; font: 30px/1.05 Georgia,serif; }\n.template-choice strong { display: block; font-size: 12px; }\n.template-choice small { display: block; color: var(--muted); font-size: 10px; margin-top: 4px; }\n.layout-options { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 9px; }\n.layout-option { border: 1px solid var(--line); padding: 8px; border-radius: 11px; background: var(--surface); text-align: left; }\n.layout-option.selected { border: 2px solid var(--terracotta); padding: 7px; }\n.layout-mini { aspect-ratio: 3/4; border-radius: 6px; background: #eee7dc; margin-bottom: 7px; padding: 7px; display: flex; flex-direction: column; gap: 5px; }\n.layout-mini span { display: block; background: #c7b7a2; border-radius: 2px; min-height: 7px; }\n.layout-mini .big { flex: 1; background: linear-gradient(135deg,#a68b70,#d7c2a7); }\n.layout-mini .half { flex: 1; }\n.layout-option strong { font-size: 10px; }\n.story-pages-strip { display: flex; gap: 9px; overflow-x: auto; padding: 5px 1px 10px; }\n.page-thumb { flex: 0 0 74px; border: 1px solid var(--line); border-radius: 8px; padding: 6px; background: var(--surface); text-align: center; }\n.page-thumb.active { border: 2px solid var(--terracotta); padding: 5px; }\n.page-thumb .thumb-art { height: 83px; border-radius: 4px; background: #e9dec9; margin-bottom: 5px; }\n.page-thumb .thumb-art.luxury { background: #252622; }\n.page-thumb small { color: var(--muted); font-size: 9px; }\n\n/* Story publication */\n.preview-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 15px; }\n.preview-book { max-width: 760px; margin: 0 auto; }\n.publication-page { position: relative; width: min(100%, 620px); min-height: 760px; margin: 0 auto 18px; padding: 55px 54px; overflow: hidden; box-shadow: 0 14px 40px rgba(0,0,0,.12); page-break-after: always; }\n.publication-page.art { background-color: #ece1cc; color: #29221c; background-image: radial-gradient(rgba(93,67,40,.055) .6px,transparent .6px); background-size: 5px 5px; }\n.publication-page.luxury { background: #1e201e; color: #f2ecdf; }\n.publication-page .pub-kicker { font-size: 9px; letter-spacing: .2em; text-transform: uppercase; opacity: .7; margin-bottom: 25px; }\n.publication-page h2 { font: 400 clamp(34px,6vw,56px)/1.02 Georgia,serif; letter-spacing: -.04em; margin: 0 0 18px; }\n.publication-page.art h2 { font-style: italic; }\n.publication-page .pub-subtitle { font: italic 19px Georgia,serif; opacity: .8; margin-bottom: 25px; }\n.publication-page .pub-body { font: 15px/1.85 Georgia,serif; max-width: 470px; white-space: pre-wrap; }\n.publication-page .pub-image { width: 100%; max-height: 330px; object-fit: cover; margin: 20px 0; }\n.publication-page .pub-footer { position: absolute; bottom: 24px; left: 54px; right: 54px; display: flex; justify-content: space-between; border-top: 1px solid currentColor; padding-top: 10px; opacity: .65; font-size: 9px; letter-spacing: .1em; text-transform: uppercase; }\n.publication-page.luxury .pub-title-accent { color: #c9ab75; }\n.publication-page.art .pub-title-accent { color: #a64c3d; }\n.publication-page .pub-photo-collage { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 18px 0; }\n.publication-page .pub-photo-collage img { width: 100%; height: 200px; object-fit: cover; }\n.publication-page .pub-quote { font: italic 29px/1.35 Georgia,serif; margin: 40px 0; }\n\n/* Library/Profile/Modals */\n.library-grid { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 15px; }\n.library-card { padding: 10px; border: 1px solid var(--line); background: var(--surface); border-radius: 15px; cursor: pointer; }\n.library-card .story-cover { aspect-ratio: 3/4; min-height: unset; margin-bottom: 10px; }\n.library-card h3 { font-size: 13px; margin-bottom: 4px; }\n.library-card p { color: var(--muted); font-size: 10px; margin: 0; }\n.profile-panel { max-width: 620px; margin: 0 auto; background: var(--surface); border: 1px solid var(--line); border-radius: 20px; padding: 28px; text-align: center; }\n.profile-avatar { width: 72px; height: 72px; margin: 0 auto 13px; display: grid; place-items: center; background: #ddc8b3; border-radius: 50%; color: #5a4231; font: 34px Georgia,serif; }\n.profile-stats { display: grid; grid-template-columns: repeat(3,1fr); gap: 8px; margin: 20px 0; }\n.profile-stat { padding: 14px 5px; background: #f5f1e9; border-radius: 12px; }\n.profile-stat strong { display: block; font-size: 20px; }\n.profile-stat span { color: var(--muted); font-size: 10px; }\n.modal-backdrop { position: fixed; z-index: 50; inset: 0; display: flex; align-items: end; justify-content: center; background: rgba(25,25,22,.4); padding: 15px; }\n.modal { width: min(100%,480px); background: var(--surface); border-radius: 22px; padding: 23px; box-shadow: 0 20px 70px rgba(0,0,0,.22); animation: slideUp .2s ease both; }\n@keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }\n.modal h2 { font-size: 22px; margin-bottom: 8px; }\n.modal p { color: var(--muted); font-size: 13px; line-height: 1.65; }\n.modal-actions { display: grid; gap: 9px; margin-top: 18px; }\n.modal-close { float: right; border: 0; background: transparent; font-size: 23px; color: var(--muted); }\n.toast { position: fixed; z-index: 70; bottom: calc(92px + env(safe-area-inset-bottom)); left: 50%; transform: translate(-50%,15px); opacity: 0; pointer-events: none; padding: 12px 17px; background: #252621; color: #fffaf1; border-radius: 99px; font-size: 12px; box-shadow: var(--shadow); transition: .2s ease; max-width: calc(100vw - 30px); text-align: center; }\n.toast.show { opacity: 1; transform: translate(-50%,0); }\n.offline-banner { position: sticky; top: 68px; z-index: 19; background: #554b3b; color: #fff8e8; padding: 8px 15px; text-align: center; font-size: 11px; }\n.bottom-nav { position: fixed; z-index: 30; bottom: 0; left: 0; right: 0; min-height: calc(72px + env(safe-area-inset-bottom)); padding: 8px max(13px, calc((100vw - 520px)/2)) calc(8px + env(safe-area-inset-bottom)); display: grid; grid-template-columns: repeat(4,1fr); background: rgba(255,253,249,.95); border-top: 1px solid var(--line); backdrop-filter: blur(18px); }\n.nav-item { border: 0; background: transparent; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; color: #8e8a81; font-size: 10px; font-weight: 650; }\n.nav-item svg { width: 21px; height: 21px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }\n.nav-item.active { color: var(--terracotta-dark); }\n.plus-circle { width: 27px; height: 27px; background: var(--ink); color: white; display: grid; place-items: center; border-radius: 50%; font-size: 22px; line-height: 1; margin-top: -4px; }\n\n@media (min-width: 900px) {\n  .bottom-nav { width: min(100%, 600px); left: 50%; transform: translateX(-50%); border: 1px solid var(--line); border-bottom: 0; border-radius: 18px 18px 0 0; }\n  .event-cover { height: 380px; }\n  .story-list-grid { grid-template-columns: repeat(3,minmax(0,1fr)); }\n}\n@media (max-width: 680px) {\n  main { width: min(100% - 32px, 560px); padding-top: 20px; }\n  .topbar { height: 60px; padding: 0 17px; }\n  .app-frame { padding-bottom: calc(82px + env(safe-area-inset-bottom)); }\n  .hero-intro { padding-top: 19px; }\n  .featured-card { grid-template-columns: 1fr; }\n  .featured-art { min-height: 205px; }\n  .featured-copy { padding: 22px; }\n  .event-grid { grid-template-columns: repeat(2,minmax(0,1fr)); gap: 10px; }\n  .event-art { height: 125px; }\n  .event-info { padding: 11px; }\n  .event-info h3 { font-size: 13px; }\n  .story-highlight-row { grid-template-columns: 1fr; }\n  .event-cover { height: 265px; }\n  .action-row { flex-direction: column; }\n  .action-row .button { width: 100%; }\n  .publication-page { min-height: 650px; padding: 34px 28px; }\n  .publication-page .pub-footer { left: 28px; right: 28px; }\n  .library-grid { grid-template-columns: repeat(2,minmax(0,1fr)); }\n}\n@media (max-width: 390px) {\n  .event-grid { gap: 8px; }\n  .event-art { height: 108px; }\n  .event-info h3 { font-size: 12px; }\n  .template-choices { gap: 8px; }\n  .publication-page { min-height: 590px; }\n}\n@media print {\n  @page { size: A4 portrait; margin: 0; }\n  body { background: white !important; }\n  .topbar, .bottom-nav, .preview-toolbar, .offline-banner, .print-hide, #modalRoot, .toast { display: none !important; }\n  .app-frame, main { padding: 0 !important; margin: 0 !important; width: 100% !important; }\n  .view { display: none !important; }\n  #view-preview { display: block !important; }\n  .preview-book { max-width: none; }\n  .publication-page { width: 210mm !important; height: 297mm !important; min-height: 297mm !important; margin: 0 !important; padding: 20mm !important; box-shadow: none !important; break-after: page; page-break-after: always; -webkit-print-color-adjust: exact; print-color-adjust: exact; }\n  .publication-page .pub-footer { left: 20mm; right: 20mm; bottom: 12mm; }\n}\n\n/* Prototype polish and story cover variants */\n.story-cover.art-cover, .story-list-card .story-cover.art-cover, .library-card .story-cover.art-cover {\n  background-color: #e9dec9;\n  background-size: cover;\n  background-position: center;\n  color: #fffaf1;\n  font: italic 18px Georgia, serif;\n}\n.story-cover.luxury-cover, .story-list-card .story-cover.luxury-cover, .library-card .story-cover.luxury-cover {\n  background-color: #20211e;\n  background-size: cover;\n  background-position: center;\n  color: #f2dfb9;\n  font: 19px Georgia, serif;\n}\n.story-cover span { display:block; font: 800 8px/1.5 Inter, sans-serif; letter-spacing:.16em; text-shadow:0 1px 8px rgba(0,0,0,.45); }\n.story-cover strong { display:block; max-width:100%; margin-top:7px; font: italic 19px/1.05 Georgia,serif; text-shadow:0 1px 8px rgba(0,0,0,.55); }\n.event-cover > img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; }\n.event-cover-copy { pointer-events:none; }\n.event-card:focus-visible, .featured-card:focus-visible, .story-list-card:focus-visible, .library-card:focus-visible, .story-highlight:focus-visible { outline:3px solid rgba(173,103,75,.42); outline-offset:3px; }\n.button:disabled { opacity:.5; cursor:not-allowed; }\n@media (max-width:680px) {\n  .story-highlight { grid-template-columns:92px 1fr; }\n  .publication-page .pub-photo-collage img { height:150px; }\n}\n\n.modal { max-height: 90vh; overflow-y: auto; }\n\n/* EVOKE V5.0: preserve the complete artwork rather than cropping text off posters. */\n.event-art.has-event-artwork { height:clamp(170px, 30vw, 265px); background:#171b1b; }\n.event-art.has-event-artwork img { object-fit:contain; }\n.event-art.has-event-artwork .art-label { background:rgba(15,18,18,.85); border-radius:5px; padding:4px 7px; }\n.event-cover.has-event-artwork { height:auto; background:#181d1b; }\n.event-cover.has-event-artwork img { height:auto; max-height:430px; min-height:150px; object-fit:contain; }\n.event-cover.has-event-artwork::after { display:none; }\n.event-cover.has-event-artwork .event-cover-copy { position:relative; inset:auto; padding:20px; }\n.evoke-source-links { display:flex; flex-wrap:wrap; gap:12px; align-items:center; margin:14px 0; }\n.evoke-event-notice { padding:10px 14px; border:1px solid #c0a376; border-radius:10px; font-size:14px; }\n.evoke-artwork-gallery { margin:24px 0; }\n.evoke-artwork-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr)); gap:12px; }\n.evoke-artwork-grid figure { margin:0; min-width:0; }\n.evoke-artwork-grid img { display:block; width:100%; height:230px; object-fit:contain; background:#181d1b; border-radius:12px; }\n.evoke-artwork-grid figcaption { font-size:12px; line-height:1.5; padding:6px 0; }\n\n/* EVOKE V5.1 - one compact card size, complete source artwork, no lengthy excerpts. */\n.browse-tools { display:flex; flex-wrap:wrap; gap:10px 18px; align-items:center; margin:12px 0 18px; }\n.browse-tools label { display:flex; align-items:center; gap:7px; color:var(--muted); font-size:12px; font-weight:650; }\n.browse-tools select { width:auto; max-width:100%; min-width:105px; border:1px solid var(--line); border-radius:9px; background:var(--surface); color:var(--ink); padding:7px 10px; font:inherit; }\n.event-grid { align-items:stretch; }\n.event-card { display:flex; flex-direction:column; min-width:0; }\n.event-art, .event-art.has-event-artwork { width:100%; height:auto; aspect-ratio:4/3; flex:none; background:#1b201e; }\n.event-art img, .event-art.has-event-artwork img { width:100%; height:100%; object-fit:contain; }\n.event-info { flex:1; display:flex; flex-direction:column; gap:5px; padding:14px; min-width:0; }\n.event-card-kicker { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:4px; min-height:14px; color:var(--terracotta-dark); font-size:10px; font-weight:800; letter-spacing:.09em; text-transform:uppercase; }\n.event-card-kicker .event-state { color:var(--muted); font-size:9px; letter-spacing:0; }\n.event-info h3 { font-size:15px; line-height:1.35; min-height:2.7em; max-height:2.7em; overflow:hidden; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; margin:0; overflow-wrap:anywhere; }\n.event-info .event-card-date { font-weight:650; color:var(--ink); min-height:2.9em; line-height:1.45; }\n.event-card-venue,.event-card-city { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }\n.event-info .event-card-bottom { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:5px; border-top:1px solid var(--line); padding-top:9px; margin-top:auto; font-size:10px; color:var(--muted); line-height:1.35; min-height:40px; }\n.event-open-label { color:var(--terracotta-dark); font-weight:750; white-space:nowrap; }\n.featured-art.has-event-artwork { background:#1b201e; }\n.featured-art.has-event-artwork img { object-fit:contain; }\n.featured-description { display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; }\n.event-cover.has-event-artwork { display:flex; flex-direction:column; height:auto; }\n.event-cover.has-event-artwork > img { position:relative; inset:auto; display:block; height:clamp(220px,52vw,460px); width:100%; max-height:none; object-fit:contain; }\n.event-cover.has-event-artwork .event-cover-copy { position:relative; padding:20px; }\n@media (max-width:680px) {\n .event-info { padding:10px; gap:5px; }\n .event-info h3 { font-size:13px; }\n .event-card-kicker { font-size:9px; }\n .event-info p { font-size:11px; }\n .event-info .event-card-bottom { align-items:flex-start; flex-direction:column; font-size:10px; }\n .browse-tools label { font-size:11px; }\n}\n.featured-art.has-event-artwork { height:clamp(230px,30vw,340px); min-height:0; align-self:stretch; }\n.featured-art.has-event-artwork > img { height:100%; width:100%; object-fit:contain; }\n@media (max-width:680px) { .featured-art.has-event-artwork { height:230px; } }\n\n/* EVOKE V6 — Story Studio. Two independent visual languages. */\n.template-swatch.art,.template-swatch.luxury{position:relative;display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between;padding:12px;isolation:isolate;text-align:left;overflow:hidden;border-radius:4px;aspect-ratio:3/4}\n.template-swatch.art{background:#e8dfc9;color:#29231d;background-image:repeating-linear-gradient(3deg,transparent 0 3px,#6f5c3810 3px 4px)}\n.template-swatch.luxury{background:#11110f;color:#f5eddf;border:1px solid #494134}\n.swatch-kicker{font:700 7px/1.2 system-ui,sans-serif;letter-spacing:.18em;z-index:2}\n.swatch-diary{font:700 clamp(19px,4vw,36px)/.95 Georgia,serif;z-index:2;letter-spacing:-.055em}\n.swatch-diary em{color:#a9352c;background:linear-gradient(transparent 65%,#d6b95588 65%)}\n.swatch-paper-photo{width:72%;height:43%;align-self:flex-end;background:linear-gradient(145deg,#a8af82,#d8aa6a 52%,#994f42);border:6px solid #fffdf6;box-shadow:0 3px 10px #54432c50;transform:rotate(5deg);position:relative}\n.swatch-paper-photo:before{content:'';position:absolute;top:-10px;left:22%;width:56%;height:13px;background:#d9cba5c9;transform:rotate(-7deg)}\n.swatch-note{font:italic 10px/1.3 Georgia,serif;color:#3f668e;z-index:2}\n.swatch-masthead{font:clamp(20px,4vw,37px)/1 Georgia,serif;letter-spacing:-.075em;z-index:2}\n.swatch-cinema-photo{position:absolute;inset:23% 0 0;background:linear-gradient(180deg,#14141000,#141410cc 80%),linear-gradient(125deg,#aa7653,#201f1d 40%,#4a615b 75%,#b48e5f);z-index:-1}\n.swatch-headline{font:clamp(18px,3vw,30px)/1 Georgia,serif;letter-spacing:-.035em;margin-top:auto}.swatch-headline em{color:#d4b77a}\n.studio-clip-list{display:grid;gap:10px;margin-top:12px}.studio-clip{display:grid;grid-template-columns:78px minmax(0,1fr) 30px;gap:12px;align-items:center;padding:10px;background:var(--paper);border:1px solid var(--line);border-radius:12px}.studio-clip>img{width:78px;height:80px;object-fit:cover;border-radius:6px}.studio-clip strong,.studio-clip small{display:block;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.studio-clip small{font-size:10px;color:var(--muted);margin:3px 0 7px}.studio-clip input,.studio-chapter input,.studio-chapter textarea,.studio-chapter select{width:100%;border:1px solid var(--line);border-radius:7px;background:white;padding:8px;color:var(--ink)}\n.studio-icon{min-width:30px;min-height:32px;border:1px solid var(--line);border-radius:7px;background:var(--surface);color:var(--ink)}.studio-icon:disabled{opacity:.35;cursor:default}.studio-chapter{background:var(--paper);border:1px solid var(--line);border-radius:10px;padding:12px;margin:12px 0}.studio-chapter-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}.studio-chapter-head>div{display:flex;gap:4px}.studio-chapter-options{display:grid;grid-template-columns:1fr 1fr;gap:10px}.studio-chapter-options label{display:grid;gap:5px;font-size:12px}.studio-contents{display:flex;gap:8px;align-items:center;margin:15px 0;font-size:13px}.studio-contents input{accent-color:var(--terracotta)}\n.studio-page-nav{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:0 auto 15px;max-width:680px}.studio-page-nav button{background:#fffdf9;border:1px solid #dfd6c6;color:#625b4f;border-radius:5px;padding:6px 9px;font-size:10px;font-weight:700}\n.preview-book{max-width:800px}.publication-page.studio-page{--studio-accent:#a83c31;--studio-paper:#eee5d2;--studio-rule:#766a55;--studio-text:#302b24;position:relative;display:flex;flex-direction:column;width:min(100%,680px);min-height:0;aspect-ratio:3/4;margin:0 auto 24px;padding:clamp(24px,5vw,47px) clamp(22px,5vw,48px) 25px;overflow:hidden;isolation:isolate;scroll-margin-top:85px;box-shadow:0 8px 26px #20180b20;background:var(--studio-paper);color:var(--studio-text);font-family:Georgia,'Times New Roman',serif}\n.publication-page.studio-page.art{background-image:radial-gradient(ellipse at 10% 12%,#fff9ec 0,transparent 70%),repeating-linear-gradient(12deg,transparent 0 3px,#755b3710 3px 4px);background-size:auto;color:var(--studio-text)}\n.publication-page.studio-page.luxury{--studio-accent:#d1b17a;--studio-paper:#10100f;--studio-rule:#786a51;--studio-text:#f2ecdf;background:#10100f;color:var(--studio-text)}\n.studio-page-inner{position:relative;z-index:1;flex:1;min-width:0;display:flex;flex-direction:column;justify-content:flex-start}.studio-footer{position:relative;z-index:2;display:flex;justify-content:space-between;gap:12px;padding-top:10px;margin-top:24px;border-top:1px solid var(--studio-rule);font:600 8px/1.5 system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;opacity:.8}.studio-footer>span:first-child{max-width:85%;overflow-wrap:anywhere}\n.studio-overline,.studio-cover-top{display:block;font:700 9px/1.4 system-ui,sans-serif;letter-spacing:.2em;text-transform:uppercase;color:var(--studio-accent);margin-bottom:13px;overflow-wrap:anywhere}.studio-cover-top{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding-bottom:10px;border-bottom:1px solid var(--studio-rule);color:inherit;margin-bottom:22px;letter-spacing:.16em}.studio-cover-top>span:last-child{text-align:right}\n.publication-page.studio-page .studio-headline{font:400 clamp(31px,6.1vw,62px)/.99 Georgia,'Times New Roman',serif;letter-spacing:-.057em;font-style:normal;overflow-wrap:anywhere;margin:10px 0 17px;color:inherit}.studio-page.art .studio-headline{font-weight:700;letter-spacing:-.05em}.studio-page.art .studio-headline:after{content:'';display:block;width:40%;height:8px;margin-top:8px;background:repeating-linear-gradient(-5deg,#c1a44988 0 2px,#d8b95688 2px 4px);transform:rotate(-1.3deg)}\n.studio-subtitle{font:italic clamp(16px,2.7vw,22px)/1.35 Georgia,serif;margin:3px 0 18px;overflow-wrap:anywhere;color:var(--studio-accent)}.studio-body{font:400 clamp(13px,1.8vw,16px)/1.67 system-ui,sans-serif;white-space:pre-wrap;overflow-wrap:anywhere;margin:0 0 12px;color:inherit}.studio-photo{margin:0;position:relative;min-width:0}.studio-photo img{width:100%;max-height:430px;object-fit:cover;display:block;background:#332f2920}.studio-photo figcaption{font:italic 12px/1.4 Georgia,serif;padding:7px 3px 1px;overflow-wrap:anywhere}.studio-photo.taped{padding:9px 9px 12px;background:#fffdf7;box-shadow:1px 5px 13px #51442e3b;color:#352d22;transform:rotate(-1.5deg);margin:13px 3px 18px}.studio-photo.taped:before{content:'';position:absolute;z-index:2;top:-10px;left:34%;width:36%;height:21px;background:#d8cca9b9;transform:rotate(4deg);pointer-events:none}.studio-photo.wide-photo img{aspect-ratio:1.55;max-height:360px}.studio-art-cover-grid{display:grid;grid-template-columns:.75fr 1.25fr;align-items:center;gap:24px;margin-top:12px}.studio-art-cover-grid>div{font:13px/1.6 system-ui,sans-serif;overflow-wrap:anywhere}.studio-art-cover-grid .cover-polaroid{transform:rotate(4deg);margin:0 5px 9px}.cover-polaroid img{aspect-ratio:3/4;max-height:380px}.studio-cover-context{font:700 clamp(19px,3vw,30px)/1.15 Georgia,serif;margin:14px 0}.studio-diary-mark{font:700 clamp(21px,4.2vw,40px)/1.05 'Segoe Print','Bradley Hand',Georgia,serif;letter-spacing:-.07em;width:max-content;max-width:100%;transform:rotate(-2deg);background:linear-gradient(transparent 35%,#d5af476b 35% 83%,transparent 83%);margin:8px 0 14px;padding:3px 8px 3px 0}.studio-diary-mark i{color:#a83c31}.studio-note{font:italic clamp(18px,3vw,25px)/1.4 'Segoe Print','Bradley Hand',Georgia,serif;color:#365f91;margin:23px 0 9px;transform:rotate(-2deg)}.studio-doodle{color:#bd9c3c;font-size:40px;line-height:1;display:block;margin:10px 0}\n.studio-cover-page.luxury .studio-cover-media,.studio-hero .studio-hero-image{position:absolute;inset:calc(-1 * clamp(24px,5vw,47px)) calc(-1 * clamp(22px,5vw,48px)) -65px;z-index:-1}.studio-cover-media .studio-photo,.studio-cover-media .studio-photo img,.studio-hero-image .studio-photo,.studio-hero-image .studio-photo img{width:100%;height:100%;max-height:none;object-fit:cover}.studio-cover-shade{position:absolute;inset:0;background:linear-gradient(180deg,#12110edb 0%,#12110e4d 24%,transparent 42%,#12110e98 68%,#12110ef7 100%)}.studio-cover-page.luxury .studio-page-inner{color:#fff7e7}.studio-cover-page.luxury .studio-cover-top{border-color:#f0d7ac70}.studio-masthead{font:400 clamp(55px,12vw,112px)/.83 Georgia,serif;letter-spacing:-.09em;text-align:center;margin:5px 0 16px}.studio-masthead span{display:block;font:600 10px/1.3 system-ui,sans-serif;letter-spacing:.5em;margin-top:11px;color:#e3c18a}.studio-cover-copy{margin-top:auto;padding-top:100px;max-width:95%}.studio-cover-copy .studio-headline{font-style:italic!important;text-shadow:0 2px 8px #1119}.studio-cover-copy .studio-subtitle{color:#f3e8d4}.studio-media-credit{font:10px/1.4 system-ui,sans-serif;color:inherit;opacity:.85}\n.studio-toc{display:grid;grid-template-columns:1fr 1fr;gap:0 24px;margin:23px 0 35px}.studio-toc>div{display:flex;align-items:baseline;gap:12px;padding:12px 0;border-bottom:1px solid #967b502d;min-width:0}.studio-toc>div span:first-child{font:italic 19px/1 Georgia,serif;color:var(--studio-accent)}.studio-toc>div span:last-child{font:12px/1.4 system-ui,sans-serif;overflow-wrap:anywhere}.studio-from-editor{margin-top:auto;padding:20px 0 0;border-top:1px solid var(--studio-rule);font:italic 17px/1.5 Georgia,serif;overflow-wrap:anywhere}.studio-from-editor p{margin:0 0 7px}\n.studio-opening .wide-photo{margin-bottom:24px}.studio-opening-copy{display:grid;grid-template-columns:1.5fr .8fr;gap:20px;align-items:start;margin-top:6px}.studio-side-note{font:italic 15px/1.45 Georgia,serif;color:var(--studio-accent);padding:13px;border-top:2px solid currentColor;overflow-wrap:anywhere}.studio-split{display:grid;grid-template-columns:1fr 1fr;gap:22px;align-items:center;margin:auto 0}.studio-split.no-media{display:block;max-width:100%}.studio-split .studio-photo img{aspect-ratio:3/4}.studio-split .studio-headline{font-size:clamp(25px,4.5vw,46px)!important}.studio-quote{font:italic clamp(24px,4.3vw,42px)/1.16 Georgia,serif;color:var(--studio-accent);border:0;margin:20px 0;padding:16px 0;white-space:pre-wrap;overflow-wrap:anywhere}.studio-page.art .studio-quote{color:#a83c31;background:#d7b95329;padding:18px;border-left:3px solid #bca348}.studio-feature:not(.studio-hero)>.studio-page-inner>.studio-photo{max-width:85%;align-self:center}.studio-feature:not(.studio-hero)>.studio-page-inner>.studio-photo img{max-height:340px;object-fit:contain}.studio-hero .studio-hero-copy{margin-top:auto;color:#fff4e5;max-width:95%;padding-top:120px}.studio-hero .studio-headline:after{display:none!important}.studio-hero .studio-headline{color:#fff4e5!important;text-shadow:0 2px 8px #000b}.studio-hero .studio-body{background:#14130eaa;padding:12px;border-left:2px solid #d5bd85}.studio-hero .studio-footer{color:#fff4e5;border-color:#e4cfa570}\n.studio-gallery{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin:16px 0 22px;align-items:start}.studio-gallery.solo{grid-template-columns:1fr}.studio-gallery .studio-photo img{aspect-ratio:4/3;max-height:260px}.studio-gallery.solo .studio-photo img{aspect-ratio:4/3;max-height:420px;object-fit:contain}.studio-page.art .gallery-photo{background:#fffdf6;color:#45362a;padding:7px;box-shadow:1px 3px 10px #51442e2e;transform:rotate(-1.3deg)}.studio-page.art .gallery-photo:nth-child(even){transform:rotate(1.7deg)}\n.studio-motion .studio-video-wrap{margin:16px 0 22px;position:relative}.studio-motion video{display:block;width:100%;max-height:430px;aspect-ratio:16/9;object-fit:contain;background:#10100f;border:0}.studio-motion.art .studio-video-wrap{background:#fffdf6;padding:10px;box-shadow:0 3px 12px #51442e2e;transform:rotate(-.6deg)}.studio-video-status{font:12px/1.5 system-ui,sans-serif;opacity:.8;margin:9px 0 0;overflow-wrap:anywhere}.studio-motion.art .studio-video-status{color:#43382f}.studio-video-print{display:none}.studio-ending .studio-page-inner{justify-content:center;text-align:center;align-items:center;padding:20px 0}.studio-ending .studio-headline:after{margin:12px auto}.studio-end-mark{font:60px/1 Georgia,serif;color:var(--studio-accent);margin:0 0 28px}.studio-ending-sign{font:italic 18px Georgia,serif;color:var(--studio-accent);margin-top:24px}.studio-ending-sign span{font:9px system-ui,sans-serif;letter-spacing:.2em}.studio-ending .studio-quote{font-size:clamp(20px,3.8vw,36px);max-width:100%}\n@media(max-width:550px){.publication-page.studio-page{padding:23px 20px 18px;margin-bottom:14px;min-height:420px}.studio-cover-top{font-size:7px;margin-bottom:13px;letter-spacing:.1em}.studio-overline{font-size:8px;letter-spacing:.13em}.studio-art-cover-grid{gap:12px;grid-template-columns:.8fr 1.2fr}.studio-art-cover-grid>div{font-size:11px}.studio-photo.taped{padding:6px}.studio-photo figcaption{font-size:10px}.studio-cover-copy{padding-top:90px}.studio-page .studio-headline{margin:7px 0 12px!important}.studio-opening-copy,.studio-split{grid-template-columns:1fr;gap:10px}.studio-split .studio-photo img{aspect-ratio:4/3;max-height:260px}.studio-split .studio-headline{font-size:32px!important}.studio-side-note{font-size:13px;padding:8px}.studio-toc{grid-template-columns:1fr;gap:0;margin:10px 0 20px}.studio-toc>div{padding:8px 0}.studio-gallery{gap:10px}.studio-footer{font-size:7px;margin-top:15px;letter-spacing:.09em}.studio-cover-page.luxury .studio-cover-media,.studio-hero .studio-hero-image{inset:-23px -20px -50px}.studio-chapter-options{grid-template-columns:1fr}.studio-ending .studio-page-inner{min-height:350px}.studio-page-nav{gap:4px}.studio-page-nav button{padding:5px 7px}}\n@media print{\n  @page{size:A4 portrait;margin:0}\n  .publication-page.studio-page{width:210mm!important;height:auto!important;min-height:297mm!important;aspect-ratio:auto!important;margin:0!important;padding:16mm 16mm 10mm!important;box-shadow:none!important;overflow:visible!important;page-break-after:always;break-after:page;print-color-adjust:exact;-webkit-print-color-adjust:exact}\n  .publication-page.studio-page:last-child{page-break-after:auto;break-after:auto}.studio-page .studio-headline{font-size:34pt!important}.studio-page .studio-split .studio-headline{font-size:25pt!important}.studio-body{font-size:10pt;line-height:1.5}.studio-photo img{max-height:100mm}.studio-photo.wide-photo img{max-height:100mm}.studio-split{grid-template-columns:1fr 1fr}.studio-opening-copy{grid-template-columns:1.5fr .8fr}.studio-cover-page.luxury .studio-cover-media,.studio-hero .studio-hero-image{inset:-16mm -16mm -24mm}.studio-cover-copy,.studio-hero .studio-hero-copy{padding-top:50mm}.studio-footer{margin-top:10mm;position:relative;bottom:auto;left:auto;right:auto}.studio-motion video,.studio-video-status{display:none!important}.studio-video-print{display:block}.studio-video-print img{display:block;width:100%;max-height:125mm;object-fit:contain;background:#10100f}.studio-video-print p{font:10pt system-ui,sans-serif;margin:3mm 0 0}.studio-motion .studio-video-wrap{transform:none!important}.studio-toc{grid-template-columns:1fr 1fr}.studio-gallery .studio-photo img{max-height:73mm}.studio-quote{font-size:24pt}.studio-photo,.studio-video-wrap,.studio-toc>div{break-inside:avoid}.studio-ending .studio-page-inner{min-height:200mm}.studio-cover-page.luxury,.studio-hero{overflow:hidden!important}\n}\n/* Reader mode removes the app navigation from the actual publication. */\nbody.studio-reading .bottom-nav{display:none}body.studio-reading .app-frame{padding-bottom:30px}.studio-toolbar-left{display:flex;flex-wrap:wrap;gap:6px}.studio-page.art:not(.studio-hero){background-image:radial-gradient(ellipse at 10% 12%,#fff9ec 0,transparent 70%),url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180' viewBox='0 0 180 180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.16'/%3E%3C/svg%3E\");background-size:auto,180px 180px;background-blend-mode:normal,multiply}.studio-page.art .studio-note{margin-top:auto;padding-top:24px}.studio-page.art .studio-diary-mark{font-style:italic}\n@media(max-width:550px){.preview-toolbar{flex-wrap:wrap}.preview-toolbar>div:nth-child(2){order:3;flex:0 0 100%;text-align:center}.studio-toolbar-left{gap:4px}.studio-toolbar-left .button{padding:0 10px}.publication-page.studio-page{aspect-ratio:auto;min-height:calc((100vw - 40px)*1.333)}}\n@media print{body.studio-reading .app-frame{padding-bottom:0!important}.publication-page.studio-page.art{background-size:auto,180px 180px!important}.studio-page .studio-note{padding-top:10mm}}\n/* Page proportions are a minimum, never a clip boundary for long memories. */\n@media screen{.publication-page.studio-page{aspect-ratio:auto;min-height:min(906px,calc((100vw - 40px)*1.333));height:auto}.studio-cover-page.art .cover-polaroid img{max-height:325px}.studio-cover-page.art .studio-note{padding-top:12px;margin:12px 0 0}.studio-cover-page.art .studio-art-cover-grid{gap:20px;margin-top:3px}.studio-cover-page.art .studio-headline{font-size:clamp(30px,5.7vw,56px)}.studio-page-inner{flex:1 0 auto}.studio-cover-page.luxury .studio-page-inner,.studio-hero .studio-page-inner{flex:1}.studio-page:not(.studio-cover-page):not(.studio-hero){overflow:visible}}\n@media screen and (max-width:550px){.studio-cover-page.art .studio-art-cover-grid{gap:12px}.studio-cover-page.art .cover-polaroid img{max-height:250px}}\n\n.portable-header{position:sticky;top:0;z-index:10;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:15px max(16px,calc((100vw - 760px)/2));background:#f5f1e9ee;border-bottom:1px solid #e5dfd4;backdrop-filter:blur(12px);font-size:12px}.portable-header strong{letter-spacing:.2em}.portable-nav{position:static}.portable-nav a{color:inherit;text-decoration:none;padding:7px 10px;border:1px solid #d5ccbd;border-radius:20px;font-size:12px}.portable-footer{text-align:center;color:#77766f;font-size:13px;line-height:1.6}.portable-header span{text-align:right}.studio-reading main{max-width:800px}.studio-page{scroll-margin-top:70px!important}@media print{.portable-header,.portable-nav,.portable-footer{display:none!important}.studio-reading main{max-width:none!important}}\n/* EVOKE V6.2: Six visual collections and the page designer. */\n.v62-collections{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.v62-collections .template-choice{min-width:0;text-align:left;overflow:hidden}.v62-collections .template-choice small{font-size:11px;line-height:1.4;display:block}.v62-collections .template-swatch{display:flex;flex-direction:column;justify-content:space-between;align-items:flex-start;aspect-ratio:3/4;position:relative;overflow:hidden;padding:10px;gap:6px;border-radius:4px;text-align:left;background:var(--c-paper);color:var(--c-ink)}.v62-mini-title{font:700 clamp(17px,3vw,31px)/.95 Georgia,serif;letter-spacing:-.05em;overflow-wrap:anywhere;z-index:1}.v62-mini-photo{display:block;width:100%;height:44%;background:linear-gradient(140deg,#d4bd81,#667a74 54%,#463b37);border:1px solid currentColor}.v62-collections .collection-art .v62-mini-photo{border:6px solid white;transform:rotate(4deg);width:74%;align-self:end}.v62-collections .collection-luxury .v62-mini-photo{background:linear-gradient(145deg,#694a2d,#1d1b19 45%,#b49860);border:0}.v62-collections .collection-travel .v62-mini-photo{border:5px solid white;background:linear-gradient(150deg,#81aabb,#e8d0a4 55%,#6b8069);transform:rotate(-3deg)}.v62-collections .collection-sound .v62-mini-photo{background:linear-gradient(145deg,#e84f39,#141419 60%,#9cd048);border:0}.v62-collections .collection-sound .v62-mini-title,.v62-collections .collection-professional .v62-mini-title{font-family:Arial,sans-serif;font-weight:900;text-transform:uppercase}.v62-collections .collection-taste .v62-mini-photo{background:radial-gradient(ellipse at 60% 40%,#d1a878 0 25%,#e8e1c7 26% 38%,#516446 40% 67%,#b28a64 68%);border-radius:48% 48% 0 0}.v62-collections .collection-professional .v62-mini-photo{background:linear-gradient(90deg,#c7d7de 0 30%,#698795 30% 42%,#edf0ed 42% 60%,#335873 60%);border:0}.collection-art{--c-paper:#eee5d2;--c-ink:#29231d;--c-accent:#a83c31}.collection-luxury{--c-paper:#10100f;--c-ink:#f2ecdf;--c-accent:#d1b17a}.collection-travel{--c-paper:#f6f1e4;--c-ink:#243f49;--c-accent:#2f7288}.collection-sound{--c-paper:#18191c;--c-ink:#f6f4e8;--c-accent:#d8f15a}.collection-taste{--c-paper:#faf3e6;--c-ink:#303b2b;--c-accent:#8b593b}.collection-professional{--c-paper:#f0f3f5;--c-ink:#172e47;--c-accent:#36758e}\n.publication-page.studio-page.collection-travel,.publication-page.studio-page.collection-sound,.publication-page.studio-page.collection-taste,.publication-page.studio-page.collection-professional{--studio-accent:var(--c-accent);--studio-paper:var(--c-paper);--studio-text:var(--c-ink);--studio-rule:var(--c-accent);background:var(--studio-paper);color:var(--studio-text);background-image:none}.studio-page.collection-travel:not(.studio-hero){background-image:linear-gradient(90deg,transparent 97%,#2f728818 97%),linear-gradient(0deg,transparent 97%,#2f728818 97%);background-size:27px 27px}.studio-page.collection-travel .studio-headline{font-style:italic}.studio-page.collection-travel .studio-headline:after{background:var(--studio-accent);height:3px;transform:none;width:24%}.studio-page.collection-travel .studio-photo.taped{transform:rotate(-1deg);border:1px solid #bdc5bd}.studio-page.collection-travel .studio-photo.taped:before{display:none}.studio-page.collection-travel .studio-quote{background:#dce7e8;border-left:3px solid var(--studio-accent);color:var(--studio-accent)}\n.studio-page.collection-sound .studio-headline,.studio-page.collection-professional .studio-headline{font-family:Arial,Helvetica,sans-serif;font-weight:850;letter-spacing:-.07em}.studio-page.collection-sound .studio-headline{text-transform:uppercase;line-height:.95}.studio-page.collection-sound .studio-quote{font-family:Arial,sans-serif;font-style:normal;font-weight:800}.studio-page.collection-sound .studio-overline{letter-spacing:.13em}.studio-page.collection-sound .studio-photo img{border:2px solid #e8e9df}.studio-page.collection-sound .studio-toc>div{border-color:#d8f15a33}.studio-page.collection-taste .studio-headline{font-weight:400;letter-spacing:-.055em}.studio-page.collection-taste .studio-headline:after{width:20%;height:1px;background:var(--studio-accent);transform:none;margin-top:12px}.studio-page.collection-taste .studio-quote{color:var(--studio-accent);background:#d6bd942a;border-left:1px solid currentColor}.studio-page.collection-professional .studio-headline:after{height:4px;width:50px;background:var(--studio-accent);transform:none}.studio-page.collection-professional .studio-quote{color:var(--studio-accent);background:#c9dce6;border-left:4px solid currentColor;font-family:Arial,sans-serif;font-style:normal}.studio-page:is(.collection-taste,.collection-professional) .studio-photo.taped,.studio-page:is(.collection-taste,.collection-professional) .gallery-photo{transform:none;padding:0;box-shadow:none;background:transparent;color:inherit}.studio-page:is(.collection-taste,.collection-professional) .studio-photo.taped:before{display:none}.studio-page.studio-motion:is(.collection-travel,.collection-taste,.collection-professional) .studio-video-wrap{transform:none}\n.collection-masthead{font:700 clamp(23px,5vw,47px)/1 Georgia,serif;letter-spacing:-.055em;margin:4px 0 20px;overflow-wrap:anywhere}.collection-cover-main{display:flex;flex:1;flex-direction:column;gap:18px}.collection-cover-photo img{aspect-ratio:4/3;width:100%;max-height:450px;object-fit:cover}.collection-cover-copy{margin-top:auto}.collection-cover-end{display:flex;justify-content:space-between;gap:10px;border-top:1px solid var(--studio-rule);padding:10px 0 0;margin-top:18px;font:700 9px/1.4 system-ui,sans-serif;letter-spacing:.13em;text-transform:uppercase}.collection-travel .collection-cover-photo{padding:9px 9px 22px;background:#fffefa;box-shadow:0 3px 12px #243f4930;transform:rotate(-1.6deg);margin:7px}.collection-travel .collection-cover-end{border:1px dashed var(--studio-accent);padding:10px}.collection-travel .collection-masthead{font-style:italic;color:var(--studio-accent)}.collection-sound .collection-masthead{font:900 clamp(28px,6.5vw,72px)/.9 Arial,sans-serif;letter-spacing:-.08em;text-transform:uppercase;color:var(--studio-accent)}.collection-sound .collection-cover-photo img{aspect-ratio:1.45;max-height:380px}.collection-sound .collection-cover-copy{border-left:7px solid var(--studio-accent);padding-left:14px}.collection-sound .collection-cover-end{border-top:5px solid var(--studio-accent)}.collection-taste .collection-cover-main{align-items:center;text-align:center;gap:12px}.collection-taste .collection-masthead{text-align:center;font-style:italic}.collection-taste .collection-cover-photo{width:80%;max-width:400px}.collection-taste .collection-cover-photo img{aspect-ratio:4/5;border-radius:48% 48% 2px 2px}.collection-taste .collection-cover-copy .studio-headline:after{margin:12px auto}.collection-professional .collection-masthead{font:900 clamp(24px,5.6vw,50px)/1 Arial,sans-serif;letter-spacing:-.065em}.collection-professional .collection-cover-main{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:center;border-top:5px solid var(--studio-accent);padding-top:16px}.collection-professional .collection-cover-photo img{aspect-ratio:3/4}.collection-professional .collection-cover-copy{margin:0}.collection-professional .collection-cover-copy .studio-headline{font-size:clamp(22px,3.8vw,35px)}.collection-professional .collection-cover-end{background:#172e47;color:white;padding:13px;border:0}\n/* Individual page overrides are applied to the live reader and exported magazine. */\n.publication-page.studio-page.tone-paper{--studio-paper:#faf6ed;--studio-text:#282925;--studio-accent:#755844;--studio-rule:#c7bcaa;background:#faf6ed;color:#282925;background-image:none}.publication-page.studio-page.tone-ink{--studio-paper:#15191e;--studio-text:#f6f1e6;--studio-accent:#d9bd80;--studio-rule:#82765d;background:#15191e;color:#f6f1e6;background-image:none}.studio-page:is(.tone-paper,.tone-ink) .studio-quote{color:var(--studio-accent);background:transparent;border-color:var(--studio-accent)}.studio-page.fit-contain .studio-photo img{object-fit:contain;background:#191c1c}.studio-page.fit-top .studio-photo img{object-position:center top}.studio-page.fit-bottom .studio-photo img{object-position:center bottom}.studio-essay{margin:auto 0;max-width:100%}.studio-essay .studio-body{font-size:clamp(16px,2.2vw,20px);line-height:1.75}.studio-essay .studio-body:first-letter{font-size:2em;font-family:Georgia,serif;color:var(--studio-accent)}\n.v62-designer-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:18px;align-items:start;margin-top:14px}.v62-page-controls{min-width:0}.v62-order-actions{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0 18px}.v62-page-controls .field{margin-bottom:13px}.v62-page-controls .field select{width:100%;min-width:0}.v62-page-preview{min-width:0;background:#e4ddd0;border-radius:10px;padding:8px;container-type:inline-size;overflow:hidden}.v62-page-preview .studio-page{width:100%;min-height:0;aspect-ratio:3/4;margin:0;padding:16px;box-shadow:none;overflow:visible}.v62-page-preview .studio-page.studio-hero,.v62-page-preview .studio-cover-page.luxury{overflow:hidden}.v62-page-preview .studio-headline{font-size:clamp(20px,8cqw,38px)!important;margin:8px 0!important}.v62-page-preview .studio-body{font-size:clamp(9px,3cqw,13px);line-height:1.45}.v62-page-preview .studio-photo img{max-height:200px}.v62-page-preview .studio-cover-media .studio-photo img,.v62-page-preview .studio-hero-image .studio-photo img{max-height:none}.v62-page-preview .studio-cover-page.luxury .studio-cover-media,.v62-page-preview .studio-hero .studio-hero-image{inset:-16px -16px -40px}.v62-page-preview .studio-masthead{font-size:clamp(30px,15cqw,66px)}.v62-page-preview .studio-cover-copy,.v62-page-preview .studio-hero-copy{padding-top:35px}.v62-page-preview .studio-diary-mark,.v62-page-preview .studio-note,.v62-page-preview .studio-subtitle,.v62-page-preview .studio-quote{font-size:clamp(11px,4.8cqw,20px)}.v62-page-preview .studio-overline,.v62-page-preview .studio-cover-top,.v62-page-preview .studio-footer{font-size:7px;letter-spacing:.07em;margin-bottom:8px}.v62-page-preview .studio-photo figcaption,.v62-page-preview .studio-cover-context,.v62-page-preview .studio-art-cover-grid>div{font-size:11px}.v62-page-preview .studio-art-cover-grid{gap:9px}.v62-page-preview .studio-motion .studio-video-print{display:block}.v62-page-preview .studio-video-print img{display:block;max-width:100%;max-height:220px;object-fit:contain}.v62-page-preview .studio-video-print p{font-size:10px}.v62-page-preview .studio-video-status{display:none}.v62-page-preview .collection-masthead{font-size:clamp(16px,7cqw,30px)}.v62-page-preview .collection-cover-end{font-size:7px}.v62-page-preview .studio-split,.v62-page-preview .studio-opening-copy{grid-template-columns:1fr;gap:6px}.v62-page-preview .studio-ending .studio-page-inner{min-height:0}.v62-page-preview .studio-toc{grid-template-columns:1fr;margin:8px 0}.v62-page-preview .studio-toc>div{padding:4px 0}.v62-page-preview .studio-toc>div span:last-child{font-size:9px}.v62-page-preview .studio-toc>div span:first-child{font-size:12px}\n@media(max-width:600px){.v62-collections{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.v62-designer-grid{grid-template-columns:1fr}.collection-professional .collection-cover-main{grid-template-columns:1fr}.collection-professional .collection-cover-photo img{aspect-ratio:4/3;max-height:230px}.collection-taste .collection-cover-photo img{max-height:290px}}@media print{.v62-designer{display:none!important}.collection-cover-photo img{max-height:125mm}.studio-page.collection-professional .collection-cover-main{grid-template-columns:1.1fr .9fr}.studio-page.tone-paper,.studio-page.tone-ink{print-color-adjust:exact}}\n";

  function portableCover(){return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 800 1000"><rect width="800" height="1000" fill="#211e20"/><g fill="none" stroke="#c6a674" opacity=".8">${Array.from({length:10},(_,i)=>`<ellipse cx="400" cy="470" rx="${70+i*26}" ry="${96+i*33}"/>`).join('')}</g><text x="400" y="490" font-family="Georgia" font-size="80" text-anchor="middle" fill="#f4e8d1">E V O K E</text><text x="400" y="925" font-family="sans-serif" font-size="16" letter-spacing="3" text-anchor="middle" fill="#e4cda1">A MOMENT TO KEEP</text></svg>`);}
  const portableImage = s => typeof s==='string' && /^data:image\/(?:jpeg|png|webp|gif|avif);base64,[A-Za-z0-9+/=\r\n]+$/i.test(s);
  function readBlobData(blob,mime){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve('data:'+mime+';base64,'+String(reader.result).split(',')[1]);reader.onerror=()=>reject(new Error('Could not read the saved video.'));reader.readAsDataURL(blob);});}
  function videoMime(blob,clip){const known={'video/mp4':'video/mp4','video/webm':'video/webm','video/quicktime':'video/quicktime','video/x-m4v':'video/mp4'};return known[String(blob.type).toLowerCase().split(';')[0]]||({mp4:'video/mp4',m4v:'video/mp4',webm:'video/webm',mov:'video/quicktime'}[String(clip.name||'').split('.').pop().toLowerCase()]);}
  async function createPortableMagazine(story){
    const clips=story.clips||[];
    if(clips.length>MAX_CLIPS)throw new Error('Too many clips. Reduce the story to three videos.');
    const normalized={...story,photos:(story.photos||[]).map(s=>portableImage(s)?s:portableCover()),clips:clips.map(c=>({...c,poster:portableImage(c.poster)?c.poster:portableCover()}))};
    // Build from trusted markup generators, not from the live DOM. User text is escaped.
    const pages=buildPublicationPages(normalized,true);
    const template=document.createElement('template');template.innerHTML=pages.join('');
    template.content.querySelectorAll('img').forEach(img=>{const s=img.getAttribute('src');if(!portableImage(s)&&s!==portableCover())img.setAttribute('src',portableCover());img.removeAttribute('data-fallback');});
    for(const video of template.content.querySelectorAll('video[data-clip-id]')){
      const clip=clips.find(c=>c.id===video.dataset.clipId);
      if(!clip)throw new Error('A video is missing from this story.');
      const blob=await clipStore('readonly',store=>store.get(clip.id));
      if(!(blob instanceof Blob)||!blob.size||blob.size>VIDEO_LIMIT)throw new Error('A saved video is unavailable. Re-add the clip before exporting.');
      const mime=videoMime(blob,clip);if(!mime)throw new Error('Unsupported video format. Use MP4 or WebM.');
      video.setAttribute('src',await readBlobData(blob,mime));video.setAttribute('preload','none');video.removeAttribute('data-clip-id');
      if(!portableImage(video.getAttribute('poster')))video.setAttribute('poster',portableCover());
      video.parentElement.querySelector('.studio-video-status').textContent='Press play to relive the moment. Playback depends on your browser.';
    }
    const title=String(story.title||'Untitled story');
    const html=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; media-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>${escapeHtml(title)} | EVOKE</title><style>${PORTABLE_CSS}</style></head><body class="studio-reading"><header class="portable-header print-hide"><strong>EVOKE</strong><span>Living magazine · ${pages.length} pages</span></header><main><nav class="studio-page-nav portable-nav print-hide" aria-label="Go to page">${pages.map((_,i)=>`<a href="#story-page-${i+1}">${String(i+1).padStart(2,'0')}</a>`).join('')}</nav><div class="preview-book">${template.innerHTML}</div><p class="portable-footer print-hide">Discover events, experience them, and transform those experiences into beautiful living magazines.</p></main></body></html>`;
    const filename=(title.normalize('NFKD').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,70)||'My-story')+'-EVOKE.html';
    return new File([html],filename,{type:'text/html'});
  }
  function openMagazineExport(){if(!storyDraft||exportBusy)return;preparedMagazine=null;$('#modalRoot').innerHTML=`<div class="modal-backdrop" data-close-modal><div class="modal" role="dialog" aria-modal="true" aria-labelledby="exportTitle"><button class="modal-close" data-close-modal aria-label="Close">×</button><p class="eyebrow">EVOKE · LIVING MAGAZINES</p><h2 id="exportTitle">Take your story anywhere.</h2><p>Export a read-only HTML magazine with your photographs, writing and playable videos. It works offline in compatible browsers, without an EVOKE account. It is not a public link.</p><p class="form-hint">Only your uploaded media is embedded. A neutral EVOKE illustration replaces external event covers. Share only memories and media you have permission to distribute. Anyone who receives the file can keep a copy.</p><label class="studio-contents"><input type="checkbox" id="exportConsent"> I am ready to export this story and its media.</label><div class="modal-actions"><button class="button button-full" data-action="prepare-magazine">Prepare magazine</button></div><p class="tiny-note" id="exportStatus" role="status">Video files can make magazines large; MP4 is recommended for sharing.</p></div></div>`;}
  async function prepareMagazine(){if(exportBusy||!storyDraft)return;if(!$('#exportConsent')?.checked){toast('Confirm that you want to export your story.');return;}exportBusy=true;const button=$('[data-action=prepare-magazine]');button.disabled=true;$('#exportStatus').textContent='Preparing your magazine and embedding video files…';try{const file=await createPortableMagazine(storyDraft);preparedMagazine=file;const shareable=typeof navigator.canShare==='function'&&navigator.canShare({files:[file]});$('.modal-actions').innerHTML=`<button class="button button-full" data-action="download-magazine">Download magazine (.html)</button>${shareable?'<button class="button button-outline button-full" data-action="native-share-magazine">Share file…</button>':''}`;$('#exportStatus').textContent=`Ready · ${(file.size/1048576).toFixed(2)} MB. Open the downloaded file in a browser. Attach it to email or messaging if supported; some apps block HTML attachments.`;}catch(e){$('#exportStatus').textContent=e?.message||'Could not prepare your magazine.';button.disabled=false;}finally{exportBusy=false;}}
  function downloadMagazine(){if(!preparedMagazine)return;const url=URL.createObjectURL(preparedMagazine),link=document.createElement('a');link.href=url;link.download=preparedMagazine.name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);toast('Magazine download requested.');}
  async function nativeShareMagazine(){if(!preparedMagazine||!navigator.canShare?.({files:[preparedMagazine]})){toast('Download the magazine and share the file manually.');return;}try{await navigator.share({files:[preparedMagazine],title:'EVOKE living magazine'});}catch(e){if(e.name!=='AbortError')toast('Sharing is unavailable. Download the file instead.');}}

  function renderPreview() {
    clearVideoPreviews();
    const pages = buildPublicationPages(storyDraft);
    $('#view-preview').innerHTML = `<div class="preview-toolbar print-hide"><div class="studio-toolbar-left"><button class="button button-outline button-small" data-nav="story">← Edit</button><button class="button button-outline button-small" data-nav="library">My stories</button></div><div><span class="muted small">${pages.length} pages · ${escapeHtml(collection(storyDraft.template).name)}</span></div><div class="studio-toolbar-left"><button class="button button-outline button-small" data-action="export-pdf">Export PDF</button><button class="button button-small" data-action="share-magazine">Share magazine</button></div></div><div class="studio-page-nav print-hide" aria-label="Jump to page">${pages.map((_,i)=>`<button type="button" data-page-jump="${i+1}" aria-label="Go to page ${i+1}">${String(i+1).padStart(2,'0')}</button>`).join('')}</div><div class="preview-book">${pages.join('')}</div><div class="form-actions print-hide"><button class="button button-outline" data-action="save-story">Save draft</button>${cloudUser?'<button class="button button-outline" data-action="cloud-save-current">Save to cloud</button>':''}${cloudUser?'<button class="button" data-action="pub-open">Publish online ↗</button>':'<button class="button" data-nav="profile">Sign in to publish</button>'}</div><p class="muted small print-hide" style="text-align:center">Share magazine exports a portable HTML file. PDF export uses still frames. Publish online creates a separate edition with its own link; private drafts stay private.</p>`;
    showView('preview');hydrateStoryVideos();
  }

  function renderPlans(){const plans=savedPlans();return `<section class="journey-plans"><div class="section-heading"><div><p class="eyebrow">YOUR NEXT EXPERIENCE</p><h2>My plans</h2></div><button class="text-button" data-nav="discover">Discover events →</button></div>${plans.length?plans.map(p=>{const e=canonicalEvent(p.id)||p.event;if(!e)return '';return `<div class="plan-row"><div><strong>${escapeHtml(e.title)}</strong><small>${escapeHtml(eventDateText(e))} · ${escapeHtml(e.venue||e.city||'')}</small></div><div class="plan-actions">${canonicalEvent(p.id)?`<button class="button button-outline button-small" data-event="${escapeHtml(e.id)}">View</button>`:''}<button class="button button-small" data-action="remember-event" data-event-id="${escapeHtml(p.id)}">Make magazine</button><button class="studio-icon" data-action="remove-plan" data-event-id="${escapeHtml(p.id)}" aria-label="Remove saved event">×</button></div></div>`;}).join(''):'<p class="muted small">Save an event you want to experience. It will be waiting here when you are ready to make a story.</p>'}</section>`;}
  function rememberEvent(id){const e=canonicalEvent(id)||savedPlans().find(p=>p.id===id)?.event;if(!e){toast('This event is no longer available. Choose another event.');return;}const previous=read(STORAGE.stories).find(s=>s.status!=='published'&&(s.eventId===id||sameEvent(s.eventId,e)));if(previous){startStory(previous.eventId,previous);return;}startStory(e.id);storyDraft.eventSnapshot=eventSnapshot(e);storyDraft.title=e.title.slice(0,70);storyDraft.subtitle=[e.venue,e.city].filter(Boolean).join(' · ').slice(0,120);renderStoryCreator();}
  function renderLibrary() {
    const stories = read(STORAGE.stories);
    const reviews = read(STORAGE.reviews);
    $('#view-library').innerHTML = `<div class="screen-header"><div><p class="eyebrow">YOUR PERSONAL COLLECTION</p><h1>My Stories</h1><p>Plan your experiences, then turn them into magazines.</p></div></div>${renderPlans()}${cloudLibraryPanel()}${publicationsPanel()}
      <div class="section-heading"><div><h2>Stories</h2><p class="muted small">${stories.length} saved on this device</p></div><button class="button button-small" data-action="choose-create-story">＋ New story</button></div>
      ${stories.length ? `<div class="library-grid">${stories.map(story=>`<article class="library-card" data-edit-story="${story.id}" tabindex="0" role="button"><div class="story-cover ${collection(story.template).base==='luxury'?'luxury-cover':'art-cover'} collection-${collectionId(story.template)}" style="background-image:linear-gradient(0deg,rgba(0,0,0,.25),transparent),url('${(story.coverPhoto===-1?'':story.photos?.[story.coverPhoto||0])||''}')"><span>${escapeHtml(collection(story.template).mast)}</span><strong>${escapeHtml(story.title||'Untitled story')}</strong></div><h3>${escapeHtml(story.title||'Untitled story')}</h3><p>Device draft · ${escapeHtml(collection(story.template).name)}</p></article>`).join('')}</div>` : `<div class="empty-state"><div class="empty-icon">✳</div><h3>Your first story is waiting.</h3><p>Choose an event, add your photographs and create a publication that feels like you.</p><button class="button" data-action="choose-create-story">Create your first story</button></div>`}
      <section class="content-section"><div class="section-heading"><div><h2>Your reviews</h2><p class="muted small">${reviews.length} saved reviews</p></div></div>${reviews.length ? `<div class="review-list">${reviews.map(review=>reviewCard(review)).join('')}</div>` : `<div class="review-empty"><p>Your event reviews will appear here.</p></div>`}</section>`;
  }

  // V7.0 account library: explicit cloud snapshots, scoped local caches.
  let cloudClient=null, cloudUser=null, cloudRows=[], cloudLoaded=false, cloudBusy=false, cloudError='', cloudRecovery=false, cloudStarting=true, authInProgress=false;
  const cloudConfigured=()=>Boolean(window.EVOKE_CLOUD_CONFIG?.enabled);
  const cloudApi=()=>window.EvokeCloud;
  const cloudStatus=(text)=>{const el=$('#cloudProgressText');if(el)el.textContent=text;};
  function cloudLock(text){
    if(cloudBusy||videoBusy||photoBusy||exportBusy)return false;
    cloudBusy=true;const el=document.createElement('div');el.id='cloudProgress';el.className='cloud-progress-overlay';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.innerHTML='<div class="cloud-progress-card"><span class="eyebrow">PRIVATE CLOUD LIBRARY</span><h2>Working on your magazine</h2><p id="cloudProgressText" role="status" aria-live="polite"></p><p class="muted small">Keep this tab open. Your saved device copy will not be deleted.</p></div>';document.body.append(el);cloudStatus(text);$('.app-frame').inert=true;$('#modalRoot').inert=true;return true;
  }
  function cloudUnlock(){cloudBusy=false;$('#cloudProgress')?.remove();$('.app-frame').inert=false;$('#modalRoot').inert=false;}
  function setCloudUser(user){
    const next=user?.id||'';if(next===cloudUid&&cloudUser?.email===user?.email)return;
    clearCompose();clearVideoPreviews();storyDraft=null;storyPhotos=[];reviewPhotos=[];selectedMoods=[];selectedRating=0;preparedMagazine=null;closeModal();
    for(const view of ['event','review','story','preview','library','profile'])$('#view-'+view).replaceChildren();
    cloudUid=next;cloudUser=user||null;cloudRows=[];cloudLoaded=false;publicationRows=[];publicationLoaded=false;publicationError='';publishingStoryId='';
    for(let i=events.length-1;i>=0;i--)if(events[i].manual)events.splice(i,1);
    events.push(...manualEvents());selectedEventId=events[0].id;
    $('.avatar-button').textContent=user?.email?.slice(0,1).toUpperCase()||'M';
    renderDiscover();renderProfile();showView('profile');
  }
  function refreshCloudView(){if(currentView==='profile')renderProfile();else if(currentView==='library')renderLibrary();}
  async function initCloud(){
    try{
      if(!cloudConfigured())return;
      cloudClient=await cloudApi().connect(window.EVOKE_CLOUD_CONFIG);
      if(!cloudClient)return;
      cloudClient.auth.onAuthStateChange((event,session)=>{
        if(event==='PASSWORD_RECOVERY')cloudRecovery=true;
        if(cloudStarting||authInProgress)return;
        if(event==='SIGNED_OUT'&&cloudUid){location.reload();return;}
        if(event==='SIGNED_IN'&&session?.user?.id!==cloudUid){location.reload();return;}
        if(event==='PASSWORD_RECOVERY')setTimeout(async()=>{
          try{const r=await cloudClient.auth.getUser();if(!r.error&&r.data?.user&&r.data.user.id===session?.user?.id){if(cloudUid!==r.data.user.id)setCloudUser(r.data.user);renderProfile();showView('profile');}}catch{}
        },0);
      });
      const session=await cloudClient.auth.getSession();if(session.error)throw session.error;
      if(session.data?.session){const r=await cloudClient.auth.getUser();if(r.error||!r.data?.user)throw Error('Could not verify the account. Local guest mode is available.');cloudUid=r.data.user.id;cloudUser=r.data.user;events.splice(0,events.length,...events.filter(e=>!e.manual),...manualEvents());$('.avatar-button').textContent=cloudUser.email?.slice(0,1).toUpperCase()||'M';}
    }catch(e){cloudError=e?.message||'Cloud service unavailable.';cloudUid='';cloudUser=null;}
    finally{cloudStarting=false;}
  }
  const authRedirect=()=>new URL('./',location.href).href;
  function cloudAuthPanel(){
    if(!cloudConfigured())return `<section class="cloud-panel"><p class="eyebrow">EVOKE CLOUD · NOT CONNECTED</p><h2>Your private creative space</h2><p>Your local editor is available. The website owner must connect a Supabase project before account sign-in and cloud storage are enabled.</p></section>`;
    if(!cloudClient)return `<section class="cloud-panel"><p class="eyebrow">EVOKE CLOUD · UNAVAILABLE</p><h2>Continue locally</h2><p>${escapeHtml(cloudError||'Account service is not available right now.')}</p><button class="button button-outline" data-action="cloud-reload">Retry connection</button></section>`;
    if(cloudRecovery&&cloudUser)return `<section class="cloud-panel"><p class="eyebrow">ACCOUNT RECOVERY</p><h2>Set a new password</h2><form id="cloudRecoveryForm"><div class="field"><label>New password<input type="password" name="password" autocomplete="new-password" required minlength="8" maxlength="128"></label></div><button class="button button-full">Update password</button></form></section>`;
    if(cloudUser)return `<section class="cloud-panel"><p class="eyebrow">PRIVATE ACCOUNT · CONNECTED</p><h2>Your EVOKE account</h2><p class="cloud-email">${escapeHtml(cloudUser.email||'Signed in')}</p><p>Cloud magazines are private. Your local account library is separate from guest mode and other signed-in accounts.</p><div class="cloud-actions"><button class="button" data-nav="library">Open my library</button><button class="button button-outline" data-action="cloud-signout">Sign out</button></div><p class="form-hint">Sign-out hides account drafts in this browser but does not erase the local cache or delete cloud files. Use a private device.</p></section>`;
    return `<section class="cloud-panel"><p class="eyebrow">EVOKE CLOUD · PRIVATE LIBRARY</p><h2>Your stories, wherever you go.</h2><p>Sign in to save a magazine and its original short videos to your private account, then open it on another device.</p><form id="cloudAuthForm"><div class="field"><label>Email<input type="email" name="email" autocomplete="email" required maxlength="254" placeholder="you@example.com"></label></div><div class="field"><label>Password<input type="password" name="password" autocomplete="current-password" required minlength="8" maxlength="128" placeholder="At least 8 characters"></label></div><div class="cloud-actions"><button class="button" type="submit" value="signin">Sign in</button>${window.EVOKE_CLOUD_CONFIG?.allowSignup?'<button class="button button-outline" type="submit" value="signup">Create account</button>':''}</div><button class="text-button" type="button" data-action="cloud-reset">Forgot password?</button><p class="form-hint" id="cloudAuthMessage" role="status">${escapeHtml(cloudError||(window.EVOKE_CLOUD_CONFIG?.allowSignup?'Email confirmation may be required.':'Private pilot: the owner creates test accounts.')+' Guest stories stay on this device until you choose to copy them into your account.')}</p></form></section>`;
  }
  async function authSubmit(form,mode){
    if(!cloudClient||cloudBusy)return;
    if(mode==='signup'&&!window.EVOKE_CLOUD_CONFIG?.allowSignup){toast('New accounts are currently limited to the private pilot.');return;}
    const fd=new FormData(form),email=String(fd.get('email')||'').trim(),password=String(fd.get('password')||'');
    if(!cloudLock(mode==='signup'?'Creating your account…':'Signing in…'))return;
    authInProgress=true;
    try{
      const r=mode==='signup'?await cloudClient.auth.signUp({email,password,options:{emailRedirectTo:authRedirect()}}):await cloudClient.auth.signInWithPassword({email,password});
      if(r.error)throw r.error;
      if(!r.data?.session){cloudError='Check your email to confirm the account, then sign in.';renderProfile();return;}
      const verified=await cloudClient.auth.getUser();if(verified.error||!verified.data?.user)throw Error('Account verification failed. Try signing in again.');setCloudUser(verified.data.user);cloudError='';renderProfile();toast('Signed in. Your cloud library is private.');
    }catch(e){cloudError=e?.message||'Sign-in failed.';renderProfile();}finally{authInProgress=false;cloudUnlock();}
  }
  async function recoverPassword(){const form=$('#cloudAuthForm'),email=form?.elements.email;if(!cloudClient||!email||!email.reportValidity())return;if(!cloudLock('Requesting password reset…'))return;try{const r=await cloudClient.auth.resetPasswordForEmail(email.value.trim(),{redirectTo:authRedirect()});if(r.error)throw r.error;cloudError='If this email has an account, check it for the reset link. Open the link in the same browser.';}catch(e){cloudError=e?.message||'Reset failed.';}finally{cloudUnlock();renderProfile();}}
  async function updatePassword(form){if(!cloudClient||!cloudUser||!cloudRecovery||!cloudLock('Updating your password…'))return;try{const r=await cloudClient.auth.updateUser({password:String(new FormData(form).get('password'))});if(r.error)throw r.error;cloudRecovery=false;toast('Password updated.');}catch(e){toast(e?.message||'Password update failed.');}finally{cloudUnlock();renderProfile();}}
  async function cloudSignout(){if(!cloudClient||!cloudUser||!confirm('Sign out of this EVOKE account? Saved local drafts will be hidden, not deleted.')||!cloudLock('Signing out…'))return;authInProgress=true;try{const r=await cloudClient.auth.signOut({scope:'local'});if(r.error)throw r.error;cloudRecovery=false;cloudError='';setCloudUser(null);}catch(e){toast(e?.message||'Could not sign out.');}finally{authInProgress=false;cloudUnlock();}}
  function cloudLibraryPanel(){
    if(!cloudUser)return `<section class="cloud-panel cloud-library"><p class="eyebrow">YOUR PRIVATE CLOUD LIBRARY</p><h2>Continue on another device.</h2><p>${cloudConfigured()?'Sign in to save or open your magazines in your account.':'Cloud connection is not configured yet. Your existing local stories remain available.'}</p><button class="button button-outline" data-nav="profile">${cloudConfigured()?'Sign in or create account':'Account settings'}</button>${read(STORAGE.stories).length?`<details class="cloud-guest"><summary>Manage device drafts</summary>${read(STORAGE.stories).map(s=>`<div class="cloud-row"><strong>${escapeHtml(s.title||'Untitled story')}</strong><button class="button button-outline button-small cloud-delete" data-action="cloud-delete-local" data-cloud-id="${escapeHtml(s.id)}">Remove device copy</button></div>`).join('')}</details>`:''}</section>`;
    const locals=read(STORAGE.stories),guest=readAt('',STORAGE.stories),rows=cloudRows;
    const localRows=locals.map(s=>`<div class="cloud-row"><div><strong>${escapeHtml(s.title||'Untitled story')}</strong><small>${escapeHtml(collection(s.template).name)} · ${s.cloudVersion?'Previously saved to cloud':'Device draft'}${s.cloudSavedAt?' · '+escapeHtml(dateLabel(s.cloudSavedAt)):''}</small></div><div class="cloud-actions"><button class="button button-small" data-action="cloud-save-local" data-cloud-id="${escapeHtml(s.id)}">Save to cloud</button><button class="button button-outline button-small" data-action="cloud-fork" data-cloud-id="${escapeHtml(s.id)}">Duplicate</button><button class="button button-outline button-small cloud-delete" data-action="cloud-delete-local" data-cloud-id="${escapeHtml(s.id)}">Remove device copy</button></div></div>`).join('');
    const onlineRows=rows.map(s=>`<div class="cloud-row"><div><strong>${escapeHtml(s.title)}</strong><small>${escapeHtml(collection(s.collection).name)} · ${escapeHtml(dateLabel(s.updated_at))} · ${(Number(s.media_bytes)/1048576).toFixed(1)} MiB media</small></div><div class="cloud-actions"><button class="button button-small" data-action="cloud-open" data-cloud-id="${escapeHtml(s.story_id)}">Open / edit</button><button class="button button-outline button-small cloud-delete" data-action="cloud-delete" data-cloud-id="${escapeHtml(s.story_id)}" data-cloud-version="${escapeHtml(s.version)}">Delete cloud copy</button></div></div>`).join('');
    return `<section class="cloud-panel cloud-library"><p class="eyebrow">YOUR PRIVATE CLOUD LIBRARY</p><h2>Magazines across devices</h2><p class="cloud-email">${escapeHtml(cloudUser.email||'Signed in')}</p><div class="cloud-actions"><button class="button button-outline button-small" data-action="cloud-refresh">Refresh cloud library</button></div><p class="form-hint" role="status">${escapeHtml(cloudError||(cloudLoaded?(rows.length+' cloud magazine'+(rows.length===1?'':'s')+' listed (up to 100).'):'Refresh to retrieve your cloud magazines.'))}</p>${onlineRows||'<p class="muted small">No cloud magazines loaded.</p>'}<h3>Save device drafts</h3>${localRows||'<p class="muted small">Create a story or open a cloud copy to begin.</p>'}<p class="form-hint">Saving is explicit. Cloud copies are private. If another device has saved a newer version, open that version or duplicate your local draft; it will not be overwritten silently.</p>${guest.length?`<details class="cloud-guest"><summary>Copy existing guest stories (${guest.length})</summary><p class="form-hint">Copy a guest draft, including its available photos and videos, into this account's local library. Nothing uploads until you choose Save to cloud. The original guest draft stays unchanged.</p>${guest.map(s=>`<div class="cloud-row"><strong>${escapeHtml(s.title||'Untitled story')}</strong><button class="button button-outline button-small" data-action="cloud-copy-guest" data-cloud-id="${escapeHtml(s.id)}">Copy to account</button></div>`).join('')}</details>`:''}</section>`;
  }
  async function refreshCloudRows(){if(!cloudUser||!cloudClient)return;const owner=cloudUid;try{const rows=await cloudApi().list(cloudClient,owner);if(owner!==cloudUid)return;cloudRows=rows;cloudLoaded=true;cloudError='';}catch(e){if(owner!==cloudUid)return;cloudError=e?.message||'Cloud library unavailable.';}refreshCloudView();}
  function getLocalStory(id,scope=cloudUid){return readAt(scope,STORAGE.stories).find(s=>s.id===id);}
  // Every restored or copied video receives a new device ID. This prevents a
  // failed restore from overwriting the local clips referenced by older drafts.
  async function installLocalCopy(story,media,{newId=false,expectedScope=cloudUid}={}){
    const copy=JSON.parse(JSON.stringify(story));normalizeDesign(copy);if(newId){copy.id='story-'+crypto.randomUUID();delete copy.cloudVersion;delete copy.cloudSavedAt;}
    const mapping=new Map(),written=[];copy.visibility='private';copy.status='draft';
    try{
      if(media.length!==copy.clips.length)throw Error('A magazine clip is missing.');
      for(const c of copy.clips){const b=media.find(m=>m.id===c.id)?.blob;if(!(b instanceof Blob))throw Error('A video is not available. Re-add it first.');const id=newMediaId();mapping.set('motion-'+c.id,'motion-'+id);await clipStoreAt(expectedScope,'readwrite',store=>store.put(b,id));written.push(id);c.id=id;}
      copy.pageOrder=copy.pageOrder.map(k=>mapping.get(k)||k);copy.pageDesign=Object.fromEntries(Object.entries(copy.pageDesign).map(([k,v])=>[mapping.get(k)||k,v]));
      if(expectedScope!==cloudUid)throw Error('Account changed while opening the magazine.');
      const existing=readAt(expectedScope,STORAGE.stories),old=existing.find(s=>s.id===copy.id);
      if(!write(STORAGE.stories,[copy,...existing.filter(s=>s.id!==copy.id)]))throw Error('Not enough local storage. The existing draft and cloud copy are unchanged.');
      if(old){for(const c of old.clips||[])if(!existing.some(s=>s.id!==old.id&&(s.clips||[]).some(v=>v.id===c.id)))try{await clipStoreAt(expectedScope,'readwrite',store=>store.delete(c.id));}catch{}}
      return copy;
    }catch(e){for(const id of written)try{await clipStoreAt(expectedScope,'readwrite',store=>store.delete(id));}catch{}throw e;}
  }
  async function copyStory(id,guest=false){if(!cloudUser||!cloudLock('Copying your local story and media…'))return;try{const scope=guest?'':cloudUid,source=getLocalStory(id,scope);if(!source)throw Error('Saved story not found.');const s=JSON.parse(JSON.stringify(source));s.clips ||= [];s.photos ||= [];normalizeDesign(s);s.eventSnapshot ||= eventSnapshot(storyEvent(s));const meta=cloudApi().storyMetadata(s);meta.photos=s.photos||[];if(meta.photos.some(p=>!portableImage(p))||s.clips.some(c=>!portableImage(c.poster)))throw Error('An existing image is not a supported uploaded photograph. Re-add the media before copying.');meta.clips=meta.clips.map((c,i)=>({...c,poster:s.clips[i].poster}));const media=[];for(const c of meta.clips)media.push({id:c.id,blob:await clipStoreAt(scope,'readonly',store=>store.get(c.id))});await installLocalCopy(meta,media,{newId:true});toast('Magazine copied to your account on this device.');renderLibrary();}catch(e){toast(e?.message||'Copy failed.');}finally{cloudUnlock();}}
  async function saveToCloud(id){
    if(!cloudUser||!cloudClient){toast('Sign in before saving a magazine to cloud.');return;}
    const local=getLocalStory(id);if(!local){toast('Save the story draft first.');return;}
    if(!confirm('Upload this magazine, its text, photos and short videos to your private EVOKE account?')||!cloudLock('Preparing your magazine…'))return;
    const owner=cloudUid;
    try{const story=JSON.parse(JSON.stringify(local));normalizeDesign(story);story.eventSnapshot ||= eventSnapshot(storyEvent(story));const r=await cloudApi().save(cloudClient,owner,story,id=>clipStoreAt(owner,'readonly',store=>store.get(id)),cloudStatus);if(owner!==cloudUid)throw Error('Account changed.');const all=read(STORAGE.stories),s=all.find(s=>s.id===id);if(!s)throw Error('The local copy changed. Open the saved cloud version.');s.cloudVersion=r.version;s.cloudSavedAt=new Date().toISOString();const ok=write(STORAGE.stories,all);if(ok&&storyDraft?.id===id){storyDraft.cloudVersion=r.version;storyDraft.cloudSavedAt=s.cloudSavedAt;}toast(!ok?'Cloud saved. Open the cloud copy to refresh this device.':r.cleanupWarning?'Cloud saved. Old media cleanup needs review.':'Private cloud magazine saved.');await refreshCloudRows();}catch(e){cloudError=e?.message||'Cloud save failed.';toast(cloudError);refreshCloudView();}finally{cloudUnlock();}
  }
  async function openCloud(id){if(!cloudUser||!cloudClient)return;if(getLocalStory(id)&&!confirm('Open the cloud version and replace this account’s local saved draft? Duplicate the local draft first if you need to keep its changes.'))return;if(!cloudLock('Opening private cloud magazine…'))return;try{const owner=cloudUid,r=await cloudApi().load(cloudClient,owner,id,cloudStatus);if(owner!==cloudUid)throw Error('Account changed.');const saved=await installLocalCopy(r.story,r.clips,{expectedScope:owner});startStory(saved.eventId,saved);toast('Cloud magazine opened. Save to cloud after editing.');}catch(e){cloudError=e?.message||'Cloud magazine could not be opened.';toast(cloudError);refreshCloudView();}finally{cloudUnlock();}}
  async function deleteLocalStory(id){
    const scope=cloudUid,all=read(STORAGE.stories),story=all.find(s=>s.id===id);if(!story||!confirm('Remove this saved device draft and its local video files? Any private cloud copy stays unchanged. Export or save first if you need a backup.')||!cloudLock('Removing the device copy…'))return;
    try{const remaining=all.filter(s=>s.id!==id);if(!write(STORAGE.stories,remaining))throw Error('Could not remove the draft.');if(storyDraft?.id===id){storyDraft=null;storyPhotos=[];clearVideoPreviews();}for(const c of story.clips||[])if(!remaining.some(s=>(s.clips||[]).some(v=>v.id===c.id)))try{await clipStoreAt(scope,'readwrite',store=>store.delete(c.id));}catch{}toast('Device copy removed. Cloud copy unchanged.');renderLibrary();}catch(e){toast(e?.message||'Could not remove draft.');}finally{cloudUnlock();}
  }
  async function deleteCloud(id,version){if(!cloudUser||!confirm('Delete this private cloud copy and its associated media? Any local draft remains on this device.')||!cloudLock('Deleting cloud copy…'))return;try{const owner=cloudUid,r=await cloudApi().remove(cloudClient,owner,id,version);if(owner!==cloudUid)throw Error('Account changed.');const locals=read(STORAGE.stories),s=locals.find(s=>s.id===id);if(s){delete s.cloudVersion;delete s.cloudSavedAt;write(STORAGE.stories,locals);}toast(r.cleanupWarning?'Cloud listing deleted. Media cleanup needs review.':'Cloud copy deleted.');await refreshCloudRows();}catch(e){cloudError=e?.message||'Cloud delete failed.';toast(cloudError);refreshCloudView();}finally{cloudUnlock();}}

  // V7.1: publications are separate, explicitly shared snapshots, never private drafts.
  const publishingApi=()=>window.EvokePublishing;
  let publicationRows=[],publicationLoaded=false,publicationError='',publishingStoryId='';
  const publicParams=new URLSearchParams(location.search);
  const publicRoute=publicParams.has('magazine')||publicParams.has('community')||publicParams.has('organizers');
  const baseHref=()=>new URL('./',location.href).href;
  const organizerHref=(params={})=>{const u=new URL(baseHref());u.searchParams.set('organizers','1');for(const [k,v] of Object.entries(params))u.searchParams.set(k,String(v));return u.href;};
  const communitySpaceHref=()=>{const u=new URL(baseHref());u.searchParams.set('community','1');u.searchParams.set('tab','account');return u.href;};
  const galleryHref=(offset=0)=>{const u=new URL(baseHref());u.searchParams.set('community','1');if(offset)u.searchParams.set('offset',String(offset));return u.href;};
  const linkFor=token=>publishingApi().publicLink(token,location.href);
  function publicationsPanel(){
    const community=`<a class="button button-outline button-small pub-link" href="${escapeHtml(galleryHref())}">Explore community editions ↗</a>`;
    if(!cloudUser)return `<section class="cloud-panel pub-panel"><p class="eyebrow">PUBLISH & SHARE</p><h2>Every story deserves an audience.</h2><p>Sign in to publish an online edition, or explore magazines shared by other authors.</p>${community}</section>`;
    const active=publicationRows.filter(p=>p.active_version&&p.visibility!=='private');
    return `<section class="cloud-panel pub-panel"><p class="eyebrow">YOUR PUBLISHED EDITIONS</p><h2>Publish & share</h2><p>Online editions are snapshots. Your private edits never change them automatically.</p><div class="cloud-actions"><button class="button button-outline button-small" data-action="pub-refresh">Refresh publications</button>${community}</div><p class="form-hint" role="status">${escapeHtml(publicationError||(publicationLoaded?`${active.length} online edition${active.length===1?'':'s'} (up to 100 listed).`:'Refresh to see your online editions.'))}</p>${active.map(p=>`<div class="cloud-row"><div><strong>${escapeHtml(p.manifest?.title||'Magazine')}</strong><small>${escapeHtml(p.visibility==='public'?'Public · community gallery':'Unlisted · link only')} · ${escapeHtml(p.author_name)} · ${escapeHtml(dateLabel(p.published_at))}</small></div><div class="cloud-actions"><a class="button button-small pub-link" href="${escapeHtml(linkFor(p.token))}" target="_blank" rel="noopener noreferrer">Read ↗</a><button class="button button-outline button-small" data-action="pub-copy" data-pub-token="${escapeHtml(p.token)}">Copy link</button><button class="button button-outline button-small cloud-delete" data-action="pub-unpublish" data-pub-token="${escapeHtml(p.token)}">Unpublish</button></div></div>`).join('')||'<p class="muted small">Preview a saved magazine and choose Publish online to begin.</p>'}<p class="form-hint">Deleting a device or private cloud draft does not unpublish an online edition. Unpublish it here separately.</p></section>`;
  }
  async function refreshPublications(){
    if(!cloudClient||!cloudUser)return;
    const uid=cloudUid;
    try{const rows=await publishingApi().list(cloudClient,uid);if(uid!==cloudUid)return;publicationRows=rows;publicationLoaded=true;publicationError='';}
    catch(e){if(uid!==cloudUid)return;publicationError='Publishing is unavailable: '+(e?.message||'Check the V7.1 SQL migration.');}
    if(currentView==='library')renderLibrary();
  }
  async function openPublishDialog(){
    if(!cloudUser||!cloudClient){toast('Sign in before publishing online.');return;}
    if(!storyDraft||!storyDraft.title.trim()){toast('Give your story a title first.');return;}
    if(!saveStory(false)||!cloudLock('Checking your published editions…'))return;
    const uid=cloudUid,id=storyDraft.id;
    try{await refreshPublications();if(uid!==cloudUid||storyDraft?.id!==id)return;if(publicationError){toast(publicationError);return;}
      publishingStoryId=id;const row=publicationRows.find(p=>p.story_id===id),active=Boolean(row?.active_version);
      $('#modalRoot').innerHTML=`<div class="modal-backdrop" data-close-modal><div class="modal pub-modal" role="dialog" aria-modal="true" aria-labelledby="pubTitle"><button class="modal-close" data-close-modal aria-label="Close">×</button><p class="eyebrow">EVOKE · PUBLISH & SHARE</p><h2 id="pubTitle">${active?'Update online edition':'Publish your magazine'}</h2><p>${escapeHtml(storyDraft.title)}</p>${active?`<p class="pub-notice">Your ${escapeHtml(row.visibility)} edition is already online. Publishing again replaces its snapshot at the same link.</p>`:''}<form id="pubForm"><input type="hidden" name="expected" value="${escapeHtml(row?.active_version||'')}"><div class="field"><label>Public author name<input name="author" required maxlength="80" value="${escapeHtml(row?.author_name||((storyDraft.author&&storyDraft.author!=='You')?storyDraft.author:''))}" placeholder="Your name or pen name"></label></div><div class="field"><label>About the author (optional)<textarea name="bio" maxlength="300" placeholder="A few words about you">${escapeHtml(row?.author_bio||'')}</textarea></label></div><fieldset class="pub-visibility"><legend>Who can read this edition?</legend><label><input type="radio" name="visibility" value="unlisted" ${row?.visibility!=='public'?'checked':''}><span><strong>Unlisted</strong><small>Anyone with the link. Not shown in the gallery.</small></span></label><label><input type="radio" name="visibility" value="public" ${row?.visibility==='public'?'checked':''}><span><strong>Public</strong><small>Anyone can read it; listed in the community.</small></span></label></fieldset><p class="form-hint">Your draft stays private. The online edition contains your selected text, author details, event details, uploaded photos and videos. It uses additional cloud storage. Anyone who can read it can save or redistribute it.</p><label class="pub-consent"><input name="consent" type="checkbox" required><span>I have permission to publish the media and personal information in this edition, and I understand that shared copies cannot be recalled.</span></label><div class="modal-actions"><button class="button button-full" type="submit">${active?'Replace published edition':'Publish online'}</button><button type="button" class="button button-outline button-full" data-close-modal>Keep draft private</button></div></form></div></div>`;
    }finally{cloudUnlock();}
  }
  async function publishSubmit(form){
    if(!storyDraft||storyDraft.id!==publishingStoryId||!cloudUser||!cloudClient||!form.reportValidity())return;
    const fd=new FormData(form),opts={visibility:String(fd.get('visibility')),author:String(fd.get('author')||''),bio:String(fd.get('bio')||''),expectedVersion:String(fd.get('expected')||'')||null,consent:fd.get('consent')==='on'};
    const uid=cloudUid,story=JSON.parse(JSON.stringify(storyDraft));story.eventSnapshot ||= eventSnapshot(storyEvent(story));
    if(!cloudLock('Preparing your published edition…'))return;
    try{const r=await publishingApi().publish(cloudClient,uid,story,id=>clipStoreAt(uid,'readonly',store=>store.get(id)),opts,cloudStatus);if(uid!==cloudUid)return;await refreshPublications();const href=linkFor(r.row.token);$('#modalRoot').innerHTML=`<div class="modal-backdrop" data-close-modal><div class="modal pub-modal" role="dialog" aria-modal="true"><button class="modal-close" data-close-modal aria-label="Close">×</button><p class="eyebrow">YOUR STORY IS ONLINE</p><h2>Every experience deserves a story.</h2><p>${escapeHtml(r.row.visibility==='public'?'Public · listed in the community':'Unlisted · anyone with this link can read')}</p><label class="field">Magazine link<input id="pubShareUrl" readonly value="${escapeHtml(href)}"></label><div class="modal-actions"><button class="button button-full" data-action="pub-copy" data-pub-token="${escapeHtml(r.row.token)}">Copy sharing link</button><button class="button button-outline button-full" data-action="pub-share" data-pub-token="${escapeHtml(r.row.token)}">Share link…</button><a class="button button-outline button-full pub-link" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">Open online magazine ↗</a></div>${r.cleanupWarning?'<p class="form-hint">Published successfully. Previous media cleanup needs review.</p>':''}</div></div>`;toast('Your online edition is ready.');}
    catch(e){toast(e?.message||'Publishing failed. Your previous edition is unchanged unless the server confirmed a new snapshot.');await refreshPublications();}
    finally{cloudUnlock();}
  }
  async function unpublishEdition(token){
    const row=publicationRows.find(p=>p.token===token&&p.active_version);if(!row||!cloudUser||!confirm('Unpublish this online edition? New readers will lose access. Previously saved or cached copies cannot be recalled. Your private draft remains unchanged.')||!cloudLock('Unpublishing your online edition…'))return;
    try{const uid=cloudUid,r=await publishingApi().unpublish(cloudClient,uid,row);if(uid!==cloudUid)return;toast(r.cleanupWarning?'Edition unpublished. Media cleanup needs review.':'Online edition unpublished.');await refreshPublications();}catch(e){toast(e?.message||'Unpublishing failed.');await refreshPublications();}finally{cloudUnlock();}
  }
  async function shareLink(token,native=false){
    try{const url=linkFor(token);if(native&&navigator.share){await navigator.share({title:'EVOKE living magazine',url});return;}if(navigator.clipboard?.writeText){try{await navigator.clipboard.writeText(url);toast('Sharing link copied.');return;}catch{}}window.prompt('Copy your magazine link:',url);}catch(e){if(e.name!=='AbortError')toast('Copy the link from the address bar.');}
  }
  function publicHeader(label){return `<header class="pub-reader-header print-hide"><a href="${escapeHtml(baseHref())}" class="brand pub-link"><span class="brand-mark">e</span> EVOKE</a><span>${escapeHtml(label)}</span><a class="pub-link" href="${escapeHtml(galleryHref())}">Community ↗</a><a class="pub-link org-header-link" href="${escapeHtml(organizerHref())}">Organizers ↗</a></header>`;}
  function publicMessage(title,message){$('#view-public').innerHTML=publicHeader('LIVING MAGAZINES')+`<div class="pub-empty"><p class="eyebrow">EVOKE · LIVING MAGAZINES</p><h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p><a class="button pub-link" href="${escapeHtml(galleryHref())}">Explore public editions</a></div>`;}
  async function bootPublic(){
    cloudStarting=false;document.body.classList.add('evoke-public-route');showView('public');$('#appMain').blur();
    publicMessage('Opening EVOKE…','Retrieving your online edition.');
    try{
      const client=await cloudApi().connect(window.EVOKE_CLOUD_CONFIG,{reader:true});if(!client)throw Error('Cloud publishing is not configured.');
      if(publicParams.has('organizers')){document.title='Organizers & business | EVOKE';$('#view-public').innerHTML=publicHeader('ORGANIZERS & BUSINESS');if(!window.EvokeOrganizers)throw Error('Organizer module not installed.');await window.EvokeOrganizers.mount($('#view-public'),client,publicParams);return;}
      if(publicParams.has('magazine')){
        const token=publicParams.get('magazine'),edition=await publishingApi().read(client,token,progress=>publicMessage('Opening your magazine…',progress));
        const {row,story}=edition,pages=buildPublicationPages(story,true);if(row.visibility==='unlisted'){const robots=document.createElement('meta');robots.name='robots';robots.content='noindex, nofollow';document.head.append(robots);}document.title=story.title+' | EVOKE';document.body.classList.add('studio-reading');
        $('#view-public').innerHTML=publicHeader('LIVING MAGAZINE')+`<section class="pub-reader-intro print-hide"><p class="eyebrow">${escapeHtml(row.visibility==='public'?'COMMUNITY EDITION':'SHARED EDITION')} · ${escapeHtml(collection(story.template).name)}</p><h1>${escapeHtml(story.title)}</h1><p>By ${escapeHtml(story.author)} · ${escapeHtml(dateLabel(row.published_at))}</p>${row.author_bio?`<p class="pub-bio">${escapeHtml(String(row.author_bio).slice(0,300))}</p>`:''}<button class="button button-outline button-small" data-public-share="${escapeHtml(row.token)}">Share this edition ↗</button></section><nav class="studio-page-nav pub-page-nav print-hide" aria-label="Jump to page">${pages.map((_,i)=>`<a href="#story-page-${i+1}" aria-label="Go to page ${i+1}">${String(i+1).padStart(2,'0')}</a>`).join('')}</nav><div class="preview-book">${pages.join('')}</div><footer class="pub-reader-footer print-hide">Discover events, experience them, and transform those experiences into beautiful living magazines.<br><a href="${escapeHtml(baseHref())}">Create your own with EVOKE.</a></footer>`;
        for(const video of $$('#view-public video[data-clip-id]')){
          const status=video.parentElement.querySelector('.studio-video-status'),button=document.createElement('button');button.className='button button-small pub-load-video';button.textContent='Load & play video';status.textContent='Video loads when you choose to play.';video.controls=false;video.after(button);button.addEventListener('click',async()=>{button.disabled=true;status.textContent='Loading video…';try{const blob=await edition.getVideo(video.dataset.clipId),url=URL.createObjectURL(blob);video.src=url;video.controls=true;videoUrls.add(url);button.remove();status.textContent='Press play to relive the moment.';await video.play().catch(()=>{});}catch{status.textContent='Video unavailable. The edition may have been unpublished or the connection interrupted.';button.disabled=false;}});
        }
        if(window.EvokeCommunity)await window.EvokeCommunity.mountReader($('#view-public'),client,row);
      }else{
        const offset=Math.min(1200,Math.max(0,Math.floor(Number(publicParams.get('offset'))||0))),rows=await publishingApi().gallery(client,offset);document.title='Community editions | EVOKE';
        $('#view-public').innerHTML=publicHeader('COMMUNITY EDITIONS')+`<section class="pub-community-intro"><p class="eyebrow">THE EVOKE COMMUNITY</p><h1>Every experience.<br><em>A story worth telling.</em></h1><p class="lead">Read living magazines published by EVOKE creators. Only public editions appear here.</p></section><div class="pub-community-grid">${rows.map(r=>`<a class="pub-community-card" href="${escapeHtml(linkFor(r.token))}"><div class="pub-cover collection-${collectionId(r.collection)}"><span>VOL. 01 · EVOKE</span><strong>${escapeHtml(r.title)}</strong><small>${escapeHtml(collection(r.collection).name)}</small></div><h2>${escapeHtml(r.title)}</h2><p>${escapeHtml(r.subtitle)}</p><small>By ${escapeHtml(r.author_name)} · ${escapeHtml(dateLabel(r.published_at))}</small></a>`).join('')||'<p class="muted">No public editions on this page yet. Be the first to publish a story.</p>'}</div><div class="pub-pagination">${offset>0?`<a class="button button-outline pub-link" href="${escapeHtml(galleryHref(Math.max(0,offset-12)))}">← Previous</a>`:''}${rows.length===12&&offset<1200?`<a class="button pub-link" href="${escapeHtml(galleryHref(offset+12))}">Next editions →</a>`:''}</div>`;
        if(window.EvokeCommunity)await window.EvokeCommunity.mountGallery($('#view-public'),client,publicParams);
      }
    }catch(e){console.warn('EVOKE public reader:',e?.message);publicMessage('This edition is unavailable.','It may be private, unpublished, the link may be incorrect, or the publishing service may be offline.');}
  }
  window.addEventListener('pagehide',()=>{if(publicRoute){videoUrls.forEach(u=>URL.revokeObjectURL(u));videoUrls.clear();}});
  window.addEventListener('pageshow',e=>{if(publicRoute&&e.persisted)location.reload();});

  function renderProfile() {
    const stories = read(STORAGE.stories); const reviews = read(STORAGE.reviews);
    $('#view-profile').innerHTML = `<div class="screen-header"><div><p class="eyebrow">YOUR EVOKE SPACE</p><h1>Profile</h1><p>Your account and creative activity.</p></div></div><div class="profile-panel"><div class="profile-avatar">${escapeHtml(cloudUser?.email?.slice(0,1).toUpperCase()||'M')}</div><h2>${cloudUser?'EVOKE member':'EVOKE Explorer'}</h2><p class="muted small">${cloudUser?'Account-scoped local library':'Guest mode · saved on this browser'}</p><div class="profile-stats"><div class="profile-stat"><strong>${reviews.length}</strong><span>Reviews</span></div><div class="profile-stat"><strong>${stories.length}</strong><span>Device stories</span></div></div></div>${cloudAuthPanel()}<section class="cloud-panel"><p class="eyebrow">EVOKE COMMUNITY</p><h2>Your creator identity</h2><p>Explore magazines, manage your author profile, reading list and recent activity.</p><a class="button button-outline pub-link" href="${escapeHtml(communitySpaceHref())}">My community space ↗</a></section><section class="cloud-panel"><p class="eyebrow">ORGANIZERS & BUSINESS</p><h2>Your event workspace</h2><p>Submit reviewed business profiles, event listings and creator opportunities.</p><a class="button button-outline pub-link" href="${escapeHtml(organizerHref({tab:'workspace'}))}">Organizer workspace ↗</a></section><div class="form-card" style="margin-top:18px"><h2>Your data</h2><p class="form-hint">Drafts, reviews and plans remain local. Only explicitly saved magazines and their media are uploaded to your private account. Portable HTML and PDF export still work. Cloud accounts and local browser data are not an encrypted vault. Publishing an online edition is separate from saving your private cloud draft. Manage online editions in My Stories.</p></div>`;
  }

  function openCreateMenu() {
    $('#modalRoot').innerHTML = `<div class="modal-backdrop" data-close-modal><div class="modal" role="dialog" aria-modal="true" aria-labelledby="createMenuTitle"><button class="modal-close" data-close-modal aria-label="Close">×</button><p class="eyebrow">MAKE SOMETHING</p><h2 id="createMenuTitle">What would you like to create?</h2><p>Choose a quick review, a magazine linked to an event, or your own personal experience.</p><div class="modal-actions"><button class="button button-full" data-action="choose-create-review">✎ &nbsp; Write a review</button><button class="button button-outline button-full" data-action="choose-create-story">▤ &nbsp; Create a story from an event</button><button class="button button-outline button-full" data-action="create-personal">✳ &nbsp; Create a personal magazine</button></div></div></div>`;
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

  function closeModal() { if(exportBusy)return; invalidateAI(); composeRun++;composePending=null;preparedMagazine=null; $('#modalRoot').innerHTML = ''; }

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

  async function handleFileInput(input, target, current, maxCount, removeTarget, renderNow=true) {
    const remaining = maxCount - current.length;
    if (remaining <= 0) { toast(`You can add up to ${maxCount} photos.`); input.value = ''; return current; }
    const files = [...input.files].slice(0, remaining);
    if (!files.length) return current;
    toast('Preparing your photos…');
    for (const file of files) {
      try { current.push(await compressImage(file)); }
      catch (error) { toast(error.message); }
    }
    if(renderNow)renderPhotoPreviews(target, current, removeTarget);
    input.value = '';
    toast(`${current.length} photo${current.length===1?'':'s'} ready.`);
    return current;
  }

  function startReview(id) { selectedEventId = id || selectedEventId; renderReviewForm(); }

  function navigate(name) {
    if(videoBusy||photoBusy){toast('Media is still being prepared.');return;}
    if (name === 'event') { renderEvent(); showView('event'); }
    else if (name === 'library') { renderLibrary(); showView('library'); if(cloudUser&&!cloudBusy){if(!cloudLoaded)refreshCloudRows();if(!publicationLoaded)refreshPublications();} }
    else if (name === 'profile') { renderProfile(); showView('profile'); }
    else if (name === 'story') { renderStoryCreator(); showView('story'); }
    else if (name === 'discover') { renderDiscover(); showView('discover'); }
  }

  document.addEventListener('click', async event => {
    if(publicRoute){const share=event.target.closest('[data-public-share]');if(share)await shareLink(share.dataset.publicShare,true);return;}
    if(cloudBusy||cloudStarting)return;
    const nav = event.target.closest('[data-nav]');
    if (nav) { navigate(nav.dataset.nav); return; }
    const eventTarget = event.target.closest('[data-event]');
    if (eventTarget) { openEvent(eventTarget.dataset.event); return; }
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action) {
      switch (action) {
        case 'create-menu': openCreateMenu(); break;
        case 'create-personal': openPersonalStory();break;
        case 'compose-add-photos': scrollToComposerMedia('storyPhotoInput');break;
        case 'compose-add-video': scrollToComposerMedia('storyVideoInput');break;
        case 'compose-open': openComposer();break;
        case 'ai-open': openAI();break;
        case 'ai-prepare': aiPrepare();break;
        case 'ai-copy': await aiCopy();break;
        case 'ai-import': aiImport();break;
        case 'ai-generate': await aiGenerate();break;
        case 'ai-apply': aiApply();break;
        case 'ai-undo': undoAI();break;
        case 'compose-generate': await generateComposition();break;
        case 'compose-apply': applyComposition();break;
        case 'compose-undo': undoComposition();break;
        case 'toggle-plan': togglePlan(event.target.closest('[data-event-id]')?.dataset.eventId||selectedEventId);break;
        case 'remove-plan': {const id=event.target.closest('[data-event-id]')?.dataset.eventId;if(write(STORAGE.saved,savedPlans().filter(p=>!planMatches(p,id))))renderLibrary();break;}
        case 'remember-event': rememberEvent(event.target.closest('[data-event-id]')?.dataset.eventId||selectedEventId);break;
        case 'share-magazine': openMagazineExport();break;
        case 'prepare-magazine': await prepareMagazine();break;
        case 'download-magazine': downloadMagazine();break;
        case 'native-share-magazine': await nativeShareMagazine();break;
        case 'write-review': startReview(event.target.closest('[data-event-id]')?.dataset.eventId || selectedEventId); break;
        case 'create-story': startStory(event.target.closest('[data-event-id]')?.dataset.eventId || selectedEventId); break;
        case 'choose-create-review': closeModal(); openEventPicker(); $('#modalRoot').dataset.next = 'review'; break;
        case 'choose-create-story': closeModal(); clearCompose();storyDraft=null;storyPhotos=[];openEventPicker(); $('#modalRoot').dataset.next = 'story'; break;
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
        case 'reset-page-design': delete storyDraft.pageDesign[selectedDesignPage];renderPageDesigner();break;
        case 'add-chapter': if(storyDraft.chapters.length>=8){toast('You can add up to eight extra pages.');break;} storyDraft.chapters.push({uid:pageId(),title:'',text:'',layout:'split',photo:storyPhotos.length?0:-1});renderChapters();renderPageDesigner();break;
        case 'save-story': if(videoBusy||photoBusy){toast('Media is still being prepared.');break;} saveStory(); break;
        case 'preview-story': {
          if(videoBusy||photoBusy){toast('Media is still being prepared.');break;}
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
        case 'edit-profile': navigate('profile');break;
        case 'pub-open': await openPublishDialog();break;
        case 'pub-refresh': if(cloudLock('Refreshing published editions…')){try{await refreshPublications();}finally{cloudUnlock();}}break;
        case 'pub-unpublish': await unpublishEdition(event.target.closest('[data-pub-token]')?.dataset.pubToken);break;
        case 'pub-copy': await shareLink(event.target.closest('[data-pub-token]')?.dataset.pubToken);break;
        case 'pub-share': await shareLink(event.target.closest('[data-pub-token]')?.dataset.pubToken,true);break;
        case 'cloud-reload': location.reload();break;
        case 'cloud-reset': await recoverPassword();break;
        case 'cloud-signout': await cloudSignout();break;
        case 'cloud-refresh': if(cloudLock('Refreshing your private library…')){try{await refreshCloudRows();}finally{cloudUnlock();}}break;
        case 'cloud-save-current': if(saveStory(false))await saveToCloud(storyDraft.id);break;
        case 'cloud-save-local': await saveToCloud(event.target.closest('[data-cloud-id]')?.dataset.cloudId);break;
        case 'cloud-open': await openCloud(event.target.closest('[data-cloud-id]')?.dataset.cloudId);break;
        case 'cloud-delete': {const el=event.target.closest('[data-cloud-id]');await deleteCloud(el?.dataset.cloudId,el?.dataset.cloudVersion);break;}
        case 'cloud-copy-guest': await copyStory(event.target.closest('[data-cloud-id]')?.dataset.cloudId,true);break;
        case 'cloud-fork': await copyStory(event.target.closest('[data-cloud-id]')?.dataset.cloudId,false);break;
        case 'cloud-delete-local': await deleteLocalStory(event.target.closest('[data-cloud-id]')?.dataset.cloudId);break;
      }
      return;
    }
    const jump=event.target.closest('[data-page-jump]');if(jump){$('#story-page-'+jump.dataset.pageJump)?.scrollIntoView({behavior:'smooth',block:'start'});return;}
    const clipRemove=event.target.closest('[data-remove-clip]');if(clipRemove&&storyDraft){const clip=storyDraft.clips.splice(Number(clipRemove.dataset.removeClip),1)[0];if(clip&&!read(STORAGE.stories).some(s=>(s.clips||[]).some(c=>c.id===clip.id)))clipStore('readwrite',store=>store.delete(clip.id)).catch(()=>{});renderStoryClips();renderPageDesigner();renderComposeCounts();return;}
    const movePage=event.target.closest('[data-page-move]');if(movePage&&storyDraft){const keys=buildPublicationPages(storyDraft,false,true).filter(p=>!['cover','contents','ending'].includes(p.key)).map(p=>p.key),i=keys.indexOf(selectedDesignPage),j=i+Number(movePage.dataset.pageMove);if(i>=0&&j>=0&&j<keys.length){[keys[i],keys[j]]=[keys[j],keys[i]];storyDraft.pageOrder=keys;renderPageDesigner();}return;}
    const chapterCopy=event.target.closest('[data-chapter-copy]');if(chapterCopy&&storyDraft){if(storyDraft.chapters.length>=8){toast('You can add up to eight extra pages.');return;}const i=Number(chapterCopy.dataset.chapterCopy),c=storyDraft.chapters[i],uid=pageId(),keys=buildPublicationPages(storyDraft,false,true).filter(p=>!['cover','contents','ending'].includes(p.key)).map(p=>p.key);keys.splice(keys.indexOf(c.uid)+1,0,uid);storyDraft.pageOrder=keys;storyDraft.chapters.splice(i+1,0,{...c,uid});if(storyDraft.pageDesign[c.uid])storyDraft.pageDesign[uid]={...storyDraft.pageDesign[c.uid]};renderChapters();renderPageDesigner();return;}
    const chapterRemove=event.target.closest('[data-chapter-remove]');if(chapterRemove&&storyDraft){const c=storyDraft.chapters.splice(Number(chapterRemove.dataset.chapterRemove),1)[0];if(c)delete storyDraft.pageDesign[c.uid];renderChapters();renderPageDesigner();return;}
    const chapterMove=event.target.closest('[data-chapter-move]');if(chapterMove&&storyDraft){const a=Number(chapterMove.dataset.chapterMove),b=a+Number(chapterMove.dataset.direction);if(b>=0&&b<storyDraft.chapters.length){const keys=buildPublicationPages(storyDraft,false,true).filter(p=>!['cover','contents','ending'].includes(p.key)).map(p=>p.key),ka=storyDraft.chapters[a].uid,kb=storyDraft.chapters[b].uid;[storyDraft.chapters[a],storyDraft.chapters[b]]=[storyDraft.chapters[b],storyDraft.chapters[a]];storyDraft.pageOrder=keys.map(k=>k===ka?kb:k===kb?ka:k);renderChapters();renderPageDesigner();}return;}
    const template = event.target.closest('[data-template]');
    if (template && storyDraft) {
      storyDraft.template = collectionId(template.dataset.template);
      $$('.template-choice').forEach(node => {node.classList.toggle('selected', node === template);node.setAttribute('aria-pressed',String(node===template));});renderPageDesigner();
      return;
    }
    const layout = event.target.closest('[data-layout]');
    if (layout && storyDraft) {
      storyDraft.layout = layout.dataset.layout;
      $$('.layout-option').forEach(node => node.classList.toggle('selected', node === layout));renderPageDesigner();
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
      else { storyPhotos.splice(index,1);if(storyDraft.coverPhoto===index)storyDraft.coverPhoto=storyPhotos.length?0:-1;else if(storyDraft.coverPhoto>index)storyDraft.coverPhoto--;storyDraft.chapters.forEach(c=>{if(c.photo===index)c.photo=-1;else if(c.photo>index)c.photo--;});renderPhotoPreviews($('#storyPhotoPreview'), storyPhotos, 'story');renderChapters();renderPageDesigner();renderComposeCounts(); }
      return;
    }
    const picked = event.target.closest('[data-pick-event]');
    if (picked) {
      const destination = $('#modalRoot').dataset.next || 'story';
      const id = picked.dataset.pickEvent; closeModal(); selectedEventId = id;
      if (destination === 'review') startReview(id); else if (storyDraft) { storyDraft.eventId = id; storyDraft.eventSnapshot=eventSnapshot(getEvent(id)); renderStoryCreator(); showView('story'); } else startStory(id);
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
      if (story) { clearCompose();storyDraft = {...story,clips:(story.clips||[]).map(c=>({...c})),chapters:(story.chapters||[]).map(c=>({...c}))}; storyPhotos=[...(story.photos||[])]; renderPreview(); }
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
    if(storyDraft&&t.id==='designHeadline'){storyDraft.pageDesign[selectedDesignPage]={...(storyDraft.pageDesign[selectedDesignPage]||{}),headline:t.value};const pages=buildPublicationPages(storyDraft,false,true),pos=pages.findIndex(p=>p.key===selectedDesignPage),preview=$('.v62-page-preview');if(preview&&pos>=0)preview.innerHTML=buildPublicationPages(storyDraft)[pos].replace('id="story-page-'+(pos+1)+'"','').replace(/<video[^>]*><\/video>/g,'');const opt=$('#designPageSelect')?.selectedOptions?.[0];if(opt&&pos>=0)opt.textContent=String(pos+1).padStart(2,'0')+' · '+pages[pos].name;}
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
    if (event.target.id === 'reviewPhotoInput') {const scope=cloudUid,photos=await handleFileInput(event.target, $('#reviewPhotoPreview'), [...reviewPhotos], 5, 'review');if(scope===cloudUid)reviewPhotos=photos;}
    if (event.target.id === 'storyPhotoInput') {if(photoBusy||!storyDraft)return;const scope=cloudUid,draft=storyDraft,input=event.target;photoBusy=true;input.disabled=true;try{const photos=await handleFileInput(input, null, [...storyPhotos], 8, 'story',false);if(scope!==cloudUid||draft!==storyDraft)return;storyPhotos=photos;if(storyDraft.coverPhoto===-1&&storyPhotos.length)storyDraft.coverPhoto=0;renderPhotoPreviews($('#storyPhotoPreview'),storyPhotos,'story');renderChapters();renderPageDesigner();renderComposeCounts();}finally{photoBusy=false;input.disabled=false;}}
    if (event.target.id === 'storyVideoInput') await addStoryVideo(event.target);
    const t=event.target;if(storyDraft&&t.dataset.chapterField!==undefined){const c=storyDraft.chapters[Number(t.dataset.chapter)];if(c)c[t.dataset.chapterField]=t.dataset.chapterField==='photo'?Number(t.value):t.value;if(['title','text'].includes(t.dataset.chapterField))updatePageDesignerPreview();else renderPageDesigner();}
    if(storyDraft&&t.dataset.clipCaption!==undefined)updatePageDesignerPreview();
    if(storyDraft){if(t.id==='designPageSelect'){selectedDesignPage=t.value;renderPageDesigner();}else if(t.id==='designCoverPhoto'){storyDraft.coverPhoto=Number(t.value);renderPageDesigner();}else if(['designTone','designFit'].includes(t.id)){const field={designHeadline:'headline',designTone:'tone',designFit:'fit'}[t.id];storyDraft.pageDesign[selectedDesignPage]={...(storyDraft.pageDesign[selectedDesignPage]||{}),[field]:t.value};renderPageDesigner();}}
  });

  document.addEventListener('submit', async event => {
    if(event.target.id==='personalStoryForm'){event.preventDefault();startPersonalStory();return;}
    if(event.target.id==='pubForm'){event.preventDefault();await publishSubmit(event.target);return;}
    if(event.target.id==='cloudAuthForm'){event.preventDefault();authSubmit(event.target,event.submitter?.value||'signin');return;}
    if(event.target.id==='cloudRecoveryForm'){event.preventDefault();updatePassword(event.target);return;}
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
  browseTools.insertAdjacentHTML('afterend','<p id="organizerSyncStatus" class="org-hint" role="status">Checking reviewed organizer listings…</p>');
  $('#dateFilter').addEventListener('change',e=>{dateFilter=e.target.value;renderDiscover();});
  $('#artworkSort').addEventListener('change',e=>{artworkFirst=e.target.value==='artwork';renderDiscover();});
  $('.hero-intro .lead').textContent='Discover events, experience them, and transform those experiences into beautiful living magazines.';
  $('.hero-intro').insertAdjacentHTML('beforeend',`<div class="journey-strip"><div><span>01</span><strong>Discover</strong><small>Find something worth experiencing.</small></div><div><span>02</span><strong>Experience</strong><small>Collect your own moments.</small></div><div><span>03</span><strong>Create</strong><small>Make a living magazine.</small></div><button class="button button-outline button-small" data-nav="library">My plans & stories →</button></div>`);
  $('.hero-intro').insertAdjacentHTML('beforeend',`<div class="org-discover-banner"><div><p class="eyebrow">EVOKE · ORGANIZERS & BUSINESS</p><h2>Meet the people behind the experience.</h2><p>Explore local organizers and creator opportunities.</p></div><div class="org-actions"><a class="button button-small" href="${escapeHtml(organizerHref())}">Explore organizers →</a><a class="button button-outline button-small" href="${escapeHtml(organizerHref({tab:'workspace'}))}">Organizer workspace</a></div></div>`);
  $('.story-highlights-block .section-heading').insertAdjacentHTML('beforeend',`<a class="button button-outline button-small pub-link" href="${escapeHtml(galleryHref())}">Community editions ↗</a>`);
  async function boot(){
    if(publicRoute){await bootPublic();return;}
    if(cloudConfigured())$('.app-frame').inert=true;
    await initCloud();
    $('.app-frame').inert=false;renderDiscover();
    if((cloudRecovery&&cloudUser)||publicParams.has('account')){renderProfile();showView('profile');}
    else if(/^organizer-[0-9a-f-]{36}$/i.test(publicParams.get('event')||'')){try{const e=normalizeOrganizer(await window.EvokeOrganizers.eventById(publicParams.get('event').slice(10)));if(!e)throw Error('Unavailable');events.push(e);openEvent(e.id);}catch{toast('This organizer listing is unavailable.');}}
    $('#refreshEvents').addEventListener('click', refreshEvents);refreshEvents();setInterval(refreshEvents,15*60*1000);
  }
  boot();
})();
