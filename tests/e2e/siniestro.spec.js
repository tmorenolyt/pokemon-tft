// ============================================================
// E2E · Sinergia Siniestro (carta original):
//   2/3 → reduce Atk/AtqEsp y Def/DefEsp del rival
//   4  → 15% + 50% Def/DefEsp + 220
//   5  → + 60% Def/DefEsp + 250
//   Aura de Miedo: 5/15/25/40/60 stacks → +10/20/30/40/60% Atk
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

const CREAR_FN = `function crear(nombre, i, lado, hp) {
    const p = TODOS_POKEMONS.find(x => x.nombre === nombre);
    const u = new Unidad(p, 1, p.id, p.coste);
    u.equipo = lado; u._indiceActual = i; u._indiceTablero = lado;
    const c = coordsDesdeIndice(i, lado);
    u._filaGlobal = c._filaGlobal; u._colGlobal = c._colGlobal;
    u.objetos = [];
    u.actualizarStats();
    u.hp = hp || u.maxHp;
    return u;
}`;

test('Siniestro: reduce a todos los enemigos y solo los Siniestro reciben el Aura', async ({ page }) => {
    test.setTimeout(90000);
    await abrirPartida(page);

    const res = await page.evaluate((crearFn) => {
        eval(crearFn);
        for (let i = 0; i < 20; i++) { tablero[i] = null; enemyBoard[i] = null; }
        tablero[0] = crear('Tyranitar', 0, 'player');
        tablero[1] = crear('Absol', 1, 'player');
        tablero[2] = crear('Machop', 2, 'player');
        enemyBoard[0] = crear('Machop', 0, 'enemy');
        fearAuraStacks = 0; window.fearAuraStacks = 0;
        aplicarSinergias(); aplicarSinergiasEnemigo();
        const s = getSinergiasActivas();
        return {
            nivel: s.types['Siniestro'] ? s.types['Siniestro'].nivel : null,
            enemigo: {
                atk: enemyBoard[0].ataque,
                sp: enemyBoard[0].ataqueEspecial,
                def: enemyBoard[0].defensa,
                spdef: enemyBoard[0].defensaEspecial
            },
            tyr: { aura: tablero[0].fearAura },
            absol: { aura: tablero[1].fearAura },
            machopAliado: { aura: tablero[2].fearAura }
        };
    }, CREAR_FN);

    expect(res.nivel).toBe(2);
    // Machop base: atk 50, sp 20, def 190, spDef 200. Nivel 2: -8% y -100.
    expect(res.enemigo.atk).toBe(46);
    expect(res.enemigo.sp).toBe(18);
    expect(res.enemigo.def).toBe(90);
    expect(res.enemigo.spdef).toBe(100);
    expect(res.tyr.aura).toBe(true);
    expect(res.absol.aura).toBe(true);
    expect(res.machopAliado.aura).toBe(false);
});

test('Siniestro: Aura de Miedo aplica +10/20/30/40/60% Atk por umbrales', async ({ page }) => {
    test.setTimeout(90000);
    await abrirPartida(page);

    const res = await page.evaluate((crearFn) => {
        eval(crearFn);
        const umbrales = [0, 4, 5, 14, 15, 24, 25, 39, 40, 59, 60];
        const bonuses = umbrales.map(s => calcularFearAuraBonus(s));
        for (let i = 0; i < 20; i++) { tablero[i] = null; enemyBoard[i] = null; }
        tablero[0] = crear('Tyranitar', 0, 'player');
        tablero[1] = crear('Absol', 1, 'player');
        tablero[2] = crear('Machop', 2, 'player');
        fearAuraStacks = 5; window.fearAuraStacks = 5;
        aplicarSinergias();
        return {
            bonuses,
            tyrBonus: tablero[0].fearAuraAttackBonus,
            absolBonus: tablero[1].fearAuraAttackBonus,
            machopBonus: tablero[2].fearAuraAttackBonus,
            // El Aura sube Atk, pero NO Atq. Esp.
            tyrSp: tablero[0].ataqueEspecial,
            absolSp: tablero[1].ataqueEspecial
        };
    }, CREAR_FN);

    expect(res.bonuses).toEqual([0, 0, 0.10, 0.10, 0.20, 0.20, 0.30, 0.30, 0.40, 0.40, 0.60]);
    expect(res.tyrBonus).toBe(0.10);
    expect(res.absolBonus).toBe(0.10);
    expect(res.machopBonus).toBe(0);
    // Tyranitar 35 * 1.05 (clase Equilibrado) = 36; Absol 25 sin bonus.
    expect(res.tyrSp).toBe(36);
    expect(res.absolSp).toBe(25);
});

