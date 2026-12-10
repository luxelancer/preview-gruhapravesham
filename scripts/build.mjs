import {mkdir,cp,readFile,writeFile,rm} from 'node:fs/promises';
import { renderEventFiles } from './render-event.mjs';
await renderEventFiles();
await rm('dist',{recursive:true,force:true});
for (const dir of ['dist/server','dist/.openai']) await mkdir(dir,{recursive:true});
await cp('public','dist/client',{recursive:true});
const client = 'dist/client/';
let page = await readFile(client + 'index.html', 'utf8');

async function bundle(pattern, output, tag, separator) {
  const tags = [...page.matchAll(pattern)];
  const parts = await Promise.all(tags.map(([, file]) => readFile(client + file, 'utf8')));
  await writeFile(client + output, parts.join(separator));
  page = page.replace(pattern, (_, file) => file === tags[0][1] ? tag + '\n' : '');
}

// These files share a directory, so relative art and font URLs stay the same.
await bundle(/^<link rel="stylesheet" href="([\w-]+\.css)">\r?\n/gm,
  'invitation.css', '<link rel="stylesheet" href="invitation.css">', '\n');
// Modules keep their own entry points and imports.
await bundle(/^<script src="([\w-]+\.js)" defer><\/script>\r?\n/gm,
  'invitation.js', '<script src="invitation.js" defer></script>', '\n;\n');
await writeFile(client + 'index.html', page);
await cp('worker/index.js','dist/server/index.js');
await cp('.openai/hosting.json','dist/.openai/hosting.json');
await writeFile('dist/server/wrangler.json',JSON.stringify({
  name:'temple-garden', main:'index.js', compatibility_date:'2026-05-15',
  assets:{directory:'../client',binding:'ASSETS',run_worker_first:['/api/*']},
},null,2));
console.log('Built invitation assets and Worker.');
