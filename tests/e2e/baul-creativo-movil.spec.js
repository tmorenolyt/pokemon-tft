// ============================================================
// E2E · Móvil: en modo creativo el baúl del rival se abre como
// espejo del jugador (derecha, misma altura) y se puede equipar.
// ============================================================
const { test, expect } = require('@playwright/test');

test('creativo móvil: baúl enemigo a la derecha y arrastre', async ({ page }) => {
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

    await page.evaluate(() => { initModoCreativo(); cerrarPanelCreativo(); });
    await page.waitForTimeout(1200);

    await page.evaluate(() => {
        creativeAñadirObjeto('Restos', 'enemigo');
        creativeAñadirPokemon('Bulbasaur', 'enemigo');
        cerrarPanelCreativo();
        abrirBaulPanel(true);
    });
    await page.waitForTimeout(500);

    const info = await page.evaluate(() => {
        const rank = document.getElementById('rankingTorneo');
        const r = (sel) => {
            const el = document.querySelector(sel);
            if (!el) return null;
            const b = el.getBoundingClientRect();
            return { l: b.left, t: b.top, w: b.width, h: b.height };
        };
        return {
            mob: document.body.classList.contains('mob-baul-open'),
            jugador: r('#objetosVerticalContainer'),
            enemigo: r('#objetosVerticalContainerEnemigo'),
            items: [...document.querySelectorAll('#objetosVerticalContainerEnemigo .objeto-slot-vertical[data-objeto-nombre]')]
                .map(s => s.dataset.objetoNombre),
            // En creativo no hay ranking, igual que en PC.
            ranking: rank ? getComputedStyle(rank).display : null,
            vw: window.innerWidth
        };
    });

    expect(info.ranking).toBe('none');

    // Visible, panel real (no una tira), pegado a la derecha y misma altura.
    expect(info.enemigo).not.toBeNull();
    expect(info.enemigo.w).toBeGreaterThan(90);
    expect(info.enemigo.h).toBeGreaterThan(40);
    expect(Math.abs(info.enemigo.t - info.jugador.t)).toBeLessThanOrEqual(2);
    expect(info.vw - (info.enemigo.l + info.enemigo.w)).toBeLessThanOrEqual(8);
    expect(info.items).toContain('Restos');

    // Arrastrar el objeto al Pokémon enemigo.
    const slot = page.locator('#objetosVerticalGridEnemigo .objeto-slot-vertical[data-objeto-nombre="Restos"]');
    const target = page.locator('#enemigoBoard .board-cell[data-indice="0"]');
    const sb = await slot.boundingBox();
    const tb = await target.boundingBox();
    await page.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2);
    await page.mouse.down();
    await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2, { steps: 12 });
    await page.mouse.up();
    await page.waitForTimeout(400);

    const drag = await page.evaluate(() => ({
        baul: enemyBaulObjetos.slice(),
        objetos: enemyBoard[0] ? (enemyBoard[0].objetos || []).slice() : null
    }));
    expect(drag.baul).not.toContain('Restos');
    expect(drag.objetos).toContain('Restos');
});
