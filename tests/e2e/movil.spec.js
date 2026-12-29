// ============================================================
// E2E · Móvil en horizontal (844 × 390)
// Comprueba que no hay recortes: menú, panel de usuario,
// colección y la partida (8 casillas de banco visibles).
// ============================================================
const { test, expect } = require('@playwright/test');

const PERFIL = {
    nombre: 'Tester', avatar: 'rojo', titulo: 'Entrenador',
    frase: 'Hola', victoria: 'Bien jugado', derrota: 'Casi',
    insignias: [], emote: '😀', efecto: 'ninguno',
    mapa: 'auto', colorBorde: '#4dd4f7'
};

test.beforeEach(async ({ page }) => {
    await page.addInitScript(({ perfil }) => {
        try {
            localStorage.setItem('tutorial1jVisto', '1');
            localStorage.setItem('pktft_perfil_v1', JSON.stringify(perfil));
        } catch (e) { }
    }, { perfil: PERFIL });
});

async function sinScrollHorizontal(page) {
    return page.evaluate(() => {
        const doc = document.documentElement;
        return doc.scrollWidth <= window.innerWidth + 1;
    });
}

test('móvil · menú principal y panel de usuario sin recortes', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#miNav')).toBeVisible({ timeout: 15000 });

    // Todos los botones del menú caben en el ancho visible
    const fuera = await page.evaluate(() => {
        return [...document.querySelectorAll('#miNav .mi-btn')]
            .filter(b => b.offsetParent !== null)
            .map(b => b.getBoundingClientRect())
            .filter(r => r.left < -1 || r.right > window.innerWidth + 1).length;
    });
    expect(fuera).toBe(0);
    expect(await sinScrollHorizontal(page)).toBe(true);

    // Panel de usuario
    await page.click('#miBtnMiAvatar');
    await expect(page.locator('#vistaPerfil .perfil-overlay')).toBeVisible({ timeout: 8000 });
    await expect(page.locator('#perfilNombre')).toBeVisible();
    await expect(page.locator('.perfil-aplicar-card')).toBeVisible();
    expect(await sinScrollHorizontal(page)).toBe(true);

    // La ficha del entrenador (derecha) queda dentro de la pantalla
    const fichaFuera = await page.evaluate(() => {
        const f = document.querySelector('#vistaPerfil .perfil-profile-card');
        if (!f) return false;
        const r = f.getBoundingClientRect();
        return r.right > window.innerWidth + 1 || r.left < -1;
    });
    expect(fichaFuera).toBe(false);
});

test('móvil · colección de cartas usable', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#miNav')).toBeVisible({ timeout: 15000 });

    await page.click('#miBtnColeccion');
    await expect(page.locator('#vistaColeccion')).toHaveClass(/activa/, { timeout: 8000 });
    await expect(page.locator('#vistaColeccion .card-poke').first()).toBeVisible();
    await expect(page.locator('#colPag')).toBeVisible();
    expect(await sinScrollHorizontal(page)).toBe(true);

    // La rejilla tiene cartas y al menos una fila visible
    const cartas = await page.locator('#vistaColeccion .card-poke').count();
    expect(cartas).toBeGreaterThan(5);

    // Misma cabecera que en el resto (cápsula azul + 3 iconos), sin recortes
    await expect(page.locator('#vistaColeccion .profile-capsule')).toBeVisible();
    expect(await page.locator('#vistaColeccion .menu-icon-btn').count()).toBe(3);
    const cabeceraDentro = await page.evaluate(() => {
        const a = document.querySelector('#vistaColeccion .top-actions').getBoundingClientRect();
        return a.right <= window.innerWidth + 1 && a.left >= 0;
    });
    expect(cabeceraDentro).toBe(true);
});

test('móvil · jugadores: barra compacta y lista visible', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#miNav')).toBeVisible({ timeout: 15000 });

    await page.evaluate(() => {
        if (typeof window.upRegistrarInicio === 'function') {
            window.upRegistrarInicio('JugadorPro');
            window.upRegistrarInicio('Estratega99');
        }
        localStorage.setItem('tft_amigos_v1', JSON.stringify(['JugadorPro', 'Estratega99']));
    });
    await page.click('#miBtnJugadoresInicio');
    await expect(page.locator('.jp-modal-grande')).toBeVisible({ timeout: 8000 });

    // Barra lateral compacta, sin página con scroll horizontal
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    expect(await page.locator('.jp-side-btn').count()).toBe(4);

    // La lista tiene altura útil (no queda aplastada por pestañas/paginación)
    const altoLista = await page.locator('#jp-lista').evaluate(el => el.getBoundingClientRect().height);
    expect(altoLista).toBeGreaterThan(80);
    await expect(page.locator('#jp-lista .jp-fila').first()).toBeVisible();
    await expect(page.locator('#jp-pag')).toContainText('/');

    // La ficha está siempre visible a la derecha (como en PC)
    await expect(page.locator('.jp-lado')).toBeVisible();
    await page.locator('#jp-lista .jp-fila').first().click();
    await expect(page.locator('.jp-card')).toBeVisible();
    const anchoCard = await page.locator('.jp-card').evaluate(el => el.getBoundingClientRect().width);
    expect(anchoCard).toBeGreaterThan(150);
});

