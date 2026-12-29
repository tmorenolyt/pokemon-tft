// ============================================================
// E2E · Carta de Pokémon:
//  · 2 huecos de objeto debajo de las stats (el disco tiene su
//    propio hueco debajo de la definitiva)
//  · los dos movimientos en pequeño debajo del botón de movimiento
//  · el botón junto a los objetos abre/cierra las recomendaciones
// ============================================================
const { test, expect } = require('@playwright/test');

// Evita la bienvenida del profesor Oak y espera a que quite la carga
async function abrirJuego(page) {
    await page.addInitScript(() => {
        localStorage.setItem('tutorial1jVisto', '1');
        localStorage.setItem('pktft_perfil_v1', JSON.stringify({
            nombre: 'Tester', avatar: 'rojo', titulo: 'Entrenador',
            frase: 'Hola', insignias: [], emote: '😀', efecto: 'ninguno',
            mapa: 'auto', colorBorde: '#4dd4f7'
        }));
    });
    await page.goto('/');
    await expect(page.locator('#miNav')).toBeVisible({ timeout: 15000 });
    await page.waitForFunction(() => !document.getElementById('pantallaCarga'), null, { timeout: 15000 });
}

// Pokémon con dos movimientos, 2★, con Disco Definitivo y dos objetos
async function abrirCartaDePrueba(page) {
    return page.evaluate(() => {
        const p = POKEMONS.find(x => getMovimientosPokemon(x.nombre).length > 1 && getRecomendacionesFicha(x).length === 4) || POKEMONS[0];
        const u = new Unidad(p, 2, p.id, p.coste);
        // Directo al array: aplicarObjeto('Disco Definitivo') exige nivel de
        // equipo 5+ (o modo creativo) y aquí solo nos interesa el pintado.
        u.objetos = ['Restos', 'Capa Furtiva', 'Disco Definitivo'];
        u.tieneDiscoUlti = true;
        u.actualizarStats();
        u.hp = u.maxHp;
        u.movSecundarioDesbloqueado = true;
        u.movimientoActivo = 'principal';
        tablero[0] = u;
        abrirCarta('tablero', 0);
        return { nombre: p.nombre, movs: getMovimientosPokemon(p.nombre).length };
    });
}

test('carta: 2 huecos de objeto arriba y el disco con su propio hueco abajo', async ({ page }) => {
    await abrirJuego(page);
    const datos = await abrirCartaDePrueba(page);
    expect(datos.movs).toBeGreaterThan(1);

    const info = await page.evaluate(() => ({
        huecos: document.querySelectorAll('#cartaPanel .carta-objetos .carta-objeto-item').length,
        ocupados: document.querySelectorAll('#cartaPanel .carta-objetos .carta-objeto-item.ocupado').length,
        discosEnObjetos: document.querySelectorAll('#cartaPanel .carta-objetos .carta-objeto-item.disco').length,
        huecoDefinitiva: document.querySelectorAll('#cartaPanel .carta-def-slot .carta-objeto-item').length,
        discoOcupado: document.querySelectorAll('#cartaPanel .carta-def-slot .carta-objeto-item.disco.ocupado').length,
        boton: !!document.querySelector('#cartaPanel .carta-equipo-btn')
    }));

    expect(info.huecos).toBe(2);
    expect(info.ocupados).toBe(2);          // Restos + Capa Furtiva
    expect(info.discosEnObjetos).toBe(0);   // el disco ya no ocupa hueco aquí
    expect(info.huecoDefinitiva).toBe(1);   // su hueco propio, debajo de la definitiva
    expect(info.discoOcupado).toBe(1);
    expect(info.boton).toBe(true);
});

test('carta: el botón de objetos abre y cierra las recomendaciones', async ({ page }) => {
    await abrirJuego(page);
    await abrirCartaDePrueba(page);

    const ventana = page.locator('#cartaPanel .carta-movs-ventana');
    await expect(ventana).toBeHidden();

    await page.click('#cartaPanel .carta-equipo-btn');
    await expect(ventana).toBeVisible();
    await expect(ventana.locator('.cor-item')).toHaveCount(4);
    await expect(ventana.locator('.cor-item.activa')).toHaveCount(1);
    await ventana.locator('.cor-item').nth(1).click();
    await expect(ventana.locator('.cor-item').nth(1)).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('#cartaPanel .carta-detalle')).toBeHidden();

    // Segunda pulsación del mismo botón: se cierra la ventanita
    await page.click('#cartaPanel .carta-equipo-btn');
    await expect(ventana).toBeHidden();
    await expect(page.locator('#cartaPanel')).toHaveClass(/visible/);
});

