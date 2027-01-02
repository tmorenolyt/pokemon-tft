// ============================================================
// E2E · Interacciones de la tienda
// ------------------------------------------------------------
// Candado: alterna estado lógico + visual (icono, color, tooltip), conserva
// las cartas entre rondas mientras está bloqueada, no se renueva sola ni
// vacía, la renovación manual CAMBIAR sigue funcionando y, al comprar un
// Pokémon de la tienda bloqueada, el candado se suelta solo y la tienda
// vuelve a renovarse en la ronda siguiente.
// Cierre automático: al iniciar un arrastre real (no con un simple clic) y
// al pulsar una sinergia; nunca al comprar, renovar o pulsar el candado.
// ============================================================
const { test, expect } = require('@playwright/test');

// Resolución de referencia del juego (1920 × 1080): con anchos pequeños la
// tienda abierta (alineada con el botón TIENDA) tapa el panel de sinergias.
test.use({ viewport: { width: 1920, height: 1080 } });

const PERFIL = {
    nombre: 'Tester', avatar: 'rojo', titulo: 'Entrenador',
    frase: 'Hola', insignias: [], emote: '😀', efecto: 'ninguno',
    mapa: 'auto', colorBorde: '#4dd4f7'
};

async function prepararPartida(page) {
    await page.addInitScript((perfil) => {
        try {
            localStorage.setItem('tutorial1jVisto', '1');
            localStorage.setItem('pktft_perfil_v1', JSON.stringify(perfil));
            localStorage.setItem('nombreJugador', 'Tester');
        } catch (e) { }
    }, PERFIL);
    await page.goto('/');
    await page.click('#miBtnJugar');
    await page.click('#jmRapida');
    await page.locator('#prIniciar').click();
    await page.locator('#playerBoard .board-cell').first().waitFor({ state: 'visible', timeout: 15000 });
    await page.waitForTimeout(450);
}

async function prepararTienda(page, opciones = {}) {
    await page.evaluate((opciones) => {
        fase = 6; ronda = 6; oro = 10; nivelJugador = 4; combatiendo = false;
        const P = (n) => TODOS_POKEMONS.find(x => x.nombre === n);
        for (let i = 0; i < tablero.length; i++) tablero[i] = null;
        for (let i = 0; i < banquillo.length; i++) banquillo[i] = null;
        for (let i = 0; i < enemyBoard.length; i++) enemyBoard[i] = null;
        tablero[5] = new Unidad(P('Pikachu'), 1, P('Pikachu').id, 1);
        banquillo[0] = new Unidad(P('Squirtle'), 1, P('Squirtle').id, 1);
        tienda = ['Bulbasaur', 'Charmander', 'Squirtle', 'Pikachu'].map(n => JSON.parse(JSON.stringify(P(n))));
        if (opciones && opciones.bloqueada) tiendaBloqueada = true;
        renderizar();
        abrirTienda(false);
    }, opciones);
    await page.waitForTimeout(450);
}

const estadoTienda = (page) => page.evaluate(() => {
    const btn = document.getElementById('btnLockShopTienda');
    const cs = getComputedStyle(btn);
    const ov = document.getElementById('tiendaOverlay');
    return {
        abierta: tiendaAbierta,
        bloqueada: tiendaBloqueada,
        oro,
        tienda: tienda.map(x => x ? x.nombre : null),
        icono: btn.querySelector('.lock-icon') ? btn.querySelector('.lock-icon').textContent : null,
        locked: btn.classList.contains('locked'),
        title: btn.title,
        aria: btn.getAttribute('aria-pressed'),
        color: cs.color,
        borde: cs.borderColor,
        cerrando: ov.classList.contains('tienda-cerrando'),
        display: getComputedStyle(ov).display,
        panelSinergias: !!window.panelSinergiasAbierto
    };
});

