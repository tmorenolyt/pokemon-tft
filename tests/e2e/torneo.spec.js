// ============================================================
// E2E · Varias rondas y pantalla de resultados finales
// ============================================================
const { test, expect } = require('@playwright/test');

async function iniciarPartida(page) {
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
    await page.click('#miBtnJugar');
    await expect(page.locator('#jmRapida')).toBeVisible({ timeout: 8000 });
    await page.click('#jmRapida');
    await expect(page.locator('#vistaSeleccion')).toHaveClass(/activa/, { timeout: 8000 });
    await page.click('#btnJugar');
    await expect(page.locator('#juegoContainer')).toBeVisible({ timeout: 15000 });
}

// Compra la unidad obligatoria de la ronda 2, deja al rival sin
// unidades y lanza el combate.
async function jugarRondaRapida(page) {
    await page.evaluate(() => {
        try {
            if (typeof fase !== 'undefined' && fase === 2 && !window.tiendaRonda2Comprada) {
                const carta = document.querySelector('#tiendaGridTienda .shop-card');
                if (carta) carta.click();
            }
        } catch (e) { }
    });
    await page.waitForTimeout(500);
    await page.evaluate(() => {
        try {
            if (typeof enemyBoard !== 'undefined') for (let i = 0; i < enemyBoard.length; i++) enemyBoard[i] = null;
            if (typeof enemyBanquillo !== 'undefined') for (let i = 0; i < enemyBanquillo.length; i++) enemyBanquillo[i] = null;
        } catch (e) { }
    });
    // lanzarCombateAuto cierra la tienda él mismo si está abierta
    await page.evaluate(() => {
        try { window.lanzarCombateAuto(); } catch (e) { }
    });
}

test('varias rondas y resultados finales del torneo', async ({ page }) => {
    test.setTimeout(200000);

    await iniciarPartida(page);

    const tienda = page.locator('#tiendaOverlay');

    // Ronda 1 (PvE) → tienda de la ronda 2
    await expect(tienda).toHaveClass(/visible/, { timeout: 120000 });

    // Rondas 2 y 3 aceleradas
    for (let r = 0; r < 2; r++) {
        await jugarRondaRapida(page);
        await expect(tienda).toHaveClass(/visible/, { timeout: 90000 });
        await expect(page.locator('#tiendaOverlay .tienda-carta, #tiendaOverlay .tienda-card').first())
            .toBeVisible({ timeout: 10000 })
            .catch(() => { });
    }

    // Elimina a todos los rivales y termina la ronda → resumen + resultados
    await page.evaluate(() => {
        try {
            (window.torneoRivales || []).forEach(r => { r.vida = 0; r.eliminado = true; });
            // Mantener sincronizado el HP del rival activo (snapshotRivalActivo
            // reescribe r.vida con enemyHealth al terminar el combate).
            if (typeof enemyHealth !== 'undefined') enemyHealth = 0;
            window.enemyHealth = 0;
        } catch (e) { }
    });

    await jugarRondaRapida(page);

    // Resumen de partida (sale ~2 s después del combate)
    const siguiente = page.locator('#rpSiguiente');
    await expect(siguiente).toBeVisible({ timeout: 60000 });

    const puesto = (await page.locator('#rpPuesto').textContent()) || '';
    expect(puesto.trim().length).toBeGreaterThan(0);

    // Continuar → pantalla de resultados finales
    await siguiente.click();
    const resultados = page.locator('#pantallaResultadosFinales');
    await expect(resultados).toBeVisible({ timeout: 15000 });

    const filas = page.locator('#resultadosLista .fila-resultado');
    await expect(filas.first()).toBeVisible({ timeout: 10000 });
    expect(await filas.count()).toBe(8);

    // El jugador aparece en la lista y con su puesto
    await expect(page.locator('#resultadosLista .fila-resultado.es-jugador')).toHaveCount(1);
    const titulo = (await page.locator('#resultadosTitulo').textContent()) || '';
    expect(titulo.trim().length).toBeGreaterThan(0);

    // La pantalla se puede cerrar volviendo al menú
    page.once('dialog', d => d.accept());
    await page.click('#btnResultadosVolverMenu');
    await expect(page.locator('#vistaMenu')).toHaveClass(/activa/, { timeout: 15000 });
});