test('carta: objetos debajo de las stats y hueco de la definitiva debajo de su botón', async ({ page }) => {
    await abrirJuego(page);
    await abrirCartaDePrueba(page);

    const geo = await page.evaluate(() => {
        const r = s => {
            const e = document.querySelector('#cartaPanel ' + s);
            if (!e) return null;
            const b = e.getBoundingClientRect();
            return { x: b.x, t: b.top, b: b.bottom, w: b.width };
        };
        return {
            stats: r('.carta-stats'),
            equipo: r('.carta-equipo'),
            objetos: r('.carta-objetos'),
            boton: r('.carta-equipo-btn'),
            mov: r('.carta-hab-movimiento'),
            ulti: r('.carta-hab-ulti'),
            minis: r('.carta-movs-mini'),
            defSlot: r('.carta-def-slot'),
            minisHijos: document.querySelectorAll('#cartaPanel .carta-movs-mini .carta-mov-mini').length
        };
    });

    // Objetos justo debajo de las estadísticas
    expect(geo.equipo.t).toBeGreaterThanOrEqual(geo.stats.b - 1);
    // Botón a la derecha de los dos huecos de objeto
    expect(geo.boton.x).toBeGreaterThanOrEqual(geo.objetos.x + geo.objetos.w - 1);
    // Las dos columnas van debajo de la fila de objetos
    expect(geo.mov.t).toBeGreaterThanOrEqual(geo.equipo.b - 1);
    // Los dos movimientos pequeños, debajo del botón de movimiento
    expect(geo.minisHijos).toBe(2);
    expect(geo.minis.t).toBeGreaterThanOrEqual(geo.mov.b - 1);
    // Hueco de la definitiva, debajo de su botón
    expect(geo.defSlot.t).toBeGreaterThanOrEqual(geo.ulti.b - 1);
    expect(geo.defSlot.x).toBeGreaterThanOrEqual(geo.ulti.x - 1);
});

test('carta: alternar los movimientos, recomendaciones y definitiva', async ({ page }) => {
    await abrirJuego(page);
    await abrirCartaDePrueba(page);

    const boton = page.locator('#cartaPanel .carta-hab-movimiento');
    const ventana = page.locator('#cartaPanel .carta-movs-ventana');
    await boton.click();
    await expect(ventana).toBeVisible();
    await expect(ventana.locator('.cmv-card')).toHaveCount(2);
    await expect(page.locator('#cartaPanel .carta-detalle')).toBeHidden();
    await expect(boton).toHaveAttribute('aria-expanded', 'true');
    const html = await ventana.innerHTML();
    await ventana.locator('.detalle-cerrar').click();
    await expect(ventana).toBeHidden();
    await expect(boton).toHaveAttribute('aria-expanded', 'false');
    await page.click('#cartaPanel .carta-equipo-btn');
    await expect(ventana).toBeVisible();
    await expect(ventana.locator('.cor-item')).toHaveCount(4);
    await expect(ventana.locator('.cmv-card')).toHaveCount(0);
    await boton.click();
    expect(await ventana.innerHTML()).toBe(html);
    await boton.click();
    await expect(ventana).toBeHidden();

    // La ventanita se cierra al abrir la información de la definitiva
    await page.click('#cartaPanel .carta-equipo-btn');
    await expect(page.locator('#cartaPanel .carta-movs-ventana')).toBeVisible();
    await page.click('#cartaPanel .carta-hab-ulti');
    await expect(page.locator('#cartaPanel .carta-movs-ventana')).toBeHidden();
    await expect(page.locator('#cartaPanel .carta-detalle')).toBeVisible();
    await expect(page.locator('#cartaPanel')).toHaveClass(/visible/);
});

test('carta: cambiar de movimiento desde los minis no cierra la carta', async ({ page }) => {
    await abrirJuego(page);
    await abrirCartaDePrueba(page);

    await page.click('#cartaPanel .carta-mov-mini[data-mov="secundario"]');
    await expect(page.locator('#cartaPanel')).toHaveClass(/visible/);
    await expect(page.locator('#cartaPanel .carta-mov-mini.activo')).toHaveAttribute('data-mov', 'secundario');
});

test('carta: con la carta abierta se puede arrastrar un Pokémon y la carta se cierra', async ({ page }) => {
    test.setTimeout(90000);
    await abrirJuego(page);
    await page.click('#miBtnJugar');
    await expect(page.locator('#jmRapida')).toBeVisible({ timeout: 8000 });
    await page.click('#jmRapida');
    await expect(page.locator('#vistaSeleccion')).toHaveClass(/activa/, { timeout: 8000 });
    await page.click('#btnJugar');
    await expect(page.locator('#juegoContainer')).toBeVisible({ timeout: 15000 });

    // Unidad en el banco y casilla libre en el tablero
    const origen = page.locator('#banquilloGrid .bank-cell.has-unit').first();
    await expect(origen).toBeVisible({ timeout: 15000 });
    const destino = page.locator('#playerBoard .board-cell:not(.has-unit)').first();
    await expect(destino).toBeVisible();

    // Abrimos la carta de esa unidad
    await page.evaluate(() => {
        const idx = banquillo.findIndex(u => !!u);
        abrirCarta('banquillo', idx);
    });
    await expect(page.locator('#cartaPanel')).toHaveClass(/visible/);

    const rO = await origen.boundingBox();
    const rD = await destino.boundingBox();
    const x0 = rO.x + rO.width / 2;
    const y0 = rO.y + rO.height / 2;
    const x1 = rD.x + rD.width / 2;
    const y1 = rD.y + rD.height / 2;

    await page.mouse.move(x0, y0);
    await page.mouse.down();
    await page.mouse.move(x0 + 12, y0 + 4, { steps: 3 });
    await page.mouse.move(x1, y1, { steps: 8 });

    // La carta se ha cerrado al empezar a arrastrar y hay fantasma
    await expect(page.locator('#cartaPanel')).not.toHaveClass(/visible/);
    await expect(page.locator('.drag-ghost')).toBeVisible({ timeout: 3000 });

    await page.mouse.up();
    await page.waitForTimeout(500);

    const resultado = await page.evaluate(() => ({
        enTablero: tablero.filter(u => !!u).length,
        enBanco: banquillo.filter(u => !!u).length,
        carta: cartaAbierta
    }));
    expect(resultado.enTablero).toBe(1);
    expect(resultado.enBanco).toBe(0);
    expect(resultado.carta).toBe(false);
});