test('candado: alterna estado y representación; no gasta oro ni cierra la tienda', async ({ page }) => {
    test.setTimeout(60000);
    await prepararPartida(page);
    await prepararTienda(page);

    let s = await estadoTienda(page);
    expect(s.abierta).toBe(true);
    expect(s.bloqueada).toBe(false);
    expect(s.icono).toBe('🔓');
    expect(s.locked).toBe(false);
    expect(s.title).toBe('Bloquear tienda');
    expect(s.aria).toBe('false');

    // Bloquear (esperar a que termine la transición de color del borde)
    await page.click('#btnLockShopTienda');
    await page.waitForTimeout(300);
    s = await estadoTienda(page);
    expect(s.bloqueada).toBe(true);
    expect(s.abierta).toBe(true);
    expect(s.icono).toBe('🔒');
    expect(s.locked).toBe(true);
    expect(s.title).toBe('Desbloquear tienda');
    expect(s.aria).toBe('true');
    expect(s.oro).toBe(10);
    expect(s.tienda).toEqual(['Bulbasaur', 'Charmander', 'Squirtle', 'Pikachu']);
    // Resaltado dorado discreto (color y borde), también en hover
    expect(s.color).toBe('rgb(246, 202, 101)');
    expect(s.borde).toContain('246, 202, 101');
    await page.hover('#btnLockShopTienda');
    await page.waitForTimeout(240);
    const hover = await page.evaluate(() => {
        const c = getComputedStyle(document.getElementById('btnLockShopTienda'));
        return { color: c.color, borde: c.borderColor };
    });
    expect(hover.color).toBe('rgb(246, 202, 101)');
    expect(hover.borde).toContain('246, 202, 101');
    await page.mouse.move(5, 5);

    // Desbloquear: no renueva ni gasta oro
    await page.click('#btnLockShopTienda');
    await page.waitForTimeout(150);
    s = await estadoTienda(page);
    expect(s.bloqueada).toBe(false);
    expect(s.abierta).toBe(true);
    expect(s.icono).toBe('🔓');
    expect(s.title).toBe('Bloquear tienda');
    expect(s.oro).toBe(10);
    expect(s.tienda).toEqual(['Bulbasaur', 'Charmander', 'Squirtle', 'Pikachu']);

    // Cerrar y reabrir conserva el estado de bloqueo y las cartas
    await page.click('#btnLockShopTienda');
    await page.waitForTimeout(150);
    const antes = await estadoTienda(page);
    // En la tienda de Pokémon de escritorio la X está oculta: se cierra con
    // el botón dorado TIENDA (toggle), que también sirve para reabrir.
    await page.click('#btnAbrirTiendaAccion');
    await page.waitForTimeout(420);
    s = await estadoTienda(page);
    expect(s.abierta).toBe(false);
    expect(s.bloqueada).toBe(true);
    expect(s.oro).toBe(antes.oro);
    expect(s.tienda).toEqual(antes.tienda);
    await page.click('#btnAbrirTiendaAccion');
    await page.waitForTimeout(420);
    s = await estadoTienda(page);
    expect(s.abierta).toBe(true);
    expect(s.bloqueada).toBe(true);
    expect(s.icono).toBe('🔒');
    expect(s.tienda).toEqual(antes.tienda);
});

test('candado: bloqueada conserva cartas y huecos entre rondas; desbloqueada se renueva', async ({ page }) => {
    test.setTimeout(60000);
    await prepararPartida(page);
    await prepararTienda(page);

    // Bloquear y pasar de ronda sin comprar: mismas cartas y candado activo
    await page.click('#btnLockShopTienda');
    await page.waitForTimeout(120);
    const bloqueada = (await estadoTienda(page)).tienda;
    expect(bloqueada.filter(Boolean).length).toBe(4);

    // Ronda nueva con la tienda bloqueada (y abierta): mismas cartas
    await page.evaluate(() => { ronda = 8; fase = 8; });
    await page.evaluate(() => mostrarTiendaPostRonda());
    await page.waitForTimeout(450);
    let s = await estadoTienda(page);
    expect(s.bloqueada).toBe(true);
    expect(s.abierta).toBe(true);
    expect(s.tienda).toEqual(bloqueada);
    expect(s.icono).toBe('🔒');

    // Renovación manual CAMBIAR: funciona estando bloqueada (-2 oro) y
    // mantiene el candado activo y la tienda abierta
    const oroAntes = s.oro;
    await page.click('#btnRefrescarTienda');
    await page.waitForTimeout(500);
    s = await estadoTienda(page);
    expect(s.abierta).toBe(true);
    expect(s.bloqueada).toBe(true);
    expect(s.oro).toBe(oroAntes - 2);
    expect(s.tienda.length).toBe(4);
    expect(s.tienda.every(n => n !== null)).toBe(true);
    const trasReroll = s.tienda;

    // Ronda nueva: se conservan exactamente las cartas renovadas
    await page.evaluate(() => { ronda = 10; fase = 10; });
    await page.evaluate(() => mostrarTiendaPostRonda());
    await page.waitForTimeout(450);
    s = await estadoTienda(page);
    expect(s.tienda).toEqual(trasReroll);

    // Bloqueada y vacía: NO se renueva sola al avanzar de ronda
    await page.evaluate(() => {
        for (let i = 0; i < tienda.length; i++) tienda[i] = null;
        ronda = 11; fase = 11;
    });
    await page.evaluate(() => mostrarTiendaPostRonda());
    await page.waitForTimeout(450);
    s = await estadoTienda(page);
    expect(s.bloqueada).toBe(true);
    expect(s.tienda).toEqual([null, null, null, null]);

    // Desbloquear y avanzar de ronda: se renueva automáticamente
    await page.evaluate(() => { window.__tiendaPrevia = tienda; });
    await page.click('#btnLockShopTienda');
    await page.waitForTimeout(120);
    await page.evaluate(() => { ronda = 12; fase = 12; });
    await page.evaluate(() => mostrarTiendaPostRonda());
    await page.waitForTimeout(450);
    s = await estadoTienda(page);
    expect(s.bloqueada).toBe(false);
    expect(s.tienda.length).toBe(4);
    expect(s.tienda.every(n => n !== null)).toBe(true);
    const cambio = await page.evaluate(() => tienda !== window.__tiendaPrevia);
    expect(cambio).toBe(true);
});

