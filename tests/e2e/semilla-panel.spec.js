// ============================================================
// E2E · Semilla Milagro en la fila de Planta del panel de sinergias
// Tramos: 0/10 · 10/40 · 40/80 · 80/120 · 120/180
// ============================================================
const { test, expect } = require('@playwright/test');

const PERFIL = {
    nombre: 'Tester', avatar: 'rojo', titulo: 'Entrenador',
    frase: 'Hola', insignias: [], emote: '😀', efecto: 'ninguno',
    mapa: 'auto', colorBorde: '#4dd4f7'
};

async function prepararPlanta(page) {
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

    await page.evaluate(() => {
        initModoCreativo();
        cerrarPanelCreativo();
        const p = TODOS_POKEMONS.find(x => x.nombre === 'Bulbasaur') ||
            TODOS_POKEMONS.find(x => (x.tipos || []).includes('Planta'));
        const u = new Unidad(p, 1, p.id, p.coste);
        u.equipo = 'player'; u._indiceActual = 0; u._indiceTablero = 'player';
        u._filaGlobal = 1; u._colGlobal = 1; u.objetos = [];
        u.actualizarStats(); u.hp = u.maxHp;
        tablero[0] = u;
        window.semillasNuevaVerde = 0;
        renderizar();
        if (typeof aplicarSinergias === 'function') aplicarSinergias();
        if (typeof window.actualizarPanelSinergias === 'function') window.actualizarPanelSinergias();
    });
    await page.waitForTimeout(600);
}

async function tramoSemilla(page, total) {
    await page.evaluate((n) => {
        window.semillasNuevaVerde = n;
        if (typeof window.actualizarPanelSinergias === 'function') window.actualizarPanelSinergias();
    }, total);
    await page.waitForTimeout(450);
    return page.evaluate(() => {
        const seed = document.querySelector('#panelSinergiasOverlay .spl-row.con-semilla .spl-seed');
        return seed ? {
            clase: seed.className,
            texto: seed.querySelector('.spl-seed-num').textContent,
            semillas: document.querySelectorAll('#panelSinergiasOverlay .spl-seed').length,
            filaPlanta: !!document.querySelector('#panelSinergiasOverlay .spl-row.con-semilla')
        } : null;
    });
}

test('semilla: se muestra en la fila de Planta y cambia de tramo', async ({ page }) => {
    test.setTimeout(90000);
    await prepararPlanta(page);

    // Un solo badge: solo la fila de Planta lo lleva
    const t1 = await tramoSemilla(page, 0);
    expect(t1).not.toBeNull();
    expect(t1.filaPlanta).toBe(true);
    expect(t1.semillas).toBe(1);
    expect(t1.texto).toBe('0/10');
    expect(t1.clase).toContain('spl-seed-t1');

    // El contador muestra las semillas actuales / el siguiente umbral
    const t2 = await tramoSemilla(page, 15);
    expect(t2.texto).toBe('15/40');
    expect(t2.clase).toContain('spl-seed-t2');

    const t3 = await tramoSemilla(page, 45);
    expect(t3.texto).toBe('45/80');
    expect(t3.clase).toContain('spl-seed-t3');

    const t4 = await tramoSemilla(page, 90);
    expect(t4.texto).toBe('90/120');
    expect(t4.clase).toContain('spl-seed-t4');

    const t5 = await tramoSemilla(page, 150);
    expect(t5.texto).toBe('150/180');
    expect(t5.clase).toContain('spl-seed-t5');

    // Por encima del último tramo se queda en el máximo
    const max = await tramoSemilla(page, 240);
    expect(max.texto).toBe('180/180');
    expect(max.clase).toContain('spl-seed-t5');
});

test('aura: el contador del Aura de Miedo sale en la fila de Siniestro por tramos', async ({ page }) => {
    test.setTimeout(90000);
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

    // Dos Siniestro para que el Aura esté activa (nivel 2)
    await page.evaluate(() => {
        initModoCreativo();
        cerrarPanelCreativo();
        const sins = TODOS_POKEMONS.filter(p => (p.tipos || []).includes('Siniestro')).slice(0, 2);
        sins.forEach((p, i) => {
            const u = new Unidad(p, 1, p.id, p.coste);
            u.equipo = 'player'; u._indiceActual = i; u._indiceTablero = 'player';
            u._filaGlobal = 1; u._colGlobal = i; u.objetos = [];
            u.actualizarStats(); u.hp = u.maxHp;
            tablero[i] = u;
        });
        renderizar();
        aplicarSinergias();
    });
    await page.waitForTimeout(500);

    const aura = async (stacks) => {
        await page.evaluate((n) => {
            window.fearAuraStacks = n;
            if (typeof window.actualizarPanelSinergias === 'function') window.actualizarPanelSinergias();
        }, stacks);
        await page.waitForTimeout(450);
        return page.evaluate(() => {
            const b = document.querySelector('#panelSinergiasOverlay .spl-seed-aura');
            if (!b) return null;
            return {
                texto: b.querySelector('.spl-seed-num').textContent,
                clases: b.className,
                fila: b.closest('.spl-row').querySelector('.spl-row-name').textContent
            };
        });
    };

    const a1 = await aura(0);
    expect(a1).not.toBeNull();
    expect(a1.fila).toBe('Siniestro');
    expect(a1.texto).toBe('0/5');
    expect(a1.clases).toContain('spl-seed-t1');

    expect((await aura(7)).texto).toBe('7/15');
    expect((await aura(17)).texto).toBe('17/25');
    expect((await aura(30)).texto).toBe('30/40');
    expect((await aura(45)).texto).toBe('45/60');

    const max = await aura(70);
    expect(max.texto).toBe('60/60');
    expect(max.clases).toContain('spl-seed-t5');
});
