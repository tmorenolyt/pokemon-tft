// ============================================================
// E2E · Modo creativo: al abrir el baúl aparece también el del
// rival a la derecha, a la misma altura, y se puede arrastrar.
// ============================================================
const { test, expect } = require('@playwright/test');

test('creativo: baúl enemigo a la derecha y se puede equipar', async ({ page }) => {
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
    await page.waitForTimeout(1300);

    const activo = await page.evaluate(() => ({
        modo: window.modoCreativo === true,
        clase: document.body.classList.contains('modo-creativo')
    }));
    expect(activo.modo).toBe(true);
    expect(activo.clase).toBe(true);

    await page.evaluate(() => {
        creativeAñadirObjeto('Restos', 'enemigo');
        creativeAñadirPokemon('Bulbasaur', 'enemigo');
        cerrarPanelCreativo();
    });
    await page.click('#btnDockBaul');
    await page.waitForTimeout(400);

    const info = await page.evaluate(() => {
        const enemigo = document.getElementById('objetosVerticalContainerEnemigo');
        const jugador = document.getElementById('objetosVerticalContainer');
        const re = enemigo.getBoundingClientRect();
        const rj = jugador.getBoundingClientRect();
        return {
            visible: getComputedStyle(enemigo).display !== 'none' && re.width > 0 && re.height > 0,
            topEnemigo: re.top,
            topJugador: rj.top,
            derechaEnemigo: re.right,
            anchoEnemigo: re.width,
            vw: window.innerWidth,
            items: [...enemigo.querySelectorAll('.objeto-slot-vertical[data-objeto-nombre]')]
                .map(s => s.dataset.objetoNombre),
            baulAbierto: document.body.classList.contains('baul-flotante-open')
        };
    });

    expect(info.baulAbierto).toBe(true);
    expect(info.visible).toBe(true);
    expect(info.items).toContain('Restos');
    expect(Math.abs(info.topEnemigo - info.topJugador)).toBeLessThanOrEqual(2);
    expect(info.vw - info.derechaEnemigo).toBeLessThanOrEqual(10);
    expect(info.anchoEnemigo).toBeGreaterThan(170);

    // Arrastrar el objeto del baúl enemigo a su Pokémon
    const slot = page.locator('#objetosVerticalGridEnemigo .objeto-slot-vertical[data-objeto-nombre="Restos"]');
    const target = page.locator('#enemigoBoard .board-cell[data-indice="0"]');
    const sb = await slot.boundingBox();
    const tb = await target.boundingBox();
    await page.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2);
    await page.mouse.down();
    await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2, { steps: 12 });
    await page.mouse.up();
    await page.waitForTimeout(400);

    const equipado = await page.evaluate(() => ({
        baul: enemyBaulObjetos.slice(),
        objetos: enemyBoard[0] ? (enemyBoard[0].objetos || []).slice() : null
    }));
    expect(equipado.baul).not.toContain('Restos');
    expect(equipado.objetos).toContain('Restos');
});
