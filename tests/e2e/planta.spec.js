// ============================================================
// E2E · Sinergia Planta (carta original):
//  2 → +5% HP, 1% HP/s, +2 puntos por aliado caído
//  ...
//  5 → +20% HP, 4% HP/s, +5 puntos, +1% MaxHP básico, +10% MaxHP movimiento
//  6 → +25% HP, 5% HP/s, +6 puntos, +1% MaxHP básico, +15% MaxHP movimiento
//      y CAMPO DE HIERBA (4% HP/s a todos los aliados)
// ============================================================
const { test, expect } = require('@playwright/test');

async function abrirPartida(page) {
    await page.addInitScript(() => {
        localStorage.setItem('tutorial1jVisto', '1');
        localStorage.setItem('pktft_perfil_v1', JSON.stringify({
            nombre: 'Tester', avatar: 'rojo', titulo: 'Entrenador',
            frase: 'Hola', insignias: [], emote: '😀', efecto: 'ninguno',
            mapa: 'auto', colorBorde: '#4dd4f7'
        }));
    });
    await page.goto('/');
    await page.click('#miBtnJugar');
    await page.click('#jmRapida');
    await page.locator('#btnJugar').click();
    await page.locator('#playerBoard .board-cell').first().waitFor({ state: 'visible', timeout: 15000 });
    await page.evaluate(() => { initModoCreativo(); cerrarPanelCreativo(); });
    await page.waitForTimeout(1100);
}

test('Planta: niveles 5 y 6 aplican HP, regen, daño MaxHP y Campo de Hierba', async ({ page }) => {
    test.setTimeout(90000);
    await abrirPartida(page);

    const res = await page.evaluate(() => {
        function crear(nombre, i, chips) {
            const p = (typeof TODOS_POKEMONS !== 'undefined' ? TODOS_POKEMONS : POKEMONS)
                .find(x => x.nombre === nombre);
            const u = new Unidad(p, 1, p.id, p.coste);
            u.equipo = 'player'; u._indiceActual = i; u._indiceTablero = 'player';
            u._filaGlobal = Math.floor(i / 4); u._colGlobal = i % 4;
            u.objetos = chips ? ['Chip Planta'] : [];
            u.actualizarStats();
            u.hp = u.maxHp;
            return u;
        }
        const poner = (chips) => {
            for (let i = 0; i < 20; i++) { tablero[i] = null; enemyBoard[i] = null; }
            tablero[0] = crear('Bulbasaur', 0, chips);
            tablero[1] = crear('Phantump', 1, false);
            tablero[2] = crear('Leafeon', 2, false);
            tablero[3] = crear('Rowlet', 3, false);
            tablero[4] = crear('Gossifleur', 4, false);
            tablero[5] = crear('Snorlax', 5, false); // no Planta: el campo le cura igual
            aplicarSinergias();
            const s = getSinergiasActivas();
            return { nivel: s.types['Planta'] ? s.types['Planta'].nivel : null };
        };

        // Nivel 5: 5 familias + 0 chips
        const s5 = poner(false);
        const n5 = {
            nivel: s5.nivel,
            bulb: {
                hp: tablero[0].maxHp,
                regen: tablero[0].regenPerSecond,
                maxDmg: tablero[0].maxHpDamage,
                moveDmg: tablero[0].moveMaxHpDamage,
                field: tablero[0].grassyField,
                fieldHeal: tablero[0].grassyFieldHeal
            },
            snorlaxFieldHeal: tablero[5].grassyFieldHeal
        };

        // Nivel 6: +1 chip
        const s6 = poner(true);
        const n6 = {
            nivel: s6.nivel,
            bulb: {
                hp: tablero[0].maxHp,
                regen: tablero[0].regenPerSecond,
                revive: tablero[0].revivePoints,
                maxDmg: tablero[0].maxHpDamage,
                moveDmg: tablero[0].moveMaxHpDamage,
                field: tablero[0].grassyField,
                fieldHeal: tablero[0].grassyFieldHeal
            },
            phantumpFieldHeal: tablero[1].grassyFieldHeal,
            snorlaxFieldHeal: tablero[5].grassyFieldHeal
        };
        return { n5, n6 };
    });

    // Nivel 5: sin campo, +10% MaxHP en movimientos
    expect(res.n5.nivel).toBe(5);
    expect(res.n5.bulb.hp).toBe(Math.floor(600 * 1.20));
    expect(res.n5.bulb.regen).toBe(0.04);
    expect(res.n5.bulb.maxDmg).toBe(0.01);
    expect(res.n5.bulb.moveDmg).toBe(0.10);
    expect(res.n5.bulb.field).toBe(false);
    expect(res.n5.bulb.fieldHeal).toBe(0);
    expect(res.n5.snorlaxFieldHeal).toBe(0);

    // Nivel 6: campo activo para TODOS los aliados y +15% MaxHP en movimientos
    expect(res.n6.nivel).toBe(6);
    expect(res.n6.bulb.hp).toBe(Math.floor(600 * 1.25));
    expect(res.n6.bulb.regen).toBe(0.05);
    expect(res.n6.bulb.revive).toBe(6);
    expect(res.n6.bulb.maxDmg).toBe(0.01);
    expect(res.n6.bulb.moveDmg).toBe(0.15);
    expect(res.n6.bulb.field).toBe(true);
    expect(res.n6.bulb.fieldHeal).toBe(0.04);
    expect(res.n6.phantumpFieldHeal).toBe(0.04);
    expect(res.n6.snorlaxFieldHeal).toBe(0.04);
});

