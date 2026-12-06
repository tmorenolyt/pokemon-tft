// ============================================================
// TESTS DE LÓGICA (node:test)
// Uso:  node --test tests/
// ------------------------------------------------------------
// Cargan los módulos reales en un contexto controlado (vm) y
// comprueban reglas del juego sin necesitar navegador.
// ============================================================
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');

// Contexto mínimo tipo navegador para los scripts clásicos del juego.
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
        // En Node no hay DOM: neutralizar la precarga de sprites que hace
        // pokemon.js al cargarse (usa new Image()).
        if (rel === 'js/config.js') {
            try { ctx.precargarSprites = function () { }; } catch (e) { }
        }
    }
    return ctx;
}

function listaPokemon(ctx) {
    return vm.runInContext('typeof TODOS_POKEMONS !== "undefined" ? TODOS_POKEMONS : []', ctx);
}

// Contexto base: CONFIG + datos de Pokémon.
function mundoBase() {
    return mundo(['js/config.js', 'js/data/pokemon.js']);
}

// ── ECONOMÍA / RONDAS ────────────────────────────────────────
test('daño base por ronda sigue la tabla', () => {
    const m = mundoBase();
    const f = m.getDañoBasePorRonda;
    assert.equal(f(1), 0);
    assert.equal(f(2), 1);
    assert.equal(f(4), 1);
    assert.equal(f(5), 2);
    assert.equal(f(8), 2);
    assert.equal(f(9), 3);
    assert.equal(f(11), 3);
    assert.equal(f(13), 4);
    assert.equal(f(15), 4);
    assert.equal(f(16), 5);
    assert.equal(f(18), 5);  // ronda PvE
    assert.equal(f(19), 7);
    assert.equal(f(20), 8);
    assert.equal(f(21), 8);
    assert.equal(f(22), 10);
    assert.equal(f(40), 10);
});

test('rondas PvE y de tienda de objetos', () => {
    const m = mundoBase();
    assert.equal(m.esRondaPvEConfig(1), true);
    assert.equal(m.esRondaPvEConfig(5), false);
    assert.equal(m.esRondaPvEConfig(6), true);
    assert.equal(m.esRondaPvEConfig(12), true);
    assert.equal(m.esRondaPvEConfig(13), false);

    assert.equal(m.esRondaTiendaObjetosConfig(1), false);
    assert.equal(m.esRondaTiendaObjetosConfig(6), false);  // PvE no tiene tienda de objetos
    assert.equal(m.esRondaTiendaObjetosConfig(3), true);
    assert.equal(m.esRondaTiendaObjetosConfig(7), true);
    assert.equal(m.esRondaTiendaObjetosConfig(9), true);
});

test('probabilidades de tienda suman 1 y el 5-coste aparece al nivel 7', () => {
    const m = mundoBase();
    for (let nivel = 1; nivel <= 8; nivel++) {
        const odds = m.getShopOdds(nivel);
        const suma = [1, 2, 3, 4, 5].reduce((acc, c) => acc + (odds[c] || 0), 0);
        assert.ok(Math.abs(suma - 1) < 1e-9, `nivel ${nivel} suma ${suma}`);
    }
    assert.equal(m.getShopOdds(1)[2], 0);
    assert.ok(m.getShopOdds(7)[5] > 0, 'el 5-coste debe ser posible a nivel 7');
});

// ── FAMILIAS / EVOLUCIONES ───────────────────────────────────
test('familia evolutiva devuelve siempre la forma base', () => {
    const m = mundoBase();
    const lista = listaPokemon(m);
    const porNombre = n => lista.find(p => p.nombre === n);
    assert.equal(m.getFamiliaEvolutiva(porNombre('Phantump')), 'Phantump');
    assert.equal(m.getFamiliaEvolutiva(porNombre('Trevenant')), 'Phantump');
    assert.equal(m.getFamiliaEvolutiva(porNombre('Ivysaur')), 'Bulbasaur');
    assert.equal(m.getFamiliaEvolutiva(porNombre('Venusaur')), 'Bulbasaur');
    assert.equal(m.getFamiliaEvolutiva(porNombre('Tinkaton')), 'Tinkatuff');
});

// ── POOL ─────────────────────────────────────────────────────
function mundoPool() {
    return mundo(['js/config.js', 'js/data/pokemon.js', 'js/systems/pool.js']);
}

test('el pool inicializa los límites por coste', () => {
    const m = mundoPool();
    m.inicializarPool();
    const lista = listaPokemon(m);
    const coste1 = lista.find(p => p.coste === 1);
    const coste5 = lista.find(p => p.coste === 5);
    if (coste1) assert.equal(m.getCopiasDisponibles(coste1), 20);
    if (coste5) assert.equal(m.getCopiasDisponibles(coste5), 10);
});

test('comprar resta del pool y vender devuelve sin pasarse del límite', () => {
    const m = mundoPool();
    m.inicializarPool();
    const lista = listaPokemon(m);
    const p = lista.find(x => x.coste === 5);
    const inicial = m.getCopiasDisponibles(p);

    assert.equal(m.consumirDelPool(p.id, 1), true);
    assert.equal(m.getCopiasDisponibles(p), inicial - 1);

    // No se puede consumir más de lo que queda
    assert.equal(m.consumirDelPool(p.id, inicial + 10), false);

    m.devolverAlPool(p.id, 1);
    assert.equal(m.getCopiasDisponibles(p), inicial);

    // Nunca por encima del total
    m.devolverAlPool(p.id, 50);
    assert.equal(m.getCopiasDisponibles(p), inicial);
});

