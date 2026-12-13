// Vérification de bout en bout de la version web (dist/), comme sur un téléphone lent :
// iPhone Air émulé en appli plein écran (420 × 912 points, ×3), processeur ralenti ×4, en-têtes de sécurité réels (_headers), hors ligne, import piégé, code d'accès.
// Lancer : npm run build:web && node scripts/e2e.js [dossier-captures]   (nécessite Playwright)
const { chromium, devices } = require('playwright');
const fs = require('fs');
const http = require('http');
const path = require('path');

const dist = path.join(__dirname, '..', 'dist');
const out = process.argv[2] || path.join(require('os').tmpdir(), 'ruban-e2e');
fs.mkdirSync(out, { recursive: true });

// en-têtes de dist/_headers (format Netlify / Cloudflare), appliqués comme chez l'hébergeur
const rules = [];
for (const line of fs.readFileSync(path.join(dist, '_headers'), 'utf8').split('\n')) {
  if (!line.trim()) continue;
  if (!line.startsWith(' ')) rules.push({ re: new RegExp('^' + line.trim().replace(/\*/g, '.*') + '$'), h: {} });
  else { const i = line.indexOf(':'); rules.at(-1).h[line.slice(0, i).trim()] = line.slice(i + 1).trim(); }
}
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.png': 'image/png', '.ttf': 'font/ttf', '.wav': 'audio/wav', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  let p = path.join(dist, url);
  if (!p.startsWith(dist) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) p = path.join(dist, 'index.html');
  const headers = { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' };
  for (const r of rules) if (r.re.test(url)) Object.assign(headers, r.h);
  res.writeHead(200, headers);
  fs.createReadStream(p).pipe(res);
}).listen(0);

const results = { errors: [], checks: {} };
const check = (name, ok, detail) => { results.checks[name] = ok ? 'ok' : `ÉCHEC ${detail ?? ''}`; };

