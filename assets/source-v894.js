/* EVOKE V9.0.2 - read-only imported event catalogue; V8.9.4 RPC contract unchanged. */
(function(root){'use strict';
 const SOURCES=Object.freeze({manitoba_music:'Manitoba Music · manitobamusic.com',showpass:'Showpass · showpass.com'});
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const err=e=>String(e?.message||'Request unavailable.').slice(0,800);
 const iso=()=>{const p=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Winnipeg',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).reduce((a,v)=>(a[v.type]=v.value,a),{});return `${p.year}-${p.month}-${p.day}`;};
 const idOK=id=>typeof id==='string'&&/^(mbmusic-[0-9]+(?:-\d{4}-\d{2}-\d{2})?|showpass-[0-9]+|swmm-2026)$/.test(id);
 function url(v){if(typeof v!=='string'||/[\s<>"'`]/.test(v))return null;try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port?u:null;}catch{return null;}}
 function mm(v,conference=false){const u=url(v);return u&&['www.manitobamusic.com','manitobamusic.com'].includes(u.hostname)&&(/^\/livemusic\/display,event\/\d+(?:\/[^?#]*)?$/.test(u.pathname)||(conference&&/^\/news\//.test(u.pathname)))?u.href:'';}
 function sp(v){const u=url(v);return u&&['showpass.com','www.showpass.com'].includes(u.hostname)?u.href:'';}
 function sourceLink(e,key){if(key==='manitoba_music')return mm(e.sourceUrl,e.id==='swmm-2026')||mm(e.manitobaMusicUrl);if(key==='showpass')return sp(e.sourceUrl)||sp(e.showpassUrl);return '';}
 function day(v){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return '';try{return new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v?v:'';}catch{return '';}}
 function valid(e){if(!e||!idOK(e.id)||e.manual||e.isDemo||typeof e.title!=='string'||!e.title.trim()||typeof e.venue!=='string'||typeof e.city!=='string')return false;
  const s=day(e.startDate||e.date),end=day(e.endDate||s);if(!s||!end||end<s)return false;
  return e.id==='swmm-2026'?!!mm(e.sourceUrl,true):e.id.startsWith('mbmusic-')?!!mm(e.sourceUrl):!!sp(e.sourceUrl);
 }
 // Preserve distinct dates of recurring events; collapse only explicit duplicateOf chains in the directory.
 // A matched alias keeps the original source URL while displaying the canonical event's schedule and ID.
 function selectRows(data,key){if(!Object.hasOwn(SOURCES,key)||!Array.isArray(data?.events))throw Error('Invalid source or directory.');
  const map=new Map(data.events.filter(valid).map(e=>[e.id,e])),out=new Map();
  for(const e of map.values()){
   const source=sourceLink(e,key);if(!source)continue;let cur=e,seen=new Set();
   while(cur.duplicateOf&&map.has(cur.duplicateOf)&&cur.duplicateOf!==cur.id&&!seen.has(cur.duplicateOf)){seen.add(cur.id);cur=map.get(cur.duplicateOf);}
   if(cur.duplicateOf&&seen.has(cur.duplicateOf))cur=e;
   const starts=day(cur.startDate||cur.date),ends=day(cur.endDate||starts),previous=out.get(cur.id);
   const changed=day(e.startDate||e.date)!==starts||day(e.endDate||e.startDate||e.date)!==ends;
   const quality=[...new Set([...(Array.isArray(cur.evokeQualityV899)?cur.evokeQualityV899:[]),...(Array.isArray(e.evokeQualityV899)?e.evokeQualityV899:[]),...(previous?.quality||[])])].filter(x=>['far_future_date','invalid_schedule','city_unconfirmed','address_in_city','possible_duplicate'].includes(x));
   const row={quality,id:cur.id,title:cur.title,venue:cur.venue,city:cur.city,starts,ends,sourceUrl:source,cancelled:!!(cur.cancelled||e.cancelled||previous?.cancelled),conflict:!!(cur.scheduleConflict||e.scheduleConflict||changed||previous?.conflict)};
   if(previous&&e.id!==cur.id)row.sourceUrl=previous.sourceUrl;
   out.set(cur.id,row);
  }
  return [...out.values()].sort((a,b)=>a.starts.localeCompare(b.starts)||a.id.localeCompare(b.id));
 }
 async function rpc(c,n,a={}){const r=await c.rpc(n,a);if(r.error)throw Error([r.error.message,r.error.code,r.error.details].filter(Boolean).join(' · '));return r.data;}
 async function verify(c,uid){const r=await c.auth.getUser();if(r.error||r.data?.user?.id!==uid)throw Error('Account changed. Reopen the portal.');}
 const eventHref=id=>{const u=new URL('./',document.baseURI);u.searchParams.set('event',id);return u.href;};
 const number=v=>Number.isFinite(Number(v))&&v!=null?Number(v):0;
 function feedbackFor(row,stats){const s=stats[row.id];return !row.cancelled&&!row.conflict&&s&&s.starts===row.starts&&s.ends===row.ends?s:null;}
 function totals(rows,stats,today){const completed=rows.filter(e=>e.ends<today&&!e.cancelled&&!e.conflict);let count=0,rated=0,sum=0,covered=0;for(const e of completed){const f=feedbackFor(e,stats);if(!f)continue;covered++;count+=number(f.count);rated+=number(f.rated);sum+=number(f.rating_sum);}return {completed:completed.length,covered,count,rated,average:rated?sum/rated:null};}
 function csvCell(v){let s=String(v??'');if(/^[\s]*[=+\-@\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
 function csv(rows,stats,today){return [['Event ID','Event','Start date','End date','Venue','City','Source URL','Status','Public reviews','Rated reviews','Average rating','Feedback schedule'],...rows.map(e=>{const f=feedbackFor(e,stats);return [e.id,e.title,e.starts,e.ends,e.venue,e.city,e.sourceUrl,e.cancelled?'Cancelled':e.conflict?'Schedule conflict':e.ends<today?'Past':'Upcoming / current',f?.count??'',f?.rated??'',f&&number(f.rated)?(number(f.rating_sum)/number(f.rated)).toFixed(2):'',f?'Registered and matched':'Not available'];})].map(r=>r.map(csvCell).join(',')).join('\r\n');}
 function mountCatalogue(host,c,user,assigned=[]){if(!host||!c||!user)return;const uid=user.id;let seq=0,rows=[],stats={},page=0,phase='upcoming',query='',source='',today=iso(),assignedIds=new Set(assigned.map(e=>e.event_id));
  host.innerHTML='<p class="form-hint">Checking connected event source…</p>';
  const alive=t=>host.isConnected&&t===seq;
  const results=()=>rows.filter(e=>(phase==='all'||(phase==='upcoming'?e.ends>=today:e.ends<today))&&[e.title,e.venue,e.city,e.starts,e.id].join(' ').toLowerCase().includes(query.trim().toLowerCase())).sort((a,b)=>phase==='past'?b.starts.localeCompare(a.starts)||a.id.localeCompare(b.id):a.starts.localeCompare(b.starts)||a.id.localeCompare(b.id));
  function renderRows(){const el=host.querySelector('[data-v894-list]');if(!el)return;const filtered=results(),max=Math.max(0,Math.ceil(filtered.length/25)-1);page=Math.min(page,max);el.innerHTML=filtered.slice(page*25,page*25+25).map(e=>{const f=feedbackFor(e,stats),status=e.cancelled?'Cancelled':e.conflict?'Check schedule':e.ends<today?'Past':'Upcoming / current';return `<article class="v891-row v894-event"><div><strong>${esc(e.title)}</strong><small>${esc(e.starts+(e.ends!==e.starts?' – '+e.ends:''))} · ${esc(e.venue)} · ${esc(e.city)}</small><small>${esc(status)} · ${assignedIds.has(e.id)?'Verified event association':'Public catalogue only'}${f?' · '+number(f.count)+' public reviews'+(number(f.rated)?' · '+(number(f.rating_sum)/number(f.rated)).toFixed(1)+' / 5':''):''}</small>${e.quality?.some(x=>x==='far_future_date'||x==='invalid_schedule')?'<small>Source date needs confirmation.</small>':''}${e.quality?.some(x=>x==='city_unconfirmed'||x==='address_in_city')?'<small>City needs confirmation.</small>':''}${e.quality?.includes('possible_duplicate')?'<small>Similar listing: verify the source and showtime.</small>':''}</div><div class="v891-actions"><a class="button button-outline button-small" href="${esc(eventHref(e.id))}">EVOKE event & feedback</a><a class="button button-outline button-small" target="_blank" rel="noopener noreferrer" href="${esc(e.sourceUrl)}">Original listing ↗</a></div></article>`;}).join('')||'<p>No matching listings.</p>';
   host.querySelector('[data-v894-page]').textContent=`${filtered.length} listings · Page ${page+1} of ${max+1}`;host.querySelector('[data-v894-prev]').disabled=page===0;host.querySelector('[data-v894-next]').disabled=page===max;}
  function renderStats(state){const box=host.querySelector('[data-v894-metrics]');if(!box)return;const t=totals(rows,stats,today),up=rows.filter(e=>e.ends>=today).length;box.innerHTML=`<div class="v891-grid v894-metrics"><div><strong>${rows.length}</strong><span>Imported listings</span></div><div><strong>${up}</strong><span>Upcoming / current</span></div><div><strong>${rows.length-up}</strong><span>Past listings</span></div><div><strong>${state==='loading'?'…':t.covered?t.count:'—'}</strong><span>Public reviews (covered events)</span></div><div><strong>${state==='loading'?'…':t.average===null?'—':t.average.toFixed(1)+' / 5'}</strong><span>Weighted public rating</span></div></div><p class="form-hint">${state==='loading'?'Loading public feedback summaries…':`Public feedback coverage: ${t.covered} of ${t.completed} completed, non-cancelled, schedule-valid listings. ${state==='partial'?'Some feedback requests failed. Results are partial. ':''}Missing coverage is not zero reviews. Ratings are weighted by actual rated reviews.`}</p>`;}
  async function load(){const t=++seq;rows=[];stats={};page=0;today=iso();host.innerHTML='<p role="status">Loading event source…</p>';try{await verify(c,uid);const connection=await rpc(c,'evoke_source_connection_v894');await verify(c,uid);if(!alive(t))return;if(!connection?.connected||!connection.active){host.innerHTML=`<h2>Imported event catalogue</h2><p role="status" class="org-empty">No active event source connected. ${connection?.connected?'The organization profile changed. Ask EVOKE to reconnect your approved profile.':'Ask EVOKE to connect your approved profile to an imported catalogue.'}</p><button type="button" class="button button-outline button-small" data-v894-refresh>Check connection again</button>`;return;}source=connection.source_key;if(!Object.hasOwn(SOURCES,source))throw Error('Unsupported event source.');const response=await fetch(new URL('events.json',new URL('./',document.baseURI)),{cache:'no-store'});if(!response.ok)throw Error('Current event directory unavailable. Try refresh.');const data=await response.json();rows=selectRows(data,source);await verify(c,uid);if(!alive(t))return;
    host.innerHTML=`<section class="v894-catalogue"><p class="eyebrow">CONNECTED EVENT SOURCE</p><h2>Imported event catalogue</h2><p><strong>${esc(SOURCES[source])}</strong> · Read-only source connection</p><p class="form-hint">For QR posters and audience invitations, use the Promotional toolkit for individually verified or organizer-created events.</p><p class="form-hint">Existing and future imported listings appear here when EVOKE updates its directory. Includes history retained in the current directory. This is not proof of ownership and does not grant editing, protected reports or attendance-code access. ${data.lastSuccess?'Directory last successful update: '+esc(data.lastSuccess):'No directory update timestamp supplied.'}</p><div data-v894-metrics></div>${rows.length?'':'<p class="org-empty" role="status">Connected, but no matching listings were found in the current events.json. EVOKE should check the event directory and its source metadata.</p>'}<div class="v894-tools"><label>Search events<input data-v894-query type="search" maxlength="150" placeholder="Title, venue, city or date" value="${esc(query)}"></label><label>Period<select data-v894-phase><option value="upcoming">Upcoming / current</option><option value="all">All available</option><option value="past">Past</option></select></label><button type="button" class="button button-outline button-small" data-v894-refresh>Refresh catalogue</button><button type="button" class="button button-outline button-small" data-v894-csv disabled>Export public summary CSV</button></div><div data-v894-list></div><div class="v891-actions"><button type="button" class="button button-outline button-small" data-v894-prev>Previous</button><button type="button" class="button button-outline button-small" data-v894-next>Next</button><span data-v894-page aria-live="polite"></span></div></section>`;
    host.querySelector('[data-v894-phase]').value=phase;renderStats('loading');renderRows();let partial=false;const ids=rows.filter(e=>e.ends<today&&!e.cancelled&&!e.conflict).map(e=>e.id);
    for(let i=0;i<ids.length;i+=200){if(!alive(t))return;try{const r=await rpc(c,'evoke_source_feedback_v894',{p_events:ids.slice(i,i+200)});await verify(c,uid);if(!alive(t))return;if(r&&typeof r==='object')Object.assign(stats,r);else partial=true;}catch{partial=true;}}
    await verify(c,uid);if(!alive(t))return;renderStats(partial?'partial':'ready');renderRows();host.querySelector('[data-v894-csv]').disabled=false;
   }catch(e){if(alive(t)){host.innerHTML=`<h2>Imported event catalogue</h2><p role="alert">Catalogue could not load: ${esc(err(e))}</p><p class="form-hint">If this persists, ask EVOKE to verify the V8.9.4 database migration and current source connection.</p><button type="button" class="button button-outline button-small" data-v894-refresh>Retry catalogue</button>`;}}
  }
  host.oninput=e=>{if(e.target.matches('[data-v894-query]')){query=e.target.value;page=0;renderRows();}};
  host.onchange=e=>{if(e.target.matches('[data-v894-phase]')){phase=e.target.value;page=0;renderRows();}};
  host.onclick=async e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.matches('[data-v894-refresh]'))return load();if(b.matches('[data-v894-prev],[data-v894-next]')){page+=b.matches('[data-v894-next]')?1:-1;renderRows();}if(b.matches('[data-v894-csv]')){try{await verify(c,uid);const current=await rpc(c,'evoke_source_connection_v894');await verify(c,uid);if(!host.isConnected)return;if(!current?.active||current.source_key!==source){await load();return;}const data=new Blob(['\ufeff',csv(rows,stats,today)],{type:'text/csv;charset=utf-8'}),href=URL.createObjectURL(data),a=document.createElement('a');a.href=href;a.download='EVOKE-'+source+'-public-summary.csv';a.click();setTimeout(()=>URL.revokeObjectURL(href),1000);}catch(e){b.textContent=err(e);}}};load();
 }
 function mountOperator(parent,c,user){if(!parent||!c||!user||parent.querySelector('#v894Operator'))return;const section=document.createElement('details');section.id='v894Operator';section.className='v891-operator';section.innerHTML='<summary>Connect event source · automatic catalogue</summary><div class="v891-ops-body"><p>Open to connect or disconnect a verified organizer\'s public event catalogue.</p></div>';parent.append(section);
  const el=section.querySelector('.v891-ops-body'),uid=user.id;let loaded=false,busy=false,profiles=[],state=null,selected=null;const get=q=>el.querySelector(q),alive=()=>section.isConnected;
  function status(s){if(alive())get('[data-v894-ops-status]').textContent=s;}
  function sync(){if(!alive())return;const valid=!!selected&&state!==null;get('[data-v894-connect]').disabled=busy||!valid||selected.status!=='approved';get('[data-v894-disconnect]').disabled=busy||!valid||!state.connected;}
  async function run(job){if(busy)return;busy=true;for(const n of el.querySelectorAll('button,input,select,textarea'))n.disabled=true;status('Working…');try{await verify(c,uid);if(alive())await job();}catch(e){status(err(e));}finally{busy=false;if(alive()){for(const n of el.querySelectorAll('button,input,select,textarea'))n.disabled=false;sync();}}}
  async function inspect(){state=null;selected=profiles.find(p=>p.id===get('[name=source_profile]').value)||null;const p=selected;get('[name=source_note]').value='';get('[name=source_confirm]').checked=false;get('[data-v894-target]').textContent=p?`${p.name} · ${p.status} · owner ${p.owner_email||p.owner_id} · profile ${p.id}`:'Select an exact profile.';if(!p){status('Select an organizer.');return;}const r=await rpc(c,'evoke_source_connection_v894',{p_profile:p.id});await verify(c,uid);if(!alive())return;state=r;if(r?.connected&&Object.hasOwn(SOURCES,r.source_key))get('[name=source_key]').value=r.source_key;status(r?.connected?`${r.active?'Connected':'Inactive — profile changed; reconnect explicitly'}: ${SOURCES[r.source_key]||r.source_key}`:'No source connected.');}
  async function search(){selected=null;state=null;get('[data-v894-target]').textContent='Select an exact profile.';get('[name=source_note]').value='';get('[name=source_confirm]').checked=false;get('[name=source_profile]').innerHTML='<option value="">Select an organizer</option>';const r=await rpc(c,'evoke_organizer_profiles_v892',{p_query:get('[name=source_query]').value,p_status:'all',p_offset:0});await verify(c,uid);if(!alive())return;profiles=Array.isArray(r)?r.slice(0,40):[];get('[name=source_profile]').innerHTML+=[...profiles].map(p=>`<option value="${esc(p.id)}">${esc(p.name)} · ${esc(p.status)} · ${esc(p.owner_email||p.owner_id)}</option>`).join('');status(`${profiles.length} profiles found${r?.length>40?' (first 40; refine your search)':''}. Choose the correct owner.`);}
  section.ontoggle=()=>{if(!section.open||loaded)return;loaded=true;el.innerHTML=`<p class="form-hint">Connect an already imported source for a verified organization. This adds a read-only catalogue and public feedback overview, not event ownership or new report/attendance permissions. For management, retain the existing individual association workflow.</p><form data-v894-search-form><label>Find organizer<input name="source_query" maxlength="254" placeholder="Name or exact email"></label><button class="button button-outline button-small">Search organizers</button></form><label>Organizer<select name="source_profile"><option value="">Select an organizer</option></select></label><p data-v894-target class="v894-target">Select an exact profile.</p><label>Imported source<select name="source_key">${Object.entries(SOURCES).map(([k,n])=>`<option value="${esc(k)}">${esc(n)}</option>`).join('')}</select></label><label>Evidence / reason (10–500 characters)<textarea name="source_note" rows="3" maxlength="500" placeholder="Record verified authorization or reason for disconnecting"></textarea></label><label class="v891-check"><input type="checkbox" name="source_confirm"> I verified the exact organization/account and understand that the connected public catalogue is displayed in the workspace and public profile, without granting event ownership.</label><div class="v891-actions"><button type="button" class="button button-small" data-v894-connect disabled>Connect / reconnect source</button><button type="button" class="button button-outline button-small" data-v894-disconnect disabled>Disconnect source</button></div><p data-v894-ops-status role="status" aria-live="polite"></p>`;run(search);};
  el.onsubmit=e=>{if(e.target.matches('[data-v894-search-form]')){e.preventDefault();e.stopPropagation();run(search);}};
  el.onchange=e=>{if(e.target.matches('[name=source_profile]'))run(inspect);if(e.target.matches('[name=source_key]'))get('[name=source_confirm]').checked=false;};
  el.onclick=e=>{const b=e.target.closest('[data-v894-connect],[data-v894-disconnect]');if(!b||busy||b.disabled||!selected||state===null)return;const p=selected,action=b.matches('[data-v894-connect]')?'connect':'disconnect',source=get('[name=source_key]').value,note=get('[name=source_note]').value.trim();if(note.length<10||!get('[name=source_confirm]').checked){status('Provide a reason of at least 10 characters and confirm the exact account.');return;}run(async()=>{const r=await rpc(c,'evoke_source_manage_v894',{p_profile:p.id,p_owner:p.owner_id,p_revision:p.revision,p_action:action,p_source:action==='connect'?source:null,p_note:note,p_confirm:true,p_expected:state.connection_id||null});if(r?.profile_id!==p.id||r.connected!==(action==='connect'))throw Error('Decision not confirmed. Refresh before retrying.');try{await inspect();}catch(e){state=null;status('Decision recorded; refresh failed. Search again before retrying.');}});};
 }
 // Public profile discovery uses the same deduplicated directory as the private workspace.
 // Verified associations come only from the public server projection, not from client source matching.
 function publicRows(data,connection,today){
  const key=connection?.source_key, verified=new Map(), matching=new Map(), catalogue=new Map();
  for(const a of Array.isArray(connection?.events)?connection.events:[]){
   if(!a||!idOK(a.event_id)||typeof a.title!=='string'||!a.title.trim()||!day(a.starts)||!day(a.ends)||a.ends<a.starts||a.ends<today)continue;
   verified.set(a.event_id,a);
  }
  const known=new Set();
  if(data){if(!Array.isArray(data.events))throw Error('Invalid event directory.');
   for(const e of data.events)if(e&&typeof e.id==='string')known.add(e.id);
   for(const k of Object.keys(SOURCES))for(const row of selectRows(data,k))if(!catalogue.has(row.id))catalogue.set(row.id,row);
   if(Object.hasOwn(SOURCES,key))for(const row of selectRows(data,key))matching.set(row.id,row);
  }
  const out=new Map();
  for(const row of matching.values())if(row.ends>=today&&!row.cancelled)out.set(row.id,{...row,connected:true,verified:false,inDirectory:true});
  for(const [id,a] of verified){
   const row=matching.get(id)||catalogue.get(id);
   if(row){
    if(row.cancelled||row.ends<today)continue;
    // Do not claim verification if the published schedule or title differs from the registered association.
    if(row.conflict||a.starts!==row.starts||a.ends!==row.ends||a.title!==row.title){if(out.has(id))out.set(id,{...out.get(id),conflict:true});continue;}
    out.set(id,{...row,connected:matching.has(id),verified:true,inDirectory:true});
   }else if(!known.has(id)){
    out.set(id,{id,title:a.title,starts:a.starts,ends:a.ends,city:'',venue:'',sourceUrl:'',connected:false,verified:true,inDirectory:false,conflict:false});
   }
  }
  return [...out.values()].sort((a,b)=>a.starts.localeCompare(b.starts)||a.title.localeCompare(b.title)||a.id.localeCompare(b.id));
 }
 function mountPublicCatalogue(host,c,profile){
  if(!host||!c||!profile)return;
  let seq=0,rows=[],page=0,query='';const size=15;
  const alive=t=>host.isConnected&&seq===t;
  const heading='<h2 class="org-subheading">Upcoming imported events</h2>';
  const retry='<button type="button" class="button button-outline button-small" data-v896-refresh>Refresh events</button>';
  function render(){const list=host.querySelector('[data-v896-list]');if(!list)return;
   const found=rows.filter(e=>[e.title,e.venue,e.city,e.starts,e.ends].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
   const max=Math.max(0,Math.ceil(found.length/size)-1);page=Math.min(page,max);
   list.innerHTML=found.slice(page*size,page*size+size).map(e=>{
    const tag=!e.inDirectory?'Verified association · registered schedule; confirm current details':e.conflict?'Schedule needs confirmation · public listing':e.verified?'Verified event association':'Published in connected source catalogue';
    return `<article class="v896-public-event" data-public-event="${esc(e.id)}"><div class="v896-event-date"><strong>${esc(e.starts)}</strong>${e.ends!==e.starts?`<small>to ${esc(e.ends)}</small>`:''}</div><div class="v896-event-copy"><h3>${esc(e.title)}</h3>${e.venue||e.city?`<p class="org-meta">${esc([e.venue,e.city].filter(Boolean).join(' · '))}</p>`:''}<p class="v896-event-label">${esc(tag)}</p>${e.quality?.some(x=>x==='far_future_date'||x==='invalid_schedule')?'<p class="v896-event-label">Date needs source confirmation.</p>':''}${e.quality?.some(x=>x==='city_unconfirmed'||x==='address_in_city')?'<p class="v896-event-label">City needs source confirmation.</p>':''}</div><div class="v896-event-links">${e.inDirectory?`<a class="button button-outline button-small" href="${esc(eventHref(e.id))}">View event →</a>`:''}${e.sourceUrl?`<a class="org-external" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer" href="${esc(e.sourceUrl)}">Original listing ↗</a>`:''}</div></article>`;
   }).join('')||'<div class="org-empty">No upcoming imported events match this search.</div>';
   host.querySelector('[data-v896-page]').textContent=`${found.length} upcoming / current listings · Page ${page+1} of ${max+1}`;
   host.querySelector('[data-v896-prev]').disabled=page===0;host.querySelector('[data-v896-next]').disabled=page===max;
  }
  async function load(){const t=++seq;page=0;query='';rows=[];host.innerHTML=heading+'<p role="status">Checking connected public events…</p>';
   try{const connection=await rpc(c,'evoke_org_public_events_v896',{p_profile:profile.id});if(!alive(t))return;
    if(connection?.available!==true){host.innerHTML=heading+'<div class="org-empty">This profile is no longer available. Refresh the profile page.</div>';return;}
    if(connection.source_key!=null&&!Object.hasOwn(SOURCES,connection.source_key))throw Error('Unsupported event source.');
    const links=Array.isArray(connection.events)?connection.events:[];let data=null,feedError='';
    if(connection.source_key||links.length){try{const response=await fetch(new URL('events.json',new URL('./',document.baseURI)),{cache:'no-store'});if(!response.ok)throw Error('The current public event directory could not load.');data=await response.json();if(!Array.isArray(data?.events))throw Error('Invalid public event directory.');}catch(e){data=null;feedError=err(e);}}
    if(!alive(t))return;rows=publicRows(data,connection,iso());
    const desc=connection.source_key?`Source: ${esc(SOURCES[connection.source_key])}. Publicly listed events may be organized by other artists or venues.`:'Individually verified imported associations.';
    const warning=feedError?`<p class="v896-public-warning" role="status">${esc(feedError)} Only registered associations, if any, are shown. Retry to load the public catalogue.</p>`:'';
    if(!connection.source_key&&!links.length){host.innerHTML=heading+'<div class="org-empty">No connected upcoming imported listings or verified associations yet.</div>'+retry;return;}
    host.innerHTML=heading+`<p class="org-hint">${desc} Current and future listings only. Dates may change; check the original listing. ${data?.lastSuccess?'Directory updated: '+esc(data.lastSuccess):''}</p>`+warning+`<div class="v896-public-controls"><label>Search upcoming events<input type="search" data-v896-query placeholder="Event, venue or date" maxlength="100"></label>${retry}</div><div data-v896-list></div><div class="org-actions v896-public-pages"><button type="button" class="button button-outline button-small" data-v896-prev>← Previous</button><span data-v896-page role="status" aria-live="polite"></span><button type="button" class="button button-outline button-small" data-v896-next>Next →</button></div>`;
    render();
   }catch(e){if(alive(t))host.innerHTML=heading+`<div class="org-empty" role="status">Imported events could not load: ${esc(err(e))}</div>`+retry;}
  }
  host.onclick=e=>{const b=e.target.closest('button');if(!b||!host.contains(b)||b.disabled)return;if(b.matches('[data-v896-refresh]'))load();else if(b.matches('[data-v896-prev]')){page--;render();}else if(b.matches('[data-v896-next]')){page++;render();}};
  host.oninput=e=>{if(e.target.matches('[data-v896-query]')){query=e.target.value;page=0;render();}};
  return load();
 }
 root.EvokeSource=Object.freeze({selectRows,totals,csv,mountCatalogue,mountOperator,publicRows,mountPublicCatalogue});
})(typeof window==='undefined'?globalThis:window);
