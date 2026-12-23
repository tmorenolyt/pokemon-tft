// ============================================================
// E2E · Tienda inferior (v3): posición, tamaño y limpieza visual
// ------------------------------------------------------------
// Comprueba:
//   · La tienda aparece abajo, justo encima del banquillo (sin taparlo
//     ni tapar XP/tienda/entrenador) y se amplía a la derecha hasta el
//     borde del botón principal TIENDA (silueta asimétrica).
//   · 4 cartas con modelos 3D del mismo tamaño, repartidas uniformemente.
//   · Sin indicadores duplicados de nivel ni oro.
//   · Probabilidades centradas; cierre discreto arriba a la derecha.
//   · Candado a la izquierda de CAMBIAR en la prolongación inferior derecha,
//     con el borde derecho de la 4ª carta alineado con CAMBIAR.
// ============================================================
const { test, expect } = require('@playwright/test');

const PERFIL = {
    nombre: 'Tester', avatar: 'rojo', titulo: 'Entrenador',
    frase: 'Hola', insignias: [], emote: '😀', efecto: 'ninguno',
    mapa: 'auto', colorBorde: '#4dd4f7'
};

async function prepararTienda(page) {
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
    await page.evaluate(() => {
        fase = 6; ronda = 6; oro = 10; nivelJugador = 4;
        const P = (n) => TODOS_POKEMONS.find(x => x.nombre === n);
        tienda = ['Bulbasaur', 'Charmander', 'Squirtle', 'Pikachu'].map(n => JSON.parse(JSON.stringify(P(n))));
        abrirTienda(false);
    });
    await page.waitForTimeout(500);
}

async function medirTienda(page) {
    return page.evaluate(() => {
        const R = (el) => {
            if (!el) return null;
            const r = el.getBoundingClientRect();
            return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height };
        };
        const modal = document.querySelector('#tiendaOverlay .tienda-modal');
        const grid = document.getElementById('tiendaGridTienda');
        const cards = [...grid.querySelectorAll('.shop-card:not(.shop-card-empty)')];
        const benchPartes = ['#bankRachaPlayer', '#bankHeaderPlayer', '.side-column-player .bank-container-player', '#banquilloGrid']
            .map(s => document.querySelector(s)).filter(Boolean).map(R).filter(r => r.w > 0 && r.h > 0);
        const benchTop = Math.min(...benchPartes.map(r => r.t));
        const pb = R(document.querySelector('.board-wrapper-player'));
        const eb = R(document.querySelector('.board-wrapper-enemy'));
        const ejeTablero = (Math.min(pb.l, eb.l) + Math.max(pb.r, eb.r)) / 2;
        const chances = R(document.getElementById('tiendaCostChances'));
        const cerrar = R(document.getElementById('btnCerrarTienda'));
        const lock = R(document.getElementById('btnLockShopTienda'));
        const reroll = R(document.getElementById('btnRefrescarTienda'));
        const gridR = R(grid);
        return {
            vw: window.innerWidth, vh: window.innerHeight,
            modal: R(modal), modalPos: getComputedStyle(modal).position,
            paddingTop: parseFloat(getComputedStyle(modal).paddingTop),
            grid: gridR,
            cards: cards.map(R),
            benchTop, ejeTablero,
            exp: R(document.getElementById('btnAdelantarNivel')),
            btnTienda: R(document.getElementById('btnAbrirTiendaAccion')),
            entrenador: R(document.getElementById('entrenadorSpritePlayer')),
            chances, cerrar, lock, reroll,
            hud: {
                hud: !!document.getElementById('tiendaHud'),
                nivel: !!document.getElementById('tiendaNivelJugador'),
                oro: !!document.getElementById('tiendaHudOro')
            },
            chancesItems: document.querySelectorAll('#tiendaCostChances .tienda-cost-chance-item').length,
            chanceColors: [...document.querySelectorAll('#tiendaCostChances .chance-value')].map(el => getComputedStyle(el).color),
            chanceFont: parseFloat(getComputedStyle(document.querySelector('#tiendaCostChances .chance-value')).fontSize),
            rerollEstilo: (() => {
                const cs = getComputedStyle(document.getElementById('btnRefrescarTienda'));
                return { bg: cs.backgroundImage, color: cs.color, radius: cs.borderRadius, h: parseFloat(cs.height) };
            })(),
            lockSize: { w: lock.w, h: lock.h },
            fuentes: cards.map(c => {
                const s = c.querySelector('.shop-sprite');
                return s ? s.getAttribute('src') : null;
            }),
            pathD: (() => {
                const p = document.querySelector('#tiendaOverlay .tienda-silueta-path');
                return p ? (p.getAttribute('d') || '') : '';
            })()
        };
    });
}

