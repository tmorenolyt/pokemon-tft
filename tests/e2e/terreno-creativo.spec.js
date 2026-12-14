// ============================================================
// E2E · Modo creativo: usa el nuevo terreno-creativo.webp.
// ============================================================
const { test, expect } = require('@playwright/test');

test('modo creativo: carga terreno-creativo.webp', async ({ page }) => {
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
    await page.evaluate(() => { initModoCreativo(); });
    await page.waitForTimeout(800);

    const res = await page.evaluate(() => {
        const bg = document.body.style.getPropertyValue('--terreno-actual');
        return new Promise((resolve) => {
            const img = new Image();
            img.onload = () => resolve({ bg, carga: true, w: img.naturalWidth, h: img.naturalHeight });
            img.onerror = () => resolve({ bg, carga: false, w: 0, h: 0 });
            img.src = 'assets/backgrounds/terreno-creativo.webp';
        });
    });

    expect(res.bg).toContain('terreno-creativo.webp');
    expect(res.carga).toBe(true);
    expect(res.w).toBeGreaterThan(0);
    expect(res.h).toBeGreaterThan(0);
});
