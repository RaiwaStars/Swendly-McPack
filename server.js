const http = require('http');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, 'public');
const mime = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.png':'image/png', '.svg':'image/svg+xml', '.ico':'image/x-icon' };
const server = http.createServer(async (req,res) => {
  let pathname; try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { res.writeHead(400); return res.end('Bad request'); }
  if (pathname === '/api/uuid') {
    try {
      const count = Math.max(1, Math.min(20, Number(new URL(req.url, 'http://localhost').searchParams.get('count')) || 2));
      const response = await fetch(`https://www.uuidgenerator.net/api/version4/${count}`, {
        headers: { 'Accept':'application/json', 'User-Agent':'SWENDLY-Studio/1.0' }
      });
      if (!response.ok) throw new Error('UUIDGenerator.net HTTP ' + response.status);
      const body = await response.text();
      let values;
      try { const parsed = JSON.parse(body); values = Array.isArray(parsed) ? parsed : [parsed]; }
      catch { values = body.split(/[\r\n]+/).map(x => x.trim()).filter(Boolean); }
      const valid = values.filter(x => typeof x === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(x));
      if (valid.length < count) throw new Error('UUID yanıtı eksik veya geçersiz');
      res.writeHead(200, {'content-type':'application/json; charset=utf-8','cache-control':'no-store'});
      return res.end(JSON.stringify({ source:'uuidgenerator.net', uuids:valid.slice(0,count) }));
    } catch (e) {
      console.error('UUIDGenerator.net:', e);
      res.writeHead(502, {'content-type':'application/json; charset=utf-8','cache-control':'no-store'});
      return res.end(JSON.stringify({ error:'UUID servisine ulaşılamadı' }));
    }
  }
  if (pathname === '/health') { res.writeHead(200, {'content-type':'application/json'}); return res.end(JSON.stringify({ok:true,app:'SWENDLY Studio'})); }
  if (pathname === '/api/bedrock/releases') {
    try {
      const response = await fetch('https://api.github.com/repos/Mojang/bedrock-samples/releases?per_page=100', { headers: { 'Accept':'application/vnd.github+json', 'User-Agent':'SWENDLY-Studio' } });
      if (!response.ok) throw new Error('GitHub API ' + response.status);
      const releases = await response.json();
      const list = releases.filter(r => !r.draft && !r.prerelease).map(r => ({
        tag: r.tag_name,
        url: (r.assets || []).find(a => /\.zip$/i.test(a.name))?.browser_download_url || r.zipball_url
      })).filter(r => r.tag && r.url);
      res.writeHead(200, {'content-type':'application/json; charset=utf-8','cache-control':'public, max-age=1800'});
      return res.end(JSON.stringify(list));
    } catch (e) {
      console.error('Bedrock release list:', e);
      res.writeHead(502, {'content-type':'application/json; charset=utf-8'});
      return res.end(JSON.stringify({error:'Bedrock sürüm listesi alınamadı'}));
    }
  }
  if (pathname === '/api/bedrock/download') {
    try {
      const source = new URL(new URL(req.url, 'http://localhost').searchParams.get('url') || '');
      const allowed = ['github.com','api.github.com','objects.githubusercontent.com','release-assets.githubusercontent.com','codeload.github.com'];
      if (!allowed.includes(source.hostname) || source.protocol !== 'https:') { res.writeHead(400); return res.end('Invalid download source'); }
      const response = await fetch(source, { headers: {'User-Agent':'SWENDLY-Studio'} });
      if (!response.ok) throw new Error('Download HTTP ' + response.status);
      const data = Buffer.from(await response.arrayBuffer());
      if (data.length < 100 || data.length > 150 * 1024 * 1024) throw new Error('ZIP boyutu geçersiz veya 150 MB sınırını aşıyor');
      res.writeHead(200, {'content-type':'application/zip','content-length':data.length,'cache-control':'no-store'});
      return res.end(data);
    } catch (e) {
      console.error('Bedrock download:', e);
      res.writeHead(502, {'content-type':'text/plain; charset=utf-8'});
      return res.end('Bedrock paketi indirilemedi: ' + (e.message || 'download error'));
    }
  }
  const rel = pathname.replace(/^\/+/, '') || 'index.html';
  const base = rel.startsWith('node_modules/') ? __dirname : root;
  const target = path.resolve(base, rel);
  if (!target.startsWith(path.resolve(base) + path.sep) && target !== path.resolve(base)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(target, (err,data) => {
    if (err) { res.writeHead(404, {'content-type':'text/plain; charset=utf-8'}); return res.end('Not found'); }
    res.writeHead(200, {'content-type': mime[path.extname(target)] || 'application/octet-stream', 'cache-control':'no-cache'}); res.end(data);
  });
});
const PORT = Number(process.env.SERVER_PORT || process.env.PORT || 3000);
server.listen(PORT, '0.0.0.0', () => console.log(`SWENDLY Studio running on 0.0.0.0:${PORT}`));
