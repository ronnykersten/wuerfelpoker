# Anleitung: Umzug auf Cloudflare Pages mit Staging

Stand: geplant, noch nicht umgesetzt (siehe [ROADMAP.md](../ROADMAP.md)).

## Warum

- GitHub Pages funktioniert im kostenlosen Plan nur für öffentliche Repos.
- Pro Repo gibt es nur eine Pages-Seite, ein Staging ist dort also umständlich.
- Cloudflare Pages ist kostenlos, funktioniert mit privaten Repos und stellt
  jeden Branch außer dem Produktions-Branch automatisch unter einer eigenen URL bereit.

## Zielbild

| Branch    | Umgebung   | URL (Beispiel)                         |
|-----------|------------|----------------------------------------|
| `main`    | Produktion | `https://wuerfelpoker.pages.dev`         |
| `staging` | Staging    | `https://staging.wuerfelpoker.pages.dev` |
| PR-Branch | Vorschau   | eigene URL pro Branch bzw. Deployment  |

Ablauf: Änderung auf `staging` pushen → auf dem iPhone testen → `staging` in `main` mergen → live.

## Schritte

### 1. Cloudflare-Projekt anlegen

1. Bei Cloudflare anmelden (kostenloses Konto reicht).
2. *Workers & Pages → Create → Pages → Connect to Git* wählen.
   Bietet die Oberfläche für neue Projekte stattdessen Workers an, funktioniert
   das Prinzip dort genauso: Git-Anbindung, Produktions-Branch, Vorschau-Branches.
3. GitHub verbinden und für die Cloudflare-App den Zugriff auf `wuerfelpoker` erlauben.
4. Build-Einstellungen:
   - Framework preset: *None*
   - Build command: leer lassen
   - Build output directory: `/`
   - Production branch: `main`
5. *Save and Deploy*. Danach die Produktions-URL im Browser prüfen.

> Hinweis: Mit Ausgabeverzeichnis `/` werden alle Dateien im Repo
> veröffentlicht, also auch `README.md`, `ROADMAP.md` und `docs/`. Wenn das stört,
> die Seite später in einen Unterordner (z. B. `public/`) verschieben und diesen als
> Ausgabeverzeichnis eintragen.

### 2. Staging-Branch anlegen

```sh
git checkout main && git pull
git checkout -b staging
git push -u origin staging
```

Cloudflare baut den Branch automatisch. Die URL steht im Projekt unter *Deployments*.

### 3. Optional: Staging nicht öffentlich machen

Das Staging ist sonst für jeden erreichbar, der die URL kennt.
Schützen lässt es sich mit Cloudflare Access (Zero Trust, für wenige Nutzer kostenlos).
Im Pages-Projekt unter *Settings* den Zugriffsschutz für Vorschau-Deployments
aktivieren und die eigene E-Mail-Adresse erlauben.

### 4. Testen

- Produktion und Staging im Browser öffnen, ein paar Runden spielen.
- Auf dem iPhone: Haptik, Sound, Schütteln, „Zum Home-Bildschirm“.
- Offline-Modus: Seite einmal laden, Flugmodus an, neu laden.
- Content Security Policy: in der Browser-Konsole dürfen keine CSP-Fehler stehen.

### 5. GitHub Pages abschalten

1. `.github/workflows/pages.yml` löschen und committen.
2. Auf GitHub unter *Settings → Pages* die Seite deaktivieren.
3. Abschnitt „Deployment“ im README auf Cloudflare umschreiben.

### 6. Repo auf privat stellen

Auf GitHub unter *Settings → General → Danger Zone → Change repository visibility*.
Cloudflare baut danach weiter, solange die Cloudflare-App Zugriff auf das Repo hat.

## Bekannte Auswirkungen

- **Neue Adresse:** Wer die App auf dem Home-Bildschirm hat, nutzt weiter die
  alte github.io-Version (bis Pages abgeschaltet ist), danach muss die App neu
  hinzugefügt werden.
- **Spielstände:** Bestwert und laufendes Spiel liegen im `localStorage` und
  gehören zur Domain. Auf der neuen Adresse starten sie bei null.
- **Service Worker:** Produktion und Staging laufen auf verschiedenen Domains und
  haben getrennte Caches, es gibt also keine Konflikte. Nach Änderungen an
  gecachten Dateien weiterhin `CACHE` in `sw.js` hochzählen.
- **Seite bleibt öffentlich:** „Privat“ betrifft nur den Quellcode. Die
  Produktionsseite ist weiterhin für alle erreichbar.
