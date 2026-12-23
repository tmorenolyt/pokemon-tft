// ============================================================
// E2E · Tienda rediseñada (v3) + sistema de sprites
// ------------------------------------------------------------
// Comprueba:
//   · 4 cartas con MODELOS 3D (assets/sprites/pokemon/<id>.webp).
//   · Fondo y borde por coste con la paleta original.
//   · Sin indicadores duplicados de nivel ni oro.
//   · Probabilidades centradas en su franja.
//   · Hover: eleva 2 px sin cambiar tamaño ni proporciones.
//   · Renovar: cuesta 2 de oro y las cartas entran escalonadas.
//   · Sin oro: cartas oscurecidas pero legibles.
//   · Preparación = WebP pixel art estático · Combate = GIF animado.
//   · El banquillo y el tablero siguen usando pixel art.
// ============================================================
const { test, expect } = require('@playwright/test');

const PERFIL = {
    nombre: 'Tester', avatar: 'rojo', titulo: 'Entrenador',
    frase: 'Hola', insignias: [], emote: '😀', efecto: 'ninguno',
    mapa: 'auto', colorBorde: '#4dd4f7'
};

async function abrirPartidaRapida(page) {
    await page.addInitScript((perfil) => {
        localStorage.setItem('tutorial1jVisto', '1');
        localStorage.setItem('pktft_perfil_v1', JSON.stringify(perfil));
    }, PERFIL);
    await page.goto('/');
    await page.click('#miBtnJugar');
    await page.click('#jmRapida');
    await page.locator('#prIniciar').click();
    await page.locator('#playerBoard .board-cell').first().waitFor({ state: 'visible', timeout: 15000 });
    await page.waitForTimeout(400);
}

