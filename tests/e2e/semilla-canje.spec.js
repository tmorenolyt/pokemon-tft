// ============================================================
// E2E · Panel de Semillas Revivir con UN SOLO botón:
// canjea siempre el tramo más alto alcanzado y descuenta sus semillas.
// ============================================================
const { test, expect } = require('@playwright/test');

const PERFIL = {
    nombre: 'Tester', avatar: 'rojo', titulo: 'Entrenador',
    frase: 'Hola', insignias: [], emote: '😀', efecto: 'ninguno',
    mapa: 'auto', colorBorde: '#4dd4f7'
};

async function abrirPanelSemillas(page, semillas) {
    await page.addInitScript((perfil) => {
        try {
            localStorage.setItem('tutorial1jVisto', '1');
            localStorage.setItem('pktft_perfil_v1', JSON.stringify(perfil));
        } catch (e) { }
    }, PERFIL);

    await page.goto('/');
    await expect(page.locator('#miNav')).toBeVisible({ timeout: 20000 });
    await page.waitForFunction(() => !document.getElementById('pantallaCarga'), null, { timeout: 15000 });
    await page.click('#miBtnJugar');
    await page.click('#jmRapida');
    await page.click('#btnJugar');
    await expect(page.locator('#juegoContainer')).toBeVisible({ timeout: 15000 });
    await page.locator('#playerBoard .board-cell').first().waitFor({ state: 'visible', timeout: 20000 });

    await page.evaluate((n) => {
        initModoCreativo();
        cerrarPanelCreativo();
        const p = TODOS_POKEMONS.find(x => x.nombre === 'Bulbasaur') ||
            TODOS_POKEMONS.find(x => (x.tipos || []).includes('Planta'));
        const u = new Unidad(p, 1, p.id, p.coste);
        u.equipo = 'player'; u._indiceActual = 0; u._indiceTablero = 'player';
        u._filaGlobal = 1; u._colGlobal = 1; u.objetos = [];
        u.actualizarStats(); u.hp = u.maxHp;
        tablero[0] = u;
        window.semillasNuevaVerde = n;
        renderizar();
        if (typeof aplicarSinergias === 'function') aplicarSinergias();
        abrirCartaSinergia('Planta', false, 'player');
    }, semillas);
    await page.waitForTimeout(700);
}

const estadoPanel = (page) => page.evaluate(() => {
    const panel = document.querySelector('#nuevaVerdeContainer .nv-panel');
    if (!panel) return null;
    const actual = panel.querySelector('.nv-tramo-actual .nv-tramo-semillas');
    const btn = panel.querySelector('.nv-btn-obtener');
    return {
        botones: panel.querySelectorAll('.nv-btn-obtener').length,
        botonesAntiguos: panel.querySelectorAll('.nv-btn-canjear-tramo').length,
        tramoActual: actual ? actual.textContent.trim() : null,
        premio: (panel.querySelector('.nv-accion-txt') || {}).textContent.trim(),
        deshabilitado: btn ? btn.disabled : null,
        aviso: (panel.querySelector('.nv-accion-aviso') || {}).textContent || '',
        contador: (panel.querySelector('.nv-contador-base') || {}).textContent,
        semillas: window.semillasNuevaVerde
    };
});

test('semillas: un solo botón canjea el tramo más alto alcanzado', async ({ page }) => {
    test.setTimeout(120000);
    await abrirPanelSemillas(page, 100);

    let s = await estadoPanel(page);
    expect(s).not.toBeNull();
    expect(s.botones).toBe(1);           // un único botón
    expect(s.botonesAntiguos).toBe(0);   // sin botones por tramo
    expect(s.tramoActual).toBe('[80]');  // con 100 semillas el tramo alcanzado es 80
    expect(s.premio).toBe('1 Pokémon coste 2 · 2★');
    expect(s.deshabilitado).toBe(false);

    const antes2Estrellas = await page.evaluate(() =>
        [...tablero, ...banquillo].filter(u => u && u.nivel >= 2).length);

    await page.click('#nuevaVerdeContainer .nv-btn-obtener');
    await page.waitForTimeout(900);

    const despues = await page.evaluate(() => ({
        semillas: window.semillasNuevaVerde,
        nivel2: [...tablero, ...banquillo].filter(u => u && u.nivel >= 2).length
    }));

    expect(despues.semillas).toBe(20);              // 100 - 80
    expect(despues.nivel2).toBeGreaterThan(antes2Estrellas);
});

test('semillas: con pocas semillas el botón queda bloqueado', async ({ page }) => {
    test.setTimeout(120000);
    await abrirPanelSemillas(page, 5);

    const s = await estadoPanel(page);
    expect(s.botones).toBe(1);
    expect(s.tramoActual).toBe(null);   // ningún tramo alcanzado
    expect(s.deshabilitado).toBe(true);
    expect(s.aviso).toContain('Te faltan 5 semillas');

    await page.click('#nuevaVerdeContainer .nv-btn-obtener', { force: true }).catch(() => { });
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => window.semillasNuevaVerde)).toBe(5);
});
