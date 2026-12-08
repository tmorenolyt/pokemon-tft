// ============================================================
// E2E · Historial de partidas y lupa de resultados finales
// Comprueba que la posición guardada se respeta (2º no sale 1º)
// y que la lupa abre la "victoria total" con todos los equipos.
// ============================================================
const { test, expect } = require('@playwright/test');

const PERFIL = {
    nombre: 'Tester', avatar: 'rojo', titulo: 'Entrenador',
    frase: 'Hola', victoria: 'Bien jugado', derrota: 'Casi',
    insignias: [], emote: '😀', efecto: 'ninguno',
    mapa: 'auto', colorBorde: '#4dd4f7'
};

function jugador(nombre, esJugador, vida, equipo) {
    return {
        esJugador: !!esJugador,
        nombre,
        avatar: esJugador ? 'rojo' : 'azul',
        carpeta: esJugador ? 'jugador' : 'rivales',
        vida,
        // Fuego está activa (2) y Planta no (1): Planta no debe mostrarse
        sinergias: { Fuego: { nivel: 2, esClase: false }, Planta: { nivel: 1, esClase: false } },
        equipo: equipo || []
    };
}

const EQUIPO = [
    { nombre: 'Bulbasaur', spriteId: 1, nivel: 2, esShiny: false, objetos: [] },
    { nombre: 'Charmander', spriteId: 4, nivel: 1, esShiny: true, objetos: [] }
];

// La más reciente va primero en el array.
const HISTORIAL = [
    {
        ts: Date.now(),
        fecha: '06/12/2026, 21:30',
        puesto: 2,
        total: 8,
        ronda: 14,
        modo: '1 jugador',
        victoria: false,
        nivel: 6,
        equipo: EQUIPO,
        sinergias: [{ nombre: 'Fuego', nivel: 2, esClase: false }, { nombre: 'Planta', nivel: 1, esClase: false }],
        jugadores: [
            jugador('Tester', true, 12, EQUIPO),
            jugador('Sabrina', false, 30, []),
            jugador('Rojo', false, 24, []),
            jugador('Lance', false, 20, []),
            jugador('Lorelei', false, 16, []),
            jugador('Blaine', false, 10, []),
            jugador('Valeria', false, 6, []),
            jugador('Lectro', false, 0, [])
        ]
    },
    {
        ts: Date.now() - 3600000,
        fecha: '06/12/2026, 20:30',
        puesto: 1,
        total: 8,
        ronda: 18,
        modo: '1 jugador',
        victoria: true,
        nivel: 8,
        equipo: EQUIPO,
        sinergias: [{ nombre: 'Fuego', nivel: 3, esClase: false }],
        jugadores: [
            jugador('Tester', true, 50, EQUIPO),
            jugador('Sabrina', false, 0, []),
            jugador('Rojo', false, 0, []),
            jugador('Lance', false, 0, []),
            jugador('Lorelei', false, 0, []),
            jugador('Blaine', false, 0, []),
            jugador('Valeria', false, 0, []),
            jugador('Lectro', false, 0, [])
        ]
    }
];

