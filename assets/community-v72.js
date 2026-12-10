/* EVOKE V7.2 - community UI and bounded Supabase RPCs. No service credentials. */
(() => {
  'use strict';
  const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const id=v=>{if(typeof v!=='string'||!UUID.test(v))throw Error('Invalid community link.');return v.toLowerCase();};
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const n=v=>Math.max(0,Math.floor(Number(v)||0));
  const avatar=v=>typeof v==='string'&&v.length<=48000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(v)?v:'';
  const themes={art:'Art Diary',luxury:'Luxury Editorial',travel:'Travel Journal',sound:'Sound & Culture',taste:'Taste & Experience',professional:'Professional Edition'};
  const theme=v=>Object.hasOwn(themes,v)?v:'art';
  const rpc=async(client,name,args={})=>{const r=await client.rpc('evoke_social_'+name,args);if(r?.error)throw Error(r.error.message||'Community service unavailable.');return r?.data;};
  const api=Object.freeze({
    profile:c=>rpc(c,'my_profile'),setProfile:(c,p)=>rpc(c,'set_profile',{p_name:p.name,p_bio:p.bio,p_avatar:avatar(p.avatar),p_listed:!!p.listed}),
    feed:(c,p={})=>rpc(c,'feed',{p_mode:p.mode||'latest',p_query:String(p.query||'').slice(0,100),p_collection:p.collection||'',p_offset:n(p.offset),p_author:p.author?id(p.author):null}),
    author:(c,a)=>rpc(c,'author',{p_id:id(a)}),authors:(c,q,offset=0)=>rpc(c,'find_authors',{p_query:String(q||'').slice(0,100),p_offset:n(offset)}),
    follow:(c,a,on)=>rpc(c,'follow',{p_id:id(a),p_on:!!on}),react:(c,t,k,on=true)=>{if(!['like','save','read'].includes(k))throw Error('Invalid reaction.');return rpc(c,'react',{p_token:id(t),p_kind:k,p_on:!!on});},
    detail:(c,t,offset=0)=>rpc(c,'detail',{p_token:id(t),p_offset:n(offset)}),comment:(c,t,body)=>rpc(c,'comment',{p_token:id(t),p_body:String(body).trim()}),remove:(c,a)=>rpc(c,'delete_comment',{p_id:id(a)}),
    report:(c,t,comment,reason,details)=>rpc(c,'report',{p_token:id(t),p_comment:comment?id(comment):null,p_reason:reason,p_details:String(details||'').slice(0,500)}),
    analytics:c=>rpc(c,'analytics'),activity:c=>rpc(c,'activity'),seen:c=>rpc(c,'seen')
  });
  const base=()=>new URL('./',location.href);
  function href(params={}){const u=base();for(const [k,v] of Object.entries(params))if(v!==''&&v!=null)u.searchParams.set(k,String(v));return u.href;}
  const gallery=(params={})=>href({community:1,...params});
  const magazine=t=>href({magazine:id(t)});
  const authorLink=a=>gallery({author:id(a)});
  const signIn=()=>href({account:1});
  const date=v=>{const d=new Date(v);return Number.isNaN(+d)?'':d.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});};
  const safeArray=v=>Array.isArray(v)?v:[];
  const plural=(v,label)=>`${n(v)} ${label}${n(v)===1?'':'s'}`;
  const countText=s=>`${plural(s?.likes,'appreciation')} · ${plural(s?.readers,'signed-in reader')} · ${plural(s?.comments,'comment')}`;
  const initials=name=>String(name||'EVOKE').trim().slice(0,2).toUpperCase();
  const face=p=>avatar(p?.avatar)?`<img class="social-avatar" alt="" src="${esc(avatar(p.avatar))}">`:`<span class="social-avatar social-initials" aria-hidden="true">${esc(initials(p?.name))}</span>`;
  const button=(label,action,data='',on=false)=>`<button type="button" class="button button-outline button-small social-button${on?' selected':''}" data-social="${esc(action)}" ${['like','save','follow'].includes(action)?`aria-pressed="${on}"`:""} ${data}>${esc(label)}</button>`;
  const status=root=>root.querySelector('[data-social-status]');
  const notice=(root,message)=>{const el=status(root);if(el)el.textContent=message;};
  const errorText=e=>String(e?.message||'Community request failed. Try again.').slice(0,250);
  const signInBlock=`<p class="social-hint">Reading is open to everyone. <a href="${esc(signIn())}">Sign in</a> to appreciate, save, follow, comment or report.</p>`;
  async function session(reader){
    // Do not mix the anonymous publication-media client with the authenticated community client.
    try{const c=await globalThis.EvokeCloud.connect(globalThis.EVOKE_CLOUD_CONFIG);if(!c)return {client:reader,user:null};const s=await c.auth.getSession();if(!s?.data?.session||s.error)return {client:reader,user:null};const r=await c.auth.getUser();if(r.error||!r.data?.user)return {client:reader,user:null};const user=r.data.user;c.auth.onAuthStateChange?.((event,next)=>{if(event==='SIGNED_OUT'||(event==='SIGNED_IN'&&next?.user?.id!==user.id))location.reload();});return {client:c,user};}
    catch{return {client:reader,user:null};}
  }
  async function act(root,ctx,job,refresh){
    if(!ctx.user){notice(root,'Sign in to use this feature.');return;}
    if(root.dataset.busy==='1')return;root.dataset.busy='1';
    for(const el of root.querySelectorAll('button,input,textarea,select'))el.disabled=true;
    try{const r=await ctx.client.auth.getUser();if(r.error||r.data?.user?.id!==ctx.user.id)throw Error('Account changed. Reload this page.');await job();if(refresh)await refresh();}
    catch(e){notice(root,errorText(e));}
    finally{root.dataset.busy='0';for(const el of root.querySelectorAll('button,input,textarea,select'))el.disabled=false;}
  }
  function card(r,signed){const t=id(r.token),c=theme(r.collection);return `<article class="social-card"><a class="pub-community-card" href="${esc(magazine(t))}"><div class="pub-cover collection-${c}"><span>THE EVOKE EDITION</span><strong>${esc(r.title||'Untitled')}</strong><small>${esc(themes[c])}</small></div><h2>${esc(r.title||'Untitled')}</h2><p>${esc(r.subtitle||'')}</p></a><p class="social-byline">By ${r.author_id?`<a href="${esc(authorLink(r.author_id))}">${esc(r.author_name||'EVOKE author')}</a>`:esc(r.author_name||'EVOKE author')} · ${esc(date(r.published_at))}</p><p class="social-counts">${esc(countText(r.stats))}</p>${signed?`<div class="social-actions">${r.mine?'':button(r.liked?'♥ Appreciated':'♡ Appreciate','like',`data-token="${t}" data-on="${!r.liked}"`,r.liked)}${button(r.saved?'Saved ✓':'＋ Save','save',`data-token="${t}" data-on="${!r.saved}"`,r.saved)}</div>`:''}</article>`;}
  function nav(ctx){return `<nav class="social-nav" aria-label="Community navigation"><a href="${esc(gallery())}">Explore</a><a href="${esc(gallery({tab:'trending'}))}">Trending</a>${ctx.user?`<a href="${esc(gallery({tab:'following'}))}">Following</a><a href="${esc(gallery({tab:'saved'}))}">Reading list</a><a href="${esc(gallery({tab:'account'}))}">My community space</a><a href="${esc(gallery({tab:'activity'}))}">Activity</a>`:`<a href="${esc(signIn())}">Sign in</a>`}</nav>`;}
  function statusHTML(){return '<p class="social-status" data-social-status role="status" aria-live="polite"></p>';}
  function filterForm(p){return `<form class="social-search" data-social-form="search"><label>Search magazines & authors<input name="query" maxlength="100" value="${esc(p.query)}" placeholder="Title, creator, city, topic"></label><label>Collection<select name="collection"><option value="">All collections</option>${Object.entries(themes).map(([v,label])=>`<option value="${v}" ${v===p.collection?'selected':''}>${esc(label)}</option>`).join('')}</select></label><button class="button" type="submit">Search</button></form>`;}
  const pagination=(params,offset,more)=>`<div class="pub-pagination">${offset>0?`<a class="button button-outline" href="${esc(gallery({...params,offset:Math.max(0,offset-12)}))}">← Previous</a>`:''}${more&&offset<1200?`<a class="button" href="${esc(gallery({...params,offset:offset+12}))}">Next editions →</a>`:''}</div>`;
  function installActions(root,ctx,refresh,token=null){
    root.onclick=e=>{const b=e.target.closest('button[data-social]');if(!b||!root.contains(b))return;const a=b.dataset.social,d=b.dataset;
      if(a==='like'||a==='save')act(root,ctx,()=>api.react(ctx.client,d.token,a,d.on==='true'),refresh);
      else if(a==='follow')act(root,ctx,()=>api.follow(ctx.client,d.author,d.on==='true'),refresh);
      else if(a==='delete'&&confirm('Remove this comment from the public discussion?'))act(root,ctx,async()=>{if(!await api.remove(ctx.client,d.comment))throw Error('Comment is unavailable or you do not have permission.');},refresh);
      else if(a==='report'){if(!ctx.user){notice(root,'Sign in to report content.');return;}const target=root.querySelector('[data-social-report]');if(target){target.innerHTML=reportForm(d.token||token,d.comment||'');target.scrollIntoView({block:'nearest'});}}
      else if(a==='cancel-report'){root.querySelector('[data-social-report]')?.replaceChildren();}
      else if(a==='seen')act(root,ctx,async()=>{if(!await api.seen(ctx.client))throw Error('Create a community profile to mark activity as read.');},refresh);
    };
    root.onsubmit=e=>{const form=e.target;if(!(form instanceof HTMLFormElement)||!form.dataset.socialForm)return;e.preventDefault();const fd=new FormData(form),a=form.dataset.socialForm;
      if(a==='search'){location.assign(gallery({tab:'latest',q:String(fd.get('query')||'').trim(),collection:String(fd.get('collection')||'')}));return;}
      if(a==='comment')act(root,ctx,()=>api.comment(ctx.client,token,fd.get('body')),refresh);
      if(a==='report')act(root,ctx,async()=>{await api.report(ctx.client,fd.get('token'),fd.get('comment'),fd.get('reason'),fd.get('details'));root.querySelector('[data-social-report]').replaceChildren();notice(root,'Report submitted privately for human review.');});
      if(a==='profile')act(root,ctx,async()=>{let photo=ctx.profile?.avatar||'';const file=fd.get('avatar');if(fd.get('clearAvatar')==='on')photo='';if(file instanceof File&&file.size)photo=await compressAvatar(file);await api.setProfile(ctx.client,{name:String(fd.get('name')||'').trim(),bio:String(fd.get('bio')||''),avatar:photo,listed:fd.get('listed')==='on'});},async()=>{await refresh();notice(root,'Profile saved.');});
    };
  }
  function reportForm(token,comment){return `<form class="social-report" data-social-form="report"><h3>Report ${comment?'comment':'magazine'}</h3><p class="social-hint">Reports go privately to the EVOKE operator, not to the creator.</p><input type="hidden" name="token" value="${esc(token)}"><input type="hidden" name="comment" value="${esc(comment)}"><label>Reason<select name="reason" required><option value="harassment">Harassment or harmful content</option><option value="privacy">Privacy</option><option value="copyright">Copyright</option><option value="spam">Spam</option><option value="other">Other</option></select></label><label>Details (optional)<textarea name="details" maxlength="500" rows="3"></textarea></label><div class="social-actions"><button class="button" type="submit">Send report</button>${button('Cancel','cancel-report')}</div></form>`;}
  async function compressAvatar(file){if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024)throw Error('Choose a JPEG, PNG or WebP under 8 MB.');const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const size=Math.min(img.naturalWidth,img.naturalHeight);canvas.getContext('2d').drawImage(img,(img.naturalWidth-size)/2,(img.naturalHeight-size)/2,size,size,0,0,128,128);const value=canvas.toDataURL('image/jpeg',.72);if(!avatar(value))throw Error('Profile picture could not be compressed.');return value;}finally{URL.revokeObjectURL(url);}}
  async function mountGallery(root,reader,params){
    const ctx=await session(reader);const tab=params.get('tab')||'latest',offset=Math.min(1200,n(params.get('offset'))),query=String(params.get('q')||'').slice(0,100),coll=params.get('collection')||'',author=params.get('author');
    const mode=author?'author':['latest','trending','following','saved'].includes(tab)?tab:'latest';
    // Build off-screen first. V7.1 remains visible if migration is absent.
    const content=document.createElement('section');content.className='social-space';content.id='evokeCommunity';
    const refresh=async()=>{
      let body='';if(['account','activity','following','saved'].includes(tab)&&!ctx.user){body=`<h2>Your community space</h2>${signInBlock}`;}
      else if(tab==='account'&&!author){
        ctx.profile=await api.profile(ctx.client);const p=ctx.profile||{},analytics=safeArray(await api.analytics(ctx.client));
        body=`<section class="social-profile-head">${face(p)}<div><p class="eyebrow">YOUR CREATOR IDENTITY</p><h2>${esc(p.name||'Make your profile')}</h2><p>${plural(p.followers,'follower')} · ${n(p.following)} following</p>${p.listed&&p.id?`<a href="${esc(authorLink(p.id))}">View public profile ↗</a>`:''}</div></section><form class="social-profile-form" data-social-form="profile"><label>Public display name<input required maxlength="80" name="name" value="${esc(p.name)}" placeholder="Name or pen name"></label><label>Biography<textarea name="bio" maxlength="300" rows="3">${esc(p.bio)}</textarea></label><label>Profile picture (optional)<input name="avatar" type="file" accept="image/jpeg,image/png,image/webp"></label>${p.avatar?'<label class="social-check"><input name="clearAvatar" type="checkbox"> Remove picture</label>':''}<label class="social-check"><input type="checkbox" name="listed" ${p.listed?'checked':''}> Make my author profile public</label><p class="social-hint">Public profiles show your name, bio, picture and public magazines. Turning off your profile removes your comments and follow connections. Your published magazine bylines remain unchanged; manage publication visibility in My Stories.</p><button class="button" type="submit">Save profile</button></form><h2>Author analytics</h2><p class="social-hint">Public editions only. Signed-in readers are distinct accounts that opened a magazine, excluding the author. Anonymous traffic is not tracked.</p><div class="social-metrics">${[['Public magazines',analytics.length],['Appreciations',analytics.reduce((s,r)=>s+n(r.stats?.likes),0)],['Signed-in readers (sum)',analytics.reduce((s,r)=>s+n(r.stats?.readers),0)],['Comments',analytics.reduce((s,r)=>s+n(r.stats?.comments),0)]].map(([label,value])=>`<div><strong>${value}</strong><span>${label}</span></div>`).join('')}</div>${analytics.map(r=>`<p><a href="${esc(magazine(r.token))}">${esc(r.title)}</a> · ${esc(countText(r.stats))}</p>`).join('')}`;
      }else if(tab==='activity'&&!author){const a=await api.activity(ctx.client);body=`<h2>Recent activity</h2><p class="social-hint">${n(a?.unread)} unread · up to 50 recent interactions. In-app only; deleted interactions disappear.</p>${button('Mark all read','seen')}<div class="social-activity">${safeArray(a?.items).map(r=>`<article><strong>${esc(r.actor)}</strong> ${esc(({appreciation:'appreciated',comment:'commented on',follow:'followed'})[r.kind]||'interacted with')} ${r.token?`<a href="${esc(magazine(r.token))}">${esc(r.title)}</a>`:esc(r.title)}<small>${esc(date(r.created_at))}</small></article>`).join('')||'<p>No activity yet.</p>'}</div>`;
      }else{
        let intro='';if(author){const a=await api.author(ctx.client,author);if(!a){body='<h2>Author profile unavailable</h2><p>The creator may have made their profile private.</p>';}else intro=`<section class="social-profile-head">${face(a)}<div><p class="eyebrow">EVOKE CREATOR</p><h2>${esc(a.name)}</h2><p>${esc(a.bio)}</p><p>${plural(a.followers,'follower')}</p>${ctx.user&&!a.mine?button(a.following?'Following ✓':'Follow author','follow',`data-author="${id(a.id)}" data-on="${!a.following}"`,a.following):''}</div></section>`;}
        if(!body){const rows=safeArray(await api.feed(ctx.client,{mode,query,collection:coll,offset,author}));let authors='';if(query&&!author&&mode==='latest'&&offset===0){const found=safeArray(await api.authors(ctx.client,query));authors=found.length?`<h3>Matching creators</h3><div class="social-authors">${found.map(a=>`<a href="${esc(authorLink(a.id))}"><strong>${esc(a.name)}</strong><small>${esc(a.bio)}</small></a>`).join('')}</div>`:'';}
          const label=({latest:'Latest editions',trending:'Trending this week',following:'From creators you follow',saved:'Your private reading list',author:'Public magazines'})[mode];body=intro+(!author?filterForm({query,collection:coll}):'')+authors+`<h2>${label}</h2>${mode==='trending'?'<p class="social-hint">Ranked by appreciations in the last seven days, then publication date.</p>':''}<div class="pub-community-grid social-grid">${rows.map(r=>card(r,ctx.user)).join('')||'<p class="muted">No matching public editions yet.</p>'}</div>`+pagination({tab:mode==='author'?'':tab,q:query,collection:coll,author},offset,rows.length===12);
        }
      }
      content.innerHTML=nav(ctx)+statusHTML()+body+(!ctx.user&&!['account','activity','following','saved'].includes(tab)?signInBlock:'');
      installActions(content,ctx,refresh);
    };
    try{await refresh();const original=root.querySelector('.pub-community-grid');if(!original)throw Error('Community layout unavailable.');original.remove();root.querySelector('.pub-pagination')?.remove();if(author||['account','activity','saved','following'].includes(tab)){root.querySelector('.pub-community-intro')?.remove();}root.append(content);if(tab==='latest'&&!author)content.querySelector('.social-nav a:first-child')?.setAttribute('aria-current','page');else{for(const a of content.querySelectorAll('.social-nav a')){if(new URL(a.href).searchParams.get('tab')===tab&&!author)a.setAttribute('aria-current','page');}}}catch(e){const warning=document.createElement('p');warning.className='social-hint';warning.textContent='Community extras unavailable. '+errorText(e);root.append(warning);}
  }
  async function mountReader(root,reader,row){
    if(row.visibility!=='public')return; // No social enumeration or activity for unlisted editions.
    const ctx=await session(reader),token=id(row.token),content=document.createElement('section');content.className='social-reader print-hide';content.id='evokeCommunityReader';
    let offset=0;
    const refresh=async()=>{const r=await api.detail(ctx.client,token,offset);if(!r){content.innerHTML='<p>Community discussion is no longer available.</p>';return;}
      const p=ctx.user?await api.profile(ctx.client):null;
      content.innerHTML=`<p class="eyebrow">AFTER THE LAST PAGE</p><h2>Connect with the story.</h2><p class="social-counts">${esc(countText(r.stats))}</p>${r.author_id?`<p><a href="${esc(authorLink(r.author_id))}">Meet the author ↗</a></p>`:''}${ctx.user?`<div class="social-actions">${r.mine?'':button(r.liked?'♥ Appreciated':'♡ Appreciate','like',`data-token="${token}" data-on="${!r.liked}"`,r.liked)}${button(r.saved?'Saved ✓':'＋ Save to reading list','save',`data-token="${token}" data-on="${!r.saved}"`,r.saved)}${button('Report magazine','report',`data-token="${token}"`)}</div>`:signInBlock}${statusHTML()}<div data-social-report></div><h3>Reader discussion</h3>${ctx.user&&p?.listed?`<form data-social-form="comment" class="social-comment-form"><label>Add a comment<textarea name="body" required maxlength="800" rows="3" placeholder="Share your thoughts respectfully."></textarea></label><button class="button" type="submit">Post comment</button></form>`:ctx.user?`<p class="social-hint"><a href="${esc(gallery({tab:'account'}))}">Enable your public profile</a> to join the discussion.</p>`:''}<div class="social-comments">${safeArray(r.comments).map(c=>`<article><p><a href="${esc(authorLink(c.author_id))}"><strong>${esc(c.author_name)}</strong></a> <small>${esc(date(c.created_at))}</small></p><p class="social-comment-body">${esc(c.body)}</p>${ctx.user?`<div class="social-actions">${c.mine||r.mine?button('Remove','delete',`data-comment="${id(c.id)}"`):''}${button('Report','report',`data-token="${token}" data-comment="${id(c.id)}"`)}</div>`:''}</article>`).join('')||'<p>No comments yet.</p>'}</div><div class="social-actions">${offset>0?'<button type="button" class="button button-outline button-small" data-comment-page="prev">Newer comments</button>':''}${safeArray(r.comments).length===20&&offset<2000?'<button type="button" class="button button-outline button-small" data-comment-page="next">Older comments</button>':''}</div>`;
      installActions(content,ctx,refresh,token);for(const b of content.querySelectorAll('[data-comment-page]'))b.onclick=()=>{offset=Math.max(0,offset+(b.dataset.commentPage==='next'?20:-20));refresh().catch(e=>notice(content,errorText(e)));};
    };
    try{if(ctx.user)await api.react(ctx.client,token,'read').catch(()=>{});await refresh();root.querySelector('.pub-reader-footer')?.before(content);}catch(e){console.warn('EVOKE community reader:',errorText(e));}
  }
  globalThis.EvokeCommunity=Object.freeze({api,mountGallery,mountReader,gallery,compressAvatar});
})();
