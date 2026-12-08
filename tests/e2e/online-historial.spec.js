// ============================================================
// E2E · Historial de partidas ONLINE
// Comprueba que la lupa muestra los equipos y sinergias de TODOS
// los rivales, aunque el tablero de un humano traiga huecos.
// ============================================================
const { test, expect } = require('@playwright/test');

const PERFIL = {
    nombre: 'Tester', avatar: 'rojo', titulo: 'Entrenador',
    frase: 'Hola', insignias: [], emote: '😀', efecto: 'ninguno',
    mapa: 'auto', colorBorde: '#4dd4f7'
};

test('online: el historial guarda equipos y sinergias de todos los rivales', async ({ page }) => {
    test.setTimeout(60000);

    await page.addInitScript((perfil) => {
        try {
            localStorage.setItem('tutorial1jVisto', '1');
            localStorage.setItem('pktft_perfil_v1', JSON.stringify(perfil));
            localStorage.setItem('nombreJugador', 'Tester');
        } catch (e) { }
    }, PERFIL);

    await page.goto('/');
    await expect(page.locator('#miNav')).toBeVisible({ timeout: 15000 });

    const snap = await page.evaluate(() => {
        window.sinergiasActuales = { player: [{ nombre: 'Fuego', nivelActual: 3, tipo: 'tipo' }] };
        // Tablero de un humano con huecos (como los tableros posicionales antiguos)
        const boardAmigo = [
            null,
            { nombre: 'Pikachu', nivel: 2, objetos: [], pos: 0 },
            null,
            { nombre: 'Zapdos', nivel: 3, objetos: [], pos: 1 }
        ];
        const posiciones = [
            { pos: 1, id: 'p1', nombre: 'Tester', tipo: 'humano', avatar: 'rojo', hp: 40, nivel: 6, seed: 0, board: null },
            { pos: 2, id: 'p2', nombre: 'Amigo', tipo: 'humano', avatar: 'azul', hp: 30, nivel: 6, seed: 0, board: boardAmigo },
            { pos: 3, id: 'ia1', nombre: 'Sabrina', tipo: 'ia', avatar: 'morado', hp: 20, nivel: 6, seed: 12345, board: null },
            { pos: 4, id: 'ia2', nombre: 'Rojo', tipo: 'ia', avatar: 'rojo', hp: 10, nivel: 5, seed: 54321, board: null }
        ];
        window._registrarHistorialOnline({ victoria: true, puesto: 1, total: 4, ronda: 15, posiciones });
        const h = JSON.parse(localStorage.getItem('pktft_historial_v1') || '[]');
        return {
            snapErr: window._histSnapshotErr || null,
            jugadores: ((h[0] || {}).jugadores || []).map(j => ({
                nombre: j.nombre,
                equipo: (j.equipo || []).length,
                sinergias: Object.keys(j.sinergias || {}).length
            }))
        };
    });

    expect(snap.snapErr).toBeNull();
    expect(snap.jugadores.length).toBe(4);
    const amigo = snap.jugadores.find(j => j.nombre === 'Amigo');
    expect(amigo.equipo).toBeGreaterThanOrEqual(2);
    // Dos Eléctrico en el equipo del otro humano → sinergia activa guardada
    expect(amigo.sinergias).toBeGreaterThan(0);
    expect(snap.jugadores.find(j => j.nombre === 'Sabrina').equipo).toBeGreaterThan(0);
    expect(snap.jugadores.find(j => j.nombre === 'Sabrina').sinergias).toBeGreaterThan(0);
    expect(snap.jugadores.find(j => j.nombre === 'Rojo').equipo).toBeGreaterThan(0);

    // La lupa del historial pinta los equipos de todos
    await page.click('#miBtnMiAvatar');
    await expect(page.locator('#vistaPerfil .perfil-overlay')).toBeVisible({ timeout: 8000 });
    await page.click('[data-perfil-tab="historial"]');
    await expect(page.locator('.perfil-hist-item')).toHaveCount(1);
    await page.locator('[data-hist-detalle="0"]').click();
    await expect(page.locator('#pantallaResultadosFinales')).toBeVisible({ timeout: 8000 });

    const filas = await page.locator('#resultadosLista .fila-resultado').evaluateAll(rows => rows.map(r => ({
        nombre: (r.querySelector('.nombre') || {}).textContent || '',
        unidades: r.querySelectorAll('.unidad-final').length,
        sins: r.querySelectorAll('.sinergia-icono-final').length
    })));
    expect(filas.length).toBe(4);
    expect(filas.find(f => f.nombre.indexOf('Amigo') !== -1).unidades).toBeGreaterThanOrEqual(2);
    expect(filas.find(f => f.nombre.indexOf('Amigo') !== -1).sins).toBeGreaterThan(0);
    expect(filas.find(f => f.nombre.indexOf('Sabrina') !== -1).unidades).toBeGreaterThan(0);
    expect(filas.find(f => f.nombre.indexOf('Sabrina') !== -1).sins).toBeGreaterThan(0);
});
