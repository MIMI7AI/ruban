// Construit la version web installable de Ruban dans le dossier dist/.
// Lancer : npm run build:web   puis déposer le dossier dist/ chez un hébergeur (voir README).
const { execSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');

fs.rmSync(dist, { recursive: true, force: true });
execSync('npx expo export --platform web --output-dir dist', { cwd: root, stdio: 'inherit' });

// Icônes et fichiers fixes (au cas où le dossier public/ ne serait pas recopié)
for (const f of fs.readdirSync(path.join(root, 'public'))) {
  fs.copyFileSync(path.join(root, 'public', f), path.join(dist, f));
}

// 1. Manifeste : nom, icônes, plein écran
const BG = '#14110E';
fs.writeFileSync(path.join(dist, 'manifest.webmanifest'), JSON.stringify({
  name: 'Ruban', short_name: 'Ruban', lang: 'fr', start_url: '/', scope: '/', display: 'standalone',
  orientation: 'portrait', background_color: BG, theme_color: BG,
  icons: [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
  ],
}, null, 2));

// 2. Page d'accueil : balises iPhone, styles de page, service worker
const htmlPath = path.join(dist, 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');
html = html
  .replace('<html lang="en">', '<html lang="fr">')
  .replace(/<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />')
  .replace('</head>', `
    <meta name="theme-color" content="${BG}" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="Ruban" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link rel="manifest" href="/manifest.webmanifest" />
    <style id="ruban">
      html, body { position: fixed; inset: 0; overflow: hidden; overscroll-behavior: none; background: ${BG}; }
      body { -webkit-tap-highlight-color: transparent; -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; }
      input, textarea { -webkit-user-select: text; user-select: text; }
    </style>
  </head>`)
  .replace('</body>', '<script src="/register-sw.js" defer></script>\n</body>');
fs.writeFileSync(htmlPath, html);

// Enregistrement du service worker (fichier à part : la politique de sécurité interdit les scripts en ligne).
// Une nouvelle version s'applique quand l'appli passe en arrière-plan, jamais au milieu d'une phrase.
fs.writeFileSync(path.join(dist, 'register-sw.js'), `if ('serviceWorker' in navigator) {
  var had = !!navigator.serviceWorker.controller, pending = false;
  addEventListener('load', function () { navigator.serviceWorker.register('/sw.js'); });
  navigator.serviceWorker.addEventListener('controllerchange', function () { pending = had; if (pending && document.hidden) location.reload(); });
  document.addEventListener('visibilitychange', function () { if (pending && document.hidden) location.reload(); });
}
`);

// 3. Hébergeur (Netlify, Cloudflare) : toutes les adresses renvoient vers l'appli, et en-têtes de sécurité
fs.writeFileSync(path.join(dist, '_redirects'), '/*    /index.html   200\n');
const CSP = [
  "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:",
  "font-src 'self' data:", "media-src 'self' data: blob:", "connect-src 'self'", "worker-src 'self'", "manifest-src 'self'",
  "frame-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'",
].join('; ');
fs.writeFileSync(path.join(dist, '_headers'), `/*
  Content-Security-Policy: ${CSP}
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()
  Cross-Origin-Opener-Policy: same-origin
  Strict-Transport-Security: max-age=31536000
/
  Cache-Control: no-cache
/index.html
  Cache-Control: no-cache
/sw.js
  Cache-Control: no-cache
/register-sw.js
  Cache-Control: no-cache
/_expo/static/*
  Cache-Control: public, max-age=31536000, immutable
/assets/*
  Cache-Control: public, max-age=31536000, immutable
`);

// 4. Service worker : garde tous les fichiers sur le téléphone pour marcher sans réseau
const files = [];
const walk = (dir) => {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (!['_redirects', '_headers', 'metadata.json', 'sw.js'].includes(f)) files.push('/' + path.relative(dist, p).split(path.sep).join('/'));
  }
};
walk(dist);
const hash = crypto.createHash('sha1');
for (const f of files.sort()) hash.update(f).update(fs.readFileSync(path.join(dist, f)));
const version = hash.digest('hex').slice(0, 12);
fs.writeFileSync(path.join(dist, 'sw.js'), `// Généré par scripts/build-web.js
const CACHE = 'ruban-${version}';
const FILES = ${JSON.stringify(['/', ...files.map(encodeURI)])};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    // l'appli d'abord depuis le téléphone ; le réseau sert à se mettre à jour
    e.respondWith(caches.match('/').then((r) => r || fetch(req)));
    return;
  }
  e.respondWith(caches.match(req).then((r) => r || fetch(req)));
});
`);
console.log(`\nVersion web prête dans dist/ (${files.length} fichiers, version ${version}).`);
