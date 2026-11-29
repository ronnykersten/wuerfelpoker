// Oberflächentest im Browser (Playwright, Handy-Größe).
// Liefert die Dateien direkt aus dem Repo aus, ein Webserver ist nicht nötig.
const assert = require('assert');
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.bin': 'application/octet-stream', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const FULL = { 1: 3, 2: 6, 3: 9, 4: 12, 5: 15, 6: 18, p3: 20, p4: 0, fh: 25, ks: 30, gs: 40, p5: 0, ch: 20 };

let browser;
async function page(seed, arg) {
  const ctx = await browser.newContext({ acceptDownloads: true, viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  p.errors = [];
  p.on('pageerror', e => p.errors.push(e.message));
  p.on('dialog', d => d.accept());
  await p.route('http://app.test/**', r => {
    let f = new URL(r.request().url()).pathname; if (f === '/') f = '/index.html';
    const fp = path.join(ROOT, f);
    if (!fp.startsWith(ROOT) || !fs.existsSync(fp)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, contentType: TYPES[path.extname(fp)] || 'application/octet-stream', body: fs.readFileSync(fp) });
  });
  await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await p.goto('http://app.test/');
  if (seed) { await p.evaluate(seed, arg); await p.reload(); }
  await p.waitForTimeout(300);
  return p;
}
const ls = (p, k) => p.evaluate(k => JSON.parse(localStorage.getItem(k)), k);
const noErrors = p => assert.deepStrictEqual(p.errors, [], 'JavaScript-Fehler: ' + p.errors.join(' | '));
const noScroll = async p => assert.strictEqual(await p.evaluate(() => document.documentElement.scrollWidth), 390, 'seitliches Scrollen');
async function step(name, fn) { const t = Date.now(); await fn(); console.log(`✓ ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)`); }

(async () => {
  browser = await chromium.launch();
  try {
    await step('Klassischer Modus', async () => {
      const p = await page();
      assert.ok(await p.isHidden('#tabs'));
      assert.strictEqual(await p.$('#hap'), null, 'kein Vibrations-Knopf');
      await p.click('#roll'); await p.click('.die[data-i="0"]'); await p.click('#roll');
      const g = await ls(p, 'wp-game');
      assert.strictEqual(g.left, 1); assert.strictEqual(g.held[0], 1);
      await p.click('#r-ch');
      assert.ok('ch' in (await ls(p, 'wp-game')).players[0].sc);
      assert.ok(await p.isHidden('#review'), 'keine Bewertung im klassischen Modus');
      await noScroll(p); noErrors(p);
    });

    await step('Extras: Mehrspieler mit Tipp und Zugbewertung', async () => {
      const p = await page();
      await p.click('#mode'); await p.click('#newgame');
      await p.fill('#names input', 'Anna'); await p.click('#addp'); await p.fill('#names .nm:nth-child(2) input', 'Ben');
      await p.click('#go'); await p.click('#tip');
      await p.waitForFunction(() => !document.querySelector('#advice').textContent.includes('berechnet'));
      // Absichtlich schlechter Zug: drei Sechsen, aber Einser eintragen
      await p.evaluate(() => { const g = JSON.parse(localStorage.getItem('wp-game-plus')); g.dice = [6, 6, 6, 1, 2]; g.left = 2; localStorage.setItem('wp-game-plus', JSON.stringify(g)); });
      await p.reload(); await p.waitForFunction(() => !document.querySelector('#advice').textContent.includes('berechnet'));
      await p.click('#r-1');
      const rv = await p.textContent('#review');
      assert.ok(rv.includes('−') && rv.includes('besser'), 'Bewertung zeigt Verlust: ' + rv);
      // Zurück stellt auch die Bewertung zurück
      await p.click('#undo');
      assert.ok(await p.isHidden('#review'));
      assert.ok(!(await ls(p, 'wp-game-plus')).players[0].ev);
      // komplettes Spiel nach Tipps
      for (let i = 0; i < 26; i++) {
        for (;;) {
          const g = await ls(p, 'wp-game-plus');
          if (g.left === 0 || (g.left < 3 && await p.$('.row.adv'))) break;
          await p.click('#advice'); await p.click('#roll');
        }
        const adv = await p.$('.row.adv'); if (adv) await adv.click(); else await p.click('.row.open');
      }
      await p.waitForSelector('#over.show');
      const g = await ls(p, 'wp-game-plus');
      g.players.forEach(pl => { assert.strictEqual(pl.ev.opt, pl.ev.n, 'nach Tipp gespielt = nur beste Züge'); assert.strictEqual(pl.ev.lost, 0); });
      assert.ok((await p.textContent('#rank')).includes('100 % beste Züge'));
      const h = await ls(p, 'wp-hist');
      assert.strictEqual(h.length, 1); assert.ok(h[0].p[0].ev.n > 0, 'Bewertung in der Historie');
      noErrors(p);
    });

    await step('Notizblock: Tipp-Rechner, Eintragen, Rückgängig, aktiver Spieler', async () => {
      const p = await page(() => {
        localStorage.setItem('wp-prefs', JSON.stringify({ plus: true, tab: 'pad' }));
        localStorage.setItem('wp-pad', JSON.stringify({ id: 'pd', players: [{ name: 'Anna', sc: {} }, { name: 'Ben', sc: {} }] }));
      });
      assert.ok(await p.$('#padbody thead th.on'), 'aktive Spalte markiert');
      await p.click('#tpopen'); assert.ok(await p.isVisible('#tpsheet'));
      await p.click('#tproll [data-r="3"]');
      for (const v of [2, 2, 3, 3, 3]) await p.click(`#tpfaces [data-v="${v}"]`);
      await p.waitForFunction(() => document.querySelector('#tpnext').textContent === 'Ins Feld eintragen');
      await p.click('#tpnext');
      assert.strictEqual((await ls(p, 'wp-pad')).players[0].sc.fh, 25);
      assert.ok(await p.isVisible('#snack'));
      assert.strictEqual(await p.$eval('#tpplayer [aria-pressed=true]', e => e.textContent), 'Ben');
      await p.click('#snackundo');
      assert.ok(!('fh' in (await ls(p, 'wp-pad')).players[0].sc), 'Rückgängig entfernt den Eintrag');
      assert.strictEqual(await p.$eval('#tpplayer [aria-pressed=true]', e => e.textContent), 'Anna');
      // Anderes Feld per Auswahl, Wert aus den Würfeln, wird bewertet
      await p.click('#tpclose');
      await p.click('#padbody button[data-p="0"][data-k="3"]');
      assert.strictEqual(await p.textContent('#vals button.fromdice'), '9');
      await p.click('#vals button.fromdice');
      const pad = await ls(p, 'wp-pad');
      assert.strictEqual(pad.players[0].sc['3'], 9);
      assert.ok(pad.players[0].ev.lost > 0, 'schlechterer Zug bewertet');
      assert.ok((await p.textContent('#tpout')).includes('Anna: −'));
      assert.ok(await p.$('#padbody thead th.on button[data-pp="1"]'), 'Ben ist jetzt dran');
      await p.click('#padbody [data-pp="0"]');
      assert.ok(await p.$('#padbody thead th.on button[data-pp="0"]'));
      await noScroll(p); noErrors(p);
    });

    await step('Historie: Sicherungs-Erinnerung, Auswahl, Export und Import', async () => {
      const p = await page(f => {
        const games = [];
        for (let i = 0; i < 6; i++) games.push({ id: 'g' + i, t: Date.parse('2026-08-0' + (i + 1)), src: 'pad', p: [{ n: 'Anna', sc: f, tot: 233, ev: { n: 30, opt: 27, lost: 8.5, worst: [{ l: 4.2, m: 'Dreier eingetragen (9)', b: 'Full House eintragen (25)' }] } }], note: i < 3 ? 'Urlaub Ostsee' : '' });
        localStorage.setItem('wp-prefs', JSON.stringify({ plus: true, tab: 'hist' }));
        localStorage.setItem('wp-hist', JSON.stringify(games));
      }, FULL);
      assert.ok(await p.isVisible('#v-hist .backup'), 'Erinnerung bei 6 ungesicherten Spielen');
      assert.ok(await p.$('#tabs [data-tab=hist].dot'));
      await p.click('#v-hist .backup [data-a=later]');
      assert.ok(await p.isHidden('#v-hist .backup'));
      // Bewertung in der Detailansicht
      await p.click('#hist .h'); assert.ok((await p.textContent('#hist .evbox')).includes('90 % beste Züge'));
      // Suche und Auswahl
      await p.fill('#histq', 'ostsee'); await p.click('#histsel'); await p.click('#selall');
      assert.strictEqual(await p.textContent('#selcount'), '3 ausgewählt');
      const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#selexport')]);
      const fp = path.join(require('os').tmpdir(), 'wp-test-export.json'); await dl.saveAs(fp);
      const ex = JSON.parse(fs.readFileSync(fp, 'utf8'));
      assert.strictEqual(ex.games.length, 3);
      assert.strictEqual((await ls(p, 'wp-backup')).t, 0, 'Teilexport zählt nicht als Sicherung');
      // Alles sichern über Bestenliste
      await p.click('#seldone'); await p.click('[data-tab=top]');
      const [dl2] = await Promise.all([p.waitForEvent('download'), p.click('#topexport')]);
      await dl2.saveAs(fp + '2');
      assert.ok((await ls(p, 'wp-backup')).t > 0, 'Komplettexport = Sicherung');
      assert.ok(await p.isHidden('#v-top .backup'));
      // Import auf einem anderen Gerät, inkl. manipulierter Bewertung
      const q = await page();
      const bad = JSON.parse(fs.readFileSync(fp, 'utf8'));
      bad.games[0].p[0].ev = { n: 5, opt: 9, lost: 1, worst: [] };   // ungültig: opt > n
      bad.games[1].p[0].ev.worst[0].m = '<img src=x onerror=alert(1)>';
      fs.writeFileSync(fp, JSON.stringify(bad));
      await q.evaluate(() => localStorage.setItem('wp-prefs', JSON.stringify({ plus: true, tab: 'hist' }))); await q.reload();
      await q.setInputFiles('#importfile', fp); await q.waitForTimeout(200);
      const h = await ls(q, 'wp-hist');
      assert.strictEqual(h.length, 3);
      assert.ok(!h.find(g => g.id === bad.games[0].id).p[0].ev, 'ungültige Bewertung verworfen');
      await q.click(`#hist .h[data-id="${bad.games[1].id}"]`);
      assert.strictEqual(await q.$$eval('#hist img', e => e.length), 0, 'kein eingeschleustes HTML');
      await noScroll(p); noErrors(p); noErrors(q);
    });
  } finally { await browser.close(); }
  console.log('Alle Oberflächentests bestanden');
})().catch(e => { console.error('✗', e.message); process.exit(1); });
