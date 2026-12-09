// ============================================================
// E2E · Sinergia Lucha (según la carta original):
//  2 → 25% robo de vida, +15% Vel. Ataque
//  3 → 35%, +20%      4 → 40%, +25%
//  5 → 50%, sin Vel. Ataque, +340% Ataque y crítico asegurado
//  6 → 60% y ataques básicos en área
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

test('Lucha: niveles 2-6 aplican robo de vida, velocidad y críticos', async ({ page }) => {
    test.setTimeout(90000);
    await abrirPartida(page);

    const res = await page.evaluate(() => {
        function crear(nombre, i, chips) {
            const p = (typeof TODOS_POKEMONS !== 'undefined' ? TODOS_POKEMONS : POKEMONS)
                .find(x => x.nombre === nombre);
            const u = new Unidad(p, 1, p.id, p.coste);
            u.equipo = 'player'; u._indiceActual = i; u._indiceTablero = 'player';
            u._filaGlobal = 0; u._colGlobal = i;
            u.objetos = chips ? ['Chip Lucha'] : [];
            u.actualizarStats();
            u.hp = u.maxHp;
            return u;
        }
        const poner = (equipo) => {
            for (let i = 0; i < 20; i++) { tablero[i] = null; enemyBoard[i] = null; }
            equipo.forEach((u, i) => { tablero[i] = u; });
            aplicarSinergias();
        };
        const out = {};

        poner([crear('Machop', 0, false), crear('Kubfu', 1, false), crear('Snorlax', 2, false)]);
        let s = getSinergiasActivas();
        out.n2 = {
            nivel: s.types['Lucha'].nivel,
            machop: {
                ls: tablero[0].lifesteal,
                vel: +tablero[0].velocidadAtaque.toFixed(3),
                base: tablero[0].pokemon.attackSpeed,
                perBasic: tablero[0].attackSpeedPerBasic,
                crit: tablero[0].critGuaranteed,
                area: tablero[0].areaDamage
            },
            snorlax: { ls: tablero[2].lifesteal, vel: +tablero[2].velocidadAtaque.toFixed(3) }
        };

        // Nivel 5: 3 familias + 2 chips
        poner([crear('Machop', 0, true), crear('Kubfu', 1, true), crear('Lucario', 2, false), crear('Snorlax', 3, false)]);
        s = getSinergiasActivas();
        out.n5 = {
            nivel: s.types['Lucha'].nivel,
            vel: +tablero[0].velocidadAtaque.toFixed(3),
            base: tablero[0].pokemon.attackSpeed,
            atk: tablero[0].ataque,
            dmgMult: tablero[0].basicAttackDamageMultiplier,
            ls: tablero[0].lifesteal,
            crit: tablero[0].critGuaranteed,
            area: tablero[0].areaDamage
        };

        // Nivel 6: 3 chips
        poner([crear('Machop', 0, true), crear('Kubfu', 1, true), crear('Lucario', 2, true), crear('Snorlax', 3, false)]);
        s = getSinergiasActivas();
        out.n6 = {
            nivel: s.types['Lucha'].nivel,
            ls: tablero[0].lifesteal,
            dmgMult: tablero[0].basicAttackDamageMultiplier,
            crit: tablero[0].critGuaranteed,
            area: tablero[0].areaDamage,
            snorlaxCrit: tablero[3].critGuaranteed,
            snorlaxArea: tablero[3].areaDamage
        };
        return out;
    });

    // Nivel 2: el +15% de Vel. Ataque se acumula por ataque básico
    expect(res.n2.nivel).toBe(2);
    expect(res.n2.machop.ls).toBe(0.25);
    expect(res.n2.machop.perBasic).toBe(0.15);
    expect(res.n2.machop.vel).toBeCloseTo(res.n2.machop.base, 2);
    expect(res.n2.machop.crit).toBe(false);
    expect(res.n2.snorlax.ls).toBe(0);

    // Nivel 5: +340% SOLO al daño básico y crítico asegurado, sin Vel. extra
    expect(res.n5.nivel).toBe(5);
    expect(res.n5.ls).toBe(0.5);
    expect(res.n5.vel).toBeCloseTo(res.n5.base, 2);
    expect(res.n5.crit).toBe(true);
    expect(res.n5.area).toBe(false);
    expect(res.n5.dmgMult).toBeCloseTo(4.4, 2);
    expect(res.n5.atk).toBeLessThan(50 * 2);

    // Nivel 6: además, área (solo Lucha)
    expect(res.n6.nivel).toBe(6);
    expect(res.n6.ls).toBe(0.6);
    expect(res.n6.dmgMult).toBeCloseTo(4.4, 2);
    expect(res.n6.crit).toBe(true);
    expect(res.n6.area).toBe(true);
    expect(res.n6.snorlaxCrit).toBe(false);
    expect(res.n6.snorlaxArea).toBe(false);
});