test('candado: al comprar un Pokémon la tienda se desbloquea automáticamente y se renueva en la ronda siguiente', async ({ page }) => {
    test.setTimeout(60000);
    await prepararPartida(page);
    await prepararTienda(page);

    // Bloquear y pasar de ronda: la tienda conserva sus cartas con el candado
    await page.click('#btnLockShopTienda');
    await page.waitForTimeout(120);
    const bloqueada = (await estadoTienda(page)).tienda;
    await page.evaluate(() => { ronda = 8; fase = 8; });
    await page.evaluate(() => mostrarTiendaPostRonda());
    await page.waitForTimeout(450);
    let s = await estadoTienda(page);
    expect(s.bloqueada).toBe(true);
    expect(s.tienda).toEqual(bloqueada);

    // Comprar una carta con el candado activo: el candado se suelta solo
    await page.locator('#tiendaGridTienda .shop-card:not(.shop-card-empty)').first().click();
    await page.waitForTimeout(450);
    s = await estadoTienda(page);
    expect(s.abierta).toBe(true);
    expect(s.bloqueada).toBe(false);
    expect(s.icono).toBe('🔓');
    expect(s.locked).toBe(false);
    expect(s.title).toBe('Bloquear tienda');
    expect(s.aria).toBe('false');
    expect(s.tienda[0]).toBeNull();
    const conHueco = s.tienda;
    expect(conHueco.filter(Boolean).length).toBe(3);

    // Ronda nueva (sin candado): la tienda se renueva con 4 cartas llenas
    await page.evaluate(() => { ronda = 10; fase = 10; });
    await page.evaluate(() => mostrarTiendaPostRonda());
    await page.waitForTimeout(450);
    s = await estadoTienda(page);
    expect(s.bloqueada).toBe(false);
    expect(s.tienda.length).toBe(4);
    expect(s.tienda.every(n => n !== null)).toBe(true);
    expect(s.tienda).not.toEqual(conHueco);
});

test('comprar, renovar y pulsar el candado nunca cierran la tienda', async ({ page }) => {
    test.setTimeout(60000);
    await prepararPartida(page);
    await prepararTienda(page);

    await page.locator('#tiendaGridTienda .shop-card:not(.shop-card-empty)').first().click();
    await page.waitForTimeout(400);
    let s = await estadoTienda(page);
    expect(s.abierta).toBe(true);
    expect(s.oro).toBe(9);

    await page.click('#btnRefrescarTienda');
    await page.waitForTimeout(500);
    s = await estadoTienda(page);
    expect(s.abierta).toBe(true);
    expect(s.oro).toBe(7);

    await page.click('#btnLockShopTienda');
    await page.waitForTimeout(150);
    s = await estadoTienda(page);
    expect(s.abierta).toBe(true);
    expect(s.bloqueada).toBe(true);
});