function solapan(a, b) {
    if (!a || !b) return false;
    return !(a.r <= b.l || a.l >= b.r || a.b <= b.t || a.t >= b.b);
}

for (const [nombre, vp] of [['1280x720', { width: 1280, height: 720 }], ['1920x1080', { width: 1920, height: 1080 }]]) {
    test(`tienda inferior: centrada sobre el banquillo y sin datos duplicados (${nombre})`, async ({ page }) => {
        test.setTimeout(60000);
        await page.setViewportSize(vp);
        await prepararTienda(page);
        const r = await medirTienda(page);

        // Contenedor inferior fijo: conserva el borde izquierdo centrado sobre
        // el área de combate y se amplía a la derecha hasta el botón TIENDA
        expect(r.modalPos).toBe('fixed');
        expect(r.cards.length).toBe(4);
        expect(r.modal.l).toBeLessThan(r.ejeTablero);
        // El panel llega al borde del botón TIENDA más su padding interior
        expect(r.modal.r).toBeGreaterThanOrEqual(r.btnTienda.r - 1);
        expect(r.modal.r - r.btnTienda.r).toBeLessThanOrEqual(14);
        // Justo encima del bloque del banquillo (cabecera incluida), sin taparlo
        expect(r.modal.b).toBeLessThanOrEqual(r.benchTop);
        expect(r.benchTop - r.modal.b).toBeLessThanOrEqual(12);
        // Dentro de la pantalla
        expect(r.modal.l).toBeGreaterThanOrEqual(0);
        expect(r.modal.r).toBeLessThanOrEqual(r.vw);
        // No tapa XP, tienda, entrenador ni banquillo
        expect(solapan(r.modal, r.exp)).toBe(false);
        expect(solapan(r.modal, r.btnTienda)).toBe(false);
        expect(solapan(r.modal, r.entrenador)).toBe(false);

        // 4 cartas iguales con modelos 3D originales (no pixel art)
        const w0 = r.cards[0].w, h0 = r.cards[0].h;
        for (const c of r.cards) {
            expect(Math.abs(c.w - w0)).toBeLessThanOrEqual(1);
            expect(Math.abs(c.h - h0)).toBeLessThanOrEqual(1);
        }
        for (const f of r.fuentes) {
            expect(f).toMatch(/\/pokemon\/\d+\.webp$/);
            expect(f).not.toContain('/static/');
        }
        // Separación uniforme entre cartas, repartidas en el nuevo ancho
        const gaps = [];
        for (let i = 1; i < r.cards.length; i++) gaps.push(r.cards[i].l - r.cards[i - 1].r);
        for (const g of gaps) {
            expect(Math.abs(g - gaps[0])).toBeLessThanOrEqual(1);
            expect(g).toBeGreaterThanOrEqual(4);
            expect(g).toBeLessThanOrEqual(15);
        }
        // Las 4 cartas llenan el contenedor (borde derecho = borde interior del panel)
        expect(Math.abs(r.cards[0].l - r.grid.l)).toBeLessThanOrEqual(2);
        expect(Math.abs(r.cards[3].r - r.grid.r)).toBeLessThanOrEqual(2);
        // Silueta asimétrica dibujada (cuerpo + prolongación inferior derecha)
        expect(r.pathD.length).toBeGreaterThan(40);

        // Sin indicadores duplicados de nivel/oro en la tienda
        expect(r.hud).toEqual({ hud: false, nivel: false, oro: false });

        // Probabilidades: 5 items centrados respecto al panel
        expect(r.chancesItems).toBe(5);
        expect(Math.abs((r.chances.l + r.chances.r) / 2 - (r.modal.l + r.modal.r) / 2)).toBeLessThanOrEqual(1);
        // La franja se ajusta al contenido (no ocupa todo el ancho)
        expect(r.chances.w).toBeLessThan(r.modal.w * 0.6);
        // Cierre discreto arriba a la derecha
        expect(r.cerrar.r).toBeLessThanOrEqual(r.modal.r);
        expect(r.cerrar.t).toBeGreaterThanOrEqual(r.modal.t);
        expect(r.cerrar.r).toBeGreaterThan(r.modal.r - 40);
        expect(r.cerrar.t).toBeLessThan(r.modal.t + 40);

        // Candado a la izquierda de CAMBIAR y ambos alineados al borde derecho
        expect(r.lock.r).toBeLessThanOrEqual(r.reroll.l);
        expect(Math.abs(r.reroll.r - r.grid.r)).toBeLessThanOrEqual(2);
        expect(Math.abs(r.lock.b - r.reroll.b)).toBeLessThanOrEqual(1);
        // El borde derecho de la 4ª carta coincide con el de CAMBIAR
        expect(Math.abs(r.cards[3].r - r.reroll.r)).toBeLessThanOrEqual(2);
        // Controles en la prolongación inferior (por debajo de las cartas) y dentro del panel
        expect(r.reroll.t).toBeGreaterThan(r.cards[0].b - 1);
        expect(r.lock.l).toBeGreaterThanOrEqual(r.modal.l);
        expect(r.reroll.r).toBeLessThanOrEqual(r.modal.r);
        expect(r.modal.b).toBeGreaterThanOrEqual(r.reroll.b);
        // CAMBIAR queda justo encima del botón dorado TIENDA: mismo ancho y
        // bordes izquierdo/derecho alineados
        expect(r.reroll.b).toBeLessThan(r.btnTienda.t);
        expect(Math.abs(r.reroll.w - r.btnTienda.w)).toBeLessThanOrEqual(1);
        expect(Math.abs(r.reroll.r - r.btnTienda.r)).toBeLessThanOrEqual(1);
        expect(Math.abs(r.reroll.l - r.btnTienda.l)).toBeLessThanOrEqual(1);

        // Ajustes compactos del panel
        expect(r.paddingTop).toBeLessThanOrEqual(12);
        expect(r.modal.h).toBeLessThan(r.vh * 0.5);

        // Botón CAMBIAR en azul turquesa con texto blanco y esquinas redondeadas
        expect(r.rerollEstilo.bg).toContain('rgb(24, 191, 203)');
        expect(r.rerollEstilo.color).toBe('rgb(255, 255, 255)');
        expect(r.rerollEstilo.h).toBeGreaterThanOrEqual(31.5);
        expect(r.rerollEstilo.radius).toBe('14px');
        // Candado algo más grande
        expect(r.lockSize.w).toBeGreaterThanOrEqual(31.5);
        expect(r.lockSize.h).toBeGreaterThanOrEqual(31.5);
        // Porcentajes más legibles y con un color distinto por rareza
        expect(r.chanceFont).toBeGreaterThanOrEqual(11);
        expect(new Set(r.chanceColors).size).toBe(5);

        // Hover del botón CAMBIAR: #32D1DB
        await page.hover('#btnRefrescarTienda');
        await page.waitForTimeout(220);
        const hoverBg = await page.evaluate(() => getComputedStyle(document.getElementById('btnRefrescarTienda')).backgroundImage);
        expect(hoverBg).toContain('rgb(50, 209, 219)');
        await page.mouse.move(5, 5);
    });
}
