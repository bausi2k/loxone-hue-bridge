# Hue-Szenen mit Rückmeldung an Loxone

Dieser Vorschlag ergänzt loxHueBridge 2.20.1 um gespeicherte Hue-Szenen. Die öffentliche Projektablage enthält den Anwendungscode nicht. Das Modul und die Tests sind deshalb hier direkt prüfbar, die Änderungen an der Anwendung stehen in [integration.patch](integration.patch). Das veröffentlichte Docker-Image bleibt bis zur Übernahme und einem neuen Build unverändert.

## Bedienung nach der Integration

1. Die Szene in der Hue-App in einem Raum oder einer Zone speichern. Für eine einzelne Lampe eine eigene Zone verwenden. Ein Vorschaubild in der Galerie allein erzeugt noch keine abrufbare Zuordnung.
2. Im Dashboard die Ziele neu laden. Unter den Lichtausgängen die Szene auswählen und einen eindeutigen Loxone-Namen wie `abend` vergeben. Die Liste zeigt Typ, Raum oder Zone und Szenenname.
3. Bei Bedarf **Loxone Sync** in den Details der Szene aktivieren. Den virtuellen Ausgang im Licht-Export und den zugehörigen UDP-Eingang im Sensor-Export auswählen. Das UDP-Ziel muss eingerichtet sein.

| Ziel | HTTP GET | Wirkung |
| --- | --- | --- |
| Szene | `/abend/1` oder `/abend/active` | Gespeicherte Szene auf der Bridge abrufen |
| Szene | `/abend/static` | Statisch abrufen |
| Szene | `/abend/dynamic` oder `/abend/dynamic_palette` | Dynamische Palette starten, sofern unterstützt |
| Szene | `/abend/0` | Fallende Flanke ignorieren. Ein Taster kann die Szene erneut auslösen. |
| 24h-Szene | `/tag/1` oder `/tag/activate` | Zeitplan aktivieren |
| 24h-Szene | `/tag/0` oder `/tag/deactivate` | Zeitplan deaktivieren |

Ein normaler Szenenausgang ist als Impuls gedacht, ein 24h-Ausgang als Schalter. HTTP 202 bestätigt die Annahme des Befehls. Die tatsächliche Rückmeldung kommt von Hue. Unzulässige Aktionen für ein Szenenziel erhalten HTTP 400. Bestehende Lampen- und Effektbefehle bleiben unverändert.

Die Zuordnung speichert die UUID. Beim nächsten Abruf verwendet Hue auch geänderte Farben, Verläufe oder Helligkeiten. Nach Löschen und Neuanlegen der Szene ist eine neue Zuordnung erforderlich. Die Integration bearbeitet keine Szenen in der Hue-App.

## Rückmeldung

Beispiel für einen virtuellen UDP-Eingang mit Befehlserkennung `hue.abend.active \v`

- `hue.abend.active 1` meldet eine statisch oder dynamisch aktive Szene.
- `hue.abend.active 0` meldet eine inaktive oder gelöschte Szene.
- Bei einer 24h-Szene beschreibt der Wert den Zustand des Zeitplans.

Beim Start und beim Neuaufbau des Eventstreams werden die zugeordneten Ressourcentypen gelesen. Neue Zuordnungen und neu aktivierter Sync lösen ebenfalls einen Abgleich aus. Danach verarbeitet die Anwendung Hue-Ereignisse über den vorhandenen Statuscache. MQTT verwendet bei aktiver Verbindung die Themen `scene/<name>/active` und `smart_scene/<name>/active` unter dem konfigurierten Präfix.

Maßgeblich sind `scene.status.active` und `smart_scene.state`. Eine Änderung an einer einzelnen Lampe löst für sich genommen keine Szenenmeldung aus. Unbekannte Zustände und fehlgeschlagene Abfragen erzeugen kein Aus-Signal. Der Eingang dient zur Anzeige oder zur Auswertung in der Logik. Eine direkte Verbindung zurück auf den Szenenausgang kann die Szene erneut auslösen.

## Für die Entwicklung

Die Modultests laufen im öffentlichen Repository ohne Bridge und ohne zusätzliche Pakete.

```sh
node --test contrib/szenen/test/szenen.test.js
```

Für die Integration im Quellbaum von 2.20.1 mit `lib/hue.js`, `lib/routes.js` und `public/app.js` das Verzeichnis dieses Beitrags über `BEITRAG` angeben. Die Befehle im Stammverzeichnis des Quellbaums ausführen.

```sh
git apply --check "$BEITRAG/integration.patch"
mkdir -p test
cp "$BEITRAG/lib/szenen.js" lib/szenen.js
cp "$BEITRAG/test/szenen.test.js" test/szenen.test.js
git apply "$BEITRAG/integration.patch"
node --check lib/hue.js && node --check lib/routes.js && node --check public/app.js
node --test test/szenen.test.js
```

Die Integration nutzt die vorhandene Gruppenwarteschlange, den Hue-Eventstream und den Loxone-Versand im selben Prozess. Sie benötigt keinen weiteren Container.

### Prüfung mit Hardware

- Zwei gleichnamige Szenen in unterschiedlichen Zonen zuordnen und jeweils per Impuls abrufen. Den Aus-Impuls sowie einen normalen Lampenbefehl prüfen.
- In der Hue-App zwischen zwei Szenen wechseln. Die gemeldeten Statusänderungen mit den UDP-Eingängen vergleichen. Bei deaktiviertem Sync darf kein Szenentelegramm an Loxone gehen.
- Eine gespeicherte Szene in der App ändern, erneut aus Loxone abrufen und das Ergebnis mit der App vergleichen.
- Den 24h-Zeitplan ein- und ausschalten, die Verbindung neu aufbauen und die Statusanzeige prüfen.
