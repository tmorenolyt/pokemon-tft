// ============================================================
// E2E · Espejo Hielo 6: Articuno del jugador y del rival deben
// aparecer a los 10s REALES de combate (no por ticks del bucle).
// ============================================================
const { test, expect } = require('@playwright/test');

test('Hielo 6 espejo: aparecen Articuno jugador y rival a los 10s', async ({ page }) => {
    test.setTimeout(90000);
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
    await page.evaluate(() => initModoCreativo());
    await page.waitForTimeout(1100);

    await page.evaluate(() => {
        function crear(nombre, equipo, i, lado) {
            const p = (typeof TODOS_POKEMONS !== 'undefined' ? TODOS_POKEMONS : POKEMONS)
                .find(x => x.nombre === nombre);
            const u = new Unidad(p, 1, p.id, p.coste);
            u.equipo = equipo;
            u._indiceActual = i;
            u._indiceTablero = lado;
            u._filaGlobal = Math.floor(i / 4);
            u._colGlobal = lado === 'player' ? (i % 4) : (4 + (i % 4));
            u.actualizarStats();
            // Muy resistentes para que el combate dure más de 10s
            u.maxHp = 50000;
            u.hp = 50000;
            return u;
        }
        for (let i = 0; i < 20; i++) { tablero[i] = null; enemyBoard[i] = null; }
        const nombres = ['Swinub', 'Cubchoo', 'Vulpix', 'Glaceon', 'Lapras'];
        nombres.forEach((n, i) => {
            tablero[i] = crear(n, 'player', i, 'player');
            enemyBoard[i] = crear(n, 'enemy', i, 'enemy');
        });
        tablero[0].objetos = ['Chip Hielo'];
        enemyBoard[0].objetos = ['Chip Hielo'];
        aplicarSinergias();
        aplicarSinergiasEnemigo();
    });

    await page.evaluate(() => { combatir(); });
    await page.waitForTimeout(12500);

    const res = await page.evaluate(() => ({
        combatiendo: document.body.classList.contains('combatiendo'),
        jugadorActivo: articunoActivado,
        enemigoActivo: window.articunoEnemigoActivado,
        jugadorSprite: !!window._articunoFlotantePlayer,
        enemigoSprite: !!window._articunoFlotanteEnemy,
        ventisca: !!document.querySelector('.ventisca-hielo.ventisca-persistente')
    }));

    expect(res.combatiendo).toBe(true);
    expect(res.jugadorActivo).toBe(true);
    expect(res.enemigoActivo).toBe(true);
    expect(res.jugadorSprite).toBe(true);
    expect(res.enemigoSprite).toBe(true);
    expect(res.ventisca).toBe(true);
});
