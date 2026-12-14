// ============================================================
// E2E · Sinergia Volador (carta original):
//   2 → Barrera de Viento: -20% daño 3s cada 6s
//   3 → + Ráfaga: +20% Vel. Ataque 3s cada 6s
//   4 → + Remolino al inicio: daño y -40% Vel. 3s a rivales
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

const CREAR_FN = `function crear(nombre, i, lado) {
    const p = TODOS_POKEMONS.find(x => x.nombre === nombre);
    const u = new Unidad(p, 1, p.id, p.coste);
    u.equipo = lado; u._indiceActual = i; u._indiceTablero = lado;
    const c = coordsDesdeIndice(i, lado);
    u._filaGlobal = c._filaGlobal; u._colGlobal = c._colGlobal;
    u.objetos = [];
    u.actualizarStats();
    u.hp = u.maxHp;
    return u;
}`;

test('Volador: niveles 2, 3 y 4 activan Barrera, Ráfaga y Remolino', async ({ page }) => {
    test.setTimeout(90000);
    await abrirPartida(page);

    const res = await page.evaluate((crearFn) => {
        eval(crearFn);
        function montar(n) {
            for (let i = 0; i < 20; i++) { tablero[i] = null; enemyBoard[i] = null; }
            const nombres = ['Zapdos', 'Dragonite', 'Gyarados', 'Ho-Oh'];
            for (let i = 0; i < n; i++) tablero[i] = crear(nombres[i], i, 'player');
            aplicarSinergias();
            const s = getSinergiasActivas();
            const v = s.types['Volador'];
            return v ? {
                nivel: v.nivel,
                barrier: !!v.bonus.windBarrier,
                gust: !!v.bonus.windGust,
                whirl: !!v.bonus.whirlwind
            } : null;
        }
        return { n2: montar(2), n3: montar(3), n4: montar(4) };
    }, CREAR_FN);

    expect(res.n2.nivel).toBe(2);
    expect(res.n2.barrier).toBe(true);
    expect(res.n2.gust).toBe(false);
    expect(res.n2.whirl).toBe(false);

    expect(res.n3.nivel).toBe(3);
    expect(res.n3.barrier).toBe(true);
    expect(res.n3.gust).toBe(true);
    expect(res.n3.whirl).toBe(false);

    expect(res.n4.nivel).toBe(4);
    expect(res.n4.barrier).toBe(true);
    expect(res.n4.gust).toBe(true);
    expect(res.n4.whirl).toBe(true);
});

test('Volador 4: el Remolino sale al inicio y frena a un rival', async ({ page }) => {
    test.setTimeout(90000);
    await abrirPartida(page);

    await page.evaluate((crearFn) => {
        eval(crearFn);
        for (let i = 0; i < 20; i++) { tablero[i] = null; enemyBoard[i] = null; }
        const nombres = ['Zapdos', 'Dragonite', 'Gyarados', 'Ho-Oh'];
        nombres.forEach((n, i) => { tablero[i] = crear(n, i, 'player'); });
        enemyBoard[0] = crear('Snorlax', 0, 'enemy');
        enemyBoard[1] = crear('Snorlax', 1, 'enemy');
        aplicarSinergias(); aplicarSinergiasEnemigo();
        combatir();
    }, CREAR_FN);

    await page.waitForFunction(() => (window.rivales || []).some(u => u && u.bonusAttackSpeed < 0.9), null, { timeout: 15000 });
    const res = await page.evaluate(() => (window.rivales || []).map(u => ({ n: u.pokemon.nombre, as: u.bonusAttackSpeed, dmg: u.damageTaken })));
    const frenado = res.find(u => u.as < 0.9);
    expect(frenado).toBeTruthy();
    expect(frenado.as).toBeCloseTo(0.6, 2);
    expect(frenado.dmg).toBeGreaterThan(0);
});

test('Volador 3: Barrera (-20% daño) y Ráfaga (+20% Vel) se activan', async ({ page }) => {
    test.setTimeout(90000);
    await abrirPartida(page);

    await page.evaluate((crearFn) => {
        eval(crearFn);
        // Acortamos los intervalos para probar el ciclo sin esperar 6 s de tick.
        TYPE_SYNERGIES['Volador'][3].windBarrierInterval = 0.3;
        TYPE_SYNERGIES['Volador'][3].windBarrierDuration = 1.5;
        TYPE_SYNERGIES['Volador'][3].windGustInterval = 0.3;
        TYPE_SYNERGIES['Volador'][3].windGustDuration = 1.5;

        for (let i = 0; i < 20; i++) { tablero[i] = null; enemyBoard[i] = null; }
        const nombres = ['Zapdos', 'Dragonite', 'Gyarados'];
        nombres.forEach((n, i) => { tablero[i] = crear(n, i, 'player'); });
        enemyBoard[0] = crear('Snorlax', 0, 'enemy');
        aplicarSinergias(); aplicarSinergiasEnemigo();
        combatir();
    }, CREAR_FN);

    await page.waitForFunction(() => (window.jugadores || []).some(u => u && u.windBarrierActive && u.windGustActive), null, { timeout: 15000 });
    const buff = await page.evaluate(() => {
        const u = (window.jugadores || []).find(x => x && x.windBarrierActive && x.windGustActive);
        return u ? { dr: u.bonusDamageReduction, as: u.bonusAttackSpeed } : null;
    });
    expect(buff).not.toBeNull();
    expect(buff.dr).toBeCloseTo(0.8, 2);
    expect(buff.as).toBeCloseTo(1.2, 2);
});
