# loxHueBridge 🇦🇹

[![Buy Me A Coffee](https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png)](https://www.buymeacoffee.com/bausi2k)

**loxHueBridge** ist eine bidirektionale Schnittstelle zwischen dem **Loxone Miniserver**, der **Philips Hue Bridge (V2 / API)** und optional **MQTT**.

Sie ermöglicht eine extrem schnelle, lokale Steuerung ohne Cloud-Verzögerung und nutzt die moderne Hue Event-Schnittstelle (SSE), um Statusänderungen in Echtzeit an Loxone (UDP) und MQTT Broker zurückzumelden.

## 🚀 Features V2.21.0

* **Nativer „Alles" Befehl:** Nutzt die Hue `bridge_home` API für blitzschnelles Ausschalten des gesamten Hauses.
* **Hue Effekte & Alert:** Steuere Lampen mit atmosphärischen Effekten direkt aus Loxone:
    * `/{name}/alert` → Einmaliges Blinken (Alarmmeldung, Türklingel)
    * `/{name}/candle` / `/fire` / `/prism` / `/sparkle` → Persistente Atmosphäre-Effekte
    * `/{name}/noeffect` → Effekt stoppen
    * `/{name}/sunrise/30` → 30-Sekunden Sonnenaufgang (oder beliebige Dauer)
* **Lichtstimmungen aus Loxone:** Der Ausgang M der Lichtsteuerung (Stimmungs-ID) ruft per `/{name}/id/<v>` eine Hue-Szene, dynamische Szene, Smart Scene, einen Effekt, ein schnelles Blinksignal (z. B. als Glocke) oder einen festen Wert ab. 0 ist Aus, 99 ist Viel Licht (100 % bei 4000 K), 98 ohne Zuordnung ein Sonnenaufgang. Die Zuordnung geschieht im Gerätedialog (Reiter „Szenen“), dort stehen auch alle bisher empfangenen IDs.
* **Modularer Kern:** Hochperformante und wartbare Backend-Architektur durch saubere Modul-Trennung (`lib/`).
* **Smart Setup:** Automatische Suche der Hue Bridge und Pairing per Web-Interface.
* **Live Dashboard:** Echtzeit-Anzeige aller Lichter (mit Live-Werten für Kelvin/Hex/Dim), Sensoren und Batterieständen (inkl. Warnsystem bei ≤ 10 %). Ein Klick auf ein Gerät öffnet seinen Dialog mit den Reitern Status, Einstellungen, Szenen und Technik.
* **Oberfläche:** Hell-/Dunkelmodus (dreistufig, System als Vorgabe), linke Navigationsspalte mit Burgermenü auf dem Handy, Diagnose und System in Untertabs gegliedert, und ein Layout, das breite Bildschirme bis 1800 px nutzt.
* **Smart Mapping:** Einfache Zuordnung per „Klick & Wähl" mit automatischer Duplikatsfilterung bei erkannten Befehlen.
* **Erweiterter Diagnose-Tab:** Zeigt Gerätestatus nach Typ gruppiert, Zigbee-Konnektivität pro Gerät und eine vollständige Übersicht aller Lampen-Fähigkeiten (Dimmen, Farbe, Weißton, unterstützte Effekte). Ein Klick auf ein Gerät zeigt alle Informationen: Weißton-Bereich, Hersteller und Modell, Zigbee, Batterie, alle Dienste der Bridge und die Rohdaten.
* **Neue Geräte melden:** Unbekannte Gerätemodelle werden einmal gemeldet und lassen sich als anonymisierter Bericht kopieren, speichern oder als GitHub-Issue vorbereiten. Nichts wird automatisch gesendet, die Meldung ist abschaltbar.
* **Hinweis auf neue Versionen:** Die Bridge prüft einmal täglich, ob eine neuere stabile Version erschienen ist, und zeigt das im Portal und im Log an, dazu als Meldung an Loxone und MQTT. Sie aktualisiert sich nie selbst, die Prüfung ist abschaltbar.
* **Automatisierte Tests:** Test-Infrastruktur auf Basis des nativen Node.js Test-Runners mit 836 Tests.
* **Persistent Logging (SQLite):** Dank nativer SQLite-Datenbank bleiben Logs auch nach Neustarts erhalten und sind extrem performant durchsuchbar (Volltextsuche & Filter). Automatische Rotation bei 50.000 Einträgen hält die Datenbank klein.
* **Backup & Restore:** Lade deine komplette Konfiguration inkl. Mappings als Backup herunter und stelle sie bei Bedarf wieder her.
* **Loxone Integration:**
    * **Steuern:** Schalten, Dimmen, Warmweiß & RGB (via Virtueller Ausgang).
    * **Empfangen:** Bewegung, Taster, Helligkeit, Temperatur, Batterie (via UDP Eingang).
* **MQTT Support:** Sendet alle Statusänderungen parallel an einen MQTT Broker (z.B. für Home Assistant, ioBroker).
* **Stabilität:** Integrierter Watchdog überwacht die Verbindung und eine intelligente Queue verhindert Überlastung der Bridge (Error 429).
* 🎛️ **Individuelle Geräte-Steuerung:** Detaillierte Einstellungen pro Gerät direkt im UI (z. B. Deaktivieren von Überblendzeiten/Dynamics für Drittanbieter-Relais).
* 📊 **Smartes Dashboard:** Live-Status aller Geräte, Batteriewarnungen und komfortable System-Konfiguration per Web-Interface.

---

## 📋 Voraussetzungen

* Philips Hue Bridge (V2, eckiges Modell)
* Loxone Miniserver
* Ein Server für Docker (z.B. Raspberry Pi, Synology, Unraid)
* *Nur bei manueller Installation:* Node.js 24+

---

## 🛠 Installation (Empfohlen: Docker)

Du musst keinen Code mehr bauen. Du brauchst nur Docker und eine `docker-compose.yml`.

1.  **Ordner erstellen:**
    Erstelle einen Ordner (z.B. `loxhuebridge`) auf deinem Server.

2.  **Datei erstellen:**
    Erstelle darin eine `docker-compose.yml` mit folgendem Inhalt:

    ```yaml
    services:
      loxhuebridge:
        image: ghcr.io/bausi2k/loxone-hue-bridge:latest
        container_name: loxhuebridge
        restart: always
        network_mode: "host"
        environment:
          - TZ=Europe/Vienna
        volumes:
          - ./data:/app/data
        # Optional (Linux, Raspberry Pi): Begrenzt die Docker-Logdatei, sonst wächst sie
        # im Dauerbetrieb unbegrenzt. NICHT auf einer Synology: Der Container Manager
        # zeigt mit "json-file" keine Logs mehr an.
        # logging:
        #   driver: "json-file"
        #   options:
        #     max-size: "10m"
        #     max-file: "3"
    ```

3.  **Starten:**
    ```bash
    docker compose up -d
    ```
    *Der Ordner `data` wird automatisch erstellt und enthält deine Konfiguration (`config.json`), Mappings (`mapping.json`) und die Log-Datenbank (`logs.db`).*

4.  **Setup:**
    Öffne `http://<DEINE-IP>:8555` für den Einrichtungsassistenten.

> **⚠️ Immer nur eine Instanz betreiben.** Läuft die Bridge auf zwei Geräten (z. B. NAS und Raspberry Pi) oder in zwei Containern, senden beide an Hue und Loxone. Loxone bekommt jede Meldung doppelt: Taster schalten zweimal (die Lampe geht an und gleich wieder aus oder reagiert gar nicht), Befehle laufen doppelt.
> Das passiert leicht nach einem Umzug: Mit `restart: always` (oder `unless-stopped`) startet der alte Container nach jedem Neustart des Geräts von selbst wieder. Beim Umziehen den alten Container deshalb nicht nur stoppen, sondern die Neustart-Regel abschalten oder den Container entfernen:
> ```bash
> docker update --restart=no loxhuebridge && docker stop loxhuebridge
> ```
> Für den Notfall bleibt er so erhalten und lässt sich mit `docker start loxhuebridge` wieder starten.

---

## 🛠 Manuelle Installation (Experten)

Falls du kein Docker nutzen möchtest, benötigst du **Node.js 24** (oder neuer), da wir das native SQLite-Modul nutzen.

```bash
git clone https://github.com/bausi2k/loxhuebridge.git
cd loxhuebridge
npm install
node server.js

```

---

## 📡 MQTT Integration

Die Bridge kann Statuswerte parallel an einen MQTT Broker senden.
Die Konfiguration erfolgt im Web-Interface unter dem Tab **"System"**.

**Topic Struktur:**
`prefix/typ/name/attribut`

**Beispiele:**
| Gerät | Topic | Wert (Beispiel) |
|---|---|---|
| **Licht (Ein/Aus)** | `loxhue/light/kueche/on` | `1` / `0` |
| **Licht (Helligkeit)** | `loxhue/light/kueche/bri` | `50.5` |
| **Sensor (Bewegung)** | `loxhue/sensor/flur/motion` | `1` / `0` |
| **Sensor (Temp)** | `loxhue/sensor/bad/temp` | `21.5` |
| **Taster (Event)** | `loxhue/button/taster1/button` | `short_release` |

---

## 🔌 Integration in Loxone (Smart Import)

Anstatt Befehle manuell einzutippen, kannst du deine konfigurierte loxHueBridge direkt in Loxone importieren.

### Schritt 1: Vorlagen exportieren

1. Öffne das **loxHueBridge Dashboard** (`http://<IP>:8555`).
2. Klicke auf **"Auswählen / Exportieren"** (oben rechts bei "Aktiv").
3. Wähle alle Geräte aus, die du in Loxone haben möchtest.
4. Klicke auf **"📥 XML"**.
* Mach das einmal im Tab **💡 Lichter** (speichert `lox_outputs.xml`).
* Mach das einmal im Tab **📡 Sensoren** (speichert `lox_inputs.xml`).



### Schritt 2: Vorlagen in Loxone Config importieren

1. Öffne **Loxone Config**.
2. Klicke im Menüband oben auf den Tab **Miniserver**.
3. Klicke auf den Button **Gerätevorlagen** und wähle **Vorlage importieren...**.
4. Wähle die eben heruntergeladene XML-Datei aus.
5. Wiederhole das für beide Dateien (Inputs und Outputs).

### Schritt 3: Geräte anlegen

**Für Lichter (Virtuelle Ausgänge):**

1. Klicke im Peripheriebaum auf **Virtuelle Ausgänge**.
2. Klicke oben im Menüband auf **Vordefinierte Geräte**.
3. Wähle im Dropdown **LoxHueBridge Lights**.
4. Ein neuer Virtueller Ausgang mit all deinen Lampen wird erstellt.

**Für Sensoren (Virtuelle UDP Eingänge):**

1. Klicke im Peripheriebaum auf **Virtuelle UDP Eingänge**.
2. Klicke oben im Menüband auf **Vordefinierte Geräte**.
3. Wähle im Dropdown **LoxHueBridge Sensors**.
4. Ein neuer UDP-Eingang mit all deinen Sensoren wird erstellt.
* *Hinweis:* Kontrolliere, ob der **UDP Empfangsport** (Standard 7000) mit deiner loxHueBridge Einstellung übereinstimmt.



---

## 💡 Manuelle Konfiguration (Referenz)

**Lichter (Virtueller Ausgang):**
Adresse: `http://<IP-DER-BRIDGE>:8555`

| Funktion | Befehl bei EIN / Analog | Erklärung |
| --- | --- | --- |
| **Ausschalten** | `/kueche/<v>` | Schaltet aus (Wert 0) |
| **Dimmen** | `/kueche/<v>` | Werte 2-100 % |
| **Warmweiß** | `/kueche/<v>` | Smart Actuator Logik (z.B. `201002700`) |
| **RGB** | `/kueche/<v>` | RGB Logik (R + G*1000 + B*1000000) |
| **Stimmung** | `/kueche/id/<v>` | Ausgang M der Lichtsteuerung (Stimmungs-ID −3 bis 99) |

**Stimmungen (Lichtsteuerung, Ausgang M):**
Einen zweiten Virtuellen Ausgangsbefehl mit `/kueche/id/<v>` anlegen und mit dem Ausgang M verbinden. Die Zuordnung der IDs geschieht im Dialog des Lichts oder der Gruppe im Reiter „Szenen“.

| ID | Wirkung |
| --- | --- |
| 0 | Aus |
| 1–97 | zugeordnetes Ziel: Szene, dynamische Szene, Smart Scene (nur Gruppen), Effekt, Zeit-Effekt, Signal oder fester Wert |
| 98 | Wecker: ohne Zuordnung Sonnenaufgang über 3 Minuten |
| 99 | Viel Licht: 100 % bei 4000 K (gilt auch bei Alarm, das Blinken über die Lichtkreise bleibt) |
| −1, −3 | benutzerdefiniert bzw. gemischt: es gelten wieder die Sollwerte |

Ein **Signal** blinkt einige Sekunden (weiß oder in einer Farbe) und kehrt dann von selbst in den vorigen Zustand zurück, es eignet sich als Glocke oder Hinweis.

Solange eine zugeordnete Stimmung (außer einem Signal) aktiv ist, ignoriert die Bridge die Sollwerte der Lichtkreise für diesen Eintrag und, bei einer Gruppe, für ihre Lampen. Sonst würde der Sollwert, den Loxone mit jeder Stimmung schickt, die Szene sofort überschreiben.

**Sensoren (UDP Eingang):**
Port: 7000 (Standard)

| Typ | Befehlserkennung |
| --- | --- |
| **Bewegung** | `hue.bwm_flur.motion \v` |
| **Helligkeit** | `hue.bwm_flur.lux \v` |
| **Temperatur** | `hue.bwm_flur.temp \v` |
| **Taster (Klick)** | `hue.taster.button short_release` |
| **Taster (Lang)** | `hue.taster.button long_press` |
| **Drehring (Rechts)** | `hue.dial.rotary cw` |
| **Drehring (Links)** | `hue.dial.rotary ccw` |

---

## 🤝 Credits

**#kiassisted** 🤖
This project was created with the assistance of AI.
Code architecture, logic, and documentation support provided by Gemini.

---

<a href="https://www.buymeacoffee.com/bausi2k" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" style="height: 60px !important;width: 217px !important;" ></a>