test('tienda: modelos 3D, sin duplicados, hover, sin oro y renovación', async ({ page }) => {
    test.setTimeout(60000);
    await abrirPartidaRapida(page);

    const base = await page.evaluate(() => {
        fase = 4; ronda = 4; nivelJugador = 4; oro = 10;
        // Equipo vacío: así las cartas de la tienda están en su estado normal
        // de rareza (sin borde plateado/dorado por copias previas).
        for (let i = 0; i < tablero.length; i++) tablero[i] = null;
        for (let i = 0; i < banquillo.length; i++) banquillo[i] = null;
        const P = (n) => TODOS_POKEMONS.find(x => x.nombre === n);
        window._P = P;
        tienda = ['Bulbasaur', 'Squirtle', 'Eevee', 'Pikachu'].map(n => JSON.parse(JSON.stringify(P(n))));
        abrirTienda(false);
        const cards = [...document.querySelectorAll('#tiendaGridTienda .shop-card:not(.shop-card-empty)')];
        const first = cards[0];
        const img = first.querySelector('.shop-sprite');
        const cs1 = getComputedStyle(first);
        const cs2 = getComputedStyle(cards[1]);
        const modal = document.querySelector('#tiendaOverlay .tienda-modal').getBoundingClientRect();
        const chances = document.getElementById('tiendaCostChances').getBoundingClientRect();
        const btns = [...document.querySelectorAll('#tiendaOverlay .tienda-acciones button')]
            .filter(b => getComputedStyle(b).display !== 'none').map(b => b.id);
        return {
            n: cards.length,
            src0: img.getAttribute('src'),
            anims: document.querySelectorAll('.shop-sprite-anim').length,
            border1: cs1.borderColor,
            border2: cs2.borderColor,
            bg0: cs1.backgroundImage,
            nivelEl: document.getElementById('tiendaNivelJugador'),
            oroEl: document.getElementById('tiendaHudOro'),
            hudEl: document.getElementById('tiendaHud'),
            chancesCount: document.querySelectorAll('#tiendaCostChances .tienda-cost-chance-item').length,
            chancesItem: document.getElementById('tiendaChance1').textContent,
            chancesCenter: Math.round((chances.left + chances.right) / 2),
            modalCenter: Math.round((modal.left + modal.right) / 2),
            btns,
            lock: document.getElementById('btnLockShopTienda').getBoundingClientRect(),
            reroll: document.getElementById('btnRefrescarTienda').getBoundingClientRect(),
            grid: document.getElementById('tiendaGridTienda').getBoundingClientRect()
        };
    });

    expect(base.n).toBe(4);
    // Modelos 3D originales (no el pixel art de static/)
    expect(base.src0).toMatch(/\/pokemon\/\d+\.webp$/);
    expect(base.src0).not.toContain('/static/');
    // Sin sprites animados superpuestos en la tienda
    expect(base.anims).toBe(0);
    // Paleta original: coste 1 gris azulado (#496368) y coste 2 azul (#336292)
    expect(base.border1).toBe('rgb(73, 99, 104)');
    expect(base.border2).toBe('rgb(51, 98, 146)');
    // Fondo con degradado suave por coste
    expect(base.bg0).toContain('linear-gradient');
    // Información duplicada retirada de la tienda
    expect(base.nivelEl).toBeNull();
    expect(base.oroEl).toBeNull();
    expect(base.hudEl).toBeNull();
    // 5 probabilidades centradas respecto al panel
    expect(base.chancesCount).toBe(5);
    expect(base.chancesItem).toContain('%');
    expect(Math.abs(base.chancesCenter - base.modalCenter)).toBeLessThanOrEqual(1);
    // En tienda de Pokémon solo se ven candado y renovar, con el candado a la izquierda
    expect(base.btns).toEqual(['btnLockShopTienda', 'btnRefrescarTienda']);
    expect(base.lock.right).toBeLessThanOrEqual(base.reroll.left);
    // Botones alineados con el borde derecho de las cartas
    expect(Math.abs(base.reroll.right - base.grid.right)).toBeLessThanOrEqual(2);

    // Esperar a que termine la animación de apertura (~180 ms) antes de medir
    await page.waitForTimeout(350);

    // Hover: eleva 3 px, no cambia tamaño y mantiene el borde de rareza
    const card = page.locator('#tiendaGridTienda .shop-card').first();
    const antes = await card.evaluate(el => {
        const c = el.getBoundingClientRect();
        return { w: c.width, h: c.height, top: c.top, transform: getComputedStyle(el).transform, border: getComputedStyle(el).borderColor };
    });
    await card.hover();
    await page.waitForTimeout(250);
    const hover = await card.evaluate(el => {
        const c = el.getBoundingClientRect();
        return { w: c.width, h: c.height, top: c.top, transform: getComputedStyle(el).transform, border: getComputedStyle(el).borderColor };
    });
    expect(hover.w).toBeCloseTo(antes.w, 0);
    expect(hover.h).toBeCloseTo(antes.h, 0);
    expect(hover.top).toBeCloseTo(antes.top - 2, 0);
    expect(hover.transform).not.toBe('none');
    // El borde se ilumina pero conserva la identidad de la rareza (no blanco)
    expect(hover.border).not.toBe(antes.border);
    expect(hover.border).not.toBe('rgb(255, 255, 255)');

    await page.mouse.move(5, 5);

    // Renovar: -2 de oro, 4 cartas nuevas y entrada escalonada
    await page.click('#btnRefrescarTienda');
    await page.waitForTimeout(60);
    const reroll = await page.evaluate(() => ({
        oro,
        // Las cartas antiguas que se desvanecen (cruce de 150 ms) no cuentan
        n: document.querySelectorAll('#tiendaGridTienda .shop-card:not(.shop-card-empty):not(.shop-card-saliendo):not(.shop-card-vuelo)').length,
        entradas: document.querySelectorAll('#tiendaGridTienda .shop-card-entrada').length,
        delays: [...document.querySelectorAll('#tiendaGridTienda .shop-card-entrada')].map(c => c.style.getPropertyValue('--shop-enter-delay'))
    }));
    expect(reroll.oro).toBe(8);
    expect(reroll.n).toBe(4);
    expect(reroll.entradas).toBe(4);
    expect(reroll.delays).toEqual(['0ms', '40ms', '80ms', '120ms']);

    // Sin oro: las cartas se oscurecen pero nombre y precio siguen visibles
    const sinOro = await page.evaluate(() => {
        oro = 0;
        renderizarTiendaIndependiente(true);
        return [...document.querySelectorAll('#tiendaGridTienda .shop-card:not(.shop-card-empty):not(.shop-card-saliendo):not(.shop-card-vuelo)')].map(c => ({
            cls: c.className,
            nombre: c.querySelector('.unit-name') ? c.querySelector('.unit-name').textContent : '',
            coste: c.querySelector('.cost-value') ? c.querySelector('.cost-value').textContent : '',
            spriteOp: getComputedStyle(c.querySelector('.shop-sprite')).opacity
        }));
    });
    expect(sinOro.length).toBe(4);
    for (const c of sinOro) {
        expect(c.cls).toContain('shop-card-sin-oro');
        expect(c.nombre.length).toBeGreaterThan(0);
        expect(c.coste.length).toBeGreaterThan(0);
        expect(Number(c.spriteOp)).toBeLessThan(1);
    }

    // Cierre animado (~120 ms) y luego oculto
    await page.evaluate(() => cerrarTienda());
    const cerrando = await page.evaluate(() => ({
        cls: document.getElementById('tiendaOverlay').className,
        display: getComputedStyle(document.getElementById('tiendaOverlay')).display
    }));
    expect(cerrando.cls).toContain('tienda-cerrando');
    expect(cerrando.display).toBe('flex');
    await page.waitForTimeout(260);
    const cerrado = await page.evaluate(() => getComputedStyle(document.getElementById('tiendaOverlay')).display);
    expect(cerrado).toBe('none');
});