test('historial: posición correcta y lupa con todos los equipos', async ({ page }) => {
    test.setTimeout(90000);

    await page.addInitScript(({ perfil, historial }) => {
        try {
            localStorage.setItem('tutorial1jVisto', '1');
            localStorage.setItem('pktft_perfil_v1', JSON.stringify(perfil));
            localStorage.setItem('pktft_historial_v1', JSON.stringify(historial));
        } catch (e) { }
    }, { perfil: PERFIL, historial: HISTORIAL });

    await page.goto('/');
    await expect(page.locator('#miNav')).toBeVisible({ timeout: 15000 });

    // Panel de usuario → Historial
    await page.click('#miBtnMiAvatar');
    await expect(page.locator('#vistaPerfil .perfil-overlay')).toBeVisible({ timeout: 8000 });
    await page.click('[data-perfil-tab="historial"]');

    // Dos partidas, la segunda quedó 2ª
    await expect(page.locator('.perfil-hist-item')).toHaveCount(2);
    const puestos = await page.locator('.perfil-hist-puesto').allTextContents();
    expect(puestos.map(t => t.trim())).toEqual(['2º', '1º']);

    // Estadísticas: 2 partidas · 50% victorias · 100% top 4
    const stats = (await page.locator('.perfil-hist-stat-val').allTextContents()).map(t => t.trim());
    expect(stats).toEqual(['2', '50%', '100%']);

    // 🧩 Las sinergias inactivas (nivel 1) no se muestran
    const chipsPrimera = page.locator('.perfil-hist-item').first().locator('.perfil-hist-chip');
    await expect(chipsPrimera).toHaveCount(1);
    await expect(chipsPrimera.first()).toHaveAttribute('title', /Fuego/);
    expect(await page.locator('.perfil-hist-chip[title*="Planta"]').count()).toBe(0);

    // 🖼️ Los Pokémon del historial usan sprites WebP (no GIF)
    const histSrcs = await page.locator('.perfil-hist-unidad img').evaluateAll(imgs => imgs.map(i => i.getAttribute('src')));
    expect(histSrcs.length).toBeGreaterThan(0);
    histSrcs.forEach(src => {
        expect(src).toMatch(/assets\/sprites\/pokemon\/.*\.webp$/);
        expect(src).not.toContain('/static/');
    });

    // 🔍 Lupa de la partida en 2ª posición
    await page.locator('[data-hist-detalle="0"]').click();
    const overlay = page.locator('#pantallaResultadosFinales');
    await expect(overlay).toBeVisible({ timeout: 8000 });
    await expect(page.locator('#resultadosTitulo')).toHaveText('Segunda Posición');

    // 🧩 En la "victoria total" tampoco salen sinergias de nivel 1
    expect(await page.locator('.sinergia-icono-final[title="Planta"]').count()).toBe(0);

    // 🖼️ También los equipos de la "victoria total" usan WebP
    const finalSrcs = await page.locator('.unidad-final > img:first-child').evaluateAll(imgs => imgs.map(i => i.getAttribute('src')));
    expect(finalSrcs.length).toBeGreaterThan(0);
    finalSrcs.forEach(src => {
        expect(src).toMatch(/assets\/sprites\/pokemon\/.*\.webp$/);
        expect(src).not.toContain('/static/');
    });

    const filas = page.locator('#resultadosLista .fila-resultado');
    await expect(filas).toHaveCount(8);
    // El jugador NO puede salir en la posición 1: debe ser la fila 2
    await expect(filas.nth(0)).not.toHaveClass(/es-jugador/);
    await expect(filas.nth(1)).toHaveClass(/es-jugador/);
    await expect(filas.nth(1)).toHaveClass(/pos-2/);
    await expect(filas.nth(1)).toContainText('Tester');

    // Se ven los equipos de los participantes (el tuyo y el rival con equipo)
    await expect(filas.nth(1).locator('.unidad-final')).toHaveCount(2);
    // Fecha de la partida en la cabecera
    await expect(page.locator('#resultadosTiempo')).toContainText('06/12/2026');

    // Volver al historial (el perfil sigue abierto detrás)
    await page.click('#btnResultadosVolverMenu');
    await expect(overlay).toBeHidden();
    await expect(page.locator('#vistaPerfil .perfil-overlay')).toBeVisible();

    // 🔍 Lupa de la partida ganada → Primera Posición y jugador arriba
    await page.locator('[data-hist-detalle="1"]').click();
    await expect(overlay).toBeVisible({ timeout: 8000 });
    await expect(page.locator('#resultadosTitulo')).toHaveText('Primera Posición');
    await expect(filas.nth(0)).toHaveClass(/es-jugador/);
    await expect(filas.nth(0)).toHaveClass(/pos-1/);
});

test('historial: el icono del menú (junto a Logros) abre el Historial', async ({ page }) => {
    test.setTimeout(60000);

    await page.addInitScript(({ perfil, historial }) => {
        try {
            localStorage.setItem('tutorial1jVisto', '1');
            localStorage.setItem('pktft_perfil_v1', JSON.stringify(perfil));
            localStorage.setItem('pktft_historial_v1', JSON.stringify(historial));
        } catch (e) { }
    }, { perfil: PERFIL, historial: HISTORIAL });

    await page.goto('/');
    await expect(page.locator('#miNav')).toBeVisible({ timeout: 15000 });

    // El icono 📜 está justo al lado del trofeo y abre el historial
    await expect(page.locator('#btnLogros')).toBeVisible();
    await expect(page.locator('#btnCompendio')).toHaveAttribute('title', 'Historial');
    await page.click('#btnCompendio');

    await expect(page.locator('#vistaPerfil .perfil-overlay')).toBeVisible({ timeout: 8000 });
    await expect(page.locator('[data-perfil-tab="historial"]')).toHaveClass(/activa/);
    await expect(page.locator('.perfil-hist-item')).toHaveCount(2);
});
