# Roadmap

## Erledigt

### Extras-Modus

Umschaltbar über „Extras“ oben rechts. Der klassische Modus bleibt unverändert.

- [x] Mehrspieler an einem Gerät (bis zu 6 Spieler, reihum)
- [x] Tipp: mathematisch bester nächster Zug (optimale Strategie, vorberechnet)
- [x] Notizblock für echt gespielte Spiele, mit Tipp-Rechner für die echten Würfel
- [x] Historie aller beendeten Spiele (alle Modi)
- [x] Bestenliste aller Zeiten
- [x] Notiz zu jedem fertigen Spiel (Ort, Besonderheiten)

## Später

### Deployment auf Cloudflare Pages mit Staging

Ziel: eine Staging-Umgebung zum Testen vor dem Livegang. Danach soll das Repo
wieder privat werden.

- [ ] Cloudflare-Pages-Projekt anlegen und mit dem Repo verbinden (`main` = Produktion)
- [ ] Branch `staging` anlegen; Cloudflare stellt ihn unter einer eigenen Vorschau-URL bereit
- [ ] Optional: Staging mit Cloudflare Access schützen
- [ ] Prüfen, dass Produktion und Staging laufen (auch offline und als PWA auf dem iPhone)
- [ ] GitHub-Pages-Workflow `.github/workflows/pages.yml` entfernen und Pages deaktivieren
- [ ] README (Abschnitt „Deployment“) anpassen
- [ ] Repo auf privat stellen

Anleitung: [docs/deployment-cloudflare.md](docs/deployment-cloudflare.md)