test('sprites: tablero y banquillo usan pixel art estático en preparación', async ({ page }) => {
    test.setTimeout(60000);
    await abrirPartidaRapida(page);

    const prep = await page.evaluate(() => {
        fase = 4; ronda = 4;
        const P = (n) => TODOS_POKEMONS.find(x => x.nombre === n);
        for (let i = 0; i < tablero.length; i++) tablero[i] = null;
        for (let i = 0; i < banquillo.length; i++) banquillo[i] = null;
        for (let i = 0; i < enemyBoard.length; i++) enemyBoard[i] = null;
        tablero[5] = new Unidad(P('Pikachu'), 1, P('Pikachu').id, 1);
        banquillo[0] = new Unidad(P('Squirtle'), 1, P('Squirtle').id, 1);
        enemyBoard[5] = new Unidad(P('Charmander'), 1, P('Charmander').id, 1);
        renderizar();
        const a = document.querySelector('#playerBoard .board-cell.has-unit .unit-sprite');
        const b = document.querySelector('#enemigoBoard .board-cell.has-unit .unit-sprite');
        const c = document.querySelector('#banquilloGrid .bank-cell.has-unit .unit-sprite');
        return {
            a: a.getAttribute('src'), fa: a.dataset.spriteFormato,
            b: b.getAttribute('src'),
            c: c.getAttribute('src'), fc: c.dataset.spriteFormato
        };
    });
    expect(prep.a).toContain('/pokemon/static/25.webp');
    expect(prep.b).toContain('/pokemon/static/4.webp');
    expect(prep.c).toContain('/pokemon/static/7.webp');
    expect(prep.fa).toBe('estatico');
    expect(prep.fc).toBe('estatico');
});

