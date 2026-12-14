// ============================================================
// E2E · PvE: no debe aparecer el bocadillo previo del jugador.
// ============================================================
const { test, expect } = require('@playwright/test');

test('PvE: el mensaje previo del jugador no aparece', async ({ page }) => {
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
    await page.waitForTimeout(1200);

    const antes = await page.evaluate(() => document.querySelectorAll('.comic-bubble').length);
    await page.evaluate(() => {
        mostrarConsejoJugadorPvE('Dos Aipom salvajes bloquean el camino.', 1000);
    });
    await page.waitForTimeout(400);
    const despues = await page.evaluate(() => document.querySelectorAll('.comic-bubble').length);

    expect(despues).toBe(antes);
});
