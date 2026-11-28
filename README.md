# Azakï's Table – Management

Interne Web-App zum Planen und Managen von Azakï's-Table-Events, gehostet mit GitHub Pages:
https://lyakulaber.github.io/azakistable-managementtool/

## Bereiche

- **Dashboard**: nächste Events, offene Aufgaben, nächste Posts, Budget-Überblick
- **Eventplanung**: Event-Karten. Ein Klick öffnet die Bearbeitungsseite mit
  - Überblick (Datum, Teilnehmer, Location aus den Stammdaten, Preis, Budget, Beschreibung)
  - Ideen, Notizen & Moodboard (Bilder hochladen oder per Link)
  - Budgetplanung (geplant/tatsächlich, mit Partnern verknüpft)
  - Aufgaben (inkl. Standard-Checkliste) und Gästeliste
- **Stammdaten**: Locations und Partner/Dienstleister (Catering, Blumen, …)
- **CI & Brand**: Claim, Story, Vision, Mission, USP, Zielgruppe, Tonalität, Farben, Schriften, Logo
- **Social Media**: Instagram-Profil, Redaktionsplan und Feed-Vorschau
- **Daten & Backup**: Export/Import aller Daten als JSON

## Wo liegen die Daten?

Alle Inhalte werden **nur im Browser** gespeichert (IndexedDB), nicht im Repo.
Jedes Gerät hat seinen eigenen Stand – über „Daten & Backup“ lässt sich alles übertragen.

## Lokal starten

```bash
ruby -run -e httpd . -p 8765
```

Dann http://localhost:8765 öffnen. Reines HTML/CSS/JS, kein Build-Schritt.
