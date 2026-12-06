// Utilidades compartidas por los tests: cargan scripts clásicos del juego
// en un contexto vm con un DOM mínimo.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');

function mundo(archivos, extra) {
    const ctx = Object.assign({
        window: null,
        console: { log() { }, warn() { }, error() { }, info() { } },
        performance: { now: () => 0 },
        document: {
            getElementById: () => null,
            querySelector: () => null,
            querySelectorAll: () => [],
            createElement: () => ({ style: {}, classList: { add() { }, remove() { } }, appendChild() { }, addEventListener() { } }),
            addEventListener() { },
            body: { classList: { add() { }, remove() { }, contains: () => false }, style: { setProperty() { } }, appendChild() { } }
        },
        localStorage: { getItem: () => null, setItem() { }, removeItem() { }, clear() { } },
        setTimeout, clearTimeout, setInterval, clearInterval
    }, extra || {});
    ctx.window = ctx;
    vm.createContext(ctx);
    for (const rel of archivos) {
        vm.runInContext(fs.readFileSync(path.join(ROOT, rel), 'utf8'), ctx, { filename: rel });
        if (rel === 'js/config.js') {
            try { ctx.precargarSprites = function () { }; } catch (e) { }
        }
    }
    return ctx;
}

function listaPokemon(ctx) {
    return vm.runInContext('typeof TODOS_POKEMONS !== "undefined" ? TODOS_POKEMONS : []', ctx);
}

module.exports = { ROOT, mundo, listaPokemon };
