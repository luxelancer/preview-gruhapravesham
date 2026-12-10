import { event } from '../event-config.js';

const response = (status, statusText, extra={}) =>
  Response.json({status:statusText},{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...extra}});
const cutoff = Date.parse(event.rsvpClosesAt);
const limiter = new Map();
function limited(ip){
  if (!ip) return false;
  const now = Date.now();
  if (limiter.size >= 1024) {
    for (const [key,value] of limiter) if (value.exp <= now) limiter.delete(key);
    if (limiter.size >= 1024 && !limiter.has(ip)) limiter.delete(limiter.keys().next().value);
  }
  let entry = limiter.get(ip);
  if (!entry || entry.exp <= now) limiter.set(ip,entry={exp:now+60000,count:0});
  return ++entry.count > 15;
}
async function smallJSON(request) {
  if (!request.body) throw new Error('no body');
  const reader=request.body.getReader();
  const decoder=new TextDecoder('utf-8',{fatal:true});
  let bytes=0, result='';
  try {
    while (true) {
      const {done,value}=await reader.read();
      if(done) break;
      if ((bytes+=value.byteLength)>2048) { await reader.cancel(); throw new Error('too large'); }
      result+=decoder.decode(value,{stream:true});
    }
    return JSON.parse(result+decoder.decode());
  } finally {reader.releaseLock();}
}
export default {
  async fetch(request, env) {
    const url=new URL(request.url);
    if (url.pathname !== '/api/rsvp') {
      if (url.pathname.startsWith('/api/')) return response(404,'not_found');
      return env.ASSETS.fetch(request);
    }
    if (request.method!=='POST') return response(405,'method',{Allow:'POST'});
    if (request.headers.get('Sec-Fetch-Site')==='cross-site' || request.headers.get('Origin')!==url.origin) return response(403,'origin');
    if (Date.now()>=cutoff) return response(410,'closed');
    if (!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type')||'')) return response(415,'type');
    if (limited(request.headers.get('CF-Connecting-IP'))) return response(429,'slow_down',{'Retry-After':'60'});
    let data;
    try {data=await smallJSON(request)} catch {return response(400,'invalid');}
    if (!data || typeof data!=='object') return response(400,'invalid');
    const {id,name,attendance,partySize,website,message=''}=data;
    const note=typeof message==='string'?message.normalize('NFC').replace(/\r\n?/g,'\n').trim():null;
    const normalized = typeof name === 'string' ? name.normalize('NFC').trim().replace(/\s+/gu,' ') : '';
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(typeof id==='string'?id:'') ||
      !normalized || normalized.length>80 || /[<>\p{Cc}]/u.test(normalized) || website !== '' ||
      note===null || note.length>320 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(note) ||
      !['yes','no'].includes(attendance) ||
      (attendance==='yes' ? !Number.isInteger(partySize)||partySize<1||partySize>20 : partySize!==0))
      return response(400,'invalid');
    if (!env.RSVP_DB) return response(503,'unavailable');
    try {
      const attending=Number(attendance==='yes');
      const result=await env.RSVP_DB.prepare(
        'INSERT INTO guest_rsvps (id,guest_name,attending,party_size,message) VALUES (?,?,?,?,?) ON CONFLICT (id) DO NOTHING'
      ).bind(id,normalized,attending,partySize,note).run();
      if (!result.success) return response(503,'unavailable');
      if (result.meta.changes===0) {
        const saved=await env.RSVP_DB.prepare('SELECT guest_name, attending, party_size, message FROM guest_rsvps WHERE id=?').bind(id).first();
        if (!saved || saved.guest_name!==normalized || saved.attending!==attending || saved.party_size!==partySize || saved.message!==note)
          return response(409,'conflict');
      }
      return response(200,'saved');
    } catch {return response(503,'unavailable');}
  }
};
