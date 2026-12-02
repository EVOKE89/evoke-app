import {getStore} from '@netlify/blobs';
export default async ()=>{try{const data=await getStore('evoke-events').get('calendar',{type:'json'});return Response.json(data||{events:[],lastSuccess:null},{headers:{'Cache-Control':'no-store'}});}catch{return Response.json({error:'Calendar unavailable'},{status:503});}};