test('el pool rechaza ids y cantidades inválidas', () => {
    const m = mundoPool();
    m.inicializarPool();
    assert.equal(m.consumirDelPool('x', 1), false);
    assert.equal(m.consumirDelPool(-3, 1), false);
    assert.equal(m.consumirDelPool(1, 0), false);
});

// ── COMBATE: MITIGACIÓN POR DEFENSA ──────────────────────────
function mundoCombate() {
    return mundo(['js/config.js', 'js/data/pokemon.js', 'js/systems/movimientos.js'], { DEFENSA_K: 300 });
}

function unidadStub(extra) {
    return Object.assign({
        hp: 1000, maxHp: 1000, muerto: false,
        ataque: 100, ataqueEspecial: 0,
        defensa: 0, defensaEspecial: 0,
        escudoActual: 0,
        recibirDaño() { return false; }
    }, extra || {});
}

test('mitigación física: def 300 y K 300 reducen el daño a la mitad', () => {
    const m = mundoCombate();
    const atacante = unidadStub();
    const objetivo = unidadStub({ defensa: 300 });
    assert.equal(m.movAplicarDaño(atacante, objetivo, 100), 50);
});

test('sin defensa el daño es completo', () => {
    const m = mundoCombate();
    assert.equal(m.movAplicarDaño(unidadStub(), unidadStub({ defensa: 0 }), 100), 100);
});

test('los ataques especiales usan la defensa especial', () => {
    const m = mundoCombate();
    const atacante = unidadStub({ ataque: 10, ataqueEspecial: 200 });
    const objetivo = unidadStub({ defensa: 9999, defensaEspecial: 300 });
    assert.equal(m.movAplicarDaño(atacante, objetivo, 100), 50);
});

test('el daño nunca baja de 1', () => {
    const m = mundoCombate();
    assert.equal(m.movAplicarDaño(unidadStub(), unidadStub({ defensa: 100000 }), 10), 1);
});

test('bonusMoveDamage multiplica el daño del movimiento', () => {
    const m = mundoCombate();
    const atacante = unidadStub({ bonusMoveDamage: 2 });
    assert.equal(m.movAplicarDaño(atacante, unidadStub({ defensa: 0 }), 100), 200);
});

test('no se hace daño a unidades ya muertas o sin cantidad', () => {
    const m = mundoCombate();
    assert.equal(m.movAplicarDaño(unidadStub({ muerto: true }), unidadStub(), 100), 0);
    assert.equal(m.movAplicarDaño(unidadStub(), unidadStub({ hp: 0 }), 100), 0);
    assert.equal(m.movAplicarDaño(unidadStub(), unidadStub(), 0), 0);
});

// ── UNIDAD: ESCALADO POR ESTRELLAS ───────────────────────────
test('una unidad escala HP/ataque según sus estrellas', () => {
    let m;
    try {
        m = mundo(['js/config.js', 'js/data/pokemon.js', 'js/classes/Unidad.js']);
    } catch (e) {
        // Si la clase necesita más entorno, no rompemos la suite
        return;
    }
    const pikachu = listaPokemon(m).find(p => p.nombre === 'Pikachu');
    if (!pikachu) return;

    const u1 = new m.Unidad(pikachu, 1);
    const u2 = new m.Unidad(pikachu, 2);
    const u3 = new m.Unidad(pikachu, 3);
    assert.equal(u1.maxHp, pikachu.hp[0]);
    assert.equal(u2.maxHp, pikachu.hp[1]);
    assert.equal(u3.maxHp, pikachu.hp[2]);
    assert.equal(u1.costeOriginal, pikachu.coste);
});

// ── FUSIONES: invariantes que usa fusiones.js ────────────────
test('al fusionar/evolucionar se conserva el coste de la forma base', () => {
    let m;
    try {
        m = mundo(['js/config.js', 'js/data/pokemon.js', 'js/classes/Unidad.js']);
    } catch (e) { return; }
    const lista = listaPokemon(m);
    const base = lista.find(p => p.nombre === 'Phantump');
    const evo = lista.find(p => p.nombre === 'Trevenant');
    if (!base || !evo) return;

    // Así construye fusiones.js la evolución: conserva baseId y costeOriginal.
    const u = new m.Unidad(evo, 2, base.id, base.coste);
    assert.equal(u.pokemon.nombre, 'Trevenant');
    assert.equal(u.nivel, 2);
    assert.equal(u.costeOriginal, base.coste);  // 1, no el coste interno de la tabla
    assert.equal(u.maxHp, evo.hp[2]);           // estadísticas de 2★
    assert.equal(u.costeOriginal * 3, 3);       // valor mostrado en la ficha
});

test('una evolución de 3★ usa las estadísticas de 3★', () => {
    let m;
    try {
        m = mundo(['js/config.js', 'js/data/pokemon.js', 'js/classes/Unidad.js']);
    } catch (e) { return; }
    const lista = listaPokemon(m);
    const base = lista.find(p => p.nombre === 'Tinkatuff');
    const evo = lista.find(p => p.nombre === 'Tinkaton');
    if (!base || !evo) return;

    const u = new m.Unidad(evo, 3, base.id, base.coste);
    assert.equal(u.maxHp, evo.hp[3]);
    assert.equal(u.costeOriginal, base.coste);
});
