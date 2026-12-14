'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const szenen = require('../lib/szenen');

const abend = { hue_type: 'scene', hue_uuid: 'a', loxone_name: 'abend' };
const lesen = { hue_type: 'scene', hue_uuid: 'b', loxone_name: 'lesen' };
const tag = { hue_type: 'smart_scene', hue_uuid: 'c', loxone_name: 'tag' };
const mapping = [abend, lesen, tag];

test('Gleichnamige Szenen in Raum und Zone bleiben unterscheidbar', () => {
    const daten = {
        room: [{ id: 'r', metadata: { name: 'Raum' } }],
        zone: [{ id: 'z', metadata: { name: 'Zone' } }],
        scene: [
            { id: 'a', group: { rid: 'r' }, metadata: { name: 'Abend' } },
            { id: 'b', group: { rid: 'z' }, metadata: { name: 'Abend' } }
        ],
        smart_scene: [{ id: 'c', group: { rid: 'z' }, metadata: { name: 'Tag' } }]
    };
    assert.deepEqual(szenen.ziele(daten), [
        { uuid: 'a', type: 'scene', name: 'Szene · Raum · Abend' },
        { uuid: 'b', type: 'scene', name: 'Szene · Zone · Abend' },
        { uuid: 'c', type: 'smart_scene', name: '24h-Szene · Zone · Tag' }
    ]);
    daten.scene[0].metadata.name = 'Neu';
    assert.deepEqual(szenen.ziele({ ...daten, room: null, smart_scene: null })[0],
        { uuid: 'a', type: 'scene', name: 'Szene · Neu' });
    assert.deepEqual(szenen.ziele({}), []);
});

test('Nur die UUID und die Aktion gehen über die Gruppenwarteschlange an Hue', async () => {
    for (const [ziel, wert, action] of [
        [abend, '1', 'active'], [abend, 'active', 'active'], [abend, 'static', 'static'],
        [abend, 'dynamic', 'dynamic_palette'], [abend, 'dynamic_palette', 'dynamic_palette'],
        [tag, '1', 'activate'], [tag, 'activate', 'activate'],
        [tag, '0', 'deactivate'], [tag, 'deactivate', 'deactivate']
    ]) {
        const queue = [], requests = [];
        const ok = szenen.ausfuehren(ziel, wert, (typ, fn) => {
            assert.equal(typ, 'grouped_light');
            queue.push(fn);
        }, (...args) => requests.push(args));
        assert.equal(ok, true);
        assert.equal(queue.length, 1);
        assert.equal(requests.length, 0);
        await queue[0]();
        assert.deepEqual(requests, [[ziel.hue_type + '/' + ziel.hue_uuid, { recall: { action } }]]);
    }
});

test('Aus-Impuls bei einer normalen Szene schaltet keine Lampen aus', () => {
    assert.equal(szenen.ausfuehren(abend, '0', assert.fail, assert.fail), true);
});

test('Fremde Typen, Werte und Lichteffekte umgehen die Prüfung nicht', () => {
    for (const [ziel, wert] of [[abend, 'fire'], [abend, 'deactivate'], [tag, 'static'],
        [tag, 'dynamic'], [lesen, '100'], [tag, '1/0'], [{ hue_type: 'light' }, '1']]) {
        assert.equal(szenen.ausfuehren(ziel, wert, assert.fail, assert.fail), false);
    }
});

test('Start und Wiederverbindung lesen beide Typen ohne Schreibbefehl', () => {
    const werte = [];
    szenen.initial({
        scene: [{ id: 'a', status: { active: 'static' } }, { id: 'b', status: { active: 'inactive' } }],
        smart_scene: [{ id: 'c', state: 'active' }]
    }, mapping, (...args) => werte.push(args));
    assert.deepEqual(werte, [['abend', 'active', 1], ['lesen', 'active', 0], ['tag', 'active', 1]]);
});

test('Fehlgeschlagene Abfrage und unbekannter Zustand sind kein Aus-Signal', () => {
    szenen.initial({ scene: null, smart_scene: [{ id: 'c' }] }, mapping, assert.fail);
    szenen.initial({ scene: [{ id: 'a', status: { active: 'unknown' } }] }, [abend], assert.fail);
    const werte = [];
    szenen.initial({ scene: [] }, [abend], (...args) => werte.push(args));
    assert.deepEqual(werte, [['abend', 'active', 0]]);
});

test('Szenenwechsel in der App meldet beide Zustände und lässt andere Räume in Ruhe', () => {
    const werte = [];
    szenen.ereignis({ type: 'update', data: [
        { id: 'a', type: 'scene', status: { active: 'inactive' } },
        { id: 'b', type: 'scene', status: { active: 'dynamic_palette' } },
        { id: 'x', type: 'scene', status: { active: 'static' } }
    ] }, mapping, (...args) => werte.push(args));
    assert.deepEqual(werte, [['abend', 'active', 0], ['lesen', 'active', 1]]);
});

test('Zeitplan, Aktivierung und Löschung werden anhand von Typ und UUID zugeordnet', () => {
    const werte = [];
    const melde = (type, d) => szenen.ereignis({ type, data: [d] }, mapping, (...args) => werte.push(args));
    melde('add', { id: 'a', type: 'scene', status: { active: 'static' } });
    melde('update', { id: 'c', type: 'smart_scene', state: 'active' });
    melde('update', { id: 'c', type: 'smart_scene', state: 'inactive' });
    melde('delete', { id: 'a', type: 'scene' });
    assert.deepEqual(werte, [
        ['abend', 'active', 1], ['tag', 'active', 1], ['tag', 'active', 0], ['abend', 'active', 0]
    ]);
});

test('Lampenänderungen, neue Farben und Metadaten allein ändern keinen Szenenstatus', () => {
    szenen.ereignis({ type: 'update', data: [
        { id: 'a', type: 'light', on: { on: false } },
        { id: 'a', type: 'scene', metadata: { name: 'Neu' } },
        { id: 'a', type: 'scene', actions: [] },
        { id: 'a', type: 'smart_scene', state: 'active' },
        { id: 'c', type: 'smart_scene', active_timeslot: {} }
    ] }, mapping, assert.fail);
});
