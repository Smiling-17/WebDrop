/**
 * server.js — WebDrop Local Server
 *
 * Static file server + proxy cho:
 *   /api/github/*  → https://api.github.com/*
 *   /api/proxy/*   → https://api.netlify.com/api/v1/*  (giữ lại cho tương thích)
 *
 * Chạy: node server.js  →  http://localhost:3000
 */
'use strict';

const http  = require('http');
const https = require('https');
const fs    = require('fs');
const path  = require('path');

const PORT = 3000;

// ─── MIME types ───────────────────────────────────────
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm':  'text/html; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.js':   'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.svg':  'image/svg+xml',
  '.ico':  'image/x-icon',
};

// ─── CORS headers ─────────────────────────────────────
function corsHeaders() {
  return {
    'Access-Control-Allow-Origin':  '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, PATCH, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept, X-Now-Digest',
    'Access-Control-Max-Age':       '86400',
  };
}

// ─── Generic proxy ────────────────────────────────────
/**
 * Forwards browser request to an external HTTPS host, bypassing CORS.
 * @param {http.IncomingMessage} req
 * @param {http.ServerResponse}  res
 * @param {string} host       - e.g. 'api.github.com'
 * @param {string} targetPath - e.g. '/user'
 */
function proxyTo(req, res, host, targetPath) {
  console.log(`  [proxy→${host}] ${req.method} ${targetPath}`);

  const bodyChunks = [];
  req.on('data', chunk => bodyChunks.push(chunk));
  req.on('end', () => {
    const body = Buffer.concat(bodyChunks);

    // Forward only safe headers
    const proxyHeaders = { 'host': host, 'user-agent': 'WebDrop/4.0' };
    const forward = ['authorization', 'content-type', 'accept', 'x-now-digest'];
    forward.forEach(h => { if (req.headers[h]) proxyHeaders[h] = req.headers[h]; });
    if (body.length > 0) proxyHeaders['content-length'] = String(body.length);

    const options = {
      hostname: host,
      port:     443,
      path:     targetPath,
      method:   req.method,
      headers:  proxyHeaders,
    };

    const proxyReq = https.request(options, (proxyRes) => {
      const resChunks = [];
      proxyRes.on('data', c => resChunks.push(c));
      proxyRes.on('end', () => {
        const resBody = Buffer.concat(resChunks);
        console.log(`  [proxy←${host}] ${proxyRes.statusCode} (${resBody.length} B)`);

        const resHeaders = corsHeaders();
        const ct = proxyRes.headers['content-type'];
        if (ct) resHeaders['content-type'] = ct;

        res.writeHead(proxyRes.statusCode, resHeaders);
        res.end(resBody);
      });
    });

    proxyReq.on('error', err => {
      console.error(`  [proxy error] ${err.message}`);
      res.writeHead(502, { 'Content-Type': 'application/json', ...corsHeaders() });
      res.end(JSON.stringify({ message: `Proxy error: ${err.message}` }));
    });

    if (body.length > 0) proxyReq.write(body);
    proxyReq.end();
  });
}

// ─── Static file server ───────────────────────────────
function serveStatic(req, res) {
  let urlPath = req.url.split('?')[0];
  try { urlPath = decodeURIComponent(urlPath); } catch (_) {}
  if (urlPath === '/') urlPath = '/index.html';

  const filePath = path.join(__dirname, urlPath);
  if (!filePath.startsWith(__dirname + path.sep) && filePath !== __dirname) {
    res.writeHead(403); res.end('Forbidden'); return;
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      const code = err.code === 'ENOENT' ? 404 : 500;
      res.writeHead(code, { 'Content-Type': 'text/plain' });
      res.end(code === 404 ? `404 Not Found: ${urlPath}` : '500 Server Error');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
}

// ─── Main server ──────────────────────────────────────
const server = http.createServer((req, res) => {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, corsHeaders()); res.end(); return;
  }

  // GitHub API proxy:  /api/github/user  →  https://api.github.com/user
  if (req.url.startsWith('/api/github')) {
    const targetPath = req.url.replace(/^\/api\/github/, '') || '/';
    proxyTo(req, res, 'api.github.com', targetPath);
    return;
  }

  // Netlify API proxy (legacy):  /api/proxy/sites  →  https://api.netlify.com/api/v1/sites
  if (req.url.startsWith('/api/proxy')) {
    const targetPath = '/api/v1' + (req.url.replace(/^\/api\/proxy/, '') || '/');
    proxyTo(req, res, 'api.netlify.com', targetPath);
    return;
  }

  serveStatic(req, res);
});

server.listen(PORT, '127.0.0.1', () => {
  const url = `http://localhost:${PORT}`;
  console.log('\n╔══════════════════════════════════════════╗');
  console.log('║             WebDrop Local Server         ║');
  console.log('╚══════════════════════════════════════════╝');
  console.log(`\n  ✅  App:     \x1b[36m${url}\x1b[0m`);
  console.log(`  🐙  GitHub:  ${url}/api/github  → https://api.github.com`);
  console.log('\n  👉  Truy cập:', url);
  console.log('  ⛔  Ctrl+C để dừng\n');
  require('child_process').exec(`start ${url}`, () => {});
});

server.on('error', err => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n  ❌  Cổng ${PORT} đang bận. Đổi PORT trong server.js.\n`);
  } else { console.error('Server error:', err); }
  process.exit(1);
});
