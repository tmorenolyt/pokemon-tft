// ============================================================
// E2E · Sinergia Normal (carta original):
//  1 → +90 Defensa y Defensa Especial a los Pokémon de Tipo Normal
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

test('Normal: con 1 Pokémon activa +90 Def/Def.Esp y solo afecta a Normal', async ({ page }) => {
    test.setTimeout(90000);
    await abrirPartida(page);

    const res = await page.evaluate(() => {
        function crear(nombre, i) {
            const p = (typeof TODOS_POKEMONS !== 'undefined' ? TODOS_POKEMONS : POKEMONS)
                .find(x => x.nombre === nombre);
            const u = new Unidad(p, 1, p.id, p.coste);
            u.equipo = 'player'; u._indiceActual = i; u._indiceTablero = 'player';
            u._filaGlobal = 0; u._colGlobal = i;
            u.objetos = [];
            u.actualizarStats();
            u.hp = u.maxHp;
            return u;
        }
        for (let i = 0; i < 20; i++) { tablero[i] = null; enemyBoard[i] = null; }
        tablero[0] = crear('Snorlax', 0);
        tablero[1] = crear('Machop', 1);
        aplicarSinergias();
        const s = getSinergiasActivas();
        const panel = (window.sinergiasActuales && window.sinergiasActuales.player) || [];
        const fila = panel.find(x => x.nombre === 'Normal');
        const detalle = obtenerDatosSinergia('Normal', false, 'player');
        return {
            nivel: s.types['Normal'] ? s.types['Normal'].nivel : null,
            panel: fila ? { nivel: fila.nivelActual, max: fila.nivelMaximo, activa: fila.activa, desc: fila.desc } : null,
            detalle: detalle ? {
                nivelActual: detalle.nivelActual,
                nivelMaximo: detalle.nivelMaximo,
                nivelActivo: detalle.nivelActivo,
                descNv1: detalle.niveles && detalle.niveles[0] ? detalle.niveles[0].desc : null,
                alcanzado1: detalle.niveles && detalle.niveles[0] ? detalle.niveles[0].alcanzado : null
            } : null,
            snorlax: { def: tablero[0].defensa, spdef: tablero[0].defensaEspecial, bDef: tablero[0].bonusDefense, bSpDef: tablero[0].bonusSpDefense },
            machop: { def: tablero[1].defensa, spdef: tablero[1].defensaEspecial, bDef: tablero[1].bonusDefense }
        };
    });

    expect(res.nivel).toBe(1);
    expect(res.panel).not.toBeNull();
    expect(res.panel.nivel).toBe(1);
    expect(res.panel.max).toBe(1);
    expect(res.panel.activa).toBe(true);
    expect(res.panel.desc).toContain('+90');
    expect(res.snorlax.def).toBe(280 + 90);
    expect(res.snorlax.spdef).toBe(340 + 90);
    expect(res.snorlax.bDef).toBe(90);
    expect(res.machop.def).toBe(190);
    expect(res.machop.bDef).toBe(0);
    expect(res.detalle.nivelActual).toBe(1);
    expect(res.detalle.nivelActivo).toBe(1);
    expect(res.detalle.alcanzado1).toBe(true);
    expect(res.detalle.descNv1).toContain('+90');
});

test('Normal: el bonus se mantiene en combate en ambos lados', async ({ page }) => {
    test.setTimeout(90000);
    await abrirPartida(page);

    await page.evaluate(() => {
        function crear(nombre, i, lado) {
            const p = (typeof TODOS_POKEMONS !== 'undefined' ? TODOS_POKEMONS : POKEMONS)
                .find(x => x.nombre === nombre);
            const u = new Unidad(p, 1, p.id, p.coste);
            u.equipo = lado; u._indiceActual = i; u._indiceTablero = lado;
            u._filaGlobal = 0; u._colGlobal = lado === 'player' ? i : 4 + i;
            u.objetos = [];
            u.actualizarStats();
            u.hp = u.maxHp;
            return u;
        }
        for (let i = 0; i < 20; i++) { tablero[i] = null; enemyBoard[i] = null; }
        tablero[0] = crear('Snorlax', 0, 'player');
        enemyBoard[0] = crear('Snorlax', 0, 'enemy');
        aplicarSinergias(); aplicarSinergiasEnemigo();
        combatir();
    });
    await page.waitForTimeout(1200);

    const res = await page.evaluate(() => ({
        jugador: (window.jugadores || []).map(u => ({ n: u.pokemon.nombre, def: u.defensa, spdef: u.defensaEspecial })),
        rival: (window.rivales || []).map(u => ({ n: u.pokemon.nombre, def: u.defensa, spdef: u.defensaEspecial }))
    }));
    expect(res.jugador[0].def).toBe(370);
    expect(res.jugador[0].spdef).toBe(430);
    expect(res.rival[0].def).toBe(370);
    expect(res.rival[0].spdef).toBe(430);
});
