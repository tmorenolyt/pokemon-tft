// ============================================================
// E2E · Tienda: sin contador de monedas en la cabecera y
// ventana más compacta.
// ============================================================
const { test, expect } = require('@playwright/test');

test('tienda: sin monedas en la cabecera y con la ventana ajustada', async ({ page }) => {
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
    await page.waitForTimeout(900);

    const res = await page.evaluate(() => {
        fase = 6;
        ronda = 6;
        abrirTienda(false);
        const modal = document.querySelector('#tiendaOverlay .tienda-modal');
        const cs = getComputedStyle(modal);
        return {
            oro: !!document.getElementById('tiendaOro'),
            oroWrap: !!document.getElementById('tiendaOroWrap'),
            cerrar: !!document.getElementById('btnCerrarTienda'),
            paddingTop: cs.paddingTop,
            maxHeight: parseFloat(cs.maxHeight),
            altura: modal.getBoundingClientRect().height,
            cabecera: document.querySelector('#tiendaOverlay .tienda-header').getBoundingClientRect().height,
            hudOro: document.getElementById('playerGoldInfo') ? document.getElementById('playerGoldInfo').textContent.trim() : null
        };
    });

    expect(res.oro).toBe(false);
    expect(res.oroWrap).toBe(false);
    expect(res.cerrar).toBe(true);
    expect(res.paddingTop).toBe('5px');
    // La cabecera se ha compactado (solo el botón de cerrar).
    expect(res.cabecera).toBeLessThanOrEqual(30);
    // La ventana se ajusta al contenido y no usa todo el alto disponible.
    expect(res.altura).toBeGreaterThan(0);
    expect(res.altura).toBeLessThan(res.maxHeight);
    // El oro sigue visible en el HUD del jugador.
    expect(res.hudOro).not.toBeNull();
});
