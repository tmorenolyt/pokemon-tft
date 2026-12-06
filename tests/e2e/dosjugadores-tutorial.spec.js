// ============================================================
// E2E · Modo 2 jugadores (local) y tutorial del Profesor Oak
// ============================================================
const { test, expect } = require('@playwright/test');

const PERFIL = {
    nombre: 'Tester', avatar: 'rojo', titulo: 'Entrenador',
    frase: 'Hola', victoria: 'Bien jugado', derrota: 'Casi',
    insignias: [], emote: '😀', efecto: 'ninguno',
    mapa: 'auto', colorBorde: '#4dd4f7'
};

function sembrarPerfil(page, tutorialVisto) {
    return page.addInitScript(({ perfil, visto }) => {
        try {
            if (visto) localStorage.setItem('tutorial1jVisto', '1');
            else localStorage.removeItem('tutorial1jVisto');
            localStorage.setItem('pktft_perfil_v1', JSON.stringify(perfil));
        } catch (e) { }
    }, { perfil: PERFIL, visto: !!tutorialVisto });
}

test('2 jugadores local: selección, nombres y cambio de turno', async ({ page }) => {
    test.setTimeout(90000);
    await sembrarPerfil(page, true);
    await page.goto('/');
    await expect(page.locator('#miNav')).toBeVisible({ timeout: 15000 });

    // JUGAR → tarjeta 2 JUGADORES (oculta en el menú nuevo → clic programático)
    await page.click('#miBtnJugar');
    await page.evaluate(() => document.getElementById('btnModo2j').click());
    await expect(page.locator('#vistaSeleccion')).toHaveClass(/activa/, { timeout: 8000 });
    await expect(page.locator('#panelJ2')).toBeVisible();
    await expect(page.locator('#vsCenter')).toBeVisible();

    // Nombres distintos para comprobar el intercambio de paneles
    await page.fill('#inputNombreJugador', 'Uno');
    await page.fill('#inputNombreJugador2', 'Dos');

    await page.click('#btnJugar');
    await expect(page.locator('#juegoContainer')).toBeVisible({ timeout: 15000 });

    // El modo 2P se activa poco después de init()
    await expect.poll(async () => page.evaluate(() => window.modoDosJugadores === true),
        { timeout: 15000 }).toBe(true);

    // Turno del jugador 1 y botón de pasar turno
    const btnTurno = page.locator('#btnPasarTurno');
    await expect(btnTurno).toBeVisible();
    await expect(btnTurno).toContainText('PASAR TURNO');
    expect(await page.evaluate(() => window.turnoJugador)).toBe(1);

    // Pasar turno → ahora juega el 2 y el botón pasa a COMBATIR
    await btnTurno.click();
    await expect.poll(async () => page.evaluate(() => window.turnoJugador), { timeout: 8000 }).toBe(2);
    await expect(btnTurno).toContainText('COMBATIR');
    await expect(page.locator('body')).toHaveClass(/turno-j2/);

    // El panel activo (izquierda) muestra al Jugador 2
    const nombreActivo = (await page.locator('#playerName').textContent()) || '';
    expect(nombreActivo.trim()).toBe('Dos');
});

test('tutorial: pasos de Oak, foco sobre banco y tablero, y salto', async ({ page }) => {
    test.setTimeout(90000);
    await sembrarPerfil(page, false); // tutorial NO visto → se ofrece y arranca
    await page.goto('/');
    await expect(page.locator('#miNav')).toBeVisible({ timeout: 15000 });

    // JUGAR → PARTIDA RÁPIDA (1J) → Ver tutorial
    await page.click('#miBtnJugar');
    await expect(page.locator('#jmRapida')).toBeVisible({ timeout: 8000 });
    await page.click('#jmRapida');
    await expect(page.locator('#vistaSeleccion')).toHaveClass(/activa/, { timeout: 8000 });
    await page.click('#j1VerTutorial');

    // El globo del tutorial aparece sobre la partida
    const tooltip = page.locator('#tutorial1jTooltip');
    await expect(tooltip).toBeVisible({ timeout: 20000 });
    expect(await page.evaluate(() => window.modoTutorial === true)).toBe(true);

    // Paso 1: el banco, con foco encima
    await expect(tooltip.locator('h3')).toHaveText('Tu banco');
    await expect(tooltip.locator('.tutorial1j-step')).toHaveText('Paso 1/9');
    const spot = page.locator('#tutorial1jSpotlight');
    await expect(spot).toBeVisible();

    const solapa = await page.evaluate(() => {
        const s = document.getElementById('tutorial1jSpotlight');
        const b = document.querySelector('.bank-container-player');
        if (!s || !b) return false;
        const r1 = s.getBoundingClientRect();
        const r2 = b.getBoundingClientRect();
        return r1.left < r2.right && r1.right > r2.left && r1.top < r2.bottom && r1.bottom > r2.top;
    });
    expect(solapa).toBe(true);

    // La cuenta atrás de preparación está pausada en el tutorial
    expect(await page.evaluate(() => {
        const el = document.getElementById('combateTimerHeader');
        return !el || getComputedStyle(el).display === 'none';
    })).toBe(true);

    // Siguiente → Paso 2 "Coloca tu Pokémon" (marca tablero + unidad del banco)
    await tooltip.locator('.tutorial1j-next').click();
    await expect(tooltip.locator('h3')).toHaveText('Coloca tu Pokémon');
    await expect(tooltip.locator('.tutorial1j-step')).toHaveText('Paso 2/9');
    await expect(page.locator('#tutorial1jSpotlight2')).toBeVisible();

    // Saltar tutorial: se limpia y queda marcado como visto
    await tooltip.locator('.tutorial1j-skip').click();
    await expect(page.locator('#tutorial1jTooltip')).toHaveCount(0);
    expect(await page.evaluate(() => window.modoTutorial === false)).toBe(true);
    expect(await page.evaluate(() => localStorage.getItem('tutorial1jVisto'))).toBe('1');
});
