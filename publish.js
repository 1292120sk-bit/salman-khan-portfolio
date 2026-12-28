'use strict';
/**
 * Publish current local portfolio database (edited via /admin.html)
 * to the public GitHub Pages site: https://1292120sk-bit.github.io/salman-khan-portfolio/
 * Run: node publish.js
 */
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');
const { getPortfolio } = require('./db');

const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const OUT = path.join(process.env.TEMP || os.tmpdir(), 'opencode', 'gh-pages-publish');
const REPO = process.env.PUBLISH_REPO || 'https://github.com/1292120sk-bit/salman-khan-portfolio.git';
const GIT = fs.existsSync('C:\\Program Files\\Git\\cmd\\git.exe') ? 'C:\\Program Files\\Git\\cmd\\git.exe' : 'git';

const SHIM = `<script>
/* Static GitHub Pages shim: serves local data snapshot, no backend needed */
(function () {
  const realFetch = window.fetch.bind(window);
  let cachedViews = 0;
  window.fetch = function (url, opts) {
    if (url === '/api/portfolio') return realFetch('portfolio.json');
    if (url === '/api/views') {
      cachedViews += 1;
      return Promise.resolve(new Response(JSON.stringify({ views: cachedViews }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    }
    if (url === '/api/contact') {
      let body = {};
      try { body = JSON.parse((opts && opts.body) || '{}'); } catch {}
      const subject = encodeURIComponent('Portfolio message from ' + (body.name || 'Visitor'));
      const text = encodeURIComponent((body.message || '') + '\\n\\nFrom: ' + (body.email || ''));
      window.location.href = 'mailto:sk6319622@gmail.com?subject=' + subject + '&body=' + text;
      return Promise.resolve(new Response(JSON.stringify({ message: 'Opening your email app...' }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
    }
    return realFetch(url, opts);
  };
})();
</script>
`;

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, e.name), dst = path.join(to, e.name);
    if (e.isDirectory()) copyDir(src, dst);
    else fs.copyFileSync(src, dst);
  }
}

function run(args) {
  return execFileSync(GIT, args, { cwd: OUT, encoding: 'utf8', stdio: 'pipe' }).trim();
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

for (const f of ['index.html', 'styles.css', 'app.js']) fs.copyFileSync(path.join(PUBLIC, f), path.join(OUT, f));
if (fs.existsSync(path.join(PUBLIC, 'assets'))) copyDir(path.join(PUBLIC, 'assets'), path.join(OUT, 'assets'));

let html = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
html = html.replace(/<script>\s*\/\* Static GitHub Pages shim[\s\S]*?<\/script>\s*/, '');
html = html.replace('<script src="app.js"></script>', SHIM + '  <script src="app.js"></script>');
fs.writeFileSync(path.join(OUT, 'index.html'), html, 'utf8');

const data = getPortfolio();
const snapshot = JSON.stringify(data, null, 2) + '\n';
fs.writeFileSync(path.join(OUT, 'portfolio.json'), snapshot, 'utf8');
// Keep root snapshot in sync so free hosts (Render free) auto-seed the latest data on restart.
fs.writeFileSync(path.join(ROOT, 'portfolio.json'), snapshot, 'utf8');

run(['init', '-b', 'gh-pages']);
run(['-c', 'user.name=Salman Khan', '-c', 'user.email=sk6319622@gmail.com', 'add', '-A']);
run(['-c', 'user.name=Salman Khan', '-c', 'user.email=sk6319622@gmail.com', 'commit', '-m', 'Publish portfolio data from local admin database']);
run(['remote', 'add', 'origin', REPO]);
run(['push', '--force', 'origin', 'gh-pages:gh-pages']);

console.log('Published to https://1292120sk-bit.github.io/salman-khan-portfolio/');
console.log('Snapshot:', data.profile.name, '|', data.profile.title);