test('móvil · crear y unirse a sala: cabecera compacta sin recortes', async ({ page }) => {
    const comprobar = async (vista) => {
        const sala = page.locator(vista + ' .sala-top-actions');
        await expect(sala).toBeVisible();
        // En móvil se oculta la cápsula y quedan los 3 iconos
        await expect(page.locator(vista + ' .profile-capsule')).toBeHidden();
        expect(await page.locator(vista + ' .menu-icon-btn').count()).toBe(3);
        const dentro = await page.evaluate((v) => {
            const a = document.querySelector(v + ' .sala-top-actions').getBoundingClientRect();
            return a.right <= window.innerWidth + 1 && a.left >= 0 && a.bottom <= window.innerHeight + 1;
        }, vista);
        expect(dentro).toBe(true);
    };

    await page.goto('/');
    await expect(page.locator('#miNav')).toBeVisible({ timeout: 15000 });
    await page.click('#miBtnJugar');
    await page.click('#jmCrear');
    await expect(page.locator('#vistaCrearSala')).toHaveClass(/activa/, { timeout: 8000 });
    await comprobar('#vistaCrearSala');

    await page.reload();
    await expect(page.locator('#miNav')).toBeVisible({ timeout: 15000 });
    await page.click('#miBtnJugar');
    await page.click('#jmUnir');
    await expect(page.locator('#vistaUnirseSala')).toHaveClass(/activa/, { timeout: 8000 });
    await comprobar('#vistaUnirseSala');
});

