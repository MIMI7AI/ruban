// Génère l'icône originale de Ruban (PNG) à partir d'un dessin SVG, avec Playwright.
// Lancer : node scripts/generate-icons.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const font = fs.readFileSync(require.resolve('@expo-google-fonts/special-elite/400Regular/SpecialElite_400Regular.ttf', { paths: [root] })).toString('base64');

const svg = (size, rounded) => `
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024">
  <defs>
    <radialGradient id="lamp" cx="512" cy="660" r="560" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#FFC46A" stop-opacity="0.55"/>
      <stop offset="0.5" stop-color="#FFC46A" stop-opacity="0.08"/>
      <stop offset="1" stop-color="#FFC46A" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="tube" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#4A4540"/><stop offset="0.35" stop-color="#24221F"/><stop offset="1" stop-color="#0B0A09"/>
    </linearGradient>
    <linearGradient id="pill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#55504A"/><stop offset="1" stop-color="#232120"/>
    </linearGradient>
    <linearGradient id="sheet" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#E2C894"/><stop offset="1" stop-color="#F3DDB0"/>
    </linearGradient>
  </defs>
  <rect width="1024" height="1024" rx="${rounded ? 220 : 0}" fill="#1C1915"/>
  <rect width="1024" height="1024" rx="${rounded ? 220 : 0}" fill="url(#lamp)"/>
  <path d="M232 120 H792 V662 H232 Z" fill="url(#sheet)"/>
  <text x="512" y="560" text-anchor="middle" font-family="Encre" font-size="360" fill="#221E1A">R</text>
  <rect x="300" y="586" width="424" height="18" rx="4" fill="#221E1A" opacity="0.12"/>
  <rect x="0" y="650" width="1024" height="78" fill="url(#tube)"/>
  <rect x="0" y="657" width="1024" height="6" fill="#8A8277" opacity="0.5"/>
  <rect x="352" y="626" width="320" height="128" rx="64" fill="url(#pill)"/>
  <circle cx="420" cy="690" r="17" fill="#6EE06A"/>
  <circle cx="470" cy="690" r="17" fill="#F08A2C"/>
  <circle cx="520" cy="690" r="17" fill="#2A1F1D"/>
  <rect x="490" y="596" width="64" height="16" rx="3" fill="#1B1917"/>
  <rect x="514" y="606" width="16" height="22" fill="#1B1917"/>
</svg>`;

(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage();
  const shot = async (file, size, rounded) => {
    await pg.setViewportSize({ width: size, height: size });
    await pg.setContent(`<html><head><style>@font-face{font-family:Encre;src:url(data:font/ttf;base64,${font})}
      html,body{margin:0;background:transparent}</style></head><body>${svg(size, rounded)}</body></html>`);
    await pg.evaluate(() => document.fonts.ready);
    await pg.screenshot({ path: path.join(root, file), omitBackground: true });
  };
  await shot('assets/icon.png', 1024, false);           // icône iOS (Apple arrondit elle-même)
  await shot('assets/splash-icon.png', 512, true);
  await shot('assets/favicon.png', 64, true);
  await shot('public/apple-touch-icon.png', 180, false);
  await shot('public/icon-192.png', 192, true);
  await shot('public/icon-512.png', 512, true);
  await b.close();
  console.log('Icônes générées.');
})();
