// ============================================================
// E2E · Estados visuales de las cartas de compra
// ------------------------------------------------------------
// · Sin copias      → borde original de rareza, sin efectos.
// · Ya tengo copias → borde plateado #C5D3DF, brillo #E8F0F7 estático.
// · Fusión lista    → borde dorado #FFD76A, brillo #DDF... (DDA52C) +
//                     interior #FFF0B5, respiración 1.8 s y destello 3 s.
// · Nunca se combinan ambos estados; sin indicador ×N.
// · Estrellas = nivel real de la tienda (1★), sin anticipar la fusión.
// · Hover: resalta copias en tablero/banquillo (plateado/dorado) y se limpia.
// ============================================================
const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 1920, height: 1080 } });

const PERFIL = {
    nombre: 'Tester', avatar: 'rojo', titulo: 'Entrenador',
    frase: 'Hola', insignias: [], emote: '😀', efecto: 'ninguno',
    mapa: 'auto', colorBorde: '#4dd4f7'
};
const CARD = '#tiendaGridTienda .shop-card:not(.shop-card-empty):not(.shop-card-saliendo):not(.shop-card-vuelo)';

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

async function montarEscena(page, modo) {
    await page.evaluate((modo) => {
        fase = 6; ronda = 6; oro = 20; nivelJugador = 5; combatiendo = false;
        const P = (n) => TODOS_POKEMONS.find(x => x.nombre === n);
        for (let i = 0; i < tablero.length; i++) tablero[i] = null;
        for (let i = 0; i < banquillo.length; i++) banquillo[i] = null;
        if (modo === 'tresEstados') {
            tablero[0] = new Unidad(P('Bulbasaur'), 1, P('Bulbasaur').id, 1);
            banquillo[0] = new Unidad(P('Bulbasaur'), 1, P('Bulbasaur').id, 1);
            banquillo[1] = new Unidad(P('Charmander'), 1, P('Charmander').id, 1);
            tienda = ['Bulbasaur', 'Squirtle', 'Charmander', 'Pikachu'].map(n => JSON.parse(JSON.stringify(P(n))));
        } else if (modo === 'cadena') {
            tablero[0] = new Unidad(P('Bulbasaur'), 1, P('Bulbasaur').id, 1);
            banquillo[0] = new Unidad(P('Bulbasaur'), 1, P('Bulbasaur').id, 1);
            tablero[1] = new Unidad(P('Ivysaur'), 2, P('Bulbasaur').id, 1);
            banquillo[1] = new Unidad(P('Ivysaur'), 2, P('Bulbasaur').id, 1);
            tienda = ['Bulbasaur', 'Squirtle', 'Charmander', 'Pikachu'].map(n => JSON.parse(JSON.stringify(P(n))));
        } else if (modo === 'compra') {
            banquillo[0] = new Unidad(P('Bulbasaur'), 1, P('Bulbasaur').id, 1);
            tienda = ['Bulbasaur', 'Bulbasaur', 'Bulbasaur', 'Squirtle'].map(n => JSON.parse(JSON.stringify(P(n))));
        }
        renderizar();
        abrirTienda(false);
    }, modo);
    await page.waitForTimeout(500);
}

const infoCarta = (page, nombre) => page.evaluate(({ nombre, CARD }) => {
    const c = [...document.querySelectorAll(CARD)].find(x => x.dataset.pokemon === nombre);
    if (!c) return null;
    const cs = getComputedStyle(c);
    const bf = getComputedStyle(c, '::before');
    const st = c.querySelector('.estrellas-img');
    const r = c.getBoundingClientRect();
    return {
        cls: c.className, border: cs.borderColor, bw: cs.borderWidth, shadow: cs.boxShadow,
        anim: cs.animationName, dur: cs.animationDuration, befAnim: bf.animationName, befContent: bf.content,
        star: st ? st.getAttribute('alt') : null, src: st ? st.getAttribute('src') : null,
        copias: c.querySelectorAll('.shop-card-copias').length,
        w: Math.round(r.width), h: Math.round(r.height), bg: cs.backgroundImage
    };
}, { nombre, CARD });

