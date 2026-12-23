// ============================================================
// E2E · Fin de ronda con oro: la moneda del juego cae sobre el
// contador de oro del botón TIENDA y el número hace un pulso.
// (Solo escritorio)
// ============================================================
const { test, expect } = require('@playwright/test');

test('la moneda cae sobre el oro del botón de la tienda', async ({ page }) => {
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
    await expect(page.locator('#miNav')).toBeVisible({ timeout: 15000 });
    await page.click('#miBtnJugar');
    await page.click('#jmRapida');
    await page.locator('#prIniciar').click();
    await page.locator('#playerBoard .board-cell').first().waitFor({ state: 'visible', timeout: 15000 });

    // Ronda 2 con oro: el botón de la tienda ya está visible
    await page.evaluate(() => {
        document.body.classList.remove('ronda-sin-tienda');
        fase = 2;
        oro = 30;
        renderizar();
        actualizarVisibilidadBotonTienda();
        actualizarInfoJugador();
    });
    await expect(page.locator('#tiendaOroBtn')).toBeVisible();

    // Se lanza la animación (igual que al cerrarse el cartel de resultado)
    await page.evaluate(() => window.animarMonedaTienda(6));

    // "Que caigan más de una": siempre 2 o más monedas
    const monedas = page.locator('.moneda-cae-tienda');
    expect(await monedas.count()).toBeGreaterThanOrEqual(2);

    // Caen sobre el SÍMBOLO del oro (la moneda del botón)
    const pos = await page.evaluate(() => {
        const cs = [...document.querySelectorAll('.moneda-cae-tienda')];
        const o = document.querySelector('#btnAbrirTiendaAccion .btn-tienda-gem');
        if (!cs.length || !o) return null;
        const ro = o.getBoundingClientRect();
        const cx = ro.left + ro.width / 2;
        return {
            maxDx: Math.max(...cs.map(c => {
                const rc = c.getBoundingClientRect();
                return Math.abs((rc.left + rc.width / 2) - cx);
            })),
            sobreSimbolo: cs.some(c => c.getBoundingClientRect().top < ro.bottom + 30)
        };
    });
    expect(pos).not.toBeNull();
    expect(pos.maxDx).toBeLessThanOrEqual(8);
    expect(pos.sobreSimbolo).toBe(true);

    // El número del oro hace el pulso al recibir la moneda
    await expect(page.locator('#tiendaOroBtn')).toHaveClass(/oro-tienda-pulso/);

    // Las monedas se limpian solas (no se quedan en el DOM)
    await page.waitForTimeout(1500);
    expect(await monedas.count()).toBe(0);
    await expect(page.locator('#tiendaOroBtn')).not.toHaveClass(new RegExp('oro-tienda-pulso'));
});
