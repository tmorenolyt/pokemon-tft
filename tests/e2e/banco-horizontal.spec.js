// ============================================================
// E2E · Banco del jugador en horizontal abajo + acciones a la derecha
// ============================================================
const { test, expect } = require('@playwright/test');

test('el banco va abajo en una fila y los botones a la derecha', async ({ page }) => {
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
    await page.waitForTimeout(900);

    const r = await page.evaluate(() => {
        const q = s => { const el = document.querySelector(s); if (!el) return null; const b = el.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
        const cells = [...document.querySelectorAll('#banquilloGrid .bank-cell')].map(c => c.getBoundingClientRect());
        const banco = q('.bank-container-player');
        const barra = q('.action-bar');
        const tablero = q('#playerBoard');
        const xp = q('#btnAdelantarNivel');
        const tiendaBtn = q('#btnAbrirTiendaAccion');
        return {
            banco, barra, tablero, xp, tiendaBtn,
            celdas: cells.map(c => ({ l: Math.round(c.left), t: Math.round(c.top), w: Math.round(c.width), h: Math.round(c.height) })),
            vw: window.innerWidth, vh: window.innerHeight
        };
    });

    // 1) El banco está abajo (pegado a la franja inferior) y es horizontal.
    expect(r.banco.b).toBeGreaterThan(r.vh - 12);
    expect(r.banco.w).toBeGreaterThan(r.banco.h);
    // 2) Las 8 casillas van en la MISMA fila.
    expect(r.celdas.length).toBe(8);
    const fila = r.celdas[0].t;
    expect(r.celdas.every(c => Math.abs(c.t - fila) <= 1)).toBe(true);
    expect(r.celdas[r.celdas.length - 1].l).toBeGreaterThan(r.celdas[0].l);
    // 3) No pisa el tablero.
    expect(r.banco.t).toBeGreaterThan(r.tablero.b);
    // 4) XP a la IZQUIERDA del banco y tienda a la DERECHA, sin solaparse.
    expect(r.xp.r).toBeLessThan(r.banco.l);
    expect(r.tiendaBtn.l).toBeGreaterThan(r.banco.r);
    expect(r.xp.b).toBeGreaterThan(r.vh - 12);
    // La tienda va un pelín más arriba del borde (así el botón de vender,
    // que ocupa su sitio y se agranda al pasar por encima, no toca abajo).
    expect(r.tiendaBtn.b).toBeLessThanOrEqual(r.vh - 6);
    expect(r.tiendaBtn.b).toBeGreaterThan(r.vh - 30);

    // 5) Casillas cuadradas y grandes (estilo TFT).
    expect(Math.abs(r.celdas[0].w - r.celdas[0].h)).toBeLessThanOrEqual(1);
    expect(r.celdas[0].w).toBeGreaterThanOrEqual(50);

    // 6) Botón de tienda grande con el oro y la etiqueta "TIENDA".
    await expect(page.locator('#btnAbrirTiendaAccion #tiendaOroBtn')).toHaveCount(1);
    await expect(page.locator('#btnAbrirTiendaAccion .btn-tienda-label')).toHaveCount(1);
    const tienda = await page.locator('#btnAbrirTiendaAccion').boundingBox();
    expect(tienda.height).toBeGreaterThanOrEqual(60);
    expect(tienda.width).toBeGreaterThanOrEqual(120);
});

test('el banco del rival sólo se ve al espiar y ocupa el sitio del mío', async ({ page }) => {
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
    await page.waitForTimeout(900);

    const medir = () => page.evaluate(() => {
        const rect = el => { const b = el.getBoundingClientRect(); return { l: Math.round(b.left), t: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height) }; };
        const q = s => document.querySelector(s);
        const rival = q('.bank-container-enemy');
        const mio = q('.bank-container-player');
        const visible = el => !!el && getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().width > 0;
        return {
            rivalVisible: visible(rival),
            mioVisible: visible(mio),
            rival: rect(rival),
            mio: rect(mio),
            chapaRival: rect(q('#bankHeaderEnemy')),
            espia: document.body.classList.contains('modo-espia'),
            celdasRival: [...document.querySelectorAll('#enemyBanquilloGrid .bank-cell')].length
        };
    });

    // 1) En partida normal el banco del rival NO se ve; el mío sí (abajo).
    const normal = await medir();
    expect(normal.rivalVisible).toBe(false);
    expect(normal.mioVisible).toBe(true);
    expect(normal.mio.h).toBeGreaterThan(40);

    // 2) Al espiar, el banco del rival ocupa EXACTAMENTE el sitio del mío
    //    y el mío se oculta mientras dura el espía.
    await page.evaluate(() => {
        window.enRondaPvE = false;
        const rival = window.torneoRivales.find(rv => !rv.eliminado && (!window.rivalActual || rv.nombre !== window.rivalActual.nombre));
        abrirInspeccionRival(rival.nombre);
    });
    await page.waitForTimeout(1200);
    const espia = await medir();
    expect(espia.espia).toBe(true);
    expect(espia.rivalVisible).toBe(true);
    expect(espia.celdasRival).toBe(8);
    expect(espia.mioVisible).toBe(false);
    expect(Math.abs(espia.rival.l - normal.mio.l)).toBeLessThanOrEqual(2);
    expect(Math.abs(espia.rival.t - normal.mio.t)).toBeLessThanOrEqual(2);
    expect(Math.abs(espia.rival.w - normal.mio.w)).toBeLessThanOrEqual(2);
    expect(Math.abs(espia.rival.h - normal.mio.h)).toBeLessThanOrEqual(2);
    // Su contador va ENCIMA del banco (abajo se saldría de la pantalla)
    expect(espia.chapaRival.b).toBeLessThanOrEqual(espia.rival.t + 1);

    // 3) Al volver de espiar, todo regresa a su sitio.
    await page.evaluate(() => { if (typeof cerrarEspia === 'function') cerrarEspia(); });
    await page.waitForTimeout(900);
    const vuelta = await medir();
    expect(vuelta.espia).toBe(false);
    expect(vuelta.rivalVisible).toBe(false);
    expect(vuelta.mioVisible).toBe(true);
    expect(Math.abs(vuelta.mio.t - normal.mio.t)).toBeLessThanOrEqual(2);
});

