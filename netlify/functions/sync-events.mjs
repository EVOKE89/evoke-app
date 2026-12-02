import {getStore} from '@netlify/blobs';
import {collect,merge} from '../../lib/importer.mjs';
export default async ()=>{const store=getStore('evoke-events');const old=await store.get('calendar',{type:'json'})||{events:[]};try{const r=await collect();await store.setJSON('calendar',{...r,events:merge(old.events,r.events),lastSuccess:new Date().toISOString()});return new Response('OK');}catch(e){console.error(e);return new Response('Import failed; previous snapshot retained',{status:502});}};
