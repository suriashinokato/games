const destination = 'https://janboard.taikai-k7m.workers.dev';

export default {
  fetch(request) {
    if (!['GET', 'HEAD'].includes(request.method)) {
      return new Response('大会ページを開き直してください。', {status:409, headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}});
    }
    const original = new URL(request.url);
    const target = new URL(destination);
    target.pathname = original.pathname;
    target.search = original.search;
    return new Response(null, {status:308, headers:{Location:target.href, 'Cache-Control':'no-store', 'Referrer-Policy':'no-referrer'}});
  }
};
