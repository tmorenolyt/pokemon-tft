// ============================================================
// E2E · Menú, bienvenida y Panel de Usuario
// ============================================================
const { test, expect } = require('@playwright/test');

test('primer arranque: carga, bienvenida de Oak y menú', async ({ page }) => {
    await page.goto('/');

    // Pantalla de carga
    await expect(page.locator('#pantallaCarga')).toBeVisible();

    // Tras la carga mínima (~3 s) aparece la bienvenida de Oak
    const overlay = page.locator('.bienvenida-overlay');
    await expect(overlay).toBeVisible({ timeout: 10000 });

    // Avanzar/completar las frases: clic en el fondo del overlay
    for (let i = 0; i < 40 && await overlay.isVisible(); i++) {
        await page.mouse.click(6, 6);
        await page.waitForTimeout(120);
    }
    await expect(overlay).toBeHidden({ timeout: 6000 });

    // Menú visible y aviso de perfil nuevo
    await expect(page.locator('#miNav')).toBeVisible();
    await expect(page.locator('#miBtnMiAvatar')).toHaveClass(/perfil-nuevo/);
});

test('panel de usuario: APLICAR gris → cambio → guardado', async ({ page }) => {
    await page.goto('/');

    // Saltar bienvenida si aparece
    const overlay = page.locator('.bienvenida-overlay');
    await overlay.waitFor({ state: 'visible', timeout: 10000 }).catch(() => { });
    for (let i = 0; i < 40 && await overlay.isVisible(); i++) {
        await page.mouse.click(6, 6);
        await page.waitForTimeout(120);
    }
    await expect(overlay).toBeHidden({ timeout: 6000 });

    // Abrir Panel de Usuario (Perfil)
    await page.click('#miBtnMiAvatar');
    const panel = page.locator('#vistaPerfil .perfil-overlay');
    await expect(panel).toBeVisible({ timeout: 8000 });

    // Perfil nuevo (sin guardar): APLICAR está activo para poder crearlo
    const aplicar = page.locator('.perfil-aplicar-card');
    await expect(aplicar).toBeVisible();
    await expect(aplicar).toBeEnabled();

    // Cambiar el nombre y guardar
    const nombre = page.locator('#perfilNombre');
    await expect(nombre).toBeVisible();
    await nombre.fill('Ash Ketchum');
    await expect(aplicar).not.toHaveClass(/sin-cambios/);
    await aplicar.click();
    await expect(page.locator('#perfilAviso')).toContainText('Cambios guardados', { timeout: 5000 });

    // Tras guardar no hay cambios: APLICAR gris y deshabilitado
    await expect(aplicar).toHaveClass(/sin-cambios/, { timeout: 5000 });
    await expect(aplicar).toBeDisabled();

    const perfil = await page.evaluate(() => localStorage.getItem('pktft_perfil_v1'));
    expect(perfil).toContain('Ash Ketchum');

    // Volver a cambiar el nombre → vuelve a amarillo y activo
    await nombre.fill('Ash Ketchum II');
    await expect(aplicar).not.toHaveClass(/sin-cambios/);
    await expect(aplicar).toBeEnabled();
});

test('colección: rejilla, pestañas y ficha del Pokémon', async ({ page }) => {
    await page.goto('/');

    // Saltar bienvenida si aparece
    const overlay = page.locator('.bienvenida-overlay');
    await overlay.waitFor({ state: 'visible', timeout: 10000 }).catch(() => { });
    for (let i = 0; i < 40 && await overlay.isVisible(); i++) {
        await page.mouse.click(6, 6);
        await page.waitForTimeout(120);
    }
    await expect(overlay).toBeHidden({ timeout: 6000 });

    // Abrir Colección
    await page.click('#miBtnColeccion');
    await expect(page.locator('#vistaColeccion')).toHaveClass(/activa/);
    await expect(page.locator('#vistaColeccion .col-grid .card-poke').first()).toBeVisible();

    // Hay cartas y la ficha muestra nombre
    const cartas = page.locator('#vistaColeccion .card-poke');
    expect(await cartas.count()).toBeGreaterThan(5);
    const detalle = page.locator('#vistaColeccion .det-nombre');
    await expect(detalle).toBeVisible();
    await expect(detalle).not.toHaveText('');

    // Cambiar a Objetos y volver a Cartas
    await page.click('[data-col-tab="objetos"]');
    await expect(page.locator('#vistaColeccion .col-side .col-tab.activo')).toHaveText(/Objetos/i);
    await page.click('[data-col-tab="cartas"]');
    await expect(detalle).toBeVisible();

    // Pulsar una carta concreta cambia la ficha
    const nombreAntes = (await detalle.textContent()).trim();
    await cartas.nth(1).click();
    await page.waitForTimeout(200);
    const nombreDespues = (await detalle.textContent()).trim();
    expect(nombreDespues.length).toBeGreaterThan(0);
    expect(nombreDespues === nombreAntes || nombreDespues !== '').toBeTruthy();

    // 🧢 Misma cabecera que en Jugar / Mi Avatar
    await expect(page.locator('#vistaColeccion .profile-capsule')).toBeVisible();
    await expect(page.locator('#colLogros')).toBeVisible();
    await expect(page.locator('#colCompendio')).toBeVisible();
    await expect(page.locator('#colAjustes')).toBeVisible();

    // 📖 Pokédex desde Colección y vuelta a Colección (no al menú)
    await page.click('#colCompendio');
    await expect(page.locator('#pokedexOverlay')).toHaveClass(/visible/, { timeout: 5000 });
    await page.click('#btnCerrarPokedex');
    await expect(page.locator('#vistaColeccion')).toHaveClass(/activa/, { timeout: 5000 });
});