test('Planta 6: Campo de Hierba visible en combate y cura 4% HP/s', async ({ page }) => {
    test.setTimeout(90000);
    await abrirPartida(page);

    await page.evaluate(() => {
        function crear(nombre, i, lado, chips) {
            const p = (typeof TODOS_POKEMONS !== 'undefined' ? TODOS_POKEMONS : POKEMONS)
                .find(x => x.nombre === nombre);
            const u = new Unidad(p, 1, p.id, p.coste);
            u.equipo = lado; u._indiceActual = i; u._indiceTablero = lado;
            const c = (typeof coordsDesdeIndice === 'function')
                ? coordsDesdeIndice(i, lado)
                : { _filaGlobal: Math.floor(i / 4), _colGlobal: lado === 'player' ? i % 4 : 4 + (i % 4) };
            u._filaGlobal = c._filaGlobal; u._colGlobal = c._colGlobal;
            u.objetos = chips ? ['Chip Planta'] : [];
            u.actualizarStats();
            u.hp = u.maxHp;
            return u;
        }
        for (let i = 0; i < 20; i++) { tablero[i] = null; enemyBoard[i] = null; }
        tablero[0] = crear('Bulbasaur', 0, 'player', true);
        tablero[1] = crear('Phantump', 1, 'player', false);
        tablero[2] = crear('Leafeon', 2, 'player', false);
        tablero[3] = crear('Rowlet', 3, 'player', false);
        tablero[4] = crear('Gossifleur', 4, 'player', false);
        for (let i = 0; i < 3; i++) enemyBoard[i] = crear('Snorlax', i, 'enemy', false);
        aplicarSinergias(); aplicarSinergiasEnemigo();
        combatir();
    });
    await page.waitForTimeout(1500);

    const campo = await page.evaluate(() => ({
        lado: window._campoHierbaLado,
        camposVfx: {
            capas: document.querySelectorAll('.campo-hierba-capa').length,
            ancho: (function () { const e = document.querySelector('.campo-hierba-capa'); return e ? e.getBoundingClientRect().width : 0; })(),
            hojas: document.querySelectorAll('.campo-hierba-hoja').length
        },
        fieldHeal: (window.jugadores || []).map(u => u.grassyFieldHeal)
    }));

    expect(campo.lado.player).toBe(true);
    expect(campo.lado.enemy).toBe(false);
    expect(campo.camposVfx.capas).toBe(1);
    expect(campo.camposVfx.ancho).toBeGreaterThan(20);
    expect(campo.camposVfx.hojas).toBeGreaterThan(0);
    campo.fieldHeal.forEach(v => expect(v).toBe(0.04));

    // Curación determinista: solo cura a los aliados dentro del área 3×3.
    const curacion = await page.evaluate(() => {
        const centros = window._campoHierbaCentros || {};
        const c = centros.player;
        const lista = window.jugadores || [];
        const dentroDeArea = (u) => c && u && Math.abs(u._filaGlobal - c.fila) <= 1 && Math.abs(u._colGlobal - c.col) <= 1;
        const u = lista.find(x => x && x.hp > 0 && dentroDeArea(x));
        if (!u) return null;
        u.grassyFieldHeal = 0.04;
        u.regenPerSecond = 0; // aislar el campo
        u.hp = Math.floor(u.maxHp * 0.5);
        const antes = u.hp;
        for (let k = 0; k < 8; k++) procesarRegeneracion(u, 0.25);

        // Una unidad fuera del área no debe recibir la curación del campo.
        const fuera = lista.find(x => x && x !== u && x.hp > 0 && !dentroDeArea(x));
        let healFuera = 0;
        if (fuera) {
            fuera.grassyFieldHeal = 0.04;
            fuera.regenPerSecond = 0;
            fuera.hp = Math.floor(fuera.maxHp * 0.5);
            const a = fuera.hp;
            for (let k = 0; k < 8; k++) procesarRegeneracion(fuera, 0.25);
            healFuera = fuera.hp - a;
        }

        return { heal: u.hp - antes, esperado: Math.floor(u.maxHp * 0.04) * 2, healFuera };
    });
    expect(curacion).not.toBeNull();
    expect(curacion.heal).toBeGreaterThanOrEqual(curacion.esperado - 2);
    expect(curacion.heal).toBeLessThanOrEqual(curacion.esperado + 2);
    expect(curacion.healFuera).toBe(0);
});

