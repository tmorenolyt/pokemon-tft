// ============================================================
// E2E · Volver al menú al terminar la partida
// Al salir NO debe sonar el grito del Pokémon inicial (antes parecía
// que empezaba otra partida) y el menú debe quedar usable.
// ============================================================
const { test, expect } = require('@playwright/test');

const PERFIL = {
    nombre: 'TmorenoL', avatar: 'rojo', titulo: 'Entrenador',
    frase: 'Vamos alla', insignias: [], emote: '😀', efecto: 'ninguno',
    mapa: 'auto', colorBorde: '#4dd4f7'
};

test('al volver al menú no suena el grito del Pokémon inicial', async ({ page }) => {
    test.setTimeout(90000);

    page.on('dialog', d => d.accept());

    await page.addInitScript((perfil) => {
        localStorage.setItem('tutorial1jVisto', '1');
        localStorage.setItem('nombreJugador', perfil.nombre);
        localStorage.setItem('pktft_perfil_v1', JSON.stringify(perfil));
        // Espía: apunta la src de cada audio que se crea (los gritos son
        // assets/sounds/cries/*.ogg)
        window.__audiosCreados = [];
        const OrigAudio = window.Audio;
        window.Audio = function (src) {
            try { window.__audiosCreados.push(String(src || '')); } catch (e) { }
            return new OrigAudio(src);
        };
        window.Audio.prototype = OrigAudio.prototype;
    }, PERFIL);

    await page.goto('/');
    await expect(page.locator('#miNav')).toBeVisible({ timeout: 20000 });
    await page.click('#miBtnJugar');
    await page.click('#jmRapida');
    await page.locator('#btnJugar').click();
    await page.locator('#playerBoard .board-cell').first().waitFor({ state: 'visible', timeout: 20000 });

    // El grito del Pokémon inicial sí suena al empezar la partida
    // (se espera con margen: bajo carga el arranque puede tardar algo más)
    await expect.poll(async () => page.evaluate(() =>
        (window.__audiosCreados || []).filter(s => s.indexOf('sounds/cries/') !== -1).length
    ), { timeout: 10000 }).toBeGreaterThan(0);

    // Se limpia el registro y se sale por la pantalla de resultados
    await page.evaluate(() => { window.__audiosCreados.length = 0; });
    await page.evaluate(() => { window.mostrarPantallaResultadosFinales({}); });
    await expect(page.locator('#pantallaResultadosFinales')).toBeVisible();
    await page.click('#btnResultadosVolverMenu');
    await page.waitForTimeout(1800);

    // 🔇 Ningún grito nuevo al volver al menú
    const gritosAlSalir = await page.evaluate(() =>
        (window.__audiosCreados || []).filter(s => s.indexOf('sounds/cries/') !== -1)
    );
    expect(gritosAlSalir.length).toBe(0);

    // El menú queda visible y sin restos de la partida
    await expect(page.locator('#menuPrincipal')).toBeVisible();
    expect(await page.evaluate(() => document.getElementById('juegoContainer').style.display)).toBe('none');
    expect(await page.evaluate(() => document.querySelectorAll('#banquilloGrid .bank-cell.has-unit').length)).toBe(0);

    // Y se puede empezar otra partida limpia (con su grito inicial)
    await page.evaluate(() => { window.__audiosCreados.length = 0; });
    await page.click('#jmRapida');
    await page.locator('#btnJugar').click();
    await page.locator('#playerBoard .board-cell').first().waitFor({ state: 'visible', timeout: 20000 });
    await page.waitForTimeout(2000);
    const segunda = await page.evaluate(() => ({
        gritos: (window.__audiosCreados || []).filter(s => s.indexOf('sounds/cries/') !== -1).length,
        nivel: document.getElementById('levelNumber').textContent,
        ronda: document.getElementById('hudRondaActual').textContent,
        enBanco: document.querySelectorAll('#banquilloGrid .bank-cell.has-unit').length
    }));
    expect(segunda.gritos).toBeGreaterThan(0);
    expect(segunda.nivel).toBe('1');
    expect(segunda.ronda).toBe('Ronda 1');
    expect(segunda.enBanco).toBe(1);
});
