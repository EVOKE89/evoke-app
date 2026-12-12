/* EVOKE V8.0 - private, deterministic editorial composition. No network or model API. */
(function(root){
  'use strict';
  const names={art:'Art Diary',luxury:'Luxury Editorial',travel:'Travel Journal',sound:'Sound & Culture',taste:'Taste & Experience',professional:'Professional Edition'};
  const clone=o=>JSON.parse(JSON.stringify(o));
  const text=v=>typeof v==='string'?v.trim():'';
  const short=(v,n)=>{const a=text(v);if(a.length<=n)return a;let cut=n-1;if(/[\uD800-\uDBFF]/.test(a[cut-1]))cut--;return a.slice(0,cut).trimEnd()+'…';};
  const blank=v=>!text(v);
  const uid=()=> 'page-'+(root.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2));
  const ruleList=[
    ['luxury',/\b(gala|red carpet|black[- ]tie|premiere|fashion|luxury|automotive)\b/i,'Gala, fashion or cinematic event cues'],
    ['professional',/\b(conference|expo|trade show|workshop|seminar|summit|business|networking|professional|symposium)\b/i,'Conference or professional event cues'],
    ['taste',/\b(food|culinary|restaurant|dinner|tasting|cuisine|brunch|cafe|café|cooking|wine|dining)\b/i,'Food or dining cues'],
    ['travel',/\b(travel|trip|vacation|holiday abroad|journey|road trip|sightseeing|tourism|city break|adventure)\b/i,'Travel or exploration cues'],
    ['sound',/\b(music|concert|jazz|rock|festival|gig|dj|orchestra|live band|singer|performance|nightlife)\b/i,'Music or live performance cues'],
    ['art',/\b(art|gallery|museum|community|culture|exhibition|diary|personal|family|friends)\b/i,'Art, culture or personal memory cues']
  ];
  function recommend(event={},notes=''){
    const context=[event.title,event.category,event.venue].map(text).join(' ');
    // Explicit event cues take precedence over general words in a reflection.
    const found=ruleList.find(([,r])=>r.test(context))||ruleList.find(([,r])=>r.test(notes));
    return found?{id:found[0],reason:found[2]}:{id:'art',reason:'Flexible personal diary for an uncategorized experience'};
  }
  function splitNotes(raw){
    if(typeof raw!=='string')return [];
    if(raw.length>2400)throw Error('Use up to 2,400 characters of notes, then add longer text in the editor.');
    const chunks=[];
    for(let line of raw.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)){
      // Preserve the author's actual words. Break long paragraphs at whitespace, never discard text.
      while(line.length>700){let cut=line.lastIndexOf(' ',700);if(cut<1)cut=700;if(/[\uD800-\uDBFF]/.test(line[cut-1]))cut--;chunks.push(line.slice(0,cut).trimEnd());line=line.slice(cut).trimStart();}
      if(line)chunks.push(line);
    }
    return chunks;
  }
  function scorePhoto(m,style){
    if(!m||!(m.width>0&&m.height>0))return -1;
    const ratio=m.width/m.height;
    const target=['luxury','sound','art'].includes(style)?.8:style==='professional'?1.25:1;
    const shape=Math.exp(-Math.abs(Math.log(ratio/target)));
    const detail=Math.min(1,Math.min(m.width,m.height)/850);
    const mean=Number.isFinite(m.mean)?m.mean:128;
    const exposure=Math.max(0,1-Math.abs(mean-128)/128);
    const contrast=Math.min(1,Math.max(0,(m.contrast??32)/55));
    const edges=Math.min(1,Math.max(0,(m.edges??12)/30));
    const clipped=Math.max(0,Math.min(1,m.clipped??0));
    return .38*shape+.22*detail+.13*exposure+.12*contrast+.15*edges-.15*clipped;
  }
  // Read only local, uploaded image data. Never load an event poster or external URL.
  async function inspectPhoto(src){
    if(typeof src!=='string'||!/^data:image\/(?:jpeg|png|webp|gif|avif);base64,[A-Za-z0-9+/=\r\n]+$/i.test(src))return null;
    return new Promise(resolve=>{
      const img=new Image();let done=false;let timer;
      function finish(v){if(done)return;done=true;clearTimeout(timer);img.onload=null;img.onerror=null;resolve(v);}
      timer=setTimeout(()=>finish(null),4000);
      img.onerror=()=>finish(null);
      img.onload=()=>{
        const width=img.naturalWidth,height=img.naturalHeight;
        if(!width||!height){finish(null);return;}
        try{
          const c=document.createElement('canvas'),s=Math.min(1,96/Math.max(width,height));c.width=Math.max(1,Math.round(width*s));c.height=Math.max(1,Math.round(height*s));
          const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,c.width,c.height);
          const p=ctx.getImageData(0,0,c.width,c.height).data,n=p.length/4,a=new Float32Array(n);let sum=0,sq=0,clipped=0,edges=0,edgeN=0;
          for(let i=0;i<n;i++){const j=i*4,y=.2126*p[j]+.7152*p[j+1]+.0722*p[j+2];a[i]=y;sum+=y;sq+=y*y;if(y<10||y>245)clipped++;if(i%c.width){edges+=Math.abs(y-a[i-1]);edgeN++;}if(i>=c.width){edges+=Math.abs(y-a[i-c.width]);edgeN++;}}
          finish({width,height,mean:sum/n,contrast:Math.sqrt(Math.max(0,sq/n-(sum/n)**2)),clipped:clipped/n,edges:edges/Math.max(1,edgeN)});
        }catch{finish({width,height});}
      };img.src=src;
    });
  }
  function plan(input,event={},opts={},metrics=[],makeId=uid){
    const s=clone(input),photos=s.photos||[],clips=s.clips||[],chapters=s.chapters||[];
    if(photos.length>8||clips.length>3||chapters.length>8)throw Error('This draft exceeds the supported page or media limits.');
    const raw=typeof opts.notes==='string'?opts.notes:'';
    const parts=splitNotes(raw);const noteCount=parts.length;
    if(!noteCount&&!photos.length&&!clips.length&&[s.title,s.intro,s.highlight,s.closing].every(blank)&&!chapters.some(c=>text(c.text)))throw Error('Add photographs, a video or a few personal notes first.');
    const rec=recommend(event,raw),style=Object.hasOwn(names,opts.style)?opts.style:rec.id;
    const reason=style===opts.style?'Collection selected by you':rec.reason;
    const density=['compact','balanced','feature'].includes(opts.density)?opts.density:'balanced';
    const originalChapterCount=chapters.length;
    // Preserve all existing writing, media identifiers, chapters and page customizations.
    s.chapters=chapters;s.pageDesign=s.pageDesign&&typeof s.pageDesign==='object'?s.pageDesign:{};s.template=style;
    if(blank(s.title))s.title=short(event.title||'My experience',70);
    if(blank(s.subtitle))s.subtitle=short([event.venue,event.city].map(text).filter(Boolean).join(' · '),120);
    if(blank(s.intro)&&parts.length)s.intro=parts.shift();
    if(blank(s.highlight)&&parts.length)s.highlight=parts.shift();
    if(blank(s.closing)&&parts.length)s.closing=parts.pop();
    if(chapters.length+parts.length>8)throw Error('There is not enough room for every new note. Shorten the notes or remove an extra page manually; nothing has been changed.');
    // Existing cover, opening and feature pages use the current photograph indices.
    const ranked=photos.map((_,i)=>({i,score:scorePhoto(metrics[i],style)})).sort((a,b)=>b.score-a.score||a.i-b.i);
    const cover=ranked[0]?.i??-1;s.coverPhoto=cover;
    const coverMetric=metrics[cover];
    const fit=i=>{const m=metrics[i];return m?.height>0&&(m.width/m.height>1.85||m.width/m.height<.56)?'contain':'default';};
    if(cover>=0&&!s.pageDesign.cover?.fit)s.pageDesign.cover={...(s.pageDesign.cover||{}),fit:fit(cover)};
    const unused=photos.map((_,i)=>i).filter(i=>i!==cover&&i!==1&&i!==2);
    const used=new Set(chapters.map(c=>c.photo));
    const choosePhoto=()=>{const i=unused.find(i=>!used.has(i))??photos.findIndex((_,j)=>!used.has(j)&&j!==cover);if(i>=0)used.add(i);return i;};
    const noteTitles=['From my notebook','A detail to remember','Another perspective','The little things','A closer look','Between the moments','A personal note','In my own words'];
    const newKeys=[];
    const append=(title,body,layout,photo)=>{const key=makeId();s.chapters.push({uid:key,title,text:body,layout,photo});if(photo>=0&&fit(photo)==='contain')s.pageDesign[key]={fit:'contain'};newKeys.push(key);};
    for(let i=0;i<parts.length;i++){const photo=choosePhoto();append(noteTitles[i],parts[i],photo>=0?'split':'text',photo);}
    const featureMetric=metrics[Math.min(2,photos.length-1)];
    if(!photos.length)s.layout=text(s.highlight).length>180?'text':'quote';
    else if(photos.length>=4&&['art','travel','sound'].includes(style))s.layout='collage';
    else if(['luxury','sound'].includes(style)&&featureMetric?.height>0&&featureMetric.width/featureMetric.height<=1.4&&text(s.highlight).length<=180)s.layout='hero';
    else if(style==='taste'&&text(s.highlight).length<=160)s.layout='caption';
    else s.layout='image-text';
    // In the existing magazine format, photo #1 can be omitted if the cover is a different image.
    // A collage guarantees that all first-three photos are present; later photos already get galleries.
    if(cover>0&&photos.length>1&&s.layout!=='collage'&&!chapters.some(c=>c.photo===0&&c.layout!=='text'))s.layout='collage';
    const addBudget=density==='feature'?3:density==='balanced'?1:0;
    const existingFeatures=chapters.filter(c=>c.photo>=0&&!text(c.text)).length;
    const photoPages=photos.length>=4?Math.min(Math.max(0,addBudget-existingFeatures),8-chapters.length):0;
    for(let i=0;i<photoPages;i++){
      const photo=unused.find(j=>j>=3&&!used.has(j));if(photo===undefined)break;used.add(photo);
      const m=metrics[photo],portrait=m?.height>0&&m.width/m.height<=1.25;
      append(['A closer look','A moment in focus','The photo journal'][i],'',portrait&&['luxury','sound'].includes(style)?'hero':'caption',photo);
    }
    const autoHeads={art:['Dear diary','A moment worth keeping','Until next time.'],luxury:['The opening scene','The experience, in focus','The final frame.'],travel:['The journey begins','A place to remember','Until the next journey.'],sound:['The opening act','In the moment','The final note.'],taste:['At the table','A moment to savour','Until next time.'],professional:['Setting the scene','Ideas in focus','Looking ahead.']}[style];
    ['opening','highlight','ending'].forEach((key,i)=>{if(!s.pageDesign[key]?.headline)s.pageDesign[key]={...(s.pageDesign[key]||{}),headline:autoHeads[i]};});
    const motion=clips.map(c=>'motion-'+c.id);const galleries=[];for(let i=3;i<photos.length;i+=4)galleries.push('gallery-'+i);
    const all=['opening','highlight',...chapters.map(c=>c.uid),...galleries,...motion];
    if(Array.isArray(s.pageOrder)&&s.pageOrder.length){const keep=[...new Set(s.pageOrder)].filter(k=>all.includes(k));s.pageOrder=[...keep,...all.filter(k=>!keep.includes(k))];}
    else{
      const sequence=['opening','highlight'];let m=0;if(motion.length)sequence.push(motion[m++]);
      chapters.forEach((c,i)=>{sequence.push(c.uid);if(i===0&&m<motion.length)sequence.push(motion[m++]);});
      sequence.push(...galleries,...motion.slice(m));s.pageOrder=sequence;
    }
    // Do not change visibility/status or save anything here; the editor handles explicit saves.
    return {draft:s,styleName:names[style],reason,cover,coverReason:cover<0?'No uploaded photo; use the existing event illustration.':coverMetric?.width?'Selected using framing, resolution, brightness and image detail (not subject recognition).':'First available uploaded photo; visual metrics unavailable.',notesUsed:noteCount,newPages:chapters.length-originalChapterCount,mediaPages:chapters.length-originalChapterCount-parts.length,photos:photos.length,videos:clips.length};
  }
  root.EvokeCompose=Object.freeze({recommend,splitNotes,scorePhoto,inspectPhoto,plan,names:Object.freeze(names)});
  if(typeof module!=='undefined'&&module.exports)module.exports=root.EvokeCompose;
})(globalThis);
