import {mkdir,cp,writeFile,rm} from 'node:fs/promises';
import { renderEventFiles } from './render-event.mjs';
await renderEventFiles();
await rm('dist',{recursive:true,force:true});
for (const dir of ['dist/server','dist/.openai']) await mkdir(dir,{recursive:true});
await cp('public','dist/client',{recursive:true});
await cp('worker/index.js','dist/server/index.js');
await cp('.openai/hosting.json','dist/.openai/hosting.json');
await writeFile('dist/server/wrangler.json',JSON.stringify({
  name:'temple-garden', main:'index.js', compatibility_date:'2026-05-15',
  assets:{directory:'../client',binding:'ASSETS',run_worker_first:['/api/*']},
},null,2));
console.log('Built invitation assets and Worker.');
