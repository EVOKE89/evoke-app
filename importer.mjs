import {load} from 'cheerio';
export const source = 'https://www.manitobamusic.com/livemusic';
export function links(html) {
 const $=load(html), out=new Set();
 $('a[href]').each((_,a)=>{try{const u=new URL($(a).attr('href'),source);const m=decodeURIComponent(u.pathname).match(/^\/livemusic\/display,event\/(\d+)/);if(u.origin===new URL(source).origin&&m)out.add(source+'/display,event/'+m[1]);}catch{}});
 return [...out];
}
const clean=v=>String(v??'').replace(/\s+/g,' ').trim();

export function parseDetail(html,url){
 const $=load(html), fields={};
 $('dt').each((_,el)=>{fields[clean($(el).text()).toLowerCase()]=clean($(el).next('dd').text());});
 let structured=[]; $('script[type="application/ld+json"]').each((_,el)=>{try{const x=JSON.parse($(el).text());structured.push(...(Array.isArray(x)?x:x['@graph']||[x]));}catch{}});
 const e=structured.find(x=>x&&[].concat(x['@type']).some(t=>/Event$/.test(t)))||{};
 const date=clean(e.startDate||fields.date), performer=fields.performers||fields.performer, title=clean(e.name||performer||$('main h1').first().text()||$('h1').first().text());
 const venue=clean(e.location?.name||fields.location), address=clean(e.location?.address?.addressLocality||fields.address), city=address.match(/([^,]+),\s*MB\b/i)?.[1]?.trim()||clean(e.location?.address?.addressLocality)||'Manitoba';
 if(!date||!venue||!title||/^(event|live music|live music calendar)$/i.test(title))return null;
 const id='mbmusic-'+url.match(/\d+$/)[0];
 return {id,title,shortTitle:title,category:'Music',date,venue,city,description:'Live music listing at '+venue+'. See the original calendar for full details.',tags:['Music','Live'],source:'Manitoba Music',sourceUrl:url,imported:true};
}
export function merge(old, fresh){const m=new Map(old.map(e=>[e.id,e]));for(const e of fresh)m.set(e.id,e);return [...m.values()];}
export async function collect(fetcher=fetch){
 const get=async url=>{const r=await fetcher(url,{signal:AbortSignal.timeout(4000),headers:{'User-Agent':'EVOKE event directory (public event metadata)'}});if(!r.ok)throw Error('Source HTTP '+r.status);return r.text();};
 const urls=links(await get(source));if(!urls.length)throw Error('No event links found; source layout may have changed');
 // Bounded requests to avoid overloading source and function runtime.
 const results=[];let failures=0;for(let i=0;i<Math.min(urls.length,12);i+=4){await Promise.all(urls.slice(i,i+4).map(async u=>{try{const e=parseDetail(await get(u),u);if(e)results.push(e);else failures++;}catch{failures++;}}));}
 if(!results.length)throw Error('No valid event records parsed');return {events:results,discovered:urls.length,failures,limit:12};
}