test('sprites: preparación usa WebP estático y combate GIF animado', async ({ page }) => {
    test.setTimeout(60000);
    await abrirPartidaRapida(page);

    const prep = await page.evaluate(() => {
        fase = 4; ronda = 4;
        const P = (n) => TODOS_POKEMONS.find(x => x.nombre === n);
        for (let i = 0; i < tablero.length; i++) tablero[i] = null;
        for (let i = 0; i < enemyBoard.length; i++) enemyBoard[i] = null;
        tablero[5] = new Unidad(P('Pikachu'), 1, P('Pikachu').id, 1);
        enemyBoard[5] = new Unidad(P('Charmander'), 1, P('Charmander').id, 1);
        renderizar();
        const a = document.querySelector('#playerBoard .board-cell.has-unit .unit-sprite');
        const b = document.querySelector('#enemigoBoard .board-cell.has-unit .unit-sprite');
        return { a: a.getAttribute('src'), b: b.getAttribute('src'), fa: a.dataset.spriteFormato };
    });
    expect(prep.a).toContain('/pokemon/static/25.webp');
    expect(prep.b).toContain('/pokemon/static/4.webp');
    expect(prep.fa).toBe('estatico');

    const combate = await page.evaluate(() => {
        bloquearEstadoCombate();
        renderizarTablero('player', [tablero[5]]);
        const img = document.querySelector('#playerBoard .board-cell.has-unit .unit-sprite');
        const r = { flag: window._spritesEnCombate, src: img.getAttribute('src'), fmt: img.dataset.spriteFormato };
        liberarEstadoCombate();
        renderizar();
        const post = document.querySelector('#playerBoard .board-cell.has-unit .unit-sprite');
        r.postSrc = post.getAttribute('src');
        r.postFmt = post.dataset.spriteFormato;
        return r;
    });
    expect(combate.flag).toBe(true);
    expect(combate.src).toContain('/pokemon/25.gif');
    expect(combate.fmt).toBe('animado');
    // Al terminar, vuelve el WebP estático
    expect(combate.postSrc).toContain('/pokemon/static/25.webp');
    expect(combate.postFmt).toBe('estatico');
});

test('tienda de ronda 2: 3 cartas centradas con el mismo tamaño que la tienda de 4', async ({ page }) => {
    test.setTimeout(60000);
    await abrirPartidaRapida(page);

    const r = await page.evaluate(() => {
        const P = (n) => TODOS_POKEMONS.find(x => x.nombre === n);
        const nombres = ['Bulbasaur', 'Squirtle', 'Eevee'];
        fase = 2; ronda = 2; tiendaRonda2Comprada = false;
        tienda = nombres.map(n => JSON.parse(JSON.stringify(P(n))));
        abrirTienda(false);
        const grid = document.getElementById('tiendaGridTienda');
        const cards = [...grid.querySelectorAll('.shop-card')];
        const r2 = cards.map(c => c.getBoundingClientRect());
        const datos2 = { dataCartas: grid.dataset.cartas, wrapper: !!document.getElementById('tiendaWrapper'), n: cards.length, w: Math.round(r2[0].width), h: Math.round(r2[0].height) };
        cerrarTienda();

        fase = 4; ronda = 4; tiendaRonda2Comprada = true;
        tienda = [...nombres, 'Pikachu'].map(n => JSON.parse(JSON.stringify(P(n))));
        abrirTienda(false);
        const cards4 = [...grid.querySelectorAll('.shop-card')];
        const r4 = cards4[0].getBoundingClientRect();
        return { ...datos2, dataCartas4: grid.dataset.cartas, w4: Math.round(r4.width), h4: Math.round(r4.height) };
    });

    expect(r.n).toBe(3);
    expect(r.wrapper).toBe(false);
    expect(r.dataCartas).toBe('3');
    expect(r.dataCartas4).toBe('4');
    expect(Math.abs(r.w - r.w4)).toBeLessThanOrEqual(2);
    expect(Math.abs(r.h - r.h4)).toBeLessThanOrEqual(2);
});
