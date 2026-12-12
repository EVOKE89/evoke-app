/* EVOKE V8.2 - bounded, serializable page design and local video editing. */
(function(root){
 'use strict';
 const enums=Object.freeze({filter:['original','warm','mono','cinema','fade','ink'],font:['default','serif','italic','sans','condensed','hand'],scale:['default','small','large'],align:['default','left','center','right'],accent:['default','gold','red','blue','olive','ink'],ornament:['none','star','rule','stamp','frame'],notePlace:['bottom','top'],coverStyle:['classic','feature','poster','scrapbook'],frame:['default','clean','print','tape']});
 const defaults={filter:'original',font:'default',scale:'default',align:'default',accent:'default',ornament:'none',notePlace:'bottom',coverStyle:'classic',frame:'default',x:50,y:50,zoom:100,note:'',ink:null};
 const bound=(v,a,b,d)=>typeof v==='number'&&Number.isFinite(v)?Math.min(b,Math.max(a,Math.round(v))):d;
 function clean(d){d=d&&typeof d==='object'?d:{};const o={};for(const [k,values] of Object.entries(enums))o[k]=values.includes(d[k])?d[k]:defaults[k];o.x=bound(d.x,0,100,50);o.y=bound(d.y,0,100,50);o.zoom=bound(d.zoom,100,180,100);o.note=typeof d.note==='string'?d.note.slice(0,120):'';o.ink=Array.isArray(d.ink)?d.ink.slice(0,8).filter(Array.isArray).map(stroke=>stroke.slice(0,60).filter(pt=>Array.isArray(pt)&&pt.length===2&&pt.every(v=>typeof v==='number'&&Number.isFinite(v))).map(([x,y])=>[bound(x,0,1000,0),bound(y,0,300,0)])).filter(stroke=>stroke.length>=2):[];return o;}
 // Only persist non-default choices, so old manifests remain compatible.
 function metadata(d){const o=clean(d),r={};for(const k of Object.keys(defaults))if(k==='ink'?o.ink.length>0:o[k]!==defaults[k])r[k]=o[k];return r;}
 function appearance(d){const o=clean(d),z=o.zoom/100,f=1-1/z;return {data:o,classes:Object.keys(enums).filter(k=>k!=='notePlace'&&k!=='coverStyle').map(k=>`v82-${k}-${o[k]}`).join(' '),style:`--v82-x:${o.x}%;--v82-y:${o.y}%;--v82-z:${z};--v82-clip:${(o.y*f).toFixed(3)}% ${((100-o.x)*f).toFixed(3)}% ${((100-o.y)*f).toFixed(3)}% ${(o.x*f).toFixed(3)}%`};}
 function range(start,end,duration){if(![start,end,duration].every(Number.isFinite)||start<0||end>duration+.001||end-start<.5||end-start>30)throw Error('Choose a range of at least 0.5 seconds within the clip.');return {start,end:Math.min(end,duration),length:Math.min(end,duration)-start};}
 function recorderType(M=globalThis.MediaRecorder){if(!M||!M.isTypeSupported)return '';return ['video/mp4;codecs=avc1.42001f,mp4a.40.2','video/mp4','video/webm;codecs=vp8,opus','video/webm'].find(t=>M.isTypeSupported(t))||'';}
 function supported(){return typeof document!=='undefined'&&typeof document.createElement('video').captureStream==='function'&&Boolean(recorderType());}
 // Re-encode only the selected playback interval. No server, original blob unchanged.
 // Chromium captureStream includes the source audio track when present.
 async function trim(blob,start,end,{signal,progress=()=>{}}={}){
  if(!supported())throw Error('Local trimming is not supported by this browser. Use desktop Chrome or Edge.');
  if(!(blob instanceof Blob)||!blob.size)throw Error('The saved original clip is unavailable.');
  const video=document.createElement('video'),url=URL.createObjectURL(blob);video.muted=true;video.playsInline=true;video.preload='auto';
  // Keep the element in the rendered document for reliable capture, but outside the viewport.
  video.style.cssText='position:fixed;left:-10000px;top:0;width:320px;height:180px;pointer-events:none';document.body.append(video);
  let stream,rec,clock,timer,aborted=false;const abortError=()=>new DOMException('Trim canceled','AbortError');
  const guard=()=>{if(signal?.aborted)throw abortError();};
  function wait(event,act,timeout=12000){return new Promise((resolve,reject)=>{let t;const done=(e)=>{clearTimeout(t);video.removeEventListener(event,ok);video.removeEventListener('error',bad);signal?.removeEventListener('abort',cancel);e?reject(e):resolve();};const ok=()=>done(),bad=()=>done(Error('Could not decode the original clip.')),cancel=()=>done(abortError());video.addEventListener(event,ok,{once:true});video.addEventListener('error',bad,{once:true});signal?.addEventListener('abort',cancel,{once:true});t=setTimeout(()=>done(Error('Video preparation timed out.')),timeout);try{guard();act();}catch(e){done(e);}});}
  try{
   guard();await wait('loadeddata',()=>{video.src=url;});const r=range(start,end,video.duration);
   if(Math.abs(video.currentTime-r.start)>.015)await wait('seeked',()=>{video.currentTime=r.start;});
   guard();stream=video.captureStream();if(!stream.getVideoTracks().length)throw Error('This browser could not capture the video track.');
   // Refuse to silently remove audio if the source declares an audio track.
   if((video.webkitAudioDecodedByteCount>0||video.mozHasAudio===true||video.audioTracks?.length>0)&&!stream.getAudioTracks().length)throw Error('Could not preserve the audio track. Original video kept.');
   const type=recorderType(),chunks=[];rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:1800000,audioBitsPerSecond:128000});
   const result=await new Promise((resolve,reject)=>{let finished=false;const settle=(error,value)=>{if(finished)return;finished=true;clearInterval(clock);clearTimeout(timer);signal?.removeEventListener('abort',cancel);video.removeEventListener('ended',stop);error?reject(error):resolve(value);};const stop=()=>{video.pause();if(rec.state!=='inactive')rec.stop();};const cancel=()=>{aborted=true;stop();settle(abortError());};
    rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};rec.onerror=()=>settle(Error('This browser could not encode the selected clip.'));rec.onstop=()=>{if(aborted)return;settle(null,new Blob(chunks,{type:rec.mimeType.split(';')[0]}));};video.addEventListener('ended',stop,{once:true});signal?.addEventListener('abort',cancel,{once:true});
    try{guard();rec.start();video.play().then(()=>{clock=setInterval(()=>{const fraction=Math.max(0,Math.min(1,(video.currentTime-r.start)/r.length));progress(fraction);if(video.currentTime>=r.end-.015||video.ended)stop();},20);}).catch(e=>{stop();settle(e);});timer=setTimeout(()=>{stop();settle(Error('Trimming timed out. The original is unchanged.'));},Math.ceil(r.length*1000)+12000);}catch(e){settle(e);}
   });
   guard();if(!result.size||result.size>25*1024*1024)throw Error('The trimmed file is empty or larger than 25 MB. Original kept.');progress(1);return result;
  }finally{clearInterval(clock);clearTimeout(timer);if(rec?.state==='recording')try{rec.stop();}catch{}video.pause();stream?.getTracks().forEach(t=>t.stop());video.removeAttribute('src');video.load();video.remove();URL.revokeObjectURL(url);}
 }
 const api=Object.freeze({defaults,enums,clean,metadata,appearance,range,recorderType,supported,trim});root.EvokeVisual=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis);