test('Siniestro: el stack sube con cualquier KO y el Aura se actualiza en combate', async ({ page }) => {
    test.setTimeout(90000);
    await abrirPartida(page);

    await page.evaluate((crearFn) => {
        eval(crearFn);
        for (let i = 0; i < 20; i++) { tablero[i] = null; enemyBoard[i] = null; }
        tablero[0] = crear('Tyranitar', 0, 'player');
        tablero[1] = crear('Absol', 1, 'player');
        enemyBoard[0] = crear('Snorlax', 0, 'enemy', 60); // muere al primer golpe
        enemyBoard[1] = crear('Snorlax', 1, 'enemy');     // mantiene el combate
        fearAuraStacks = 4; window.fearAuraStacks = 4;
        aplicarSinergias(); aplicarSinergiasEnemigo();
        combatir();
    }, CREAR_FN);

    await page.waitForFunction(() => window.fearAuraStacks >= 5 && window.jugadores && window.jugadores.length > 0, null, { timeout: 15000 });

    const res = await page.evaluate(() => ({
        stacks: window.fearAuraStacks,
        jugadores: (window.jugadores || []).map(u => ({ n: u.pokemon.nombre, aura: u.fearAura, bonus: u.fearAuraAttackBonus }))
    }));
    expect(res.stacks).toBeGreaterThanOrEqual(5);
    res.jugadores.forEach(u => {
        if (u.aura) expect(u.bonus).toBe(0.10);
    });
});

test('Siniestro: el jugador sin Siniestro no borra los stacks del rival', async ({ page }) => {
    test.setTimeout(90000);
    await abrirPartida(page);

    const res = await page.evaluate((crearFn) => {
        eval(crearFn);
        for (let i = 0; i < 20; i++) { tablero[i] = null; enemyBoard[i] = null; }
        tablero[0] = crear('Machop', 0, 'player');
        window.enemyFearAuraStacks = 7;
        aplicarSinergias(); // jugador sin Siniestro
        return { enemyStacks: window.enemyFearAuraStacks, playerStacks: window.fearAuraStacks };
    }, CREAR_FN);

    expect(res.playerStacks).toBe(0);
    expect(res.enemyStacks).toBe(7);
});

test('Siniestro 5: 15% Atk/AtqEsp y 60% + 250 Def/DefEsp al rival', async ({ page }) => {
    test.setTimeout(90000);
    await abrirPartida(page);

    const res = await page.evaluate((crearFn) => {
        eval(crearFn);
        for (let i = 0; i < 20; i++) { tablero[i] = null; enemyBoard[i] = null; }
        tablero[0] = crear('Zorua', 0, 'player');
        tablero[1] = crear('Umbreon', 1, 'player');
        tablero[2] = crear('Absol', 2, 'player');
        tablero[3] = crear('Tyranitar', 3, 'player');
        // 4 familias Siniestro + 1 Chip = nivel 5.
        tablero[0].objetos = ['Chip Siniestro'];
        tablero[0].actualizarStats();
        enemyBoard[0] = crear('Machop', 0, 'enemy');
        aplicarSinergias(); aplicarSinergiasEnemigo();
        const s = getSinergiasActivas();
        const e = enemyBoard[0];
        return {
            nivel: s.types['Siniestro'] ? s.types['Siniestro'].nivel : null,
            atk: e.ataque,
            sp: e.ataqueEspecial,
            def: e.defensa,
            spdef: e.defensaEspecial,
            redPct: e.fearReductionDefPct,
            redFlat: e.fearReductionDefFlat
        };
    }, CREAR_FN);

    expect(res.nivel).toBe(5);
    // Machop: atk 50 * 0.85 = 42, sp 20 * 0.85 = 17.
    expect(res.atk).toBe(42);
    expect(res.sp).toBe(17);
    expect(res.redPct).toBe(0.60);
    expect(res.redFlat).toBe(250);
    // 190 * 0.40 - 250 y 200 * 0.40 - 250 quedan a 0.
    expect(res.def).toBe(0);
    expect(res.spdef).toBe(0);
});
