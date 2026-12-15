'use strict';

function zustand(typ, ressource) {
    if (typ === 'smart_scene') {
        if (ressource.state === 'active') return 1;
        if (ressource.state === 'inactive') return 0;
    }
    if (typ === 'scene') {
        const aktiv = ressource.status?.active;
        if (aktiv === 'static' || aktiv === 'dynamic_palette') return 1;
        if (aktiv === 'inactive') return 0;
    }
    // Teilupdates wie eine Umbenennung enthalten oft keinen Status.
    return undefined;
}

// Pro Verbindung und Konfigurationsstand eine Instanz. Die Zuordnungen
// kommen aus dem Szenenreiter, es gibt keine zweite Befehlsliste.
function rueckmeldung(ziele, melden) {
    const empfaenger = new Map();
    const letzterWert = new Map();
    for (const ziel of ziele) {
        const { name, id, rtype, rid } = ziel;
        if (!['scene', 'smart_scene'].includes(rtype) || !rid || !name ||
            !Number.isInteger(id) || id < 1 || id > 98) continue;
        const key = rtype + '/' + rid;
        if (!empfaenger.has(key)) empfaenger.set(key, []);
        empfaenger.get(key).push({ name, id });
    }

    function senden(key, wert) {
        if (!empfaenger.has(key) || wert === undefined || letzterWert.get(key) === wert) return;
        letzterWert.set(key, wert);
        for (const { name, id } of empfaenger.get(key)) melden(name, id, wert);
    }

    // Erst den Eventstream verbinden, dann einmalig die Ressourcen lesen.
    // Ein inzwischen gemeldeter Status hat Vorrang vor der älteren Antwort.
    function initial(daten) {
        for (const typ of ['scene', 'smart_scene']) {
            const liste = daten?.[typ];
            if (!Array.isArray(liste)) continue;
            const index = new Map(liste.map(s => [s.id, s]));
            for (const key of empfaenger.keys()) {
                if (!key.startsWith(typ + '/') || letzterWert.has(key)) continue;
                const s = index.get(key.slice(typ.length + 1));
                senden(key, s ? zustand(typ, s) : 0);
            }
        }
    }

    function ereignis(evt) {
        if (!['add', 'update', 'delete'].includes(evt.type) || !Array.isArray(evt.data)) return;
        for (const d of evt.data) {
            const key = d.type + '/' + d.id;
            senden(key, evt.type === 'delete' ? 0 : zustand(d.type, d));
        }
    }

    // Auch ein noch laufender initialer Abruf darf nach einer Änderung
    // der Zuordnungen keine alten Namen mehr veröffentlichen.
    function beenden() {
        empfaenger.clear();
        letzterWert.clear();
    }

    return { initial, ereignis, beenden };
}

module.exports = { rueckmeldung };
