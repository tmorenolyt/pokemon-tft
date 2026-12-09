// ============================================================
// E2E · Escarcha: copo de nieve a la izquierda del sprite con
// 6 ramas que se iluminan según los stacks (1-6) y +N si pasa.
// ============================================================
const { test, expect } = require('@playwright/test');

test('Escarcha: copo de 6 ramas a la izquierda del sprite', async ({ page }) => {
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

    await page.evaluate(() => {
        const p = (typeof TODOS_POKEMONS !== 'undefined' ? TODOS_POKEMONS : POKEMONS)
            .find(x => x.nombre === 'Pikachu');
        const u = new Unidad(p, 1, p.id, p.coste);
        u.equipo = 'enemy';
        u._indiceActual = 0;
        u._indiceTablero = 'enemy';
        u._filaGlobal = 0;
        u._colGlobal = 4;
        u.actualizarStats();
        u.hp = u.maxHp;
        u.frostStacks = 3;
        u.frostVisualStacks = 3;
        enemyBoard[0] = u;
        renderizar();
    });
    await page.waitForTimeout(250);

    const tres = await page.evaluate(() => {
        const cell = document.querySelector('#enemigoBoard .board-cell[data-indice="0"]');
        const copo = cell.querySelector('.frost-stacks');
        const sprite = cell.querySelector('.unit-sprite');
        const rc = copo.getBoundingClientRect();
        const rs = sprite.getBoundingClientRect();
        return {
            on: cell.querySelectorAll('.frost-arm.on').length,
            total: cell.querySelectorAll('.frost-arm').length,
            izquierda: (rc.left + rc.right) / 2 < (rs.left + rs.right) / 2,
            visible: rc.width > 0 && getComputedStyle(copo).display !== 'none'
        };
    });
    expect(tres.total).toBe(6);
    expect(tres.on).toBe(3);
    expect(tres.izquierda).toBe(true);
    expect(tres.visible).toBe(true);

    // Al repintar por movimiento (render de combate) el copo debe seguir ahí
    await page.evaluate(() => renderizarTablero('enemy', [enemyBoard[0]]));
    await page.waitForTimeout(100);
    const trasMover = await page.evaluate(() => {
        const cell = document.querySelector('#enemigoBoard .board-cell[data-indice="0"]');
        return {
            copo: !!cell.querySelector('.frost-stacks'),
            on: cell.querySelectorAll('.frost-arm.on').length
        };
    });
    expect(trasMover.copo).toBe(true);
    expect(trasMover.on).toBe(3);

    await page.evaluate(() => { enemyBoard[0].frostStacks = 6; enemyBoard[0].frostVisualStacks = 6; renderizar(); });
    await page.waitForTimeout(200);
    const seis = await page.evaluate(() => {
        const cell = document.querySelector('#enemigoBoard .board-cell[data-indice="0"]');
        return {
            on: cell.querySelectorAll('.frost-arm.on').length,
            full: cell.querySelector('.frost-stacks').classList.contains('full')
        };
    });
    expect(seis.on).toBe(6);
    expect(seis.full).toBe(true);

    // Tras Nevada el ciclo vuelve a 0 pero el copo se queda completo hasta
    // el siguiente golpe. No debe aparecer ninguna numeración extra.
    await page.evaluate(() => { enemyBoard[0].frostStacks = 0; enemyBoard[0].frostVisualStacks = 6; renderizar(); });
    await page.waitForTimeout(200);
    const trasNevada = await page.evaluate(() => {
        const cell = document.querySelector('#enemigoBoard .board-cell[data-indice="0"]');
        return {
            on: cell.querySelectorAll('.frost-arm.on').length,
            full: cell.querySelector('.frost-stacks').classList.contains('full'),
            extra: !!cell.querySelector('.frost-extra')
        };
    });
    expect(trasNevada.on).toBe(6);
    expect(trasNevada.full).toBe(true);
    expect(trasNevada.extra).toBe(false);

    // Siguiente golpe: empieza un nuevo ciclo con 1 rama
    await page.evaluate(() => { enemyBoard[0].frostStacks = 1; enemyBoard[0].frostVisualStacks = 1; renderizar(); });
    await page.waitForTimeout(200);
    const nuevoCiclo = await page.evaluate(() => {
        const cell = document.querySelector('#enemigoBoard .board-cell[data-indice="0"]');
        return {
            on: cell.querySelectorAll('.frost-arm.on').length,
            full: cell.querySelector('.frost-stacks').classList.contains('full')
        };
    });
    expect(nuevoCiclo.on).toBe(1);
    expect(nuevoCiclo.full).toBe(false);
});
