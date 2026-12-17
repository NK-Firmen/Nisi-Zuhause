# Unser Zuhause

Euer gemeinsamer Planer für Aufgaben, Kalender, Einkauf, Essen, Vorrat und Finanzen, als App fürs Handy.

- **GitHub Pages** stellt die App bereit (Ordner `docs/`).
- **Firebase** übernimmt Anmeldung und Datenbank. Der kostenlose Spark-Tarif reicht.
- **Gemini** liest Kassenbons aus (Firebase AI Logic, kostenloser Rahmen).
- **Google Kalender** gleicht über deine eigene Google-Anmeldung ab (optional).

Der Code ist öffentlich, eure Daten nicht: Sie liegen in eurem Firebase-Projekt und sind durch die Sicherheitsregeln geschützt. Adressen und andere persönliche Angaben stehen nur in der Datenbank, nicht im Code.

## Was im Ordner steckt

| Ordner / Datei | Wofür |
|---|---|
| `docs/` | Die fertige App. Genau diesen Ordner veröffentlicht GitHub Pages. |
| `docs/firebase-config.json` | Die Daten deines Firebase-Projekts (nicht geheim). |
| `firestore.rules` | Sicherheitsregeln: Jeder Haushalt sieht nur seine eigenen Daten. |
| `src/` | Der Planer selbst (dieselben Teile wie in der Claude-Version). |
| `app/` | Anbindung an Firebase, Gemini und Google Kalender, Symbole, Service Worker. |

## 1. Firebase einrichten

1. **Projekt anlegen:** <https://console.firebase.google.com>, **Projekt erstellen**, z. B. `unser-zuhause`, ohne Google Analytics.
2. **Anmeldung:** **Authentication → Jetzt starten → E-Mail/Passwort** aktivieren.
3. **Datenbank:** **Firestore Database → Datenbank erstellen**, Standort `europe-west3 (Frankfurt)`, Produktionsmodus. Unter **Regeln** alles löschen, den Inhalt von `firestore.rules` einfügen, **Veröffentlichen**.
4. **Gemini:** **AI Logic → Jetzt starten → Gemini Developer API**. Zahlungsdaten braucht es nicht.
5. **Web-App:** Projektübersicht → `</>` → Name `Zuhause`. Die Werte aus `firebaseConfig` kommen in `docs/firebase-config.json`.

## 2. GitHub Pages

Im Repository **Settings → Pages**: Source „Deploy from a branch“, Branch `main`, Ordner `/docs`, **Save**. Nach ein, zwei Minuten läuft die App unter `https://nk-firmen.github.io/Nisi-Zuhause/`.

## 3. Adresse in Firebase erlauben

**Authentication → Einstellungen → Autorisierte Domains → Domain hinzufügen:** `nk-firmen.github.io`.

## 4. Google Kalender (optional)

1. <https://console.cloud.google.com> öffnen und oben dasselbe Projekt wählen.
2. **APIs & Dienste → Bibliothek:** „Google Calendar API“ aktivieren.
3. **OAuth-Zustimmungsbildschirm:** Typ „Extern“, App-Name `Unser Zuhause`, deine E-Mail. Status „Testen“ lassen und dein Google-Konto als **Testnutzer** eintragen.
4. **Anmeldedaten → Anmeldedaten erstellen → OAuth-Client-ID**, Typ „Webanwendung“.
   - Autorisierte JavaScript-Quellen: `https://nk-firmen.github.io`
   - Autorisierte Weiterleitungs-URIs: `https://nk-firmen.github.io/Nisi-Zuhause/`
5. Die Client-ID kommt als `"googleClientId"` in `docs/firebase-config.json`.

Google fragt beim ersten Verbinden, ob du der App vertraust („nicht überprüft“). Das ist bei eigenen Apps im Testmodus normal: **Weiter** tippen.

## 5. Aufs Handy holen

- **iPhone:** Adresse in Safari öffnen → Teilen → **Zum Home-Bildschirm**.
- **Android:** Adresse in Chrome öffnen → Menü → **App installieren**.

Danach immer vom Home-Bildschirm aus öffnen.

## 6. Haushalt einrichten

1. **Du zuerst:** Konto erstellen, den Link in der Bestätigungs-E-Mail antippen (auch im Spam schauen), dann **Haushalt anlegen**. Dabei die Datei `zuhause-daten.json` aus dem bisherigen Planer auswählen, dann ist alles übernommen.
2. **Zweite Person freischalten:** Ihre E-Mail beim Anlegen eintragen oder später unter **Einstellungen → Konto**.
3. **Die zweite Person** öffnet die Adresse, legt die App auf den Home-Bildschirm und erstellt ein Konto mit genau dieser E-Mail.

## Gut zu wissen

- **Ohne Netz:** Die App startet auch im Funkloch. Änderungen werden übertragen, sobald wieder Empfang da ist.
- **Belegfotos** werden verkleinert direkt in der Datenbank gespeichert, dafür braucht es keinen Bezahltarif.
- **Neue Version:** Offene Apps zeigen „Neue Version da“. Antippen, dann lädt sie neu.
- **Kosten:** GitHub Pages, Firebase Spark und der kostenlose Gemini-Rahmen kosten nichts.

## Für Entwickler

```
cd app && npm install
python3 build.py app      # baut docs/ samt Service Worker
python3 build.py          # baut index.html für die Claude-Version
```

Lokal testen mit den Firebase-Emulatoren: `cd app && npx firebase emulators:start --only auth,firestore --project demo-zuhause` und in einer Kopie von `docs/firebase-config.json` `"emulator": "127.0.0.1"` ergänzen.
