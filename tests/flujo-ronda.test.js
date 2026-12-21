// ============================================================
// TESTS DEL FLUJO DE RONDA (economía y progresión)
// Usa las funciones reales de config.js que aplica combatir.js.
// ============================================================
const test = require('node:test');
const assert = require('node:assert');
const vm = require('vm');
const { mundo } = require('./helpers');

function mundoRonda() {
    return mundo(['js/config.js', 'js/data/pokemon.js']);
}

test('economía: la ronda 1 no da oro; las rondas PvE sí (misma fórmula que PvP)', () => {
    const m = mundoRonda();
    // Ronda 1: arranque, sin oro
    assert.equal(m.calcularGananciaOro(1, 10, true, 0, false, 0).ganancia, 0);
    assert.equal(m.calcularGananciaOro(1, 10, true, 0, true, 0).ganancia, 0);
    // Ronda PvE 6, 30 de oro, victoria, racha 2: 5 + 3 + 1 + 1 = 10
    assert.equal(m.calcularGananciaOro(6, 30, true, 2, true, 0).ganancia, 10);
    // Ronda PvE 12, 30 de oro, victoria, sin racha: 5 + 3 + 1 = 9
    assert.equal(m.calcularGananciaOro(12, 30, true, 0, true, 0).ganancia, 9);
    // PvE perdida: sin +1 de victoria: 5 + 3 = 8
    assert.equal(m.calcularGananciaOro(12, 30, false, 0, true, 0).ganancia, 8);
    // Con moneda extra solo suma si ganas el PvE
    assert.equal(m.calcularGananciaOro(6, 30, true, 0, true, 2).ganancia, 11);
    assert.equal(m.calcularGananciaOro(6, 30, false, 0, true, 2).ganancia, 8);
});

test('economía: 5 base + interés + victoria + racha', () => {
    const m = mundoRonda();
    // Ronda 2, 10 de oro, victoria, sin racha: 5 + 1 + 1 = 7
    assert.equal(m.calcularGananciaOro(2, 10, true, 0, false, 0).ganancia, 7);
    // Derrota: 5 + 1 = 6
    assert.equal(m.calcularGananciaOro(2, 10, false, 0, false, 0).ganancia, 6);
    // Racha +2 → +1
    assert.equal(m.calcularGananciaOro(3, 10, true, 2, false, 0).ganancia, 8);
    // Racha +3 → +2 y +5 → +3
    assert.equal(m.calcularGananciaOro(3, 10, true, 3, false, 0).ganancia, 9);
    assert.equal(m.calcularGananciaOro(3, 10, true, 5, false, 0).ganancia, 10);
    // Rachas negativas
    assert.equal(m.calcularGananciaOro(3, 0, false, -2, false, 0).ganancia, 6);
    assert.equal(m.calcularGananciaOro(3, 0, false, -4, false, 0).ganancia, 7);
});

test('economía: el interés se limita a +3', () => {
    const m = mundoRonda();
    assert.equal(m.calcularGananciaOro(5, 9, false, 0, false, 0).interes, 0);
    assert.equal(m.calcularGananciaOro(5, 10, false, 0, false, 0).interes, 1);
    assert.equal(m.calcularGananciaOro(5, 29, false, 0, false, 0).interes, 2);
    assert.equal(m.calcularGananciaOro(5, 30, false, 0, false, 0).interes, 3);
    assert.equal(m.calcularGananciaOro(5, 90, false, 0, false, 0).interes, 3);
});

test('economía: la moneda extra solo suma al ganar', () => {
    const m = mundoRonda();
    const gana = m.calcularGananciaOro(4, 0, true, 0, false, 2).ganancia;
    const pierde = m.calcularGananciaOro(4, 0, false, 0, false, 2).ganancia;
    assert.equal(gana, 5 + 0 + 1 + 0 + 2);
    assert.equal(pierde, 5);
});

test('flujo de varias rondas: oro, interés y PvE', () => {
    const m = mundoRonda();
    let oro = 10, racha = 0, fase = 1;
    let nivel = 1, exp = 0;
    const costesNivel = vm.runInContext('CONFIG.COSTES_NIVEL', m);

    const rondas = [
        { ronda: 1, win: true, pve: true },   // arranque: 0 oro
        { ronda: 2, win: true, pve: false },  // +7
        { ronda: 3, win: true, pve: false },  // racha 2 → 5+2+1+1 = 9
        { ronda: 4, win: false, pve: false }, // racha 0 → 5+2 = 7
        { ronda: 5, win: true, pve: false },  // 5+2+1 = 8
        { ronda: 6, win: true, pve: true },   // PvE: 5+3+1 = 9 (como una ronda normal)
        { ronda: 7, win: true, pve: false }   // 5+3+1 = 9
    ];

    for (const r of rondas) {
        fase = r.ronda;
        const g = m.calcularGananciaOro(fase, oro, r.win, racha, r.pve, 0).ganancia;
        oro += g;

        // Simulación de la progresión de nivel por ronda (+4 EXP)
        if (!r.pve || r.ronda === 1) {
            exp += 4;
            while (nivel < 8 && exp >= costesNivel[nivel - 1]) {
                exp -= costesNivel[nivel - 1];
                nivel++;
            }
        }

        // Racha: las PvE no cuentan
        if (!r.pve && r.ronda > 1) racha = r.win ? racha + 1 : 0;
    }

    // 10 +0 +7 +7 +8 +9 +9 +9 = 59 (interés y racha al empezar cada ronda)
    assert.equal(oro, 59);
    assert.equal(racha, 2); // ganó rondas 5 y 7; la PvE 6 no cuenta
    // 4 EXP por ronda jugada (6 rondas = 24): nivel 1→2 cuesta 4, 2→3 cuesta 8
    // 24 - 4 - 8 = 12; el siguiente nivel cuesta 20 → nivel 3 con 12/20
    assert.equal(nivel, 3);
    assert.equal(exp, 12);
});

test('getExpNecesaria devuelve el coste del nivel actual', () => {
    const m = mundoRonda();
    const casos = [[1, 4], [2, 8], [3, 20], [7, 60]];
    for (const [nivel, coste] of casos) {
        m.nivelJugador = nivel;
        assert.equal(m.getExpNecesaria(), coste, `nivel ${nivel}`);
    }
});