test('tres estados de borde: normal, plateado y dorado animado (sin ×N, estrellas reales)', async ({ page }) => {
    test.setTimeout(60000);
    await prepararPartida(page);
    await montarEscena(page, 'tresEstados');

    const dorado = await infoCarta(page, 'Bulbasaur');
    const normal = await infoCarta(page, 'Squirtle');
    const plata = await infoCarta(page, 'Charmander');
    const normal1 = await infoCarta(page, 'Pikachu');

    // Fusión disponible → dorado animado
    expect(dorado.cls).toContain('fusion-ready');
    expect(dorado.cls).not.toContain('fusion-pair-ready');
    expect(dorado.border).toBe('rgb(255, 215, 106)');
    expect(dorado.bw).toBe('2px');
    expect(dorado.anim).toBe('tiendaFusionRespiracion');
    expect(dorado.dur).toBe('1.8s');
    expect(dorado.befAnim).toBe('tiendaFusionContorno');
    expect(dorado.shadow).toContain('221, 165, 44');
    expect(dorado.shadow).toContain('255, 240, 181');

    // Ya tengo copias → plateado estático
    expect(plata.cls).toContain('fusion-pair-ready');
    expect(plata.cls).not.toContain('fusion-ready');
    expect(plata.border).toBe('rgb(197, 211, 223)');
    expect(plata.bw).toBe('2px');
    expect(plata.anim).toBe('none');
    expect(plata.befContent).toBe('none');
    expect(plata.shadow).toContain('232, 240, 247');

    // Sin copias → borde original de rareza, sin efectos
    expect(normal.cls).not.toContain('fusion-ready');
    expect(normal.cls).not.toContain('fusion-pair-ready');
    expect(normal.border).toBe('rgb(51, 98, 146)'); // coste 2
    expect(normal.anim).toBe('none');
    expect(normal1.cls).toBe('shop-card cost-1');
    expect(normal1.border).toBe('rgb(73, 99, 104)'); // coste 1
    expect(normal1.shadow).not.toContain('232, 240, 247');
    expect(normal1.shadow).not.toContain('221, 165, 44');

    // Sin indicador ×N; estrellas = nivel real (1★), nunca anticipadas
    for (const c of [dorado, normal, plata, normal1]) {
        expect(c.copias).toBe(0);
        expect(c.star).toBe('1★');
        expect(c.src).toContain('rank1.webp');
    }
    // Dimensiones y fondo de rareza intactos en los tres estados
    expect(dorado.w).toBe(normal1.w);
    expect(dorado.h).toBe(normal1.h);
    expect(plata.w).toBe(normal1.w);
    expect(plata.h).toBe(normal1.h);
    expect(dorado.bg).toBe(normal1.bg);

    // Hover dorado: resalta las 2 copias que participan (tablero + banquillo)
    await page.locator(CARD).filter({ hasText: 'Bulbasaur' }).first().hover();
    await page.waitForTimeout(200);
    let hl = await page.evaluate(() => ({
        fus: [...document.querySelectorAll('.tienda-fusion-resaltada')].map(e => e.closest('#playerBoard') ? 'T' + e.dataset.indice : 'B' + e.dataset.indice).sort(),
        cop: document.querySelectorAll('.tienda-copia-resaltada').length,
        color: getComputedStyle(document.querySelector('#playerBoard .board-cell[data-indice="0"]')).borderColor,
        grid: getComputedStyle(document.querySelector('#playerBoard .board-cell:not(.has-unit)')).borderColor,
        spriteFilter: getComputedStyle(document.querySelector('#playerBoard .board-cell[data-indice="0"] .unit-sprite')).filter
    }));
    expect(hl.fus).toEqual(['B0', 'T0']);
    expect(hl.cop).toBe(0);
    expect(hl.color).toBe(hl.grid);
    expect(hl.spriteFilter).toContain('drop-shadow');
    await page.mouse.move(5, 5);
    await page.waitForTimeout(150);
    expect(await page.evaluate(() => document.querySelectorAll('.tienda-fusion-resaltada, .tienda-copia-resaltada').length)).toBe(0);

    // Hover plateado: resalta la copia de Charmander en el banquillo
    await page.locator(CARD).filter({ hasText: 'Charmander' }).first().hover();
    await page.waitForTimeout(400);
    hl = await page.evaluate(() => ({
        cop: [...document.querySelectorAll('.tienda-copia-resaltada')].map(e => 'B' + e.dataset.indice),
        fus: document.querySelectorAll('.tienda-fusion-resaltada').length,
        color: getComputedStyle(document.querySelector('#banquilloGrid .bank-cell[data-indice="1"]')).borderColor
    }));
    expect(hl.cop).toEqual(['B1']);
    expect(hl.fus).toBe(0);
    expect(hl.color).toBe('rgb(197, 211, 223)');
    await page.mouse.move(5, 5);
    await page.waitForTimeout(150);
    expect(await page.evaluate(() => document.querySelectorAll('.tienda-fusion-resaltada, .tienda-copia-resaltada').length)).toBe(0);
});

