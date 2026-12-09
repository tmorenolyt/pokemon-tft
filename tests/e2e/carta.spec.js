// ============================================================
// E2E · Carta de Pokémon: stacks de Shock debajo de los objetos
// ============================================================
const { test, expect } = require('@playwright/test');

test('carta: los stacks de Shock salen debajo de los objetos', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#miNav')).toBeVisible({ timeout: 15000 });

    const info = await page.evaluate(() => {
        const p = POKEMONS[0];
        const u = new Unidad(p, 1, p.id, p.coste);
        u.shockStacks = 3;
        tablero[0] = u;
        abrirCarta('tablero', 0);
        const panel = document.getElementById('cartaPanel');
        const shock = panel.querySelector('.carta-shock');
        const objetos = panel.querySelector('.carta-objetos');
        return {
            visible: panel.classList.contains('visible'),
            bolts: shock ? shock.querySelectorAll('.shock-bolt').length : 0,
            filled: shock ? shock.querySelectorAll('.shock-bolt.filled').length : 0,
            label: shock ? shock.querySelector('.carta-shock-label').textContent : '',
            despuesDeObjetos: !!(shock && objetos && (objetos.compareDocumentPosition(shock) & Node.DOCUMENT_POSITION_FOLLOWING)),
            columnas: shock ? shock.querySelectorAll('.shock-col').length : 0,
            izq: shock ? shock.querySelectorAll('.shock-col-left .shock-bolt.filled').length : 0,
            der: shock ? shock.querySelectorAll('.shock-col-right .shock-bolt.filled').length : 0
        };
    });

    expect(info.visible).toBe(true);
    expect(info.bolts).toBe(6);
    expect(info.filled).toBe(3);
    expect(info.columnas).toBe(2);
    expect(info.izq).toBe(3); // 3 stacks → columna izquierda completa
    expect(info.der).toBe(0);
    expect(info.label).toContain('SHOCK 3/6');
    expect(info.despuesDeObjetos).toBe(true);

    // Sin stacks no se muestra la sección
    const sinStacks = await page.evaluate(() => {
        const u = new Unidad(POKEMONS[0], 1, POKEMONS[0].id, POKEMONS[0].coste);
        u.shockStacks = 0;
        tablero[0] = u;
        abrirCarta('tablero', 0);
        return !!document.querySelector('#cartaPanel .carta-shock');
    });
    expect(sinStacks).toBe(false);
});

test('tablero: los stacks creados durante el combate van encima de la barra de vida', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#miNav')).toBeVisible({ timeout: 15000 });

    const info = await page.evaluate(() => {
        const cell = document.createElement('div');
        cell.className = 'board-cell';
        cell.innerHTML = '<div class="hp-shock-wrap"><div class="unit-hp-container"></div></div>' +
            '<div class="objetos-equipados"><span class="objeto-equipado-tablero"></span></div>' +
            '<div class="unit-stars-right"></div>';
        document.body.appendChild(cell);
        // La unidad empieza sin stacks: el contenedor se crea ahora dinámicamente
        actualizarShockStacksVisual(cell, { shockStacks: 3 });
        const sh = cell.querySelector('.shock-stacks');
        const hp = cell.querySelector('.hp-shock-wrap');
        return {
            clases: sh ? sh.className : '',
            posicion: sh ? getComputedStyle(sh).position : '',
            dentroHpWrap: !!(sh && hp && sh.parentNode === hp),
            bolts: sh ? sh.querySelectorAll('.shock-bolt').length : 0,
            columnas: sh ? sh.querySelectorAll('.shock-col').length : 0
        };
    });

    expect(info.clases).toContain('shock-stacks-inline');
    expect(info.clases).toContain('shock-stacks-split');
    expect(info.posicion).toBe('absolute');
    expect(info.dentroHpWrap).toBe(true);
    expect(info.bolts).toBe(6);
    expect(info.columnas).toBe(2);
});