test('paneles de usuario/rival ocultos y racha en la primera casilla del banco', async ({ page }) => {
    test.setTimeout(60000);
    await page.addInitScript(() => {
        localStorage.setItem('tutorial1jVisto', '1');
        localStorage.setItem('nombreJugador', 'TmorenoL');
        localStorage.setItem('pktft_perfil_v1', JSON.stringify({
            nombre: 'TmorenoL', avatar: 'rojo', titulo: 'Entrenador',
            frase: 'Hola', insignias: [], emote: '😀', efecto: 'ninguno',
            mapa: 'auto', colorBorde: '#4dd4f7'
        }));
    });
    await page.goto('/');
    await page.click('#miBtnJugar');
    await page.click('#jmRapida');
    await page.locator('#btnJugar').click();
    await page.locator('#playerBoard .board-cell').first().waitFor({ state: 'visible', timeout: 15000 });
    await page.waitForTimeout(900);

    const r = await page.evaluate(() => {
        const panel = document.getElementById('playerInfoPanel');
        const panelE = document.getElementById('enemyInfoPanel');
        const chip = document.getElementById('bankRachaPlayer');
        const cabecera = document.getElementById('bankHeaderPlayer');
        const banco = document.querySelector('.bank-container-player');
        const celdas = [...document.querySelectorAll('#banquilloGrid .bank-cell')];
        const rc = chip.getBoundingClientRect();
        const rb = banco.getBoundingClientRect();
        const primera = celdas[0].getBoundingClientRect();
        return {
            panelVis: getComputedStyle(panel).visibility,
            panelEVis: getComputedStyle(panelE).visibility,
            chipVis: getComputedStyle(chip).visibility,
            chipTxt: chip.textContent.replace(/\s+/g, ' ').trim(),
            chipEncima: rc.bottom <= rb.top + 1,
            chipIzquierda: rc.left < primera.right,
            pokeballs: document.querySelectorAll('#bankCapsulePlayer .p-ball').length,
            pokeballsVis: getComputedStyle(document.getElementById('bankCapsulePlayer')).display,
            contador: cabecera.textContent.replace(/\s+/g, ' ').trim()
        };
    });

    // Los dos paneles grandes ya no se ven
    expect(r.panelVis).toBe('hidden');
    expect(r.panelEVis).toBe('hidden');

    // La racha + nombre viven en la primera casilla del banco
    expect(r.chipVis).toBe('visible');
    expect(r.chipTxt).toContain('x');
    expect(r.chipTxt).toContain('TmorenoL');
    expect(r.chipEncima).toBe(true);
    expect(r.chipIzquierda).toBe(true);

    // Las pokéballs vuelven a verse junto al contador
    expect(r.pokeballsVis).toBe('flex');
    expect(r.pokeballs).toBe(6);
    expect(r.contador).toMatch(/\d+\/\d+/);
});

test('las pokéballs se iluminan de derecha a izquierda', async ({ page }) => {
    test.setTimeout(60000);
    await page.addInitScript(() => {
        localStorage.setItem('tutorial1jVisto', '1');
        localStorage.setItem('nombreJugador', 'TmorenoL');
        localStorage.setItem('pktft_perfil_v1', JSON.stringify({
            nombre: 'TmorenoL', avatar: 'rojo', titulo: 'Entrenador',
            frase: 'Hola', insignias: [], emote: '😀', efecto: 'ninguno',
            mapa: 'auto', colorBorde: '#4dd4f7'
        }));
    });
    await page.goto('/');
    await page.click('#miBtnJugar');
    await page.click('#jmRapida');
    await page.locator('#btnJugar').click();
    await page.locator('#playerBoard .board-cell').first().waitFor({ state: 'visible', timeout: 15000 });
    await page.waitForTimeout(900);

    const leerBolas = () => page.evaluate(() =>
        [...document.querySelectorAll('#bankCapsulePlayer .p-ball')]
            .map(b => b.classList.contains('filled') ? 1 : 0)
            .join('')
    );

    // Sin unidades en el tablero: todas apagadas
    expect(await leerBolas()).toBe('000000');

    // Se arrastra la unidad del banco al tablero
    const origen = page.locator('#banquilloGrid .bank-cell.has-unit').first();
    await origen.waitFor({ state: 'visible', timeout: 15000 });
    const destino = page.locator('#playerBoard .board-cell:not(.has-unit)').first();
    const a = await origen.boundingBox();
    const d = await destino.boundingBox();
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(a.x + a.width / 2 + 12, a.y + a.height / 2 + 4, { steps: 3 });
    await page.mouse.move(d.x + d.width / 2, d.y + d.height / 2, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(600);

    // 🔵 La bola que se enciende es la ÚLTIMA (derecha), no la primera
    expect(await leerBolas()).toBe('000001');
});
