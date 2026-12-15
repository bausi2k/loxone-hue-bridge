'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { rueckmeldung } = require('../lib/szenen');

const abend = { name: 'wohnen', id: 2, rtype: 'scene', rid: 'a' };
const lesen = { name: 'wohnen', id: 3, rtype: 'scene', rid: 'b' };
const tag = { name: 'essen', id: 2, rtype: 'smart_scene', rid: 'c' };
const szene = (id, active) => ({ type: 'scene', id, status: { active } });

function aufzeichnen(ziele = [abend, lesen, tag]) {
    const werte = [];
    const sync = rueckmeldung(ziele, (...args) => werte.push(args));
    return { ...sync, werte };
}

test('Start liest die Hue-Zustände je Name und Stimmungs-ID', () => {
    const s = aufzeichnen();
    s.initial({ scene: [szene('a', 'static'), szene('b', 'inactive')],
        smart_scene: [{ id: 'c', state: 'active' }] });
    assert.deepEqual(s.werte, [['wohnen', 2, 1], ['wohnen', 3, 0], ['essen', 2, 1]]);
});

test('Szenenwechsel aus der App meldet nur geänderte Werte', () => {
    const s = aufzeichnen();
    s.ereignis({ type: 'add', data: [szene('a', 'dynamic_palette')] });
    s.ereignis({ type: 'update', data: [szene('a', 'static')] });
    s.ereignis({ type: 'update', data: [szene('a', 'inactive'), szene('b', 'static')] });
    assert.deepEqual(s.werte, [['wohnen', 2, 1], ['wohnen', 2, 0], ['wohnen', 3, 1]]);
});

test('Ein später Startabruf überschreibt kein Ereignis, auch keine Löschung', () => {
    const s = aufzeichnen();
    s.ereignis({ type: 'delete', data: [{ type: 'scene', id: 'b' }] });
    s.ereignis({ type: 'update', data: [szene('a', 'static')] });
    s.initial({ scene: [szene('b', 'static')], smart_scene: [{ id: 'c', state: 'inactive' }] });
    assert.deepEqual(s.werte, [['wohnen', 3, 0], ['wohnen', 2, 1], ['essen', 2, 0]]);
});

test('Teilupdates und fehlgeschlagene Abfragen melden kein falsches Aus', () => {
    const s = aufzeichnen();
    s.initial({ scene: null });
    s.ereignis({ type: 'update', data: [{ type: 'scene', id: 'a', metadata: { name: 'Neu' } },
        { type: 'light', id: 'a', on: { on: false } }, szene('b', 'unknown')] });
    assert.deepEqual(s.werte, []);
    s.initial({ scene: [] });
    assert.deepEqual(s.werte, [['wohnen', 2, 0], ['wohnen', 3, 0]]);
});

test('Alle Zuordnungen derselben Szene erhalten die Meldung, reservierte IDs nie', () => {
    const s = aufzeichnen([abend, { ...abend, name: 'lesen', id: 98 },
        ...[-3, -1, 0, 99].map(id => ({ ...abend, id }))]);
    s.ereignis({ type: 'update', data: [szene('a', 'static')] });
    assert.deepEqual(s.werte, [['wohnen', 2, 1], ['lesen', 98, 1]]);
});

test('Smart Scene und normale Szene mit derselben Kennung bleiben getrennt', () => {
    const s = aufzeichnen([tag, { ...abend, rid: tag.rid }]);
    s.ereignis({ type: 'update', data: [{ type: 'smart_scene', id: 'c', state: 'active' }] });
    s.ereignis({ type: 'delete', data: [{ type: 'smart_scene', id: 'c' }] });
    assert.deepEqual(s.werte, [['essen', 2, 1], ['essen', 2, 0]]);
});

test('Nach dem Beenden sendet eine alte Zuordnung keine Rückmeldungen mehr', () => {
    const s = aufzeichnen();
    s.beenden();
    s.ereignis({ type: 'update', data: [szene('b', 'static')] });
    s.initial({ scene: [], smart_scene: [] });
    assert.deepEqual(s.werte, []);
});
