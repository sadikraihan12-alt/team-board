// Test only: a local copy of the online setup. Serves the page, answers logins like Supabase Auth, and passes data calls to PostgREST.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const [, , PORT, REST, SECRET] = process.argv, ROOT = path.join(__dirname, '..');
const b64 = x => Buffer.from(x).toString('base64url');
const jwt = c => { const h = b64('{"alg":"HS256","typ":"JWT"}') + '.' + b64(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600, ...c })); return h + '.' + crypto.createHmac('sha256', SECRET).update(h).digest('base64url'); };
const id = n => '00000000-0000-0000-0000-00000000000' + n;
const users = { lead: { id: id(1), pw: 'lead-pass-1' }, ana: { id: id(2), pw: 'ana-pass-1' }, ben: { id: id(3), pw: 'ben-pass-1' }, stranger: { id: id(4), pw: 'stranger-1' } };
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
http.createServer((q, r) => {
  const parts = [];
  q.on('data', d => parts.push(d)).on('end', () => {
    const body = Buffer.concat(parts), send = (c, x) => { r.writeHead(c, { 'content-type': 'application/json' }); r.end(JSON.stringify(x)); }, u = new URL(q.url, 'http://x');
    if (u.pathname === '/auth/v1/token') {
      const b = JSON.parse(body), m = users[(b.email || '').replace('@team-board.local', '')];
      if (!m || m.pw !== b.password) return send(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
      return send(200, { access_token: jwt({ sub: m.id, role: 'authenticated', aud: 'authenticated', session_id: 's' }), token_type: 'bearer', expires_in: 3600, refresh_token: 'r', user: { id: m.id, aud: 'authenticated', email: b.email } });
    }
    if (u.pathname === '/auth/v1/user') { const sub = JSON.parse(Buffer.from(q.headers.authorization.split('.')[1], 'base64url')).sub, m = Object.values(users).find(x => x.id === sub); if (q.method === 'PUT') m.pw = JSON.parse(body).password; return send(200, { id: sub, aud: 'authenticated' }); }
    if (u.pathname === '/auth/v1/logout') { r.writeHead(204); return r.end(); }
    if (u.pathname.startsWith('/rest/v1/')) {
      const p = http.request({ port: REST, path: q.url.replace('/rest/v1', ''), method: q.method, headers: { ...q.headers, host: 'localhost' } }, a => { r.writeHead(a.statusCode, a.headers); a.pipe(r); });
      p.on('error', () => send(502, { message: 'rest down' }));
      return p.end(body);
    }
    if (u.pathname === '/js/config.js') { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(`export const CONFIG={url:'http://localhost:${PORT}',key:'${jwt({ role: 'anon' })}'}`); }
    const f = path.join(ROOT, u.pathname === '/' ? 'index.html' : path.normalize(u.pathname));
    fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPE[path.extname(f)] || 'text/plain' }); r.end(e ? '' : d); });
  });
}).listen(+PORT);
