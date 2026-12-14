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

test('el banco del rival va arriba, en el mismo orden, con el contador junto a la última casilla', async ({ page }) => {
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
        const rect = el => { const b = el.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; };
        const q = s => document.querySelector(s);
        const celdasEnemigas = [...document.querySelectorAll('#enemyBanquilloGrid .bank-cell')].map(rect);
        const celdasJugador = [...document.querySelectorAll('#banquilloGrid .bank-cell')].map(rect);
        const bancoEnemigo = rect(q('.bank-container-enemy'));
        const bancoJugador = rect(q('.bank-container-player'));
        const chapaEnemiga = rect(q('#bankHeaderEnemy'));
        const chapaJugador = rect(q('#bankHeaderPlayer'));
        const solapa = (a, c) => a.l < c.r - 0.5 && a.r > c.l + 0.5 && a.t < c.b - 0.5 && a.b > c.t + 0.5;
        return {
            bancoEnemigo, bancoJugador, chapaEnemiga, chapaJugador,
            celdasEnemigas, celdasJugador,
            direccion: getComputedStyle(q('#enemyBanquilloGrid')).flexDirection,
            tablero: rect(q('#playerBoard')),
            hud: (() => { const h = q('#juegoContainer .header-left'); return h ? rect(h.parentElement) : null; })(),
            vh: window.innerHeight,
            chapaPisaEnemigo: celdasEnemigas.some(c => solapa(chapaEnemiga, c)),
            chapaPisaJugador: celdasJugador.some(c => solapa(chapaJugador, c))
        };
    });

    // 1) Arriba, con una pequeña separación de la barra superior y sin
    //    meterse de lleno en el tablero (puede rozar su borde unos px).
    expect(r.bancoEnemigo.t).toBeLessThan(150);
    expect(r.bancoEnemigo.t).toBeGreaterThanOrEqual(r.hud.b + 1);
    expect(r.bancoEnemigo.b).toBeLessThanOrEqual(r.tablero.t + 6);
    expect(r.bancoEnemigo.t).toBeGreaterThanOrEqual(0);

    // 2) Misma fila de 8 que el jugador y en el MISMO orden (izquierda → derecha).
    expect(r.celdasEnemigas.length).toBe(8);
    expect(r.direccion).toBe('row');
    expect(Math.round(r.bancoEnemigo.w)).toBe(Math.round(r.bancoJugador.w));
    expect(Math.abs(r.bancoEnemigo.l - r.bancoJugador.l)).toBeLessThanOrEqual(1);
    const fila = r.celdasEnemigas[0].t;
    expect(r.celdasEnemigas.every(c => Math.abs(c.t - fila) <= 1)).toBe(true);
    expect(r.celdasEnemigas[0].l).toBeLessThan(r.celdasEnemigas[7].l);

    // 3) Jugador: chapa ENCIMA del extremo derecho del banco (pokéballs +
    //    contador), con una pequeña separación.
    const margenDerechaJugador = r.bancoJugador.r - r.chapaJugador.r;
    expect(margenDerechaJugador).toBeGreaterThanOrEqual(8);
    expect(margenDerechaJugador).toBeLessThanOrEqual(32);
    expect(r.chapaJugador.l).toBeGreaterThan(r.celdasJugador[3].l);
    const separacionJugador = r.celdasJugador[7].t - r.chapaJugador.b;
    expect(separacionJugador).toBeGreaterThanOrEqual(1);
    expect(separacionJugador).toBeLessThanOrEqual(8);

    // 4) Rival: chapa DEBAJO del banco, al final de la última casilla de la
    //    derecha (alineada con el borde derecho del banco).
    const margenDerecha = r.bancoEnemigo.r - r.chapaEnemiga.r;
    expect(margenDerecha).toBeGreaterThanOrEqual(6);
    expect(margenDerecha).toBeLessThanOrEqual(16);
    const separacionEnemigo = r.chapaEnemiga.t - r.bancoEnemigo.b;
    expect(separacionEnemigo).toBeGreaterThanOrEqual(1);
    expect(separacionEnemigo).toBeLessThanOrEqual(8);

    // Más grandes que antes (15px de alto)
    expect(r.chapaJugador.h).toBeGreaterThanOrEqual(20);
    expect(r.chapaEnemiga.h).toBeGreaterThanOrEqual(20);
    // Ninguna de las dos pisa las casillas de su banco
    expect(r.chapaPisaEnemigo).toBe(false);
    expect(r.chapaPisaJugador).toBe(false);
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
