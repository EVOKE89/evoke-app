import {readFile,writeFile,rename} from 'node:fs/promises';
import {collectAll,merge} from '../lib/importer.mjs';
const path=new URL('../events.json',import.meta.url);
const old=JSON.parse(await readFile(path,'utf8'));
const fresh=await collectAll(process.argv[2]);
const data={...fresh,events:merge(old.events,fresh.events),lastSuccess:new Date().toISOString()};
const tmp=new URL('../events.tmp',import.meta.url);
await writeFile(tmp,JSON.stringify(data,null,2)+'\n');await rename(tmp,path);
console.log(`Imported ${fresh.events.length} records; ${fresh.failures} failures`);
