// ============================================================
// E2E · La coordenada de la casilla (D1, A5…) se oculta cuando
// hay un Pokémon encima.
// ============================================================
const { test, expect } = require('@playwright/test');

test('casilla: la coordenada desaparece si hay un Pokémon', async ({ page }) => {
    test.setTimeout(60000);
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

    const res = await page.evaluate(() => {
        const p = POKEMONS.find(x => x.nombre === 'Charmander');
        const u = new Unidad(p, 1, p.id, p.coste);
        u.equipo = 'player';
        u._indiceActual = 0;
        u._indiceTablero = 'player';
        u._filaGlobal = 0;
        u._colGlobal = 0;
        tablero[0] = u;
        renderizarTableroJugador();

        const pb = document.getElementById('playerBoard');
        const cells = pb.querySelectorAll('.board-cell');
        const con = cells[0];
        const vacia = cells[1];
        const info = (cell) => ({
            hasUnit: cell.classList.contains('has-unit'),
            coord: cell.dataset.coord,
            display: getComputedStyle(cell, '::before').display,
            content: getComputedStyle(cell, '::before').content
        });

        const prep = { con: info(con), vacia: info(vacia) };

        // También en el render de combate (usa la misma clase .board-cell)
        renderizarTablero('player', [u]);
        const pb2 = document.getElementById('playerBoard');
        const cells2 = pb2.querySelectorAll('.board-cell');
        const combate = { con: info(cells2[0]), vacia: info(cells2[1]) };

        return { prep, combate };
    });

    // Preparación
    expect(res.prep.con.hasUnit).toBe(true);
    expect(res.prep.con.coord).toBe('A1');
    expect(res.prep.con.display).toBe('none');
    expect(res.prep.vacia.hasUnit).toBe(false);
    expect(res.prep.vacia.display).not.toBe('none');

    // Combate
    expect(res.combate.con.hasUnit).toBe(true);
    expect(res.combate.con.display).toBe('none');
    expect(res.combate.vacia.display).not.toBe('none');
});