(async () => {
  const base = `http://localhost:${server.address().port}`;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['iPhone Air'], viewport: { width: 420, height: 912 }, acceptDownloads: true });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => results.errors.push(e.message));
  pg.on('console', (m) => m.type() === 'error' && results.errors.push(m.text()));
  await pg.addInitScript(() => document.addEventListener('securitypolicyviolation', (e) => console.error('CSP: ' + e.violatedDirective + ' ' + e.blockedURI)));
  const cdp = await ctx.newCDPSession(pg);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

  await pg.goto(base);
  await pg.getByLabel('Nouvelle lettre').waitFor({ timeout: 20000 });
  check('service worker', await pg.evaluate(async () => !!(await navigator.serviceWorker.ready)));
  await pg.screenshot({ path: `${out}/1-boite.png` });

  // écriture d'une longue lettre, mesure frappe → écran
  await pg.getByLabel('Nouvelle lettre').click();
  await pg.waitForTimeout(1500);
  await pg.mouse.click(210, 330);
  await pg.getByLabel(/caractères$/).click({ delay: 900 });
  await pg.waitForTimeout(300);
  await pg.getByText('Remplir la page').click();
  await pg.waitForTimeout(2500);
  // pire cas : page pleine (3 000 caractères). Trois séries de 60 frappes (effacer, retaper) ; on garde la médiane
  // des trois moyennes, pour qu'un ralentissement passager de la machine de test ne fausse pas le verdict.
  const runs = [];
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < 30; i++) {
      await pg.keyboard.press('Backspace'); await pg.waitForTimeout(60);
      await pg.keyboard.type('a'); await pg.waitForTimeout(60);
    }
    await pg.waitForTimeout(900);
    const meter = await pg.evaluate(() => document.body.innerText.match(/Frappe → écran ([\d,]+) ms \(max ([\d,]+)\)/));
    runs.push(meter ? [parseFloat(meter[1].replace(',', '.')), parseFloat(meter[2].replace(',', '.'))] : [NaN, NaN]);
  }
  runs.sort((a, b) => a[0] - b[0]);
  const [avg, max] = runs[1];
  results.keystroke = { avgMs: avg, maxMs: max, series: runs.map((r) => r[0]), cpu: '×4' };
  check('frappe sous 16 ms en moyenne (processeur ×4)', avg < 16, `${avg} ms`);
  await pg.screenshot({ path: `${out}/2-lettre-pleine.png` });
  await pg.getByText('Fermer').click();

  // césure : des mots longs doivent être coupés par syllabe, avec un tiret, et se recoller en un vrai mot
  await pg.getByLabel('Retour à la Boîte').click();
  await pg.waitForTimeout(1200);
  await pg.getByLabel('Nouvelle lettre').click();
  await pg.waitForTimeout(1500);
  await pg.mouse.click(210, 330);
  const PHRASE = 'Il pleuvait doucement sur la ville, extraordinairement calme, et la machine écrivait merveilleusement, inlassablement, magnifiquement.';
  await pg.keyboard.type(PHRASE);
  await pg.waitForTimeout(1200);
  const lines = await pg.evaluate(() => [...document.querySelectorAll('div')]
    .filter((d) => d.childElementCount > 3 && [...d.children].every((c) => c.textContent.length <= 1))
    .map((d) => [...d.children].map((c) => c.textContent || ' ').join('').trimEnd()));
  const words = new Set(PHRASE.split(/[\s,.]+/));
  const cut = lines.findIndex((l, i) => /\p{L}-$/u.test(l) && lines[i + 1] != null
    && words.has(l.split(' ').pop().slice(0, -1) + lines[i + 1].split(/[\s,.]/)[0]));
  check('césure en fin de ligne', cut >= 0, lines.join(' | '));
  await pg.screenshot({ path: `${out}/2b-cesure.png` });

  // ambiance : pluie puis feu, sans erreur
  await pg.getByLabel('Plus d’outils').click();
  await pg.getByLabel('Ambiance').click();
  await pg.getByLabel('Ambiance Pluie').click();
  await pg.waitForTimeout(800);
  await pg.getByLabel('Ambiance Feu').click();
  await pg.waitForTimeout(800);
  await pg.screenshot({ path: `${out}/3-ambiance.png` });
  await pg.getByLabel('Ambiance Silence').click();

  // export Markdown : un fichier .md propre (titre, date, texte sans tiret de césure)
  await pg.getByLabel('Réglages de la lettre').click();
  const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 10000 }).catch(() => null), pg.getByText('Texte Markdown (.md)').click()]);
  let md = '';
  if (dl) md = fs.readFileSync(await dl.path(), 'utf8');
  check('export Markdown', !!dl && /^lettre-\d{3}\.md$/.test(dl.suggestedFilename()) && /^# Lettre \d{3}\n\n\*.+\*\n\n\S/.test(md) && md.includes('extraordinairement') && !/\p{L}-\s/u.test(md.replace(/peut-être/g, '')), JSON.stringify(md.slice(0, 160)));
  await pg.getByLabel('Fermer les réglages').click();
  await pg.waitForTimeout(500);
  await pg.getByLabel('Retour à la Boîte').click();
  await pg.waitForTimeout(1200);

  // import piégé : rien d'inattendu ne doit entrer dans la base
  const evil = { app: 'ruban', version: 1, letters: [
    { id: 'aaaaaaaa-0000-4000-8000-000000000001', number: '1<img src=x onerror=alert(1)>', text: 'piège', paper: '"><script>', photo: 'x" onerror="alert(1)', createdAt: 1, updatedAt: 1 },
    { id: '<script>', text: 'refusée' },
  ] };
  const file = path.join(out, 'piege.json');
  fs.writeFileSync(file, JSON.stringify(evil));
  await pg.getByLabel('Réglages').click();
  await pg.waitForTimeout(800);
  const chooser = pg.waitForEvent('filechooser');
  await pg.getByLabel('Récupérer une copie').click();
  await (await chooser).setFiles(file);
  await pg.waitForTimeout(1200);
  const stored = await pg.evaluate(() => new Promise((res) => {
    const r = indexedDB.open('ruban');
    r.onsuccess = () => { const q = r.result.transaction('letters').objectStore('letters').getAll(); q.onsuccess = () => res(q.result); };
  }));
  const trap = stored.find((l) => l.text === 'piège');
  check('import piégé assaini', !!trap && trap.number === 1 && trap.photo === null && trap.paper === 'creme' && !stored.some((l) => l.text === 'refusée'), JSON.stringify(trap));
  await pg.screenshot({ path: `${out}/4-reglages.png` });

  // hors ligne : l'appli se relance depuis le téléphone
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await ctx.setOffline(true);
  await pg.goto(base);
  await pg.getByLabel('Nouvelle lettre').waitFor({ timeout: 20000 });
  check('hors ligne', (await pg.evaluate(() => document.body.innerText)).includes('Il pleuvait'));

  // code d'accès : choisir, relancer (verrou), mauvais code, bon code, reverrou en quittant l'appli, retrait
  const text = () => pg.evaluate(() => document.body.innerText);
  const typeCode = async (c) => { for (const d of c) { await pg.getByLabel(`Chiffre ${d}`).click(); } await pg.waitForTimeout(700); };
  await pg.getByLabel('Réglages').click();
  await pg.getByLabel('Protéger Ruban par un code').click();
  await typeCode('1234'); await typeCode('1234');
  const activated = (await text()).includes('Code activé');
  await pg.goto(base);
  await pg.getByText('Ruban est verrouillé').waitFor({ timeout: 20000 });
  const hidden = !(await text()).includes('Il pleuvait');
  await pg.screenshot({ path: `${out}/5-verrou.png` });
  await typeCode('0000');
  const refused = (await text()).includes('pas le bon code');
  await typeCode('1234');
  await pg.getByLabel('Nouvelle lettre').waitFor({ timeout: 5000 });
  await pg.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await pg.waitForTimeout(400);
  const relocked = (await text()).includes('Ruban est verrouillé');
  await pg.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await typeCode('1234');
  await pg.getByLabel('Réglages').click();
  await pg.getByLabel('Retirer le code').click();
  await typeCode('1234');
  const removed = (await text()).includes('Code retiré');
  const storedCode = await pg.evaluate(() => new Promise((res) => {
    const r = indexedDB.open('ruban');
    r.onsuccess = () => { const q = r.result.transaction('settings').objectStore('settings').get('code'); q.onsuccess = () => res(q.result); };
  }));
  check('code d’accès', activated && hidden && refused && relocked && removed && storedCode === null,
    JSON.stringify({ activated, hidden, refused, relocked, removed, storedCode }));

  check('aucune erreur ni violation de sécurité', results.errors.length === 0, results.errors.slice(0, 3).join(' || '));
  await browser.close();
  server.close();
  console.log(JSON.stringify(results, null, 1));
  process.exit(Object.values(results.checks).every((v) => v === 'ok') ? 0 : 1);
})().catch((e) => { console.error(e); server.close(); process.exit(1); });
