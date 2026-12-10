export default {
  fetch(request, env) {
    if (new URL(request.url).pathname.startsWith('/api/')) return new Response(null, {status:404});
    return env.ASSETS.fetch(request);
  }
};
