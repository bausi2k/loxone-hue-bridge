'use strict';

// Hue API v2. Eine Szene bleibt auf der Bridge, inklusive Farbverläufen und Zeitplänen.
const ressourcen = ['scene', 'smart_scene'];

function istSzene(typ) {
    return ressourcen.includes(typ);
}

function ziele(daten) {
    const gruppen = new Map([...(daten.room || []), ...(daten.zone || [])]
        .map(g => [g.id, g.metadata?.name]));
    const liste = [];
    for (const type of ressourcen) {
        for (const s of daten[type] || []) {
            if (!s.id || !s.metadata?.name) continue;
            const ort = gruppen.get(s.group?.rid);
            const art = type === 'scene' ? 'Szene' : '24h-Szene';
            const name = [art, ort, s.metadata.name].filter(Boolean).join(' · ');
            liste.push({ uuid: s.id, name, type });
        }
    }
    return liste;
}

// null = ungültiger Befehl. Die fallende Flanke einer normalen Szene bleibt wirkungslos.
function befehl(typ, wert) {
    const v = String(wert).toLowerCase();
    if (typ === 'smart_scene') {
        if (v === '1' || v === 'activate') return 'activate';
        if (v === '0' || v === 'deactivate') return 'deactivate';
    }
    if (typ === 'scene') {
        if (v === '0') return 'ignore';
        if (v === '1' || v === 'active') return 'active';
        if (v === 'static') return 'static';
        if (v === 'dynamic' || v === 'dynamic_palette') return 'dynamic_palette';
    }
    return null;
}

function ausfuehren(entry, wert, enqueueRequest, put) {
    const action = befehl(entry.hue_type, wert);
    if (!action) return false;
    if (action !== 'ignore') {
        const ziel = entry.hue_type + '/' + entry.hue_uuid;
        enqueueRequest('grouped_light', () => put(ziel, { recall: { action } }));
    }
    return true;
}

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

function initial(daten, mapping, updateStatus) {
    for (const m of mapping) {
        if (!istSzene(m.hue_type)) continue;
        const liste = daten[m.hue_type];
        // Eine fehlgeschlagene Abfrage ist kein Nachweis einer Löschung.
        if (!Array.isArray(liste)) continue;
        const s = liste.find(e => e.id === m.hue_uuid);
        const aktiv = s ? zustand(m.hue_type, s) : 0;
        if (aktiv !== undefined) updateStatus(m.loxone_name, 'active', aktiv);
    }
}

function ereignis(evt, mapping, updateStatus) {
    if (!['add', 'update', 'delete'].includes(evt.type)) return;
    for (const d of evt.data || []) {
        if (!istSzene(d.type)) continue;
        const aktiv = evt.type === 'delete' ? 0 : zustand(d.type, d);
        if (aktiv === undefined) continue;
        for (const m of mapping) {
            if (m.hue_type === d.type && m.hue_uuid === d.id) {
                updateStatus(m.loxone_name, 'active', aktiv);
            }
        }
    }
}

module.exports = { ressourcen, istSzene, ziele, ausfuehren, initial, ereignis };
