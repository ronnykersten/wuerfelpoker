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

## Lokal starten

Einfach `index.html` im Browser öffnen, oder:

```sh
python3 -m http.server 8000
```

## Deployment

Jeder Push auf `main` veröffentlicht die Seite über GitHub Actions auf GitHub Pages
(`.github/workflows/pages.yml`). Einmalig nötig: unter *Settings → Pages* als Quelle
„GitHub Actions“ wählen.

## Dateien

- `index.html`: Aufbau und Styles
- `app.js`: Spiellogik, Animationen, Haptik, Sound
- `sw.js`: Service Worker für den Offline-Modus
- `manifest.webmanifest`, `icons/`: App-Name und Icons