test('móvil · partida: 8 casillas de banco visibles y barra de oro', async ({ page }) => {
    test.setTimeout(90000);

    await page.goto('/');
    await expect(page.locator('#miNav')).toBeVisible({ timeout: 15000 });

    // JUGAR → PARTIDA RÁPIDA
    await page.click('#miBtnJugar');
    await expect(page.locator('#jmRapida')).toBeVisible({ timeout: 8000 });
    await page.click('#jmRapida');
    await expect(page.locator('#vistaSeleccion')).toHaveClass(/activa/, { timeout: 8000 });
    await page.click('#btnJugar');

    await expect(page.locator('#juegoContainer')).toBeVisible({ timeout: 15000 });
    await expect.poll(async () => page.locator('.bank-container-player .bank-cell').count(),
        { timeout: 15000 }).toBe(8);

    // Sin scroll de página (todo se adapta al alto)
    expect(await sinScrollHorizontal(page)).toBe(true);

    const banco = await page.evaluate(() => {
        const vw = window.innerWidth, vh = window.innerHeight;
        const cells = [...document.querySelectorAll('.bank-container-player .bank-cell')];
        const rect = e => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; };
        const ultima = rect(cells[cells.length - 1]);
        const barra = document.querySelector('.action-bar');
        const barraR = barra ? rect(barra) : null;
        return {
            n: cells.length,
            dentroX: cells.every(c => { const r = rect(c); return r.l >= -1 && r.r <= vw + 1; }),
            dentroY: cells.every(c => { const r = rect(c); return r.t >= -1 && r.b <= vh + 1; }),
            ultimaTapaBarra: barraR ? (ultima.b > barraR.t + 1 && ultima.l < barraR.r && ultima.r > barraR.l) : false,
            oroVisible: (() => {
                const el = document.getElementById('playerGoldInfo');
                if (!el || !el.offsetParent) return false;
                const r = el.getBoundingClientRect();
                return r.width > 0 && r.right <= vw + 1 && r.bottom <= vh + 1;
            })(),
            botonSinergias: (() => {
                const el = document.getElementById('btnDockSinergias');
                if (!el || !el.offsetParent) return false;
                const r = el.getBoundingClientRect();
                return r.width > 0 && r.right <= vw + 1;
            })()
        };
    });

    expect(banco.n).toBe(8);
    expect(banco.dentroX).toBe(true);
    expect(banco.dentroY).toBe(true);
    expect(banco.ultimaTapaBarra).toBe(false);
    expect(banco.oroVisible).toBe(true);
    expect(banco.botonSinergias).toBe(true);

    // El panel de sinergias se abre y no tapa el banco del jugador
    await page.click('#btnDockSinergias');
    const panel = page.locator('#panelSinergiasOverlay');
    await expect(panel).toHaveClass(/open/, { timeout: 5000 });
    const noTapaBanco = await page.evaluate(() => {
        const shell = document.querySelector('#panelSinergiasOverlay .spl-shell');
        const bank = document.querySelector('.bank-container-player');
        if (!shell || !bank) return false;
        const a = shell.getBoundingClientRect();
        const b = bank.getBoundingClientRect();
        return a.right <= b.left + 2 || a.left >= b.right - 2 || a.bottom <= b.top + 2;
    });
    expect(noTapaBanco).toBe(true);

    // El tablero no queda debajo de la chapa de racha/nombre del banco
    const tablero = await page.evaluate(() => {
        const board = document.getElementById('playerBoard');
        const racha = document.querySelector('.bank-container-player .bank-racha');
        if (!board || !racha) return null;
        const a = board.getBoundingClientRect();
        const b = racha.getBoundingClientRect();
        return { boardBottom: a.bottom, rachaTop: b.top, altoCelda: Math.round(document.querySelector('#playerBoard .board-cell').getBoundingClientRect().height) };
    });
    expect(tablero).not.toBeNull();
    expect(tablero.rachaTop).toBeGreaterThanOrEqual(tablero.boardBottom);
    expect(tablero.altoCelda).toBeGreaterThanOrEqual(47);

    // El contador de arriba sobra en móvil: va encima del banco con las pokéballs
    const contadorArriba = await page.evaluate(() => {
        const el = document.getElementById('cuentaUnidades');
        if (!el) return null;
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0;
    });
    expect(contadorArriba === null || contadorArriba).toBe(false);

    // Encima del banco se ven pokéballs + contador, sin pisar la chapa de racha
    const cabeceraBanco = await page.evaluate(() => {
        const h = document.querySelector('.bank-container-player .bank-header');
        const bank = document.querySelector('.bank-container-player');
        const racha = document.querySelector('.bank-container-player .bank-racha');
        if (!h || !bank) return null;
        const a = h.getBoundingClientRect();
        const b = bank.getBoundingClientRect();
        const r = racha ? racha.getBoundingClientRect() : null;
        return {
            visible: a.width > 0 && a.height > 0 && getComputedStyle(h).display !== 'none',
            encapsulado: !r || r.right <= a.left + 1 || r.left >= a.right - 1 || r.bottom <= a.top + 1,
            encima: a.bottom <= b.top + 2,
            pokeballs: document.querySelectorAll('.bank-container-player #bankCapsulePlayer .p-ball').length
        };
    });
    expect(cabeceraBanco).not.toBeNull();
    expect(cabeceraBanco.visible).toBe(true);
    expect(cabeceraBanco.encapsulado).toBe(true);
    expect(cabeceraBanco.encima).toBe(true);
    expect(cabeceraBanco.pokeballs).toBeGreaterThanOrEqual(1);
});