test('los efectos se actualizan al comprar/fusionar y al reabrir la tienda', async ({ page }) => {
    test.setTimeout(90000);
    await prepararPartida(page);
    await montarEscena(page, 'compra');

    // 1 copia → las 3 cartas de Bulbasaur son plateadas
    let cartas = await page.evaluate((CARD) => [...document.querySelectorAll(CARD)].map(c => ({ n: c.dataset.pokemon, cls: c.className, star: c.querySelector('.estrellas-img').getAttribute('alt') })), CARD);
    const platas = cartas.filter(c => c.n === 'Bulbasaur');
    expect(platas.length).toBe(3);
    for (const c of platas) {
        expect(c.cls).toContain('fusion-pair-ready');
        expect(c.cls).not.toContain('fusion-ready');
    }

    // Compra sin fusión: tienda abierta; las restantes pasan a doradas
    await page.locator(CARD).first().click();
    await page.waitForTimeout(600);
    const s1 = await page.evaluate((CARD) => ({
        abierta: tiendaAbierta, oro, ban: banquillo.filter(Boolean).map(u => u.pokemon.nombre),
        cartas: [...document.querySelectorAll(CARD)].map(c => ({ n: c.dataset.pokemon, cls: c.className, star: c.querySelector('.estrellas-img').getAttribute('alt') }))
    }), CARD);
    expect(s1.abierta).toBe(true);
    expect(s1.oro).toBe(19);
    expect(s1.ban.filter(n => n === 'Bulbasaur').length).toBe(2);
    const doradas = s1.cartas.filter(c => c.n === 'Bulbasaur');
    expect(doradas.length).toBe(2);
    for (const c of doradas) {
        expect(c.cls).toContain('fusion-ready');
        expect(c.cls).not.toContain('fusion-pair-ready');
        expect(c.star).toBe('1★');
    }

    // Compra que completa la fusión: evoluciona, se cierra la tienda
    await page.locator(CARD).first().click();
    await page.waitForTimeout(1400);
    const s2 = await page.evaluate(() => ({
        abierta: tiendaAbierta, disp: getComputedStyle(document.getElementById('tiendaOverlay')).display,
        ban: banquillo.filter(Boolean).map(u => u.pokemon.nombre + u.nivel)
    }));
    expect(s2.ban).toContain('Ivysaur2');
    expect(s2.abierta).toBe(false);
    expect(s2.disp).toBe('none');

    // Al reabrir: el Bulbasaur restante ya no completa fusión → plateado
    await page.click('#btnAbrirTiendaAccion');
    await page.waitForTimeout(500);
    const ult = await infoCarta(page, 'Bulbasaur');
    expect(ult.cls).toContain('fusion-pair-ready');
    expect(ult.cls).not.toContain('fusion-ready');
    expect(ult.border).toBe('rgb(197, 211, 223)');
    expect(ult.star).toBe('1★');

    // Su copia (Ivysaur 2★) se resalta en plateado al pasar el ratón
    await page.locator(CARD).first().hover();
    await page.waitForTimeout(400);
    const cop = await page.evaluate(() => [...document.querySelectorAll('.tienda-copia-resaltada')].map(e => 'B' + e.dataset.indice));
    expect(cop).toEqual(['B0']);
});

test('cadena hasta 3★: dorado y hover resalta las 4 copias participantes', async ({ page }) => {
    test.setTimeout(60000);
    await prepararPartida(page);
    await montarEscena(page, 'cadena');
    const c = await infoCarta(page, 'Bulbasaur');
    expect(c.cls).toContain('fusion-ready');
    expect(c.cls).not.toContain('fusion-pair-ready');
    expect(c.star).toBe('1★');
    await page.locator(CARD).first().hover();
    await page.waitForTimeout(250);
    const hl = await page.evaluate(() => ({
        total: document.querySelectorAll('.tienda-fusion-resaltada').length,
        tab: [...document.querySelectorAll('#playerBoard .tienda-fusion-resaltada')].map(e => e.dataset.indice).sort(),
        ban: [...document.querySelectorAll('#banquilloGrid .tienda-fusion-resaltada')].map(e => e.dataset.indice).sort(),
        cop: document.querySelectorAll('.tienda-copia-resaltada').length
    }));
    expect(hl).toEqual({ total: 4, tab: ['0', '1'], ban: ['0', '1'], cop: 0 });
    await page.mouse.move(5, 5);
    await page.waitForTimeout(150);
    expect(await page.evaluate(() => document.querySelectorAll('.tienda-fusion-resaltada, .tienda-copia-resaltada').length)).toBe(0);
});

test('prefers-reduced-motion: dorado fijo sin respiración ni destello', async ({ page }) => {
    test.setTimeout(60000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await prepararPartida(page);
    await montarEscena(page, 'tresEstados');
    const c = await page.evaluate((CARD) => {
        const el = [...document.querySelectorAll(CARD)].find(x => x.dataset.pokemon === 'Bulbasaur');
        const cs = getComputedStyle(el);
        const bf = getComputedStyle(el, '::before');
        return { anim: cs.animationName, bef: bf.display, border: cs.borderColor, shadow: cs.boxShadow };
    }, CARD);
    expect(c.anim).toBe('none');
    expect(c.bef).toBe('none');
    expect(c.border).toBe('rgb(255, 215, 106)');
    expect(c.shadow).toContain('221, 165, 44');
});