test('Planta 6: el Campo de Hierba cubre 3×3 alrededor de D2', async ({ page }) => {
    test.setTimeout(60000);
    await abrirPartida(page);

    const info = await page.evaluate(() => {
        window._campoHierbaCentros = { player: { fila: 1, col: 3 } }; // D2
        window._campoHierbaLado = { player: true, enemy: false };
        renderizarTablero('player', []);
        renderizarTablero('enemy', []);
        const capa = document.querySelector('.campo-hierba-capa');
        if (!capa) return { capa: false };
        const rc = capa.getBoundingClientRect();
        const rect = (el) => { const b = el.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; };
        const coords = ['C1', 'D1', 'E1', 'C2', 'D2', 'E2', 'C3', 'D3', 'E3'];
        const celdas = coords.map(coord => {
            const lado = (coord[0] <= 'D') ? 'playerBoard' : 'enemigoBoard';
            const c = document.getElementById(lado).querySelector('.board-cell[data-coord="' + coord + '"]');
            return c ? rect(c) : null;
        }).filter(Boolean);
        return {
            capa: true,
            capaRect: { l: rc.left, t: rc.top, r: rc.right, b: rc.bottom },
            celdas,
            hojas: capa.querySelectorAll('.campo-hierba-hoja').length
        };
    });

    expect(info.capa).toBe(true);
    // El área ocupa las 9 casillas (C1..E3), incluyendo D2.
    const minL = Math.min(...info.celdas.map(c => c.l));
    const minT = Math.min(...info.celdas.map(c => c.t));
    const maxR = Math.max(...info.celdas.map(c => c.r));
    const maxB = Math.max(...info.celdas.map(c => c.b));
    expect(info.celdas.length).toBe(9);
    expect(info.capaRect.l).toBeLessThanOrEqual(minL);
    expect(info.capaRect.t).toBeLessThanOrEqual(minT);
    expect(info.capaRect.r).toBeGreaterThanOrEqual(maxR);
    expect(info.capaRect.b).toBeGreaterThanOrEqual(maxB);
    expect(info.hojas).toBeGreaterThan(0);

    await page.evaluate(() => {
        window._campoHierbaCentros = null;
        window._campoHierbaLado = null;
        if (typeof renderizar === 'function') renderizar();
    });
});