test('móvil · carta de un Pokémon: ficha sin scroll y ventanita de movimientos dentro de pantalla', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#miNav')).toBeVisible({ timeout: 15000 });
    await page.waitForFunction(() => !document.getElementById('pantallaCarga'), null, { timeout: 15000 });

    const datos = await page.evaluate(() => {
        const p = POKEMONS.find(x => getMovimientosPokemon(x.nombre).length > 1 && getRecomendacionesFicha(x).length === 4) || POKEMONS[0];
        const u = new Unidad(p, 2, p.id, p.coste);
        u.objetos = []; u.actualizarStats(); u.hp = u.maxHp;
        aplicarObjeto(u, 'Disco Definitivo');
        aplicarObjeto(u, 'Restos');
        aplicarObjeto(u, 'Capa Furtiva');
        u.movSecundarioDesbloqueado = true;
        tablero[0] = u;
        abrirCarta('tablero', 0);
        const ficha = document.querySelector('#cartaPanel .carta-ficha');
        return {
            scroll: ficha.scrollHeight - ficha.clientHeight,
            huecos: document.querySelectorAll('#cartaPanel .carta-objetos .carta-objeto-item').length,
            boton: !!document.querySelector('#cartaPanel .carta-equipo-btn')
        };
    });

    // La ficha entra entera (sin scroll) y solo hay 2 huecos de objeto
    expect(datos.scroll).toBeLessThanOrEqual(2);
    expect(datos.huecos).toBe(2);
    expect(datos.boton).toBe(true);

    await page.click('#cartaPanel .carta-hab-movimiento');

    const ventana = await page.evaluate(() => {
        const v = document.querySelector('#cartaPanel .carta-movs-ventana');
        if (!v || getComputedStyle(v).display === 'none') return null;
        const r = v.getBoundingClientRect();
        const tarjetas = [...document.querySelectorAll('#cartaPanel .cmv-card')].map(c => {
            const b = c.getBoundingClientRect();
            return { l: b.left, r: b.right, t: b.top, b: b.bottom };
        });
        return {
            dentroX: r.left >= -1 && r.right <= window.innerWidth + 1,
            dentroY: r.top >= -1 && r.bottom <= window.innerHeight + 1,
            nTarjetas: tarjetas.length,
            tarjetasDentro: tarjetas.every(t => t.l >= -1 && t.r <= window.innerWidth + 1 && t.t >= -1 && t.b <= window.innerHeight + 1)
        };
    });

    expect(ventana).not.toBeNull();
    expect(ventana.nTarjetas).toBe(2);
    expect(ventana.dentroX).toBe(true);
    expect(ventana.dentroY).toBe(true);
    expect(ventana.tarjetasDentro).toBe(true);
    await page.click('#cartaPanel .carta-movs-ventana .detalle-cerrar');
    await page.click('#cartaPanel .carta-equipo-btn');
    const recomendaciones = page.locator('#cartaPanel .carta-recomendaciones');
    await expect(recomendaciones).toBeVisible();
    await expect(recomendaciones.locator('.cor-item')).toHaveCount(4);
    const r = await recomendaciones.boundingBox();
    const vp = page.viewportSize();
    expect(r.x).toBeGreaterThanOrEqual(-1);
    expect(r.x + r.width).toBeLessThanOrEqual(vp.width + 1);
    expect(r.y + r.height).toBeLessThanOrEqual(vp.height + 1);
    await recomendaciones.locator('.cor-item').nth(2).click();
    await expect(recomendaciones.locator('.cor-item').nth(2)).toHaveAttribute('aria-pressed','true');
});

