import {mkdir,cp,writeFile,readFile,rm} from 'node:fs/promises';
import { renderEventFiles } from './render-event.mjs';
await renderEventFiles();
await rm('dist',{recursive:true,force:true});
for (const dir of ['dist/server','dist/.openai']) await mkdir(dir,{recursive:true});
await cp('public','dist/client',{recursive:true});
await cp('worker/index.js','dist/server/index.js');
await cp('event-config.js','dist/event-config.js');
await cp('.openai/hosting.json','dist/.openai/hosting.json');
await cp('drizzle','dist/drizzle',{recursive:true});
const {d1} = JSON.parse(await readFile('.openai/hosting.json','utf8'));
await writeFile('dist/server/wrangler.json',JSON.stringify({
  name:'temple-garden', main:'index.js', compatibility_date:'2026-05-15',
  assets:{directory:'../client',binding:'ASSETS',run_worker_first:['/api/*']},
  d1_databases:[{binding:d1,database_name:'site-creator-d1',database_id:'00000000-0000-0000-0000-000000000000'}]
},null,2));
console.log('Built invitation assets, Worker, and RSVP migration.');