test('arrastrar un Pokémon con la tienda abierta la cierra al empezar el arrastre (no con un clic)', async ({ page }) => {
    test.setTimeout(90000);
    await prepararPartida(page);
    await prepararTienda(page);

    // 1) Pulsar y soltar sin arrastrar: la tienda sigue abierta
    const celdaTab = page.locator('#playerBoard .board-cell.has-unit').first();
    let r = await celdaTab.boundingBox();
    const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.waitForTimeout(70);
    expect((await estadoTienda(page)).abierta).toBe(true);
    await page.mouse.up();
    await page.waitForTimeout(150);
    expect((await estadoTienda(page)).abierta).toBe(true);

    // 2) Arrastrar desde el tablero: cierre animado en cuanto empieza el drag
    const antes = await estadoTienda(page);
    r = await celdaTab.boundingBox();
    const x0 = r.x + r.width / 2, y0 = r.y + r.height / 2;
    await page.mouse.move(x0, y0);
    await page.mouse.down();
    await page.mouse.move(x0 + 35, y0 - 20, { steps: 1 });
    await page.waitForTimeout(40);
    let s = await estadoTienda(page);
    const drag = await page.evaluate(() => ({
        activo: document.body.classList.contains('dragging-active'),
        ghost: !!document.querySelector('.drag-ghost')
    }));
    expect(s.abierta).toBe(false);
    expect(s.cerrando).toBe(true);
    expect(s.display).not.toBe('none');
    expect(drag.activo).toBe(true);
    expect(drag.ghost).toBe(true);
    // El cierre no toca oro, cartas ni candado
    expect(s.oro).toBe(antes.oro);
    expect(s.tienda).toEqual(antes.tienda);
    expect(s.bloqueada).toBe(antes.bloqueada);
    await page.waitForTimeout(220);
    expect((await estadoTienda(page)).display).toBe('none');
    await page.mouse.up();
    await page.waitForTimeout(400);
    s = await estadoTienda(page);
    expect(s.abierta).toBe(false);
    expect(s.display).toBe('none'); // no se reabre sola

    // 3) Reabrir con el botón TIENDA y arrastrar desde el banquillo
    await page.click('#btnAbrirTiendaAccion');
    await page.waitForTimeout(420);
    expect((await estadoTienda(page)).abierta).toBe(true);
    const celdaBanco = page.locator('#banquilloGrid .bank-cell.has-unit').first();
    const rb = await celdaBanco.boundingBox();
    await page.mouse.move(rb.x + rb.width / 2, rb.y + rb.height / 2);
    await page.mouse.down();
    await page.mouse.move(rb.x + rb.width / 2 + 30, rb.y + rb.height / 2 - 30, { steps: 2 });
    await page.waitForTimeout(40);
    s = await estadoTienda(page);
    expect(s.abierta).toBe(false);
    expect(s.cerrando).toBe(true);
    // Cancelar el arrastre soltando fuera: la tienda no se reabre
    await page.mouse.move(4, 4, { steps: 2 });
    await page.mouse.up();
    await page.waitForTimeout(400);
    s = await estadoTienda(page);
    expect(s.abierta).toBe(false);
    expect(s.display).toBe('none');

    // 4) Se puede volver a abrir con el atajo de teclado
    await page.keyboard.press('t');
    await page.waitForTimeout(420);
    expect((await estadoTienda(page)).abierta).toBe(true);
});

test('pulsar una sinergia con la tienda abierta la cierra y abre la sinergia en un solo clic', async ({ page }) => {
    test.setTimeout(60000);
    await prepararPartida(page);
    await prepararTienda(page);

    // La lista de sinergias del panel lateral debe estar visible y abierta
    const filas = await page.evaluate(() => [...document.querySelectorAll('.spl-row')]
        .map(e => { const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height }; })
        .filter(f => f.w > 0 && f.h > 0));
    expect(filas.length).toBeGreaterThan(0);

    await page.mouse.click(filas[0].x, filas[0].y);
    await page.waitForTimeout(350);
    const s = await estadoTienda(page);
    expect(s.abierta).toBe(false);
    expect(s.display).toBe('none');
    expect(s.panelSinergias).toBe(true);
    // Un clic basta: la sinergia queda seleccionada (detalle abierto)
    const sel = await page.evaluate(() => !!document.querySelector('.spl-row.sel'));
    expect(sel).toBe(true);
});
