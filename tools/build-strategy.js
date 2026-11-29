// Berechnet die optimale Strategie und schreibt strategy.bin.
// Aufruf: node tools/build-strategy.js   (dauert etwa eine Minute)
const fs = require('fs'), path = require('path');
const S = require('../solver.js');
const t0 = Date.now();
const T = S.build(m => process.stdout.write(`\rMaske ${m} …   `));
const out = new Uint16Array(T.length);
for (let i = 0; i < T.length; i++) out[i] = Math.round(T[i] * S.SCALE);
fs.writeFileSync(path.join(__dirname, '..', 'strategy.bin'), Buffer.from(out.buffer));
console.log(`\nErwartungswert bei optimalem Spiel: ${T[0].toFixed(3)} Punkte (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
