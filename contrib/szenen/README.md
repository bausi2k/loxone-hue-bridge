# Rückmeldung für die Szenenzuordnungen aus 2.21.0

Ein Wechsel in der Hue-App soll auch in Loxone sichtbar sein. Die Steuerung
über `/{name}/id/<v>` bleibt bei der Bridge. Dieses Modul wertet ausschließlich
die von Hue gemeldeten Zustände aus und sendet keine Befehle an Lampen.

## Einbindung

1. Die vorhandenen Zuordnungen mit eingeschalteter Rückmeldung aus dem
   Szenenreiter übernehmen. Nur Szenen und Smart Scenes berücksichtigen.
   Für statische und dynamische Szenen gilt jeweils der Ressourcentyp `scene`.
2. Die Zuordnungen in die unten gezeigte Form bringen. Das ist die Eingabe
   des Moduls, kein neues Speicherformat. Die ID ist die Loxone-Stimmung
   von 1 bis 98, die UUID steht in `rid`.
3. Den vorhandenen Hue-Eventstream anschließen, danach je benötigtem
   Ressourcentyp einmalig die vollständige Liste lesen. Bei Fehlern den
   Schlüssel weglassen. Eine leere Liste bedeutet, dass es keine Szene
   dieses Typs mehr gibt.
4. Bei einer geänderten Zuordnung oder einem Neuaufbau des Eventstreams die
   alte Instanz mit `beenden()` stilllegen und mit den aktuellen Daten beginnen.
   Bereits laufende Abrufe müssen an ihre ursprüngliche Instanz liefern.

```js
const { rueckmeldung } = require('./contrib/szenen/lib/szenen');
const ziele = [{ name: 'wohnen', id: 2, rtype: 'scene', rid: 'a' }];
const sync = rueckmeldung(ziele, (name, id, wert) => {
    // Im Betrieb den vorhandenen Statusversand der Bridge verwenden.
    console.log('hue.' + name + '.scene.' + id + '.active ' + wert);
});
sync.initial({ scene: [{ id: 'a', status: { active: 'inactive' } }] });
sync.ereignis({ type: 'update', data: [
    { type: 'scene', id: 'a', status: { active: 'dynamic_palette' } }
] });
```

In Loxone wäre die passende UDP-Befehlserkennung `hue.wohnen.scene.2.active \v`.
Die erste Meldung im Beispiel ist 0, die zweite 1. Den Eingang als Anzeige
verwenden. Eine Rückkopplung auf den Stimmungseingang würde erneut schalten.

Bei einer normalen Szene bedeutet 1, dass Hue sie statisch oder dynamisch
als aktiv meldet. Bei einer Smart Scene bedeutet 1, dass der Zeitplan aktiv
ist. Mehrere IDs derselben Szene erhalten denselben Zustand. Der Zustand
verrät daher nicht, welche Taste zuletzt gedrückt wurde.

## Test

`node --test contrib/szenen/test/szenen.test.js`

Das öffentliche Repository enthält die Anwendungsdateien nicht. Der Anschluss
an den Eventstream, die Zuordnungen und den Statusversand muss im Quellbaum
der Bridge erfolgen. Zum Prüfen mit Hardware die Szene einmal in Loxone
und einmal in der Hue-App wechseln und die UDP-Meldungen vergleichen.
