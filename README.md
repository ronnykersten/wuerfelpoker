# Würfelpoker

Ein Würfelspiel im Stil des klassischen Fünf-Würfel-Spiels, gebaut als Webanwendung fürs iPhone.

- 3D-Würfel mit CSS-Animationen
- Würfel antippen zum Festhalten, drei Würfe pro Runde
- Punkteblock mit 13 Feldern und Bonus ab 63 Punkten oben
- Haptik auf dem iPhone über den `<input type="checkbox" switch>`-Trick (iOS 18+), auf Android über `navigator.vibrate()`
- Sound über die Web Audio API
- Bestwert und laufendes Spiel im `localStorage`

## Lokal starten

Einfach `index.html` im Browser öffnen, oder:

```sh
python3 -m http.server 8000
```

## Geplant

- PWA: Manifest, App-Icon, Offline-Modus über Service Worker
- Schütteln zum Würfeln (`DeviceMotionEvent`)
- Deployment über GitHub Pages
