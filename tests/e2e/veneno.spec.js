// ============================================================
// E2E · Sinergia Veneno (carta original):
//   2 → veneno infinito y acumulable
//   3 → daño de veneno +100%
//   4 → daño de veneno +250%
//   5 → cada 2 s un rival al azar recibe Veneno Grave (+280/s)
//   6 → Veneno Grave más frecuente (1 s) y daño de veneno fijo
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

const CREAR_FN = `function crear(nombre, i, lado, chips) {
    const p = TODOS_POKEMONS.find(x => x.nombre === nombre);
    const u = new Unidad(p, 1, p.id, p.coste);
    u.equipo = lado; u._indiceActual = i; u._indiceTablero = lado;
    const c = coordsDesdeIndice(i, lado);
    u._filaGlobal = c._filaGlobal; u._colGlobal = c._colGlobal;
    u.objetos = chips ? ['Chip Veneno'] : [];
    u.actualizarStats();
    u.hp = u.maxHp;
    return u;
}`;

test('Veneno: niveles 5 y 6 activan Veneno Grave y daño fijo', async ({ page }) => {
    test.setTimeout(90000);
    await abrirPartida(page);

    const res = await page.evaluate((crearFn) => {
        eval(crearFn);
        function montar(chips) {
            for (let i = 0; i < 20; i++) { tablero[i] = null; enemyBoard[i] = null; }
            tablero[0] = crear('Bulbasaur', 0, 'player', chips >= 1);
            tablero[1] = crear('Arbok', 1, 'player', chips >= 2);
            tablero[2] = crear('Haunter', 2, 'player', chips >= 3);
            aplicarSinergias();
            const s = getSinergiasActivas();
            const u = tablero[0];
            return {
                nivel: s.types['Veneno'] ? s.types['Veneno'].nivel : null,
                flags: {
                    inf: u.poisonInfinite,
                    stack: u.poisonStackable,
                    mult: u.poisonDamageMultiplier,
                    badly: u.badlyPoison,
                    badlyDmg: u.badlyPoisonDamage,
                    fixed: u.fixedDamage
                }
            };
        }
        return { n5: montar(2), n6: montar(3) };
    }, CREAR_FN);

    expect(res.n5.nivel).toBe(5);
    expect(res.n5.flags.inf).toBe(true);
    expect(res.n5.flags.stack).toBe(true);
    expect(res.n5.flags.mult).toBe(3.5);
    expect(res.n5.flags.badly).toBe(true);
    expect(res.n5.flags.badlyDmg).toBe(280);
    expect(res.n5.flags.fixed).toBe(false);

    expect(res.n6.nivel).toBe(6);
    expect(res.n6.flags.fixed).toBe(true);
});

test('Veneno: con sinergia el veneno es infinito, apilable y ×3.5', async ({ page }) => {
    test.setTimeout(90000);
    await abrirPartida(page);

    const res = await page.evaluate((crearFn) => {
        eval(crearFn);
        for (let i = 0; i < 20; i++) { tablero[i] = null; enemyBoard[i] = null; }
        tablero[0] = crear('Bulbasaur', 0, 'player', true);
        tablero[1] = crear('Arbok', 1, 'player', true);
        tablero[2] = crear('Haunter', 2, 'player', false);
        aplicarSinergias();

        const atacante = tablero[0];
        const victima = crear('Snorlax', 0, 'enemy', false);
        enemyBoard[0] = victima;

        movAplicarVeneno(victima, 30, 5, atacante);
        movAplicarVeneno(victima, 30, 5, atacante);
        const stacks = victima.poisonStacks.map(s => ({ d: s.daño, dur: s.tiempoRestante, mult: s.multiplicador }));

        const hpAntes = victima.hp;
        procesarVeneno(victima, 1);
        const dano = hpAntes - victima.hp;

        // Sin sinergia: repetir el mismo veneno refresca, no apila.
        const normal = new Unidad(TODOS_POKEMONS.find(x => x.nombre === 'Machop'), 1, 66, 1);
        normal.actualizarStats();
        const v2 = crear('Machop', 1, 'enemy', false);
        movAplicarVeneno(v2, 30, 5, normal);
        movAplicarVeneno(v2, 30, 5, normal);

        return {
            stacks,
            dano,
            sinSinergia: {
                n: v2.poisonStacks.length,
                dur: v2.poisonStacks[0] ? v2.poisonStacks[0].tiempoRestante : null
            }
        };
    }, CREAR_FN);

    expect(res.stacks.length).toBe(2);
    expect(res.stacks[0].dur).toBe(Infinity);
    expect(res.stacks[0].mult).toBe(3.5);
    expect(res.dano).toBe(210); // 2 stacks × 30 × 3.5
    expect(res.sinSinergia.n).toBe(1);
    expect(res.sinSinergia.dur).toBe(5);
});

test('Veneno Grave: +280 de daño por segundo y persiste', async ({ page }) => {
    test.setTimeout(90000);
    await abrirPartida(page);

    const res = await page.evaluate((crearFn) => {
        eval(crearFn);
        for (let i = 0; i < 20; i++) { tablero[i] = null; enemyBoard[i] = null; }
        const v = crear('Snorlax', 0, 'enemy', false);
        aplicarVenenoGrave(v, 280);
        const hp0 = v.hp;
        procesarVeneno(v, 1);
        return {
            dano: hp0 - v.hp,
            stacks: v.poisonStacks.length,
            dur: v.poisonStacks[0] ? v.poisonStacks[0].tiempoRestante : null
        };
    }, CREAR_FN);

    expect(res.dano).toBe(280);
    expect(res.stacks).toBe(1);
    expect(res.dur).toBe(Infinity);
});

test('Veneno 5: en combate se aplica Veneno Grave a un rival', async ({ page }) => {
    test.setTimeout(90000);
    await abrirPartida(page);

    await page.evaluate((crearFn) => {
        eval(crearFn);
        for (let i = 0; i < 20; i++) { tablero[i] = null; enemyBoard[i] = null; }
        tablero[0] = crear('Bulbasaur', 0, 'player', true);
        tablero[1] = crear('Arbok', 1, 'player', true);
        tablero[2] = crear('Haunter', 2, 'player', false);
        enemyBoard[0] = crear('Snorlax', 0, 'enemy', false);
        enemyBoard[1] = crear('Snorlax', 1, 'enemy', false);
        aplicarSinergias(); aplicarSinergiasEnemigo();
        combatir();
    }, CREAR_FN);

    await page.waitForFunction(() => (window.rivales || []).some(u => (u.poisonStacks || []).some(s => s && s.daño === 280)), null, { timeout: 30000 });
    const stacks = await page.evaluate(() => (window.rivales || []).reduce((n, u) => n + (u.poisonStacks || []).filter(s => s && s.daño === 280).length, 0));
    expect(stacks).toBeGreaterThan(0);
});
