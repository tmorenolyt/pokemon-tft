// ============================================================
// E2E · Arrastrar un Pokémon del banco al tablero
// Protege el drag & drop tras optimizar el fantasma (transform + rAF).
// ============================================================
const { test, expect } = require('@playwright/test');

const PERFIL = {
    nombre: 'Tester', avatar: 'rojo', titulo: 'Entrenador',
    frase: 'Hola', victoria: 'Bien', derrota: 'Casi',
    insignias: [], emote: '😀', efecto: 'ninguno',
    mapa: 'auto', colorBorde: '#4dd4f7'
};

test('drag: banco → tablero mueve la unidad y el fantasma usa transform', async ({ page }) => {
    test.setTimeout(90000);

    await page.addInitScript((perfil) => {
        try {
            localStorage.setItem('tutorial1jVisto', '1');
            localStorage.setItem('pktft_perfil_v1', JSON.stringify(perfil));
            localStorage.setItem('nombreJugador', 'Tester');
        } catch (e) { }
    }, PERFIL);

    await page.goto('/');
    await expect(page.locator('#miNav')).toBeVisible({ timeout: 20000 });
    await page.click('#miBtnJugar');
    await expect(page.locator('#jmRapida')).toBeVisible({ timeout: 8000 });
    await page.click('#jmRapida');
    await expect(page.locator('#vistaSeleccion')).toHaveClass(/activa/, { timeout: 8000 });
    await page.click('#btnJugar');
    await expect(page.locator('#juegoContainer')).toBeVisible({ timeout: 15000 });

    // Ronda 1: hay una unidad en el banco y el tablero está vacío
    const origen = page.locator('#banquilloGrid .bank-cell.has-unit').first();
    await expect(origen).toBeVisible({ timeout: 15000 });
    const destino = page.locator('#playerBoard .board-cell:not(.has-unit)').first();
    await expect(destino).toBeVisible();

    const rOrigen = await origen.boundingBox();
    const rDestino = await destino.boundingBox();
    expect(rOrigen).toBeTruthy();
    expect(rDestino).toBeTruthy();

    const x0 = rOrigen.x + rOrigen.width / 2;
    const y0 = rOrigen.y + rOrigen.height / 2;
    const x1 = rDestino.x + rDestino.width / 2;
    const y1 = rDestino.y + rDestino.height / 2;

    await page.mouse.move(x0, y0);
    await page.mouse.down();
    await page.mouse.move(x0 + 12, y0 + 4, { steps: 3 });
    await page.mouse.move(x1, y1, { steps: 8 });
    await expect(page.locator('.drag-ghost')).toBeVisible({ timeout: 3000 });

    // El fantasma existe y se mueve con transform (compositor)
    const ghost = await page.evaluate(() => {
        const g = document.querySelector('.drag-ghost');
        if (!g) return null;
        const cs = getComputedStyle(g);
        return {
            transform: g.style.transform,
            computed: cs.transform,
            willChange: cs.willChange,
            snap: g.classList.contains('ghost-snap')
        };
    });
    expect(ghost).toBeTruthy();
    expect(String(ghost.transform)).toMatch(/^translate3d\(/);
    // El transform calculado no puede ser 'none' (CSS con !important lo anularía)
    expect(String(ghost.computed)).not.toBe('none');
    expect(ghost.willChange).toContain('transform');

    // 🧭 El resaltado del alcance usa outline, no border: la etiqueta de la
    // casilla (::before) no se desplaza porque el borde sigue en 2px.
    const bordes = await page.evaluate(() => {
        const cells = [...document.querySelectorAll('#playerBoard .board-cell')];
        const marcada = cells.find(x => x.style.outline);
        const normal = cells.find(x => !x.style.outline);
        if (!marcada || !normal) return null;
        return {
            marcada: getComputedStyle(marcada).borderTopWidth,
            normal: getComputedStyle(normal).borderTopWidth,
            outline: getComputedStyle(marcada).outlineWidth
        };
    });
    expect(bordes).toBeTruthy();
    // El borde no cambia de grosor al resaltar (la etiqueta no se mueve)
    expect(bordes.marcada).toBe(bordes.normal);
    expect(bordes.outline).toBe('3px');

    // 🛬 Al soltar, la carta vuela a la casilla (transición de 150 ms)
    await page.evaluate(() => {
        window.__vuelo = { visto: false, transicion: null };
        const g = document.querySelector('.drag-ghost');
        if (!g) return;
        const obs = new MutationObserver(() => {
            if (g.style.transition) {
                window.__vuelo.visto = true;
                window.__vuelo.transicion = g.style.transition;
                obs.disconnect();
            }
        });
        obs.observe(g, { attributes: true, attributeFilter: ['style'] });
    });
    await page.mouse.up();
    await expect.poll(async () => page.evaluate(() => window.__vuelo.visto), { timeout: 2000 }).toBe(true);
    const transicionVuelo = await page.evaluate(() => window.__vuelo.transicion);
    expect(String(transicionVuelo)).toContain('150ms');
    await expect(page.locator('.drag-ghost')).toHaveCount(0);

    // La unidad acabó en el tablero y ya no está en el banco
    await expect(page.locator('#playerBoard .board-cell.has-unit')).toHaveCount(1, { timeout: 5000 });
    await expect(page.locator('#banquilloGrid .bank-cell.has-unit')).toHaveCount(0);

    // Al soltar no queda ni destello amarillo ni animación en la casilla
    const dropLimpio = await page.evaluate(() => {
        const c = document.querySelector('#playerBoard .board-cell.has-unit');
        if (!c) return null;
        return {
            clase: c.classList.contains('drag-dropping'),
            animacion: getComputedStyle(c).animationName
        };
    });
    expect(dropLimpio).toEqual({ clase: false, animacion: 'none' });

    // 🧹 En preparación la carta va limpia: sin barras ni huecos de objetos
    const cartaPrep = await page.evaluate(() => {
        const c = document.querySelector('#playerBoard .board-cell.has-unit');
        const barra = (sel) => { const el = c && c.querySelector(sel); return el ? getComputedStyle(el).display : null; };
        return {
            combatiendo: document.body.classList.contains('combatiendo'),
            hp: barra('.unit-hp-container'),
            energia: barra('.energy-bar'),
            objetos: barra('.objetos-equipados')
        };
    });
    expect(cartaPrep.combatiendo).toBe(false);
    // Las barras se ven siempre; los huecos de objeto vacíos no.
    expect(cartaPrep.hp).not.toBe('none');
    expect(cartaPrep.energia).not.toBe('none');
    expect(cartaPrep.objetos).toBe('none');

    // …y en combate las barras siguen visibles
    await page.evaluate(() => document.body.classList.add('combatiendo'));
    const cartaCombate = await page.evaluate(() => {
        const c = document.querySelector('#playerBoard .board-cell.has-unit');
        const barra = (sel) => { const el = c && c.querySelector(sel); return el ? getComputedStyle(el).display : null; };
        return { hp: barra('.unit-hp-container'), energia: barra('.energy-bar') };
    });
    expect(cartaCombate.hp).not.toBe('none');
    expect(cartaCombate.energia).not.toBe('none');
    await page.evaluate(() => document.body.classList.remove('combatiendo'));

    // 🔁 Encadenar otro arrastre justo después: antes se bloqueaba el
    // pointerdown 250 ms y parecía que el juego no respondía.
    const rNueva = await page.locator('#playerBoard .board-cell.has-unit').first().boundingBox();
    await page.mouse.move(rNueva.x + rNueva.width / 2, rNueva.y + rNueva.height / 2);
    await page.mouse.down();
    await page.mouse.move(rNueva.x + rNueva.width / 2 + 14, rNueva.y + rNueva.height / 2 + 6, { steps: 3 });
    await expect(page.locator('.drag-ghost')).toBeVisible({ timeout: 2000 });
    await page.mouse.up();
});
