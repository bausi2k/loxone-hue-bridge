# Warmweißverlauf für eine Hue Gradient-Leuchte

Bei einer Signe kann der Fuß wärmer leuchten als die Spitze. Ein einzelner
Mirek-Wert färbt dagegen die ganze Leuchte gleich. Dieses Modul erzeugt aus
mindestens zwei Kelvin-Werten einen einzigen Hue-v2-Lichtbefehl. Die Leuchte
gibt die maximale Anzahl der Punkte vor. Die Reihenfolge bestimmt die Richtung.

## Einbindung in die Bridge

Vorschlag für den Gerätedialog in 2.21.0: Bei einer unterstützten Leuchte
kann der Nutzer für einen Weißwert optional eine Liste von Kelvin-Werten
hinterlegen. Ein leeres Feld lässt das aktuelle Verhalten unverändert.
Das Modul hat keine eigene Konfigurationsdatei und öffnet keinen Port.
Die Anwendung und ihr Build liegen außerhalb dieses Repositories.
Das veröffentlichte Image enthält die Änderung erst nach der Integration.

Vor dem Einreihen des Weißbefehls die Hue-Ressource des einzelnen Lichts,
den vorhandenen Befehl und das gewählte Profil übergeben. Beispiel aus
dem Stammverzeichnis dieses Repositories:

```js
const { mitWarmweissVerlauf } = require('./contrib/warmweiss/gradient');
const licht = {
    type: 'light',
    gradient: { points_capable: 5, mode_values: ['interpolated_palette'] }
};
const weiss = {
    on: { on: true }, dimming: { brightness: 100 },
    color_temperature: { mirek: 275 }, dynamics: { duration: 600 }
};
const body = mitWarmweissVerlauf(licht, weiss, [3000, 3300, 3636, 3950, 4300]);
console.log(JSON.stringify(body));
```

Nur `body` über die bestehende Warteschlange an
`PUT /clip/v2/resource/light/{id}` senden. Weder einen zweiten Befehl
nachschicken noch den Lichtkreis sperren. Die Bestätigung am gemeldeten
Verlauf prüfen, da bei einem Verlauf der einzelne Mirek-Wert entfallen kann.

Für „Viel Licht“ bleibt ID 99 reserviert. Diese ID kommt auch beim Alarm.
Ein optionales Profil für den regulären Weißwert darf daher keine Zuordnung
mit Sollwertsperre erzeugen. Falls sich ein Alarm nicht zuverlässig
unterscheiden lässt, für den Verlauf einen eigenen normalen Weißwert
verwenden und den Standardwert von ID 99 unverändert durchreichen.

Ohne Profil, bei ungültigen Werten oder fehlender Unterstützung kommt
derselbe Weißbefehl zurück. Das Modul arbeitet mit ganzzahligen Werten von
2000 bis 6500 K. Die xy-Werte nähern die Plancksche Kurve nach
[Kang et al. (2002)](https://colour.readthedocs.io/en/latest/generated/colour.temperature.CCT_to_xy_Kang2002.html)
an. Die tatsächliche Lichtfarbe hängt vom Farbraum der Leuchte ab.

## Prüfung

`node --test contrib/warmweiss/gradient.test.js` benötigt keine Hue Bridge.
Am Gerät die fünf Punkte, die Richtung und die Helligkeit prüfen. Danach
auf „Aus“, eine normale Farbe und wieder auf Weiß wechseln. Ohne Profil
muss weiter der bisherige Weißbefehl gesendet werden.
