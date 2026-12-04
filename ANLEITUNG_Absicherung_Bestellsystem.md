# Absicherung Bestellsystem + Stufe 0 live (Sonntag)

Ziel: Bestellungen (inkl. Namen bei Vorbestellungen) und die Alarme sind nur
noch für angemeldete Team-Geräte lesbar und änderbar. Gleichzeitig geht
Stufe 0 live (Katalog in der Cloud, Seite „Heute am Truck“).

Dauer: ca. 1 Stunde. **Nicht an einem Markttag.**

Bereithalten: Kassen-Tablet, Küchen-Tablet, Kundendisplay, alle geladen ·
Mac · Zugang zur Firebase-Konsole · Zugangsdaten eines Team-Kontos
(z. B. info@redlotus-asianfood.com).

Die Reihenfolge ist wichtig. Jeder Schritt lässt das System lauffähig.

---

## Schritt 0 — Sicherung der aktuellen Regeln (2 Min.)

1. [Firebase-Konsole](https://console.firebase.google.com) → Projekt
   `red-lotus-eventkalender` → **Firestore** → Reiter **Regeln**.
2. Den ganzen Text markieren, kopieren und in eine Notiz einfügen
   („Regeln alt, 6.12.“). Das ist die Rückfallebene.
3. Den Text an Claude schicken. Claude prüft, ob er zur Datei
   `firestore.rules` passt (vor allem die Liste der Team-E-Mails).

## Schritt 1 — Neue Seiten live (Claude)

Claude führt die beiden Änderungen im Eventkalender zusammen (Stufe 0 und
Absicherung). Nach 1–2 Minuten sind die neuen Seiten online.

Bis hierher ändert sich für den Betrieb nichts: Die alte Server-Funktion
und die alten Regeln laufen noch.

## Schritt 2 — Tablets freischalten (10 Min.)

Auf jedem Tablet die App schließen und neu öffnen:

| Tablet | Seite | Was passiert |
| --- | --- | --- |
| Kasse | Preisrechner | Fenster „Preisrechner freischalten“ |
| Küche | Küchendisplay | Fenster „Küchendisplay freischalten“ |
| Kundendisplay | Kundendisplay | Fenster „Kundendisplay freischalten“ |

Jeweils mit dem Team-Konto anmelden (E-Mail + Passwort; „Mit Google“ geht
auch, kann in installierten Apps aber blockiert sein). Das Gerät bleibt
angemeldet, auch nach Neustart.

**Test:** Eine Testbestellung im Preisrechner senden → erscheint in der
Küche → als fertig markieren → Nummer erscheint auf dem Kundendisplay.

## Schritt 3 — Server-Funktion neu veröffentlichen (Mac, 5 Min.)

Claude führt vorher die Änderung im Functions-Repo zusammen. Dann im
Terminal:

```
cd ~/Documents/"Red Lotus Kalender"/red-lotus-functions
git pull
npx firebase-tools deploy --only functions:createOrder,functions:resetOrders
```

Warten auf `✔ Deploy complete!`. Falls `git pull` meckert (z. B. weil der
Ordner keine Git-Kopie ist): Claude schicken, was angezeigt wird.

**Test:** Nochmal eine Testbestellung senden. Klappt sie, nimmt der Server
jetzt nur noch Bestellungen von angemeldeten Geräten an.

## Schritt 4 — Neue Regeln veröffentlichen (Konsole, 3 Min.)

1. Firebase-Konsole → Firestore → **Regeln**.
2. Alles markieren, löschen, den Inhalt der Datei `firestore.rules` aus
   dem Eventkalender-Repo einfügen (Claude schickt den Text).
3. **Veröffentlichen.**

## Schritt 5 — Gesamttest (10 Min.)

- [ ] Testbestellung: Kasse → Küche → fertig → Kundendisplay
- [ ] Vorbestellung mit Namen anlegen, in der Küche freigeben, entfernen
- [ ] Reis- und Boxen-Alarm in der Küche auslösen → Banner an der Kasse → „Nachgefüllt“
- [ ] „Neue Session“ in der Küche
- [ ] Statusseite (QR-Schild) mit der Testnummer öffnen
- [ ] Preisrechner → ⚙ Tagesauswahl → „Katalog dieses Geräts hochladen“
      (nur auf dem Kassen-Tablet mit dem richtigen Katalog!)
- [ ] „Heute geöffnet“ + Standort setzen → „Seite ansehen“ prüfen

## Wenn etwas schiefgeht

- **Küche zeigt nichts / „Verbindung fehlgeschlagen“:** Ist das Tablet
  angemeldet? App schließen, neu öffnen, ggf. neu freischalten.
- **Bestellung senden schlägt fehl (nach Schritt 3):** Gerät neu laden.
  Hilft das nicht: Claude Bescheid geben.
- **Notfall-Rückweg:** In der Konsole die Regeln aus Schritt 0 wieder
  einfügen und veröffentlichen. Die Funktion bei Bedarf mit
  `git checkout HEAD~1` und demselben Deploy-Befehl zurückholen.

## Hinweis

Die Datei `firestore.rules` im Functions-Repo ist ein veralteter Stand
(enthält noch Lukas und Domi). Sie wird nicht veröffentlicht. Maßgeblich
ist die Datei im Eventkalender-Repo.