test('Lucha: el crítico asegurado llega al combate y el robo de vida cura con movimientos', async ({ page }) => {
    test.setTimeout(90000);
    await abrirPartida(page);

    // El robo de vida también debe curar con daño de movimientos.
    const curacion = await page.evaluate(() => {
        function crear(nombre, i, lado) {
            const p = (typeof TODOS_POKEMONS !== 'undefined' ? TODOS_POKEMONS : POKEMONS)
                .find(x => x.nombre === nombre);
            const u = new Unidad(p, 1, p.id, p.coste);
            u.equipo = lado; u._indiceActual = i; u._indiceTablero = lado;
            u._filaGlobal = 0; u._colGlobal = i;
            u.objetos = [];
            u.actualizarStats();
            return u;
        }
        for (let i = 0; i < 20; i++) { tablero[i] = null; enemyBoard[i] = null; }
        const atacante = crear('Machop', 0, 'player');
        const objetivo = crear('Snorlax', 0, 'enemy');
        atacante.maxHp = 10000; atacante.hp = 5000;
        atacante.lifesteal = 0.6;
        objetivo.maxHp = 100000; objetivo.hp = 100000;
        const antes = atacante.hp;
        movAplicarDaño(atacante, objetivo, 1000, false);
        return {
            heal: atacante.hp - antes,
            taken: Math.round(objetivo.damageTaken),
            esperado: Math.floor(objetivo.damageTaken * 0.6)
        };
    });
    expect(curacion.taken).toBeGreaterThan(0);
    expect(curacion.heal).toBe(curacion.esperado);

    // Nivel 6 y combate: los clones deben conservar critGuaranteed.
    await page.evaluate(() => {
        function crear(nombre, i, lado, chips) {
            const p = (typeof TODOS_POKEMONS !== 'undefined' ? TODOS_POKEMONS : POKEMONS)
                .find(x => x.nombre === nombre);
            const u = new Unidad(p, 1, p.id, p.coste);
            u.equipo = lado; u._indiceActual = i; u._indiceTablero = lado;
            u._filaGlobal = 0; u._colGlobal = lado === 'player' ? i : 4 + i;
            u.objetos = chips ? ['Chip Lucha'] : [];
            u.actualizarStats();
            u.hp = u.maxHp;
            return u;
        }
        for (let i = 0; i < 20; i++) { tablero[i] = null; enemyBoard[i] = null; }
        tablero[0] = crear('Machop', 0, 'player', true);
        tablero[1] = crear('Kubfu', 1, 'player', true);
        tablero[2] = crear('Lucario', 2, 'player', true);
        for (let i = 0; i < 3; i++) enemyBoard[i] = crear('Snorlax', i, 'enemy', false);
        aplicarSinergias(); aplicarSinergiasEnemigo();
        combatir();
    });
    await page.waitForTimeout(2500);

    const combate = await page.evaluate(() => (window.jugadores || []).map(u => ({
        n: u.pokemon.nombre, crit: u.critGuaranteed, area: u.areaDamage, ls: u.lifesteal
    })));
    expect(combate.length).toBeGreaterThan(0);
    combate.forEach(u => {
        expect(u.crit).toBe(true);
        expect(u.area).toBe(true);
        expect(u.ls).toBe(0.6);
    });
});

test('Lucha: cada ataque básico sube la Velocidad de Ataque (niveles 2-4)', async ({ page }) => {
    test.setTimeout(90000);
    await abrirPartida(page);

    const base = await page.evaluate(() => {
        function crear(nombre, i, lado, chips) {
            const p = (typeof TODOS_POKEMONS !== 'undefined' ? TODOS_POKEMONS : POKEMONS)
                .find(x => x.nombre === nombre);
            const u = new Unidad(p, 1, p.id, p.coste);
            u.equipo = lado; u._indiceActual = i; u._indiceTablero = lado;
            u._filaGlobal = 0; u._colGlobal = lado === 'player' ? i : 4 + i;
            u.objetos = chips ? ['Chip Lucha'] : [];
            u.actualizarStats();
            u.hp = u.maxHp;
            return u;
        }
        for (let i = 0; i < 20; i++) { tablero[i] = null; enemyBoard[i] = null; }
        // Nivel 4: 3 familias + 1 chip
        tablero[0] = crear('Machop', 0, 'player', true);
        tablero[1] = crear('Kubfu', 1, 'player', false);
        tablero[2] = crear('Lucario', 2, 'player', false);
        for (let i = 0; i < 2; i++) enemyBoard[i] = crear('Snorlax', i, 'enemy', false);
        aplicarSinergias(); aplicarSinergiasEnemigo();
        const s = getSinergiasActivas();
        combatir();
        return {
            nivel: s.types['Lucha'].nivel,
            perBasic: tablero[0].attackSpeedPerBasic,
            velBase: tablero[0].velocidadAtaque
        };
    });
    expect(base.nivel).toBe(4);
    expect(base.perBasic).toBe(0.25);

    await page.waitForTimeout(10000);
    const vel = await page.evaluate(() => {
        const lista = (window.jugadores || []).filter(Boolean);
        const u = lista.reduce((a, b) => (b.bonusAttackSpeed > (a ? a.bonusAttackSpeed : 0) ? b : a), null);
        return u ? { n: u.pokemon.nombre, vel: u.velocidadAtaque, bonus: u.bonusAttackSpeed } : null;
    });
    expect(vel).not.toBeNull();
    // Tras varios básicos la Vel. de Ataque debe haber subido (0.25 por golpe).
    expect(vel.bonus).toBeGreaterThan(1.5);
    expect(vel.vel).toBeGreaterThan(1.2);
});
