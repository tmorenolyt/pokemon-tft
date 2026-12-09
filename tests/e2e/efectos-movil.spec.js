// ============================================================
// E2E · Móvil: los efectos recientes (Escarcha y Articuno)
// también se ven bien en el layout de teléfono horizontal.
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
}

test('móvil · Escarcha: copo visible a la izquierda y persiste al mover', async ({ page }) => {
    test.setTimeout(60000);
    await abrirPartida(page);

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
        const celda = cell.getBoundingClientRect();
        const rs = sprite.getBoundingClientRect();
        return {
            on: cell.querySelectorAll('.frost-arm.on').length,
            total: cell.querySelectorAll('.frost-arm').length,
            izquierda: (rc.left + rc.right) / 2 < (rs.left + rs.right) / 2,
            dentro: rc.left >= celda.left - 2 && rc.right <= celda.right + 2,
            w: rc.width,
            visible: rc.width > 0 && getComputedStyle(copo).display !== 'none'
        };
    });
    expect(tres.total).toBe(6);
    expect(tres.on).toBe(3);
    expect(tres.izquierda).toBe(true);
    expect(tres.dentro).toBe(true);
    expect(tres.w).toBeGreaterThanOrEqual(12);
    expect(tres.visible).toBe(true);

    await page.evaluate(() => renderizarTablero('enemy', [enemyBoard[0]]));
    await page.waitForTimeout(100);
    const trasMover = await page.evaluate(() => {
        const cell = document.querySelector('#enemigoBoard .board-cell[data-indice="0"]');
        return { copo: !!cell.querySelector('.frost-stacks') };
    });
    expect(trasMover.copo).toBe(true);
});

test('móvil · Articuno en A3/H3 con ventisca persistente', async ({ page }) => {
    test.setTimeout(60000);
    await abrirPartida(page);

    await page.evaluate(() => {
        mostrarArticunoEnCasilla('player');
        mostrarArticunoEnCasilla('enemy');
        if (typeof mostrarVentiscaHieloPersistente === 'function') mostrarVentiscaHieloPersistente();
    });
    // La aparición anima la escala 0.4 → 1 durante 700 ms.
    await page.waitForTimeout(900);

    const info = await page.evaluate(() => {
        const rect = (el) => { const b = el.getBoundingClientRect(); return { l: b.left, t: b.top, w: b.width, h: b.height }; };
        const idxP = getIndiceDesdeCoordenada('A3').indice;
        const idxE = getIndiceDesdeCoordenada('H3').indice;
        const cp = document.querySelector('#playerBoard .board-cell[data-indice="' + idxP + '"]').getBoundingClientRect();
        const ce = document.querySelector('#enemigoBoard .board-cell[data-indice="' + idxE + '"]').getBoundingClientRect();
        const sp = window._articunoFlotantePlayer, se = window._articunoFlotanteEnemy;
        const rp = sp.getBoundingClientRect(), re = se.getBoundingClientRect();
        const centro = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
        const cpp = centro(cp), ccp = centro(rp);
        const cee = centro(ce), cce = centro(re);
        return {
            jugador: { w: rp.width, h: rp.height, dx: Math.abs(cpp.x - ccp.x), dy: Math.abs(cpp.y - ccp.y) },
            enemigo: { w: re.width, h: re.height, dx: Math.abs(cee.x - cce.x), dy: Math.abs(cee.y - cce.y) },
            ventisca: !!document.querySelector('.ventisca-hielo.ventisca-persistente')
        };
    });

    expect(info.jugador.w).toBeGreaterThanOrEqual(70);
    expect(info.enemigo.w).toBeGreaterThanOrEqual(70);
    expect(info.jugador.dx).toBeLessThanOrEqual(4);
    expect(info.jugador.dy).toBeLessThanOrEqual(4);
    expect(info.enemigo.dx).toBeLessThanOrEqual(4);
    expect(info.enemigo.dy).toBeLessThanOrEqual(4);
    expect(info.ventisca).toBe(true);
});
