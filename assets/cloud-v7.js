/* EVOKE V7.0 - private cloud library; no administrative credentials. */
(() => {
  'use strict';
  const TABLE='evoke_magazines', BUCKET='evoke-private-media';
  const MB=1024*1024, MAX_FILE=25*MB, MAX_TOTAL=80*MB;
  const ID=/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/;
  const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const IMAGE=/^data:image\/(jpeg|png|webp|gif|avif);base64,([A-Za-z0-9+/=]+)$/i;
  const VIDEO_TYPES=['video/mp4','video/webm','video/quicktime'];
  const THEMES=['art','luxury','travel','sound','taste','professional'];
  const LAYOUTS=['image-text','split','hero','collage','quote','text','caption'];
  const pick=(v,allowed,fallback)=>allowed.includes(v)?v:fallback;
  const str=(v,n=700)=>typeof v==='string'?v.slice(0,n):'';
  const integer=(v,min,max,d)=>Number.isInteger(v)&&v>=min&&v<=max?v:d;
  const checkedId=v=>{if(typeof v!=='string'||!ID.test(v)||['__proto__','constructor','prototype'].includes(v))throw Error('Invalid magazine or media identifier.');return v;};
  const checkedUuid=v=>{if(typeof v!=='string'||!UUID.test(v))throw Error('Invalid cloud identity.');return v;};
  const array=(v,max)=>{if(!Array.isArray(v)||v.length>max)throw Error('Invalid magazine media or page count.');return v;};
  function publicConfig(config){
    if(!config?.enabled)return null;
    const url=new URL(config.url);if(url.protocol!=='https:'||!/^([a-z0-9-]+)\.supabase\.co$/.test(url.hostname)||url.pathname!=='/'||url.search||url.hash||url.username||url.password||url.port)throw Error('Use your standard HTTPS Supabase project URL.');
    const key=config.publishableKey;
    if(typeof key!=='string')throw Error('A publishable key is required.');
    let anon=false;
    if(key.split('.').length===3){try{anon=JSON.parse(atob(key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role==='anon';}catch{}}
    if(!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)&&!anon)throw Error('Only a publishable or legacy anon key is allowed. Never use a secret key.');
    return {url:url.origin,key};
  }
  let sdkPromise;
  async function connect(config,{reader=false}={}){
    const c=publicConfig(config);if(!c)return null;
    if(!globalThis.supabase?.createClient){
      sdkPromise ||= new Promise((resolve,reject)=>{
        const script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0';script.async=true;script.crossOrigin='anonymous';
        const timeout=setTimeout(()=>{script.remove();reject(Error('Account service library unavailable. Local mode is still available.'));},12000);
        script.onload=()=>{clearTimeout(timeout);globalThis.supabase?.createClient?resolve():reject(Error('Account service library failed to initialize.'));};script.onerror=()=>{clearTimeout(timeout);reject(Error('Could not load account service library.'));};document.head.append(script);
      });await sdkPromise;
    }
    return globalThis.supabase.createClient(c.url,c.key,reader?{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'evoke.public.reader.v71'},global:{fetch:(input,init)=>fetch(input,{...init,cache:'no-store'})}}:{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'pkce',storageKey:'evoke.cloud.auth.v7'}});
  }
  function safeSnapshot(e){
    const o={};for(const k of ['id','title','category','city','venue','date','startDate','endDate','startTime','endTime','source'])o[k]=str(e?.[k],500);
    // Do not upload third-party artwork or arbitrary URLs from imported records.
    o.image='assets/covers/music.svg';return o;
  }
  function storyMetadata(s){
    const id=checkedId(s.id), clips=array(s.clips||[],3).map(c=>({id:checkedId(c.id),name:str(c.name,180),caption:str(c.caption,180),duration:Number(c.duration),width:integer(c.width,1,10000,1),height:integer(c.height,1,10000,1)}));
    if(new Set(clips.map(c=>c.id)).size!==clips.length||clips.some(c=>!c.id.startsWith('clip-')||!Number.isFinite(c.duration)||c.duration<=0||c.duration>30.05))throw Error('Invalid short video metadata.');
    const chapters=array(s.chapters||[],8).map(c=>({uid:checkedId(c.uid),title:str(c.title,90),text:str(c.text,700),layout:pick(c.layout,LAYOUTS,'split'),photo:integer(c.photo,-1,7,-1)}));
    if(new Set(chapters.map(c=>c.uid)).size!==chapters.length||chapters.some(c=>!c.uid.startsWith('page-')))throw Error('Duplicate chapter identifier.');
    const allowedKeys=new Set(['cover','contents','opening','highlight','ending','gallery-3','gallery-7',...chapters.map(c=>c.uid),...clips.map(c=>'motion-'+c.id)]);
    const pageOrder=(Array.isArray(s.pageOrder)?s.pageOrder:[]).filter(k=>allowedKeys.has(k)).slice(0,24);
    const pageDesign=Object.create(null);for(const [k,d] of Object.entries(s.pageDesign||{}))if(allowedKeys.has(k)&&d&&typeof d==='object')pageDesign[k]={headline:str(d.headline,90),tone:pick(d.tone,['default','paper','ink'],'default'),fit:pick(d.fit,['default','contain','top','bottom'],'default'),...(globalThis.EvokeVisual?.metadata(d)||{})};
    return {id,eventId:str(s.eventId,128),eventSnapshot:safeSnapshot(s.eventSnapshot),title:str(s.title,100)||'Untitled story',subtitle:str(s.subtitle,180),intro:str(s.intro,2000),highlight:str(s.highlight,2000),closing:str(s.closing,2000),author:str(s.author,80)||'You',template:pick(s.template,THEMES,'art'),layout:pick(s.layout,LAYOUTS,'image-text'),visibility:'private',status:'draft',contents:s.contents!==false,coverPhoto:integer(s.coverPhoto,-1,7,0),chapters,clips,pageOrder,pageDesign,updatedAt:str(s.updatedAt,50)};
  }
  function imageBlob(data){const m=typeof data==='string'&&data.match(IMAGE);if(!m)throw Error('A photograph or video still is not an uploaded image. Re-add the media before syncing.');const raw=atob(m[2]);if(!raw.length||raw.length>MAX_FILE)throw Error('Invalid image size.');const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));return new Blob([bytes],{type:'image/'+m[1].toLowerCase()});}
  function extension(mime){return ({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','image/avif':'avif','video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov'})[mime];}
  function videoType(blob,clip){const mime=String(blob.type).toLowerCase().split(';')[0];if(VIDEO_TYPES.includes(mime))return mime;return ({mp4:'video/mp4',m4v:'video/mp4',webm:'video/webm',mov:'video/quicktime'})[String(clip.name).split('.').pop().toLowerCase()];}
  async function prepare(story,getClip){
    const doc=storyMetadata(story), files=[];
    const add=(blob,stem)=>{const ext=extension(blob.type);if(!ext||!blob.size||blob.size>MAX_FILE)throw Error('Unsupported or oversized media.');const name=stem+'.'+ext;files.push({name,blob});return name;};
    doc.photos=array(story.photos||[],8).map((s,i)=>add(imageBlob(s),'photo-'+i));
    for(let i=0;i<doc.clips.length;i++){
      const c=doc.clips[i], original=story.clips[i], blob=await getClip(c.id);
      if(!(blob instanceof Blob)||!blob.size||blob.size>MAX_FILE)throw Error('A saved video is missing. Re-add the clip before cloud saving.');
      const mime=videoType(blob,original);if(!mime)throw Error('Unsupported video type.');
      c.file=add(blob.slice(0,blob.size,mime),'video-'+i);c.poster=add(imageBlob(original.poster),'still-'+i);
    }
    const bytes=files.reduce((sum,f)=>sum+f.blob.size,0);
    if(bytes>MAX_TOTAL)throw Error('Magazine media exceeds the 80 MiB pilot limit.');
    return {doc,files,bytes};
  }
  function prefix(owner,id,version){return checkedUuid(owner)+'/'+checkedId(id)+'/'+checkedUuid(version)+'/';}
  const validFile=(name,kind)=>typeof name==='string'&&({photo:/^photo-[0-7]\.(jpg|png|webp|gif|avif)$/,still:/^still-[0-2]\.(jpg|png|webp|gif|avif)$/,video:/^video-[0-2]\.(mp4|webm|mov)$/}[kind]).test(name);
  function mediaNames(manifest){
    const photoNames=array(manifest.photos,8), clips=array(manifest.clips,3);
    if(photoNames.some(n=>!validFile(n,'photo'))||clips.some(c=>!validFile(c.file,'video')||!validFile(c.poster,'still')))throw Error('Invalid cloud media manifest.');
    const names=[...photoNames,...clips.flatMap(c=>[c.file,c.poster])];if(new Set(names).size!==names.length)throw Error('Duplicate cloud media paths.');return names;
  }
  const check=result=>{if(result?.error)throw Error(result.error.message||'Cloud request failed.');return result?.data;};
  async function userId(client){const user=check(await client.auth.getUser())?.user;if(!user)throw Error('Sign in before using your private cloud library.');return checkedUuid(user.id);}
  async function ensureOwner(client,owner){if(await userId(client)!==owner)throw Error('Account changed. Reopen EVOKE and try again.');}
  function rowFor(owner,id,version,doc,bytes){return {owner_id:owner,story_id:id,version,title:doc.title,collection:doc.template,manifest:doc,media_bytes:bytes,updated_at:new Date().toISOString()};}
  async function fetchRow(client,owner,id){return check(await client.from(TABLE).select('*').eq('owner_id',owner).eq('story_id',checkedId(id)).maybeSingle());}
  async function list(client,owner){await ensureOwner(client,owner);return check(await client.from(TABLE).select('story_id,version,title,collection,media_bytes,updated_at').eq('owner_id',owner).order('updated_at',{ascending:false}).limit(100))||[];}
  async function cleanup(client,owner,row){try{await ensureOwner(client,owner);const names=mediaNames(row.manifest);if(names.length)check(await client.storage.from(BUCKET).remove(names.map(n=>prefix(owner,row.story_id,row.version)+n)));return true;}catch{return false;}}
  async function save(client,owner,story,getClip,progress=()=>{}){
    await ensureOwner(client,owner);const id=checkedId(story.id), old=await fetchRow(client,owner,id), known=story.cloudVersion||null;
    if((old?.version||null)!==known)throw Error('A different cloud version exists (or was deleted). Open the cloud copy first, or save this draft as a new magazine.');
    if(old)mediaNames(old.manifest); // Validate previous manifest before any upload.
    const pack=await prepare(story,getClip), version=crypto.randomUUID(), base=prefix(owner,id,version), bucket=client.storage.from(BUCKET), uploaded=[];
    let commitAttempted=false, definiteConflict=false;
    try{
      for(const f of pack.files){progress('Uploading media '+(uploaded.length+1)+' of '+pack.files.length+'…');await ensureOwner(client,owner);check(await bucket.upload(base+f.name,f.blob,{contentType:f.blob.type,cacheControl:'60',upsert:false}));uploaded.push(base+f.name);}
      progress('Saving private magazine…');await ensureOwner(client,owner);
      const row=rowFor(owner,id,version,pack.doc,pack.bytes);commitAttempted=true;
      const result=old?await client.from(TABLE).update(row).eq('owner_id',owner).eq('story_id',id).eq('version',known).select('version').maybeSingle():await client.from(TABLE).insert(row).select('version').single();
      const saved=check(result);if(saved?.version!==version){definiteConflict=true;throw Error('Cloud save conflicted with another device. Refresh your library.');}
    }catch(error){
      // A network failure after a DB commit may be ambiguous. Never remove media
      // that could have become the live version. Confirm the row first.
      let verified=!commitAttempted||definiteConflict;
      if(commitAttempted){try{const current=await fetchRow(client,owner,id);if(current?.version===version)return {version,bytes:pack.bytes,cleanupWarning:true};}catch{}}
      if(verified&&uploaded.length){try{await ensureOwner(client,owner);await bucket.remove(uploaded);}catch{}}
      throw error;
    }
    const cleanupWarning=old?!await cleanup(client,owner,old):false;
    return {version,bytes:pack.bytes,cleanupWarning};
  }
  const toData=blob=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Could not read cloud image.'));reader.readAsDataURL(blob);});
  function fileMime(name){return ({jpg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif',avif:'image/avif',mp4:'video/mp4',webm:'video/webm',mov:'video/quicktime'})[name.split('.').pop()];}
  async function load(client,owner,id,progress=()=>{}){
    await ensureOwner(client,owner);const row=await fetchRow(client,owner,id);if(!row)throw Error('Magazine is no longer in your cloud library.');
    const manifest=row.manifest,doc=storyMetadata(manifest);if(doc.id!==id)throw Error('Cloud story identity mismatch.');mediaNames(manifest);
    const base=prefix(owner,id,row.version),bucket=client.storage.from(BUCKET);let bytes=0;
    async function download(name){await ensureOwner(client,owner);const b=check(await bucket.download(base+name));if(!(b instanceof Blob)||!b.size||b.size>MAX_FILE)throw Error('Cloud media is missing or oversized.');bytes+=b.size;if(bytes>MAX_TOTAL)throw Error('Cloud magazine exceeds the pilot limit.');return b.slice(0,b.size,fileMime(name));}
    doc.photos=[];const clips=[];
    for(let i=0;i<manifest.photos.length;i++){progress('Downloading photograph '+(i+1)+'…');doc.photos.push(await toData(await download(manifest.photos[i])));}
    for(let i=0;i<doc.clips.length;i++){progress('Downloading video '+(i+1)+'…');const c=manifest.clips[i];clips.push({id:doc.clips[i].id,blob:await download(c.file)});doc.clips[i].poster=await toData(await download(c.poster));}
    doc.cloudVersion=checkedUuid(row.version);doc.cloudSavedAt=row.updated_at;return {story:doc,clips};
  }
  async function remove(client,owner,id,version){await ensureOwner(client,owner);const row=await fetchRow(client,owner,id);if(!row||row.version!==version)throw Error('Cloud copy changed. Refresh your library first.');mediaNames(row.manifest);const deleted=check(await client.from(TABLE).delete().eq('owner_id',owner).eq('story_id',id).eq('version',version).select('version').maybeSingle());if(deleted?.version!==version)throw Error('Cloud delete conflicted. Refresh your library.');return {cleanupWarning:!await cleanup(client,owner,row)};}
  globalThis.EvokeCloud=Object.freeze({connect,publicConfig,storyMetadata,prepare,prefix,mediaNames,list,save,load,remove,userId});
})();
