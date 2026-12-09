// ============================================================
// E2E · Ola Gigante (Agua): pared vertical que cruza en horizontal
// desde el lado del tablero que la activa.
// ============================================================
const { test, expect } = require('@playwright/test');

test('ola gigante: cruza en horizontal desde el lado activo', async ({ page }) => {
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

    const player = await page.evaluate(() => {
        mostrarOlaGigante('player');
        const el = document.querySelector('.ola-gigante');
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return {
            lado: el.dataset.lado,
            anim: getComputedStyle(el).animationName,
            alto: r.height,
            ancho: r.width
        };
    });
    expect(player.lado).toBe('player');
    expect(player.anim).toContain('olaGiganteDerecha');
    expect(player.alto).toBeGreaterThan(player.ancho); // pared vertical

    // Esperar a que termine y lanzar la del rival
    await page.waitForTimeout(1200);

    const enemy = await page.evaluate(() => {
        mostrarOlaGigante('enemy');
        const el = document.querySelector('.ola-gigante');
        if (!el) return null;
        return { lado: el.dataset.lado, anim: getComputedStyle(el).animationName };
    });
    expect(enemy.lado).toBe('enemy');
    expect(enemy.anim).toContain('olaGiganteIzquierda');
});
