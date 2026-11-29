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
- [x] Bestenliste teilen (Text) und zwischen Geräten abgleichen (Export/Import)
- [x] Historie: Suche und Auswahl, ausgewählte Spiele teilen, exportieren, löschen
- [x] Tipp-Rechner: schnelle Würfeleingabe, „Nächster Wurf“ behält die empfohlenen Würfel
- [x] Tipp-Rechner: empfohlenen Wert direkt in den Notizblock eintragen
- [x] Datensicherung: Browser-Speicher dauerhaft anfordern, Erinnerung an den Export
- [x] Zugbewertung: Verlust je Zug, Anteil bester Züge, größte Fehler in der Historie
- [x] Notizblock: Rückgängig, Tipp-Rechner als Fenster, aktiver Spieler hervorgehoben
- [x] Automatische Tests vor jedem Deployment

## Ideen

- Statistik pro Spieler (Durchschnitt, Siege, Bonus- und Würfelpoker-Quote, Verlauf,
  Bilanz zwischen zwei Spielern) mit Namensvorschlägen aus der Historie
- Regelvarianten (z. B. +100 für weitere Würfelpoker, Fünfling als Full House), je mit
  eigener Strategietabelle

## Später

### Online-Bestenliste

Gemeinsame Live-Bestenliste für eine Gruppe, statt Abgleich per Datei.
Braucht einen Server (z. B. Cloudflare Workers + D1), passt daher zum Cloudflare-Umzug.
Offene Fragen: Zugang (Gruppencode?), Namen online, Schutz gegen gefälschte Ergebnisse,
CSP für den Server öffnen.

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
