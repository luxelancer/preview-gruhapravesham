import {createHash} from 'node:crypto';
import {mkdir,cp,readFile,readdir,rename,writeFile,rm} from 'node:fs/promises';
import { renderEventPage } from './render-event.mjs';
let page = renderEventPage(await readFile('public/index.html', 'utf8'));
await rm('dist',{recursive:true,force:true});
for (const dir of ['dist/server','dist/.openai']) await mkdir(dir,{recursive:true});
await cp('public','dist/client',{recursive:true});
const client = 'dist/client/';

const fingerprint = content => createHash('sha256').update(content).digest('hex').slice(0,12);

async function bundle(pattern, extension, tag, separator) {
  const tags = [...page.matchAll(pattern)];
  const parts = await Promise.all(tags.map(([, file]) => readFile(client + file, 'utf8')));
  const content = parts.join(separator);
  const output = 'invitation-' + fingerprint(content) + '.' + extension;
  await writeFile(client + output, content);
  page = page.replace(pattern, (_, file) => file === tags[0][1] ? tag(output) + '\n' : '');
}

// These files share a directory, so relative art and font URLs stay the same.
await bundle(/^<link rel="stylesheet" href="([\w-]+\.css)">\r?\n/gm,
  'css', file => '<link rel="stylesheet" href="' + file + '">', '\n');
const classicPattern = /^<script src="([\w-]+\.js)" defer><\/script>\r?\n/gm;
const classicScripts = new Set([...page.matchAll(classicPattern)].map(([,file]) => file));
await bundle(classicPattern, 'js', file => '<script src="' + file + '" defer></script>', '\n;\n');

// Move the whole module graph together. Its relative imports then receive the
// same versioned path, even if a host caches JavaScript for several days.
const modules = (await readdir('public', {withFileTypes:true}))
  .filter(file => file.isFile() && file.name.endsWith('.js') && !classicScripts.has(file.name))
  .map(file => file.name).sort();
const sources = await Promise.all(modules.map(file => readFile(client + file, 'utf8')));
const modulePath = 'modules-' + fingerprint(JSON.stringify([modules,sources]));
await mkdir(client + modulePath);
await Promise.all(modules.map(file => rename(client + file, client + modulePath + '/' + file)));
page = page.replace(/(<script src=")([\w-]+\.js)(" type="module"><\/script>)/g,
  (_, prefix, file, suffix) => prefix + modulePath + '/' + file + suffix);
await writeFile(client + 'index.html', page);
// Keep a fresh, directly shareable URL for apps that cached the home page's preview.
const sharePage = page.replace(/(<meta property="og:url" content=")([^"]+)/,
  (_, prefix, url) => prefix + new URL('invite.html', url).href);
await writeFile(client + 'invite.html', sharePage);
await cp('worker/index.js','dist/server/index.js');
await cp('.openai/hosting.json','dist/.openai/hosting.json');
await writeFile('dist/server/wrangler.json',JSON.stringify({
  name:'temple-garden', main:'index.js', compatibility_date:'2026-05-15',
  assets:{directory:'../client',binding:'ASSETS',run_worker_first:['/api/*']},
},null,2));
console.log('Built invitation assets and Worker.');
