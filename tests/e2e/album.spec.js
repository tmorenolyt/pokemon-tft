// ============================================================
// E2E · Colección como álbum (Pokédex integrada en Cartas)
// ============================================================
const { test, expect } = require('@playwright/test');

const PERFIL = {
    nombre: 'Tester', avatar: 'rojo', titulo: 'Entrenador',
    frase: 'Hola', victoria: 'Bien', derrota: 'Casi',
    insignias: [], emote: '😀', efecto: 'ninguno',
    mapa: 'auto', colorBorde: '#4dd4f7'
};

test('álbum: registrados, vistos y huecos; detalle bloqueado', async ({ page }) => {
    test.setTimeout(90000);

    await page.addInitScript((perfil) => {
        try {
            localStorage.setItem('tutorial1jVisto', '1');
            localStorage.setItem('pktft_perfil_v1', JSON.stringify(perfil));
            localStorage.setItem('nombreJugador', 'Tester');
            localStorage.setItem('pktft_pokedex_v1', JSON.stringify({
                v: 2,
                comprados: { Bulbasaur: true, Charmander: true, Pikachu: true },
                // Al comprarlos también quedan vistos
                vistos: { Bulbasaur: true, Charmander: true, Pikachu: true, Eevee: true },
                shinies: { Bulbasaur: true }
            }));
        } catch (e) { }
    }, PERFIL);

    await page.goto('/');
    await expect(page.locator('#miNav')).toBeVisible({ timeout: 15000 });

    // 🃏 El botón Colección del menú abre las cartas / álbum
    await page.click('#miBtnColeccion');
    await expect(page.locator('#vistaColeccion')).toHaveClass(/activa/, { timeout: 8000 });
    await expect(page.locator('#colMainSub')).toContainText('registrados');
    // Los comprados también cuentan como vistos
    await expect(page.locator('#colMainSub')).toContainText('vistos');
    // Total real del catálogo: 78 formas (base + evoluciones)
    await expect(page.locator('#colMainSub')).toContainText('/ 78');

    // Hay cartas normales, una vista y huecos de álbum
    expect(await page.locator('#vistaColeccion .card-poke').count()).toBe(10);
    expect(await page.locator('#vistaColeccion .card-poke:not(.album-hueco):not(.album-visto)').count()).toBe(3);
    expect(await page.locator('#vistaColeccion .card-poke.album-visto').count()).toBe(1);
    expect(await page.locator('#vistaColeccion .card-poke.album-hueco').count()).toBeGreaterThan(0);

    // Comprar Charmander NO registra Charmeleon: sigue sin verse/registrar
    const estadoCharmeleon = await page.evaluate(() => window.Pokedex.estadoDe('Charmeleon'));
    expect(estadoCharmeleon).toBe('no-visto');

    // Siluetas: no visto (oscura) y visto (con brillo cian)
    const filtroHueco = await page.locator('#vistaColeccion .album-hueco .card-sprite img').first()
        .evaluate(img => getComputedStyle(img).filter);
    expect(String(filtroHueco).toLowerCase()).toContain('brightness(0)');
    const filtroVisto = await page.locator('#vistaColeccion .album-visto .card-sprite img').first()
        .evaluate(img => getComputedStyle(img).filter);
    // Visto: imagen real (sin brightness(0))
    expect(String(filtroVisto).toLowerCase()).not.toContain('brightness(0)');

    // 🔇 Silenciar el grito para contar cuántas veces se reproduce
    await page.evaluate(() => {
        window.__cries = 0;
        window.playPokemonCry = function () { window.__cries++; };
    });

    // Hueco: detalle bloqueado y SIN grito
    await page.locator('#vistaColeccion .card-poke.album-hueco').first().click();
    await expect(page.locator('#colDetalle')).toContainText('Todavía no lo has visto');
    expect(await page.evaluate(() => window.__cries)).toBe(0);

    // Visto: nombre visible pero datos bloqueados (y sí suena)
    await page.locator('#vistaColeccion .card-poke.album-visto').first().click();
    expect(await page.evaluate(() => window.__cries)).toBe(1);
    await expect(page.locator('#colDetalle')).toContainText('Visto en combate');
    // Tipos/clases sí; movimiento y estadísticas no
    await expect(page.locator('#colDetalle')).toContainText('Equilibrado');
    await expect(page.locator('#colDetalle')).not.toContainText('Movimiento');
    await expect(page.locator('#colDetalle')).not.toContainText('ATQ');

    // Registrado: ficha completa con movimientos
    await page.locator('#vistaColeccion .card-poke:not(.album-hueco):not(.album-visto)').first().click();
    await expect(page.locator('#colDetalle')).toContainText('Movimientos');
    await expect(page.locator('#colDetalle')).not.toContainText('Carta sin descubrir');

    // ✨ Shiny registrado: listado con WebP estático pixel art y ficha con GIF animado
    const shinyCard = page.locator('#vistaColeccion .card-poke.card-shiny').first();
    await expect(shinyCard).toBeVisible();
    const srcShiny = await shinyCard.locator('.card-sprite img').getAttribute('src');
    expect(String(srcShiny)).toContain('/static/shiny/');
    // La imagen carga de verdad (no 404)
    const naturalShiny = await shinyCard.locator('.card-sprite img').evaluate(img => img.naturalWidth);
    expect(naturalShiny).toBeGreaterThan(0);
    await shinyCard.click();
    await expect(page.locator('#colDetalle .det-shiny-tag')).toContainText('Shiny');
    const srcDetalle = await page.locator('#colDetalle .det-sprite img').getAttribute('src');
    expect(String(srcDetalle)).toContain('/shiny/');
    expect(String(srcDetalle)).toContain('.gif');
    expect(String(srcDetalle)).not.toContain('/static/shiny/');

    // Una carta registrada normal: listado con WebP estático pixel art
    const normalCard = page.locator('#vistaColeccion .card-poke:not(.album-hueco):not(.album-visto):not(.card-shiny)').first();
    await expect(normalCard).toBeVisible();
    const srcNormal = await normalCard.locator('.card-sprite img').getAttribute('src');
    expect(String(srcNormal)).toContain('/static/');
    expect(String(srcNormal)).not.toContain('/static/shiny/');

    // 🔎 Filtros del álbum
    const tarjetas = () => page.locator('#vistaColeccion .card-poke').count();
    await page.fill('#colFiltroTexto', 'pika');
    await expect.poll(tarjetas, { timeout: 5000 }).toBe(1);
    await page.fill('#colFiltroTexto', '');
    await expect.poll(tarjetas, { timeout: 5000 }).toBe(10);

    await page.selectOption('#colFiltroEstado', 'comprados');
    // Registrados exactos (sin arrastrar evoluciones)
    await expect.poll(tarjetas, { timeout: 5000 }).toBe(3);
    await expect(page.locator('#vistaColeccion .card-poke.album-hueco')).toHaveCount(0);
    // "Vistos" incluye los registrados (formas exactas)
    await page.selectOption('#colFiltroEstado', 'vistos');
    await expect.poll(tarjetas, { timeout: 5000 }).toBeGreaterThanOrEqual(4);
    // "Solo vistos" es el antiguo (sin registrar)
    await page.selectOption('#colFiltroEstado', 'solo-vistos');
    await expect.poll(tarjetas, { timeout: 5000 }).toBeGreaterThanOrEqual(1);
    await page.selectOption('#colFiltroEstado', 'no-vistos');
    await expect.poll(tarjetas, { timeout: 5000 }).toBeGreaterThan(0);
    await page.selectOption('#colFiltroEstado', 'todos');

    await page.selectOption('#colFiltroTipo', 'Planta');
    await expect.poll(tarjetas, { timeout: 5000 }).toBeGreaterThan(0);
    await page.selectOption('#colFiltroTipo', 'todos');

    await page.selectOption('#colFiltroCoste', '1');
    await expect.poll(tarjetas, { timeout: 5000 }).toBeGreaterThan(0);
    await page.selectOption('#colFiltroCoste', 'todos');

    // Sin resultados
    await page.fill('#colFiltroTexto', 'zzzz');
    await expect(page.locator('#vistaColeccion .col-vacio')).toContainText('No hay cartas con esos filtros');
    await page.fill('#colFiltroTexto', '');

    // La barra solo se ve en Cartas
    await page.click('[data-col-tab="objetos"]');
    await expect(page.locator('#colFiltros')).toBeHidden();
    await page.click('[data-col-tab="cartas"]');
    await expect(page.locator('#colFiltros')).toBeVisible();
});
