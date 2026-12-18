# Orvane – private Banking- & Investment-Simulation

Orvane ist eine **private Simulation**. Sie ist mit keinem echten Bankkonto, Zahlungsdienst oder Broker verbunden. Alle Kontostände, Überweisungen und Orders sind simuliert. Jede Ansicht mit Kontoständen, Depotwerten oder Transaktionen zeigt dauerhaft den Hinweis „Simulation“.

- **Frontend:** React, TypeScript, Tailwind CSS, Recharts (`frontend/`)
- **Backend:** Python, FastAPI, yfinance (`backend/main.py`), liefert nur Marktdaten und das gebaute Frontend aus

## Starten

Voraussetzungen: Python 3.10+, Node.js 20+.

```bash
./start.sh            # installiert alles, baut das Frontend, startet auf Port 8000
```

Dann im Browser `http://localhost:8000` öffnen.

Entwicklung mit Hot Reload: `python backend/main.py` in einem Terminal, `cd frontend && npm run dev` in einem zweiten (Vite leitet `/api` an Port 8000 weiter). Tests der Kontologik: `cd frontend && npm test`.

## Auf Vercel veröffentlichen (empfohlen fürs iPhone/iPad)

1. Auf [vercel.com/new](https://vercel.com/new) mit GitHub anmelden und dieses Repository importieren.
2. Alle Einstellungen so lassen, wie sie sind (`vercel.json` legt Build, Ausgabeordner und API fest), dann **Deploy**.
3. Die angezeigte `https://…vercel.app`-Adresse in Safari öffnen und **Teilen → Zum Home-Bildschirm** wählen.

`vercel.json` definiert zwei Services: `frontend` (Vite, öffentlich unter `/`) und `backend` (FastAPI, öffentlich unter `/api/*`, bekommt den Pfad unverändert). Der Browser ruft `/api` auf derselben Domain auf; die Services rufen sich nicht gegenseitig auf. Die Finanzdaten bleiben trotzdem nur verschlüsselt auf dem jeweiligen Gerät. iPhone und iPad haben also jeweils ihren eigenen Datenstand. Übertragen lässt er sich per Backup-Datei.

## Auf dem iPhone nutzen (eigener Rechner)

Die Verschlüsselung (WebCrypto) und Face ID (WebAuthn) funktionieren in Safari **nur über HTTPS** (oder `localhost`). Über eine einfache `http://192.168…`-Adresse zeigt die App deshalb einen Hinweis statt des Sperrbildschirms.

Einfachster Weg: **Tailscale** auf Mac und iPhone, dann `tailscale serve 8000`. Die App ist danach unter `https://<rechnername>.<tailnet>.ts.net` mit gültigem Zertifikat erreichbar, nur für deine eigenen Geräte.

Alternative im Heimnetz mit **mkcert**:

```bash
mkcert -install
mkcert 192.168.1.20            # IP deines Rechners
SSL_CERT=192.168.1.20.pem SSL_KEY=192.168.1.20-key.pem ./start.sh
```

Die Datei `rootCA.pem` (Ordner: `mkcert -CAROOT`) per AirDrop aufs iPhone schicken, als Profil installieren und unter *Einstellungen → Allgemein → Info → Zertifikatsvertrauenseinstellungen* voll vertrauen. Dann `https://192.168.1.20:8000` öffnen.

Danach in Safari **Teilen → Zum Home-Bildschirm**. Die App läuft dann im Vollbild wie eine native App, und iOS löscht ihre lokalen Daten nicht nach längerer Nichtnutzung (bei normalen Safari-Tabs kann das passieren). Regelmäßig ein verschlüsseltes Backup exportieren.

## Sicherheit & Datenschutz

- Finanzdaten liegen nur lokal im Browser (`localStorage`), verschlüsselt mit AES-256-GCM.
- Ein zufälliger Datenschlüssel wird mit einem aus deinem Passwort abgeleiteten Schlüssel (PBKDF2-SHA-256, 310.000 Runden) verschlüsselt, zusätzlich mit dem Wiederherstellungsschlüssel und optional mit Face ID (WebAuthn-PRF, iOS 18+). Kein Passwort wird gespeichert.
- Passwort vergessen: auf dem Sperrbildschirm mit dem Wiederherstellungsschlüssel ein neues setzen. Die Daten bleiben erhalten. Ohne Schlüssel lassen sich die Daten nur löschen.
- Admin-Passwort: separat, nur als gesalzener PBKDF2-Hash gespeichert. Es schützt die Bedienoberfläche der Advanced Settings; die Daten selbst schützt das App-Passwort.
- Nach 5 Fehlversuchen wächst die Wartezeit beim Entsperren. Automatische Sperre im Hintergrund (einstellbar).
- An den Server gehen nur Börsenkürzel für Kursabfragen. Keine API-Schlüssel im Frontend (yfinance braucht keine).
- Backup: verschlüsselte `.orvbackup`-Datei mit eigenem Passwort (Einstellungen → Datensicherung).

## Marktdaten

Kurse, Tageshoch/-tief, Vortagesschluss und Verläufe (1D bis 5Y) kommen von Yahoo Finance über yfinance. Sie können verzögert sein und sind keine garantierten Echtzeitkurse. Wenn keine Daten verfügbar sind, zeigt die App „Nicht verfügbar“ statt eines Werts; es werden nie Kurse erfunden. US-Werte werden zum aktuellen EUR/USD-Kurs (`EURUSD=X`) in Euro umgerechnet. Kurse aktualisieren sich alle 30 Sekunden.

## Advanced Settings

Einstellungen → fünfmal auf „Version 1.0.0“ tippen → Admin-Passwort (beim ersten Mal festlegen). Dort lassen sich Kontostand, angezeigte Gesamtwerte (Vermögen, Depotwert, Gewinn/Verlust, Tagesveränderung, Einnahmen, Ausgaben), einzelne Positionen, Transaktionen und der Vermögensverlauf bearbeiten oder alles auf einen Startwert zurücksetzen. Leere Felder bedeuten automatische Berechnung. Der Hinweis „Simulation“ lässt sich nicht ausblenden.
