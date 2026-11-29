// Prüft Wertung und Strategietabelle.
// Rechnet strategy.bin komplett neu und vergleicht: so fällt auf, wenn solver.js
// geändert, aber die Tabelle nicht neu erzeugt wurde.
const assert = require('assert');
const fs = require('fs'), path = require('path');
const S = require('../solver.js');

// Wertung
const sc = (k, d) => S.score(k, d);
assert.strictEqual(sc('3', [3, 3, 1, 3, 6]), 9);
assert.strictEqual(sc('p3', [2, 2, 2, 5, 6]), 17);
assert.strictEqual(sc('p3', [2, 2, 1, 5, 6]), 0);
assert.strictEqual(sc('p4', [4, 4, 4, 4, 1]), 17);
assert.strictEqual(sc('fh', [2, 2, 3, 3, 3]), 25);
assert.strictEqual(sc('fh', [3, 3, 3, 3, 3]), 0, 'Fünfling zählt nicht als Full House');
assert.strictEqual(sc('ks', [1, 2, 3, 4, 6]), 30);
assert.strictEqual(sc('ks', [1, 2, 3, 5, 6]), 0);
assert.strictEqual(sc('gs', [2, 3, 4, 5, 6]), 40);
assert.strictEqual(sc('p5', [6, 6, 6, 6, 6]), 50);
assert.strictEqual(sc('ch', [1, 2, 3, 4, 6]), 16);
console.log('✓ Wertung');

// Tabelle neu rechnen und mit der Datei vergleichen
const t0 = Date.now();
const T = S.build();
const buf = fs.readFileSync(path.join(__dirname, '..', 'strategy.bin'));
const file = new Uint16Array(buf.buffer, buf.byteOffset, buf.length / 2);
assert.strictEqual(file.length, T.length, 'Tabellengröße');
let diff = 0;
for (let i = 0; i < T.length; i++) if (file[i] !== Math.round(T[i] * S.SCALE)) diff++;
assert.strictEqual(diff, 0, `strategy.bin passt nicht zu solver.js (${diff} Abweichungen) – node tools/build-strategy.js ausführen`);
assert.ok(Math.abs(T[0] - 245.87) < 0.01, `Erwartungswert ${T[0]} statt 245,87`);
console.log(`✓ Strategietabelle stimmt, Erwartungswert ${T[0].toFixed(3)} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);

// Tipp: bekannte Situationen
const E = i => file[i] / S.SCALE;
const best = (d, left) => S.advise({}, d, left, E).keeps[0].keep.join('');
assert.strictEqual(best([6, 6, 6, 1, 2], 2), '666');
assert.strictEqual(best([2, 2, 3, 3, 3], 2), '333', 'Full House im 1. Wurf: Drilling behalten ist besser');
assert.strictEqual(S.advise({}, [1, 2, 3, 4, 5], 0, E).picks[0].k, 'gs');
console.log('✓ Tipp');
