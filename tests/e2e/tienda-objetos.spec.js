// ============================================================
// E2E · Tienda de objetos: el banner no debe mostrar código JS.
// ============================================================
const { test, expect } = require('@playwright/test');

test('tienda de objetos: la nota del banner es texto, no código', async ({ page }) => {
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
    await page.locator('#prIniciar').click();
    await page.locator('#playerBoard .board-cell').first().waitFor({ state: 'visible', timeout: 15000 });
    await page.waitForTimeout(900);

    const res = await page.evaluate(() => {
        fase = 6;
        ronda = 6;
        abrirTienda(true);
        const banner = document.querySelector('.objeto-banner');
        const note = document.querySelector('.objeto-banner-note');
        return {
            banner: !!banner,
            nota: note ? note.textContent.trim() : null
        };
    });

    expect(res.banner).toBe(true);
    expect(res.nota).not.toBeNull();
    expect(res.nota).toContain('Solo puedes comprar 1 objeto');
    expect(res.nota).not.toContain('typeof');
    expect(res.nota).not.toContain('tJuego(');
});
