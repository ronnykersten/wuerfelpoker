# Würfelpoker

Ein Würfelspiel im Stil des klassischen Fünf-Würfel-Spiels, gebaut als Webanwendung fürs iPhone.

- 3D-Würfel mit CSS-Animationen
- Würfel antippen zum Festhalten, drei Würfe pro Runde
- Punkteblock mit 13 Feldern und Bonus ab 63 Punkten oben
- Haptik auf dem iPhone über den `<input type="checkbox" switch>`-Trick (iOS 18+), auf Android über `navigator.vibrate()`
- Sound über die Web Audio API
- Bestwert und laufendes Spiel im `localStorage`
- PWA: zum Home-Bildschirm hinzufügen, Vollbild, offline spielbar
- Schütteln zum Würfeln (auf dem iPhone nach einmaliger Erlaubnis)
- Strikte Content Security Policy, kein Inline-Skript, keine externen Skripte

### Extras-Modus

Über den Knopf „Extras“ umschaltbar. Der klassische Modus bleibt, wie er ist; beide
Modi haben ihr eigenes laufendes Spiel.

- **Mehrspieler** an einem Gerät: bis zu 6 Spieler, reihum
- **Zugbewertung**: nach jedem Zug „✓ Bester Zug“ oder wie viele Punkte er gegenüber
  dem besten Zug kostet. Am Ende pro Spieler der Anteil bester Züge und die liegen
  gelassenen Punkte, in der Historie mit den größten Fehlern. Im Notizblock werden
  Einträge bewertet, die aus dem Tipp-Rechner kommen.
- **Tipp**: zeigt den mathematisch besten nächsten Zug (welche Würfel behalten,
  welches Feld eintragen) und den erwarteten Endstand. Antippen übernimmt die Auswahl.
- **Notizblock**: Punkte eines Spiels mit echten Würfeln eintragen, die App rechnet
  zusammen. Mit Tipp-Rechner für die echten Würfel: Augenzahlen antippen, „Nächster
  Wurf“ behält die empfohlenen Würfel, sodass nur die neu gewürfelten einzugeben sind.
  „Ins Feld eintragen“ übernimmt den empfohlenen Wert in den Block; beim Antippen eines
  Felds ist der Wert aus den eingegebenen Würfeln markiert. Jeder Eintrag lässt sich
  kurz danach rückgängig machen. Der Tipp-Rechner öffnet sich auch als Fenster über
  dem Block; die Spalte des Spielers, der dran ist, ist hervorgehoben.
- **Historie**: alle beendeten Spiele aus allen Modi, mit Einzelwertung und Notiz
  (z. B. Ort oder Besonderheiten); die Notiz lässt sich am Spielende, im Notizblock
  oder nachträglich in der Historie eintragen
- **Bestenliste** aller Zeiten mit Statistik
- **Teilen und abgleichen**: Top 20 als Text teilen; Spiele als Datei exportieren und
  auf anderen Geräten importieren. In der Historie lassen sich Spiele suchen (Name,
  Notiz, Datum) und auswählen, z. B. alle Spiele eines Urlaubs, um nur diese zu teilen,
  zu exportieren oder zu löschen. Beim Import werden doppelte Spiele erkannt, alle
  Einträge geprüft und die Punkte neu berechnet. Es gibt keinen Server, die Daten
  bleiben auf den Geräten.

### Wie der Tipp rechnet

Der Tipp maximiert den Erwartungswert der eigenen Endpunktzahl. Dafür ist für jeden
der 2¹³ × 64 möglichen Spielstände (belegte Felder × Summe oben) per Rückwärtsrechnung
vorberechnet, wie viele Punkte bei optimalem Spiel noch zu erwarten sind
(`strategy.bin`, 1 MB). Im Browser wird daraus für den aktuellen Wurf jede
Behalte-Variante und jedes Feld exakt bewertet.

Bei optimalem Spiel liegt der Erwartungswert bei 245,87 Punkten. Das deckt sich mit dem
bekannten Wert aus der Literatur für diese Regeln (ohne Extra-Bonus für weitere
Würfelpoker). Im Mehrspieler-Spiel optimiert der Tipp die eigenen Punkte, nicht die
Gewinnchance gegen die anderen.

Neu berechnen (nur nötig, wenn sich die Wertung in `solver.js` ändert):

```sh
node tools/build-strategy.js
```

Danach in `sw.js` die Cache-Version hochzählen.

### Datensicherung

Alle Daten liegen im Browser-Speicher des Geräts. Die App bittet den Browser, sie
dauerhaft zu behalten, und erinnert ab 5 ungesicherten Spielen daran, die Historie
zu exportieren. Nur ein Export aller Spiele zählt als Sicherung.

## Tests

```sh
npm ci                      # einmalig, installiert Playwright
npx playwright install chromium
npm test
```

- `tests/solver.test.js`: Wertung, Tipp in bekannten Situationen und ob `strategy.bin`
  zu `solver.js` passt (rechnet die Tabelle neu, ca. 15 s)
- `tests/ui.test.js`: Oberfläche im Browser bei Handy-Größe, u. a. klassischer Modus,
  komplettes Mehrspieler-Spiel nach Tipps, Notizblock, Historie mit Export und Import

Die Pipeline führt die Tests bei jedem Push und Pull Request aus und veröffentlicht nur,
wenn sie bestehen.

## Lokal starten

Einfach `index.html` im Browser öffnen, oder:

```sh
python3 -m http.server 8000
```

## Deployment

Jeder Push auf `main` veröffentlicht die Seite nach bestandenen Tests über GitHub Actions auf GitHub Pages
(`.github/workflows/pages.yml`). Einmalig nötig: unter *Settings → Pages* als Quelle
„GitHub Actions“ wählen.

## Dateien

- `index.html`: Aufbau und Styles
- `app.js`: Spiellogik, Animationen, Haptik, Sound, Extras-Modus
- `solver.js`: Wertung und optimale Strategie (Browser und Node)
- `strategy.bin`: vorberechnete Strategietabelle
- `tools/build-strategy.js`: erzeugt `strategy.bin`
- `sw.js`: Service Worker für den Offline-Modus
- `manifest.webmanifest`, `icons/`: App-Name und Icons
