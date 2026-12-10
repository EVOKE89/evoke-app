/* EVOKE V7.1 - independent publication snapshots. No secret keys or public draft access. */
(() => {
  'use strict';
  const TABLE='evoke_publications',BUCKET='evoke-published-media',MAX_FILE=25*1024*1024,MAX_TOTAL=80*1024*1024;
  const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const uuid=v=>{if(typeof v!=='string'||!UUID.test(v))throw Error('Invalid magazine link or version.');return v.toLowerCase();};
  const api=()=>globalThis.EvokeCloud;
  const check=r=>{if(r?.error)throw Error(r.error.message||'Publication request failed.');return r?.data;};
  const rpc=async(client,name,args)=>check(await client.rpc(name,args));
  const owner=async(client,id)=>{if(await api().userId(client)!==id)throw Error('Account changed. Reopen EVOKE.');};
  const prefix=(token,version)=>uuid(token)+'/'+uuid(version)+'/';
  const publicLink=(token,base)=>{const u=new URL('./',base);u.searchParams.set('magazine',uuid(token));return u.href;};
  const publicRow=r=>{if(!r||!['public','unlisted'].includes(r.visibility)||!r.manifest)throw Error('This edition is private, unpublished or not available.');uuid(r.token);uuid(r.active_version);api().mediaNames(r.manifest);return r;};
  async function slot(client,uid,storyId){await owner(client,uid);return rpc(client,'evoke_publication_slot',{p_story_id:storyId});}
  async function list(client,uid){await owner(client,uid);return check(await client.from(TABLE).select('story_id,token,active_version,visibility,manifest,author_name,author_bio,media_bytes,published_at').eq('owner_id',uid).order('published_at',{ascending:false}).limit(100))||[];}
  async function clean(client,uid,token,version,names){if(!names.length)return true;try{await owner(client,uid);check(await client.storage.from(BUCKET).remove(names.map(n=>prefix(token,version)+n)));return true;}catch{return false;}}
  async function current(client,uid,token){await owner(client,uid);return check(await client.from(TABLE).select('*').eq('owner_id',uid).eq('token',token).maybeSingle());}
  async function publish(client,uid,story,getClip,options,progress=()=>{}){
    await owner(client,uid);
    if(!['public','unlisted'].includes(options?.visibility))throw Error('Choose Public or Unlisted.');
    const author=String(options.author||'').trim(),bio=String(options.bio||'').trim();
    if(!author||author.length>80||bio.length>300)throw Error('Enter a public author name (up to 80 characters) and optional bio (up to 300).');
    if(!String(story.title||'').trim())throw Error('Give the magazine a title.');
    if(options.consent!==true)throw Error('Confirm that you want to share the magazine and have permission to publish its content.');
    const pack=await api().prepare({...story,author},getClip);
    // Discard all unapproved remote images, private account metadata, and arbitrary extra fields.
    const old=await slot(client,uid,pack.doc.id),token=uuid(old.token),expected=old.active_version?uuid(old.active_version):null;
    if(expected!==(options.expectedVersion||null))throw Error('Publication changed. Refresh the publishing dialog before replacing it.');
    const oldNames=expected?api().mediaNames(old.manifest):[],version=crypto.randomUUID(),base=prefix(token,version),bucket=client.storage.from(BUCKET),names=[];
    let attempted=false;
    try{
      for(const f of pack.files){await owner(client,uid);progress(`Uploading published media ${names.length+1} of ${pack.files.length}…`);check(await bucket.upload(base+f.name,f.blob,{contentType:f.blob.type,cacheControl:'0',upsert:false}));names.push(f.name);}
      await owner(client,uid);progress('Publishing a separate read-only edition…');attempted=true;
      const row=await rpc(client,'evoke_publish_snapshot',{p_token:token,p_expected:expected,p_version:version,p_visibility:options.visibility,p_manifest:pack.doc,p_author:author,p_bio:bio});
      if(row?.active_version!==version)throw Error('Publication could not be confirmed. Refresh your library.');
      const cleanupWarning=expected?!await clean(client,uid,token,expected,oldNames):false;
      return {row,cleanupWarning};
    }catch(e){
      // A response can be lost after commit. Never delete possibly live media.
      if(attempted){try{const r=await current(client,uid,token);if(r?.active_version===version)return {row:r,cleanupWarning:expected?!await clean(client,uid,token,expected,oldNames):false};if(r)await clean(client,uid,token,version,names);}catch{/* ambiguous: retain staged objects for owner cleanup */}}
      else await clean(client,uid,token,version,names);
      throw e;
    }
  }
  async function unpublish(client,uid,row){
    await owner(client,uid);const token=uuid(row.token),version=uuid(row.active_version),names=api().mediaNames(row.manifest);
    let result;
    try{result=await rpc(client,'evoke_unpublish_snapshot',{p_token:token,p_expected:version});}
    catch(e){const r=await current(client,uid,token).catch(()=>null);if(r?.visibility==='private'&&!r.active_version)result=r;else throw e;}
    if(result?.visibility!=='private'||result?.active_version)throw Error('Could not confirm unpublishing.');
    return {row:result,cleanupWarning:!await clean(client,uid,token,version,names)};
  }
  const mime=name=>({jpg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif',avif:'image/avif',mp4:'video/mp4',webm:'video/webm',mov:'video/quicktime'})[name.split('.').pop()];
  const dataURL=blob=>new Promise((res,rej)=>{const reader=new FileReader();reader.onload=()=>res(reader.result);reader.onerror=()=>rej(Error('Unable to decode published image.'));reader.readAsDataURL(blob);});
  async function read(client,token,progress=()=>{}){
    const row=publicRow(await rpc(client,'evoke_read_publication',{p_token:uuid(token)}));
    if(row.token!==uuid(token))throw Error('Publication link mismatch.');
    const manifest=row.manifest,doc=api().storyMetadata(manifest),bucket=client.storage.from(BUCKET),base=prefix(row.token,row.active_version);let bytes=0;
    const download=async name=>{const blob=check(await bucket.download(base+name));if(!(blob instanceof Blob)||!blob.size||blob.size>MAX_FILE)throw Error('Published media is missing or oversized.');bytes+=blob.size;if(bytes>MAX_TOTAL)throw Error('Published edition exceeds media limit.');return blob.slice(0,blob.size,mime(name));};
    doc.author=String(row.author_name||'EVOKE author').slice(0,80);if(!doc.eventSnapshot.title)doc.eventSnapshot.title='Personal experience';doc.photos=[];const videos=[];
    for(let i=0;i<manifest.photos.length;i++){progress(`Loading photograph ${i+1}…`);doc.photos.push(await dataURL(await download(manifest.photos[i])));}
    for(let i=0;i<doc.clips.length;i++){progress(`Loading motion page ${i+1}…`);doc.clips[i].poster=await dataURL(await download(manifest.clips[i].poster));videos.push({id:doc.clips[i].id,file:manifest.clips[i].file});}
    // Video bytes are fetched only on explicit play, saving the free egress allowance.
    const pending=new Map();const getVideo=async id=>{const v=videos.find(c=>c.id===id);if(!v)throw Error('Unknown video.');if(!pending.has(id))pending.set(id,download(v.file).catch(e=>{pending.delete(id);throw e;}));return pending.get(id);};
    return {row,story:doc,getVideo};
  }
  async function gallery(client,offset=0){const rows=await rpc(client,'evoke_public_gallery',{p_offset:Math.max(0,Math.min(1200,Number(offset)||0))});if(!Array.isArray(rows)||rows.length>12)throw Error('Invalid community response.');return rows.map(r=>({token:uuid(r.token),title:String(r.title||'Untitled').slice(0,100),subtitle:String(r.subtitle||'').slice(0,180),collection:String(r.collection||'art'),author_name:String(r.author_name||'EVOKE author').slice(0,80),published_at:String(r.published_at||'')}));}
  globalThis.EvokePublishing=Object.freeze({list,publish,unpublish,read,gallery,publicLink,slot});
})();
