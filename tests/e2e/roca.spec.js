// ============================================================
// E2E · Sinergia Roca (carta original):
//   2 → +320 Defensa Especial a TODOS los aliados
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

function crearUnidad(nombre, i, lado) {
    const p = (typeof TODOS_POKEMONS !== 'undefined' ? TODOS_POKEMONS : POKEMONS)
        .find(x => x.nombre === nombre);
    const u = new Unidad(p, 1, p.id, p.coste);
    u.equipo = lado; u._indiceActual = i; u._indiceTablero = lado;
    u._filaGlobal = Math.floor(i / 4);
    u._colGlobal = lado === 'player' ? (i % 4) : 4 + (i % 4);
    u.objetos = [];
    u.actualizarStats();
    u.hp = u.maxHp;
    return u;
}

test('Roca: +320 Def.Esp a TODOS los aliados, también a los no-Roca', async ({ page }) => {
    test.setTimeout(90000);
    await abrirPartida(page);

    const res = await page.evaluate(() => {
        function crear(nombre, i, lado) {
            const p = (typeof TODOS_POKEMONS !== 'undefined' ? TODOS_POKEMONS : POKEMONS)
                .find(x => x.nombre === nombre);
            const u = new Unidad(p, 1, p.id, p.coste);
            u.equipo = lado; u._indiceActual = i; u._indiceTablero = lado;
            u._filaGlobal = Math.floor(i / 4);
            u._colGlobal = lado === 'player' ? (i % 4) : 4 + (i % 4);
            u.objetos = [];
            u.actualizarStats();
            u.hp = u.maxHp;
            return u;
        }
        for (let i = 0; i < 20; i++) { tablero[i] = null; enemyBoard[i] = null; }
        const nombres = ['Dwebble', 'Tyranitar', 'Machop'];
        nombres.forEach((n, i) => { tablero[i] = crear(n, i, 'player'); });
        nombres.forEach((n, i) => { enemyBoard[i] = crear(n, i, 'enemy'); });
        aplicarSinergias(); aplicarSinergiasEnemigo();
        const s = getSinergiasActivas();
        const se = getSinergiasActivasEnemigo();
        const datos = (lista) => lista.slice(0, 3).map(u => ({
            n: u.pokemon.nombre,
            spdef: u.defensaEspecial,
            bonus: u.bonusSpDefense
        }));
        return {
            nivel: s.types['Roca'] ? s.types['Roca'].nivel : null,
            nivelEnemigo: se.types['Roca'] ? se.types['Roca'].nivel : null,
            jugador: datos(tablero),
            enemigo: datos(enemyBoard)
        };
    });

    expect(res.nivel).toBe(2);
    expect(res.nivelEnemigo).toBe(2);
    const esperados = { Dwebble: 270 + 320, Tyranitar: 200 + 320, Machop: 200 + 320 };
    res.jugador.forEach(u => {
        expect(u.bonus).toBe(320);
        expect(u.spdef).toBe(esperados[u.n]);
    });
    res.enemigo.forEach(u => {
        expect(u.bonus).toBe(320);
        expect(u.spdef).toBe(esperados[u.n]);
    });
});

test('Roca: el bonus se mantiene en los clones de combate (ambos lados)', async ({ page }) => {
    test.setTimeout(90000);
    await abrirPartida(page);

    await page.evaluate(() => {
        function crear(nombre, i, lado) {
            const p = (typeof TODOS_POKEMONS !== 'undefined' ? TODOS_POKEMONS : POKEMONS)
                .find(x => x.nombre === nombre);
            const u = new Unidad(p, 1, p.id, p.coste);
            u.equipo = lado; u._indiceActual = i; u._indiceTablero = lado;
            u._filaGlobal = Math.floor(i / 4);
            u._colGlobal = lado === 'player' ? (i % 4) : 4 + (i % 4);
            u.objetos = [];
            u.actualizarStats();
            u.hp = u.maxHp;
            return u;
        }
        for (let i = 0; i < 20; i++) { tablero[i] = null; enemyBoard[i] = null; }
        const nombres = ['Dwebble', 'Tyranitar', 'Machop'];
        nombres.forEach((n, i) => { tablero[i] = crear(n, i, 'player'); });
        nombres.forEach((n, i) => { enemyBoard[i] = crear(n, i, 'enemy'); });
        aplicarSinergias(); aplicarSinergiasEnemigo();
        combatir();
    });
    await page.waitForTimeout(1200);

    const res = await page.evaluate(() => ({
        jugador: (window.jugadores || []).map(u => ({ n: u.pokemon.nombre, spdef: u.defensaEspecial, bonus: u.bonusSpDefense })),
        rival: (window.rivales || []).map(u => ({ n: u.pokemon.nombre, spdef: u.defensaEspecial, bonus: u.bonusSpDefense }))
    }));
    const esperados = { Dwebble: 270 + 320, Tyranitar: 200 + 320, Machop: 200 + 320 };
    res.jugador.forEach(u => {
        expect(u.bonus).toBe(320);
        expect(u.spdef).toBe(esperados[u.n]);
    });
    res.rival.forEach(u => {
        expect(u.bonus).toBe(320);
        expect(u.spdef).toBe(esperados[u.n]);
    });
});
