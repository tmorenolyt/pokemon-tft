// ============================================================
// E2E · Social entre dos navegadores (presencia + solicitud)
// Usa el servidor del juego (/api/social), no ntfy.
// ============================================================
const { test, expect } = require('@playwright/test');

const PERFIL = {
    nombre: 'Tester', avatar: 'rojo', titulo: 'Entrenador',
    frase: 'Hola', victoria: 'Bien', derrota: 'Casi',
    insignias: [], emote: '😀', efecto: 'ninguno',
    mapa: 'auto', colorBorde: '#4dd4f7'
};

async function preparar(ctx, nombre, cambios) {
    const page = await ctx.newPage();
    const perfil = Object.assign({}, PERFIL, cambios || {});
    await page.addInitScript(({ perfil, nombre }) => {
        try {
            localStorage.setItem('tutorial1jVisto', '1');
            localStorage.setItem('pktft_perfil_v1', JSON.stringify(perfil));
            localStorage.setItem('nombreJugador', nombre);
            localStorage.setItem('avatarJugador', 'rojo');
        } catch (e) { }
    }, { perfil, nombre });
    await page.goto('/');
    await expect(page.locator('#miNav')).toBeVisible({ timeout: 15000 });
    // El latido de presencia se publica a los 2,5 s
    await page.waitForTimeout(3200);
    return page;
}

test('social: dos jugadores se ven online y llega la solicitud', async ({ browser }) => {
    test.setTimeout(90000);

    const ctxA = await browser.newContext();
    const ctxB = await browser.newContext();
    const A = await preparar(ctxA, 'JugadorA');
    const B = await preparar(ctxB, 'JugadorB', {
        titulo: 'Campeón',
        insignias: ['campeon', 'racha_5'],
        emote: '😎',
        frase: 'Nos vemos en la arena'
    });

    await A.click('#miBtnJugadoresInicio');
    await B.click('#miBtnJugadoresInicio');

    // A ve a B en Recientes (presencia del servidor)
    await A.click('[data-jp-sec="recientes"]');
    await expect(A.locator('#jp-lista')).toContainText('JugadorB', { timeout: 10000 });

    // A abre la ficha de B: título real e insignias seleccionadas
    await A.locator('.jp-fila', { hasText: 'JugadorB' }).first().click();
    await expect(A.locator('.jp-card-titulo')).toContainText('Campeón', { timeout: 8000 });
    await expect(A.locator('.jp-card-medal[title="Campeón"]')).toContainText('👑');
    await expect(A.locator('.jp-card-medal[title="Racha imparable"]')).toContainText('🔥');
    await expect(A.locator('.jp-card-emote')).toContainText('😎');
    const solicitar = A.locator('.jp-card-btn[data-jp-solicitar="JugadorB"]');
    await expect(solicitar).toBeVisible({ timeout: 5000 });
    await solicitar.click();

    // B refresca y ve la solicitud
    await B.evaluate(() => { if (window.jpRefrescarSolicitudes) window.jpRefrescarSolicitudes(); });
    await B.click('[data-jp-tab="solicitudes"]');
    await expect(B.locator('#jp-lista')).toContainText('JugadorA', { timeout: 10000 });
    await B.locator('[data-jp-aceptar]').first().click();

    // B tiene a A como amigo
    const amigosB = await B.evaluate(() => {
        try { return JSON.parse(localStorage.getItem('tft_amigos_v1') || '[]'); } catch (e) { return []; }
    });
    expect(amigosB.map(n => String(n).toLowerCase())).toContain('jugadora');

    // Chat privado A → B
    await A.click('[data-jp-sec="amigos"]');
    await A.locator('.jp-fila', { hasText: 'JugadorB' }).first().click();
    await A.locator('.jp-card-btn[data-jp-mensaje="JugadorB"]').click();
    await A.fill('#jp-chat-input', 'hola privado');
    await A.click('#jp-chat-send');
    await expect(A.locator('#jp-chat-log')).toContainText('hola privado');

    // Volver a jugadores y verlo en la lista de Mensajes
    await A.click('[data-jp-chat-volver]');
    await expect(A.locator('#jp-lista')).toContainText('hola privado');

    await B.evaluate(() => { if (window.jpRefrescarSolicitudes) window.jpRefrescarSolicitudes(); });
    await B.click('[data-jp-tab="mensajes"]');
    await expect(B.locator('#jp-lista')).toContainText('hola privado', { timeout: 10000 });
    // Avatar del entrenador delante del nick
    await expect(B.locator('.jp-fila-mensaje img.jp-avatar-img').first()).toBeVisible();

    // Abrir el chat desde la lista de mensajes
    await B.locator('[data-jp-chat="JugadorA"]').first().click();
    await expect(B.locator('#jp-chat-log')).toContainText('hola privado');
    await B.click('[data-jp-chat-volver]');
    await expect(B.locator('#jp-lista')).toContainText('hola privado');

    await ctxA.close();
    await ctxB.close();
});
