// ============================================================
// E2E · ONLINE: crear sala, unirse, listos, empezar y reconectar
// Usa el servidor real (servidor-online.js) con dos navegadores.
// ============================================================
const { test, expect } = require('@playwright/test');

const PERFIL = {
    nombre: 'Tester', avatar: 'rojo', titulo: 'Entrenador',
    frase: 'Hola', victoria: 'Bien jugado', derrota: 'Casi',
    insignias: [], emote: '😀', efecto: 'ninguno',
    mapa: 'auto', colorBorde: '#4dd4f7'
};

async function prepararPagina(ctx, nombre, avatar) {
    const page = await ctx.newPage();
    await page.addInitScript(({ perfil, nombre, avatar }) => {
        try {
            localStorage.setItem('tutorial1jVisto', '1');
            localStorage.setItem('pktft_perfil_v1', JSON.stringify(perfil));
            localStorage.setItem('nombreJugador', nombre);
            localStorage.setItem('avatarJugador', avatar);
        } catch (e) { }
    }, { perfil: PERFIL, nombre, avatar });
    await page.goto('/');
    await expect(page.locator('#miNav')).toBeVisible({ timeout: 20000 });
    return page;
}

async function abrirJugar(page) {
    await page.click('#miBtnJugar');
    await expect(page.locator('#jmCrear')).toBeVisible({ timeout: 8000 });
}

test('online: crear sala, unirse, listos y empezar la partida', async ({ browser }) => {
    test.setTimeout(120000);

    const ctxA = await browser.newContext();
    const ctxB = await browser.newContext();
    const A = await prepararPagina(ctxA, 'Anfitrion', 'rojo');
    const B = await prepararPagina(ctxB, 'Invitado', 'azul');

    // A crea la sala
    await abrirJugar(A);
    await A.click('#jmCrear');
    await expect(A.locator('#vistaCrearSala')).toHaveClass(/activa/, { timeout: 8000 });
    await A.click('#csCrear');

    await expect(A.locator('#vistaSalaEspera')).toHaveClass(/activa/, { timeout: 12000 });
    const codigo = (await A.locator('#seCodigo').textContent() || '').trim();
    expect(codigo).toMatch(/^[A-Z0-9]{4}$/);
    await expect(A.locator('#seEstadoServidor')).toContainText('Conectado', { timeout: 10000 });

    // B se une con el código
    await abrirJugar(B);
    await B.click('#jmUnir');
    await expect(B.locator('#vistaUnirseSala')).toHaveClass(/activa/, { timeout: 8000 });
    await B.fill('#usCodigo', codigo);
    await B.press('#usCodigo', 'Enter');
    await expect(B.locator('#vistaSalaEspera')).toHaveClass(/activa/, { timeout: 12000 });
    await expect(B.locator('#seCodigo')).toHaveText(codigo);

    // Los dos se ven en la sala
    await expect.poll(async () => (await A.locator('.se-slot-datos b').allTextContents()).join('|'),
        { timeout: 15000 }).toContain('Invitado');
    await expect.poll(async () => (await B.locator('.se-slot-datos b').allTextContents()).join('|'),
        { timeout: 15000 }).toContain('Anfitrion');

    // Ambos marcan "Listo"
    const listoA = A.locator('[data-se-listo]').first();
    const listoB = B.locator('[data-se-listo]').first();
    await expect(listoA).toBeVisible({ timeout: 10000 });
    await expect(listoB).toBeVisible({ timeout: 10000 });
    await listoA.click();
    await listoB.click();

    // El anfitrión puede empezar cuando los dos están listos
    const empezar = A.locator('#seEmpezar');
    await expect(empezar).toBeEnabled({ timeout: 15000 });
    await empezar.click();

    // Los dos entran al tablero
    await expect(A.locator('#juegoContainer')).toBeVisible({ timeout: 20000 });
    await expect(B.locator('#juegoContainer')).toBeVisible({ timeout: 20000 });

    // Misma sala y modo online activo en ambos
    await expect.poll(async () => A.evaluate(() => window._onlineSala), { timeout: 10000 }).toBe(codigo);
    await expect.poll(async () => B.evaluate(() => window._onlineSala), { timeout: 10000 }).toBe(codigo);
    expect(await A.evaluate(() => window._modoOnline === true)).toBe(true);
    expect(await B.evaluate(() => window._modoOnline === true)).toBe(true);

    // El servidor tiene a los dos jugadores en la misma sala
    const estado = await A.evaluate(async (room) => {
        const r = await fetch('/api/state?room=' + encodeURIComponent(room));
        return r.json();
    }, codigo);
    expect(estado.started).toBe(true);
    expect(estado.players.map(p => p.name).sort()).toEqual(['Anfitrion', 'Invitado']);

    // Reconexión: B recarga y vuelve a la partida desde el aviso del menú
    await B.reload();
    await expect(B.locator('#recAviso')).toBeVisible({ timeout: 20000 });
    await B.click('#miBtnJugar');
    await expect(B.locator('#juegoContainer')).toBeVisible({ timeout: 25000 });
    await expect.poll(async () => B.evaluate(() => window._onlineSala), { timeout: 10000 }).toBe(codigo);

    // No debe haber errores de página durante todo el flujo
    expect(await B.evaluate(() => (window.erroresRecientes ? window.erroresRecientes().length : 0))).toBe(0);

    await ctxA.close();
    await ctxB.close();
});
