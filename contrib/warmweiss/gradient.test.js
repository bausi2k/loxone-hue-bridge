'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { mitWarmweissVerlauf } = require('./gradient');

const licht = {
    type: 'light',
    gradient: { points_capable: 5, mode_values: ['segmented_palette', 'interpolated_palette'] }
};
const weiss = Object.freeze({
    on: { on: true }, dimming: { brightness: 43 },
    color_temperature: { mirek: 275 }, dynamics: { duration: 600 }
});
const kelvin = [3000, 3300, 3636, 3950, 4300];

test('Fünf Weißtöne ersetzen nur die Farbtemperatur im selben Hue-Befehl', () => {
    const body = mitWarmweissVerlauf(licht, weiss, kelvin);
    assert.deepEqual(body, {
        on: { on: true }, dimming: { brightness: 43 }, dynamics: { duration: 600 },
        gradient: {
            mode: 'interpolated_palette',
            points: [
                [0.43658, 0.40417], [0.41695, 0.39639], [0.39804, 0.38702],
                [0.38277, 0.37814], [0.36806, 0.36863]
            ].map(([x, y]) => ({ color: { xy: { x, y } } }))
        }
    });
});

test('Richtung, Randwerte und Abschnittsgrenzen bleiben erhalten', () => {
    const body = mitWarmweissVerlauf(licht, weiss, [6500, 4000, 2222, 2000]);
    assert.deepEqual(body.gradient.points.map(p => p.color.xy.x), [0.31349, 0.38053, 0.50319, 0.52690]);
});

test('Ohne passendes Einzellicht oder Modus bleibt der Weißbefehl unverändert', () => {
    for (const ziel of [null, {}, { ...licht, type: 'grouped_light' },
        { type: 'light', gradient: { ...licht.gradient, points_capable: 3 } },
        { type: 'light', gradient: { points_capable: 5, mode_values: ['segmented_palette'] } }]) {
        assert.equal(mitWarmweissVerlauf(ziel, weiss, kelvin), weiss);
    }
});

test('Keine stillschweigende Kürzung, Auffüllung oder Umwandlung von Text', () => {
    for (const stops of [undefined, [], [3000], Array(2), [2000, '3000'], [2000, NaN],
        [1999, 4000], [3000, 6501], [3000, 4000.5], [...kelvin, 5000]]) {
        assert.equal(mitWarmweissVerlauf(licht, weiss, stops), weiss);
    }
});

test('Aus, Dimmen, Farbe, Effekte, Signale und vorhandene Verläufe bleiben unverändert', () => {
    for (const cmd of [{ on: { on: false } }, { ...weiss, on: { on: false } },
        { dimming: { brightness: 70 } }, { ...weiss, dimming: { brightness: 0 } },
        { ...weiss, color: {} }, { ...weiss, effects: {} }, { ...weiss, effects_v2: {} },
        { ...weiss, signaling: {} }, { ...weiss, alert: {} }, { ...weiss, gradient: {} }]) {
        assert.equal(mitWarmweissVerlauf(licht, cmd, kelvin), cmd);
    }
});
