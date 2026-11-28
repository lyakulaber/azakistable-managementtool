# Azakis Table – Event Manager

Eine kleine Web-App zum Planen und Managen von Events (Dinner, Supper Clubs, Workshops, Catering …), gehostet mit GitHub Pages.

## Funktionen

- **Übersicht**: kommende Events, zugesagte Gäste, offene Aufgaben, erwarteter Gewinn
- **Events**: Liste mit Suche und Filtern (Status, kommend/vergangen)
- **Kalender**: Monatsansicht; ein Klick auf einen Tag legt dort ein Event an
- **Event-Details**:
  - Gästeliste mit Rückmeldung (offen/zugesagt/abgesagt), Personenzahl und Ernährung/Allergien
  - Aufgaben mit Fälligkeitsdatum, inkl. Standard-Checkliste
  - Budget: Kostenposten, bezahlt-Status, Einnahmen und Gewinn
  - Duplizieren (z. B. für wiederkehrende Formate)
- **Daten**: Backup als JSON exportieren/importieren, Gästelisten als CSV

## Wo liegen die Daten?

Alle Daten werden **nur im Browser** (localStorage) gespeichert und nicht ins Repo geschrieben.
Das heißt: Jedes Gerät bzw. jeder Browser hat seinen eigenen Stand. Über **Daten → JSON herunterladen**
machst du ein Backup und kannst es auf einem anderen Gerät importieren.

## Lokal starten

Einfach `index.html` per lokalem Webserver öffnen, z. B.:

```bash
ruby -run -e httpd . -p 8765
```

und dann http://localhost:8765 aufrufen.

## Technik

Reines HTML/CSS/JavaScript, kein Build-Schritt, keine Abhängigkeiten.
