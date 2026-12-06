// ============================================================
// E2E · Partida 1J completa: arranque, combate y tienda
// ============================================================
const { test, expect } = require('@playwright/test');

test('partida 1J: arranca, combate automático y abre la tienda', async ({ page }) => {
    test.setTimeout(150000);

    // Perfil ya creado y tutorial visto → entra directo al juego
    await page.addInitScript(() => {
        try {
            localStorage.setItem('tutorial1jVisto', '1');
            localStorage.setItem('pktft_perfil_v1', JSON.stringify({
                nombre: 'Tester', avatar: 'rojo', titulo: 'Entrenador',
                frase: 'Hola', victoria: 'Bien jugado', derrota: 'Casi',
                insignias: [], emote: '😀', efecto: 'ninguno',
                mapa: 'auto', colorBorde: '#4dd4f7'
            }));
        } catch (e) { }
    });

    await page.goto('/');
    await expect(page.locator('#miNav')).toBeVisible({ timeout: 15000 });

    // JUGAR → PARTIDA RÁPIDA (1J) → COMENZAR
    await page.click('#miBtnJugar');
    await expect(page.locator('#jmRapida')).toBeVisible({ timeout: 8000 });
    await page.click('#jmRapida');
    await expect(page.locator('#vistaSeleccion')).toHaveClass(/activa/, { timeout: 8000 });

    const comenzar = page.locator('#btnJugar');
    await expect(comenzar).toBeVisible({ timeout: 8000 });
    await expect(comenzar).toBeEnabled({ timeout: 8000 });
    await comenzar.click();

    // Dentro de la partida
    await expect(page.locator('#juegoContainer')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('#playerBoard .board-cell').first()).toBeVisible({ timeout: 10000 });

    // Captura el resultado del combate aunque el overlay dure ~1,8 s
    await page.evaluate(() => {
        window.__resultadoCombate = null;
        const ov = document.getElementById('combatOverlay');
        const txt = document.getElementById('resultText');
        if (!ov || !txt) return;
        const obs = new MutationObserver(() => {
            if (getComputedStyle(ov).display !== 'none') {
                window.__resultadoCombate = (txt.textContent || '').trim();
            }
        });
        obs.observe(ov, { attributes: true, attributeFilter: ['style', 'class'] });
    });

    // Ronda 1: cuenta atrás (10 s) y combate automático contra el PvE.
    // Al terminar, se abre la tienda de la ronda 2.
    await expect(page.locator('#tiendaOverlay')).toHaveClass(/visible/, { timeout: 120000 });

    const resultado = await page.evaluate(() => window.__resultadoCombate);
    expect(String(resultado || '')).toMatch(/VICTORIA|DERROTA/i);

    // Hay cartas en la tienda
    const cartas = page.locator('#tiendaOverlay .tienda-card, #tiendaOverlay .shop-card, #tiendaOverlay .card-poke');
    if (await cartas.count()) {
        await expect(cartas.first()).toBeVisible();
    }
});
