'use strict';

// Plancksche Kurve nach Kang et al. (2002), hier auf 2000–6500 K begrenzt.
// Hue erwartet bei einem Verlauf pro Punkt xy, keinen einzelnen Mirek-Wert.
function farbpunkt(kelvin) {
    const t = 1000 / kelvin;
    const x = kelvin <= 4000
        ? -0.2661239 * t ** 3 - 0.2343580 * t ** 2 + 0.8776956 * t + 0.179910
        : -3.0258469 * t ** 3 + 2.1070379 * t ** 2 + 0.2226347 * t + 0.240390;
    let y;
    if (kelvin <= 2222) {
        y = -1.1063814 * x ** 3 - 1.34811020 * x ** 2 + 2.18555832 * x - 0.20219683;
    } else if (kelvin <= 4000) {
        y = -0.9549476 * x ** 3 - 1.37418593 * x ** 2 + 2.09137015 * x - 0.16748867;
    } else {
        y = 3.0817580 * x ** 3 - 5.87338670 * x ** 2 + 3.75112997 * x - 0.37001483;
    }
    return { color: { xy: { x: Number(x.toFixed(5)), y: Number(y.toFixed(5)) } } };
}

// Vor dem Einreihen des normalen Weißbefehls aufrufen. Bei fehlender
// Unterstützung bleibt dieser selbst der Fallback, ohne zweiten Schreibzugriff.
function mitWarmweissVerlauf(licht, befehl, kelvin) {
    const g = licht?.gradient;
    if (licht?.type !== 'light' || !Number.isInteger(g?.points_capable) ||
        !Array.isArray(g.mode_values) || !g.mode_values.includes('interpolated_palette')) {
        return befehl;
    }
    if (!Array.isArray(kelvin) || kelvin.length < 2 || kelvin.length > g.points_capable) {
        return befehl;
    }
    for (const k of kelvin) {
        if (!Number.isInteger(k) || k < 2000 || k > 6500) return befehl;
    }
    if (!Number.isInteger(befehl?.color_temperature?.mirek) ||
        befehl.on?.on === false || befehl.dimming?.brightness === 0 ||
        befehl.color || befehl.gradient || befehl.effects || befehl.effects_v2 ||
        befehl.timed_effects || befehl.alert || befehl.signaling) {
        return befehl;
    }
    const { color_temperature, ...rest } = befehl;
    return {
        ...rest,
        gradient: { mode: 'interpolated_palette', points: kelvin.map(farbpunkt) }
    };
}

module.exports = { mitWarmweissVerlauf };
