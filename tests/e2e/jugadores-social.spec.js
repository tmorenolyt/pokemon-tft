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

async function preparar(ctx, nombre) {
    const page = await ctx.newPage();
    await page.addInitScript(({ perfil, nombre }) => {
        try {
            localStorage.setItem('tutorial1jVisto', '1');
            localStorage.setItem('pktft_perfil_v1', JSON.stringify(perfil));
            localStorage.setItem('nombreJugador', nombre);
            localStorage.setItem('avatarJugador', 'rojo');
        } catch (e) { }
    }, { perfil: PERFIL, nombre });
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
    const B = await preparar(ctxB, 'JugadorB');

    await A.click('#miBtnJugadoresInicio');
    await B.click('#miBtnJugadoresInicio');

    // A ve a B en Recientes (presencia del servidor)
    await A.click('[data-jp-sec="recientes"]');
    await expect(A.locator('#jp-lista')).toContainText('JugadorB', { timeout: 10000 });

    // A abre la ficha de B y le envía solicitud
    await A.locator('.jp-fila', { hasText: 'JugadorB' }).first().click();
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

    // Mensaje privado A → B y aparece en la pestaña Mensajes
    await A.click('[data-jp-sec="amigos"]');
    await A.locator('.jp-fila', { hasText: 'JugadorB' }).first().click();
    A.once('dialog', function (d) { d.accept('hola privado'); });
    await A.locator('.jp-card-btn[data-jp-mensaje="JugadorB"]').click();
    await A.click('[data-jp-tab="mensajes"]');
    await expect(A.locator('#jp-lista')).toContainText('hola privado');

    await B.evaluate(() => { if (window.jpRefrescarSolicitudes) window.jpRefrescarSolicitudes(); });
    await B.click('[data-jp-tab="mensajes"]');
    await expect(B.locator('#jp-lista')).toContainText('hola privado', { timeout: 10000 });

    await ctxA.close();
    await ctxB.close();
});