// 🛒 Mismos botones que en PC: XP a la izquierda del banco, TIENDA a la
// derecha (píldora dorada con moneda y etiqueta) y, al arrastrar, VENDER en
// el sitio de la tienda y otro igual a la izquierda del banco.
test('móvil · botones de XP, tienda y vender como en PC', async ({ page }) => {
    test.setTimeout(90000);

    await page.goto('/');
    await expect(page.locator('#miNav')).toBeVisible({ timeout: 15000 });
    await page.click('#miBtnJugar');
    await expect(page.locator('#jmRapida')).toBeVisible({ timeout: 8000 });
    await page.click('#jmRapida');
    await page.click('#btnJugar');
    await expect(page.locator('#juegoContainer')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('.bank-container-player .bank-cell').first()).toBeVisible({ timeout: 15000 });

    // Ronda 2 para que XP y tienda estén visibles
    await page.evaluate(() => {
        fase = 2; oro = 30;
        document.body.classList.remove('ronda-sin-tienda');
        try { actualizarVisibilidadBotonTienda(); } catch (e) { }
        try { actualizarInfoJugador(); } catch (e) { }
    });
    await page.waitForTimeout(600);

    const colocacion = await page.evaluate(() => {
        const rect = (sel) => {
            const el = document.querySelector(sel);
            if (!el) return null;
            const r = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            return {
                l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom),
                radio: cs.borderTopLeftRadius, fila: cs.flexDirection
            };
        };
        return {
            vw: innerWidth, vh: innerHeight,
            xp: rect('#btnAdelantarNivel'),
            banco: rect('.side-column-player .bank-container-player'),
            tienda: rect('#btnAbrirTiendaAccion')
        };
    });

    expect(colocacion.xp).not.toBeNull();
    expect(colocacion.tienda).not.toBeNull();
    // XP pegado a la izquierda del banco y tienda a su derecha
    expect(colocacion.xp.r).toBeLessThanOrEqual(colocacion.banco.l + 1);
    expect(colocacion.tienda.l).toBeGreaterThanOrEqual(colocacion.banco.r - 1);
    // TIENDA con forma de píldora (no un círculo) y contenido en fila
    expect(colocacion.tienda.radio).toBe('11px');
    expect(colocacion.tienda.fila).toBe('row');
    // Todo dentro de la pantalla
    expect(colocacion.xp.l).toBeGreaterThanOrEqual(0);
    expect(colocacion.tienda.r).toBeLessThanOrEqual(colocacion.vw + 1);
    expect(colocacion.xp.t).toBeGreaterThanOrEqual(0);
    expect(colocacion.tienda.b).toBeLessThanOrEqual(colocacion.vh + 1);

    // Arrastrar el Pokémon del banco: salen los dos botones de vender
    const celda = page.locator('#banquilloGrid .bank-cell.has-unit').first();
    const caja = await celda.boundingBox();
    await page.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2);
    await page.mouse.down();
    await page.mouse.move(caja.x + caja.width / 2, caja.y - 60, { steps: 6 });
    await page.waitForTimeout(400);

    const venta = await page.evaluate(() => {
        const leer = (id) => {
            const el = document.getElementById(id);
            if (!el) return null;
            const r = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            return {
                visible: el.style.display !== 'none',
                l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width),
                radio: cs.borderTopLeftRadius,
                fondo: cs.backgroundImage,
                carrito: getComputedStyle(el.querySelector('.vender-drag-icono')).display,
                precio: (el.querySelector('[data-vender-precio]') || {}).textContent
            };
        };
        const banco = document.querySelector('.side-column-player .bank-container-player').getBoundingClientRect();
        const tienda = document.getElementById('btnAbrirTiendaAccion');
        return {
            der: leer('btnVenderDrag'),
            izq: leer('btnVenderDragIzq'),
            banco: [Math.round(banco.left), Math.round(banco.right)],
            tiendaOculta: tienda.classList.contains('tienda-oculta-vender')
        };
    });

    expect(venta.der.visible).toBe(true);
    expect(venta.izq.visible).toBe(true);
    // Mismo estilo que en PC: rojo, carrito y precio, con la misma forma
    for (const b of [venta.der, venta.izq]) {
        expect(b.fondo).toContain('196, 48, 85');
        expect(b.carrito).not.toBe('none');
        expect(b.radio).toBe(venta.der.radio);
        expect(String(b.precio).length).toBeGreaterThan(0);
        expect(b.w).toBeGreaterThan(50);
    }
    // El de la derecha ocupa el sitio de la tienda y el otro queda a la izquierda
    expect(venta.der.l).toBeGreaterThanOrEqual(venta.banco[1] - 1);
    expect(venta.izq.r).toBeLessThanOrEqual(venta.banco[0] + 1);
    expect(venta.tiendaOculta).toBe(true);

    await page.mouse.up();
});

// 🏷️ Antes la chapa de encima del banco recortaba el nombre a 44 px y un
// nick como "TmorenoL10" salía como "TmorenoL..". Ahora se ve entero.
test('móvil · el nick largo se ve entero encima del banco', async ({ page }) => {
    test.setTimeout(90000);
    await page.addInitScript(() => {
        try { localStorage.setItem('nombreJugador', 'TmorenoL10'); } catch (e) { }
    });

    await page.goto('/');
    await expect(page.locator('#miNav')).toBeVisible({ timeout: 15000 });
    await page.click('#miBtnJugar');
    await expect(page.locator('#jmRapida')).toBeVisible({ timeout: 8000 });
    await page.click('#jmRapida');
    await page.click('#btnJugar');
    await expect(page.locator('#playerBoard .board-cell').first()).toBeVisible({ timeout: 15000 });

    const datos = await page.evaluate(() => {
        const el = document.querySelector('#bankRachaPlayer .br-nombre');
        if (!el) return null;
        const r = el.getBoundingClientRect();
        const chip = document.getElementById('bankRachaPlayer').getBoundingClientRect();
        return {
            texto: (el.textContent || '').trim(),
            ancho: Math.round(r.width),
            scroll: el.scrollWidth,
            client: el.clientWidth,
            dentro: chip.left >= -1 && chip.right <= window.innerWidth + 1
        };
    });

    expect(datos).not.toBeNull();
    expect(datos.texto).toBe('TmorenoL10');
    // Sin puntos suspensivos: el texto cabe entero
    expect(datos.scroll).toBeLessThanOrEqual(datos.client + 1);
    expect(datos.ancho).toBeGreaterThan(40);
    expect(datos.dentro).toBe(true);
});
