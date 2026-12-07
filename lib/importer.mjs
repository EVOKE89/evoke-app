import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
export async function collectAll(fixture){
 const {stdout}=await promisify(execFile)('python3',[fileURLToPath(new URL('../scripts/rss.py',import.meta.url)),...(fixture?[fixture]:[])],{maxBuffer:12*1024*1024,timeout: 120000});
 return JSON.parse(stdout);
}
export function merge(old,fresh){const m=new Map(old.map(e=>[e.id,e]));for(const e of fresh)m.set(e.id,e);return [...m.values()];}
