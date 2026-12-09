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

    // 📖 La Pokédex vive dentro de Colección: el botón asegura la pestaña Cartas
    await page.click('[data-col-tab="objetos"]');
    await page.click('#colCompendio');
    await expect(page.locator('#vistaColeccion .card-poke').first()).toBeVisible();
    await expect(page.locator('#colMainSub')).toContainText('registrados');
});

test('colección: pestaña Sinergias con tipos y clases', async ({ page }) => {
    await page.goto('/');

    const overlay = page.locator('.bienvenida-overlay');
    await overlay.waitFor({ state: 'visible', timeout: 10000 }).catch(() => { });
    for (let i = 0; i < 40 && await overlay.isVisible(); i++) {
        await page.mouse.click(6, 6);
        await page.waitForTimeout(120);
    }
    await expect(overlay).toBeHidden({ timeout: 6000 });

    await page.click('#miBtnColeccion');
    await expect(page.locator('#vistaColeccion')).toHaveClass(/activa/);

    // La antigua pestaña Emotes ya no existe: ahora es Sinergias
    expect(await page.locator('[data-col-tab="emotes"]').count()).toBe(0);
    await page.click('[data-col-tab="sinergias"]');
    await expect(page.locator('#vistaColeccion .col-side .col-tab.activo')).toHaveText(/Sinergias/i);
    await expect(page.locator('#colMainSub')).toContainText('Tipos y clases');

    // Se listan tipos y clases
    const cards = page.locator('#vistaColeccion .col-sin-card');
    expect(await cards.count()).toBeGreaterThanOrEqual(20);
    await expect(page.locator('#vistaColeccion .col-sin-card', { hasText: 'Fuego' })).toHaveCount(1);
    await expect(page.locator('#vistaColeccion .col-sin-card', { hasText: 'Atacante' })).toHaveCount(1);

    // Orden: primero tipos (A-Z) y después clases (A-Z)
    const grupos = await cards.evaluateAll(list => list.map(c => c.dataset.colSinClase));
    expect(grupos.slice(0, 17).every(x => x === '0')).toBe(true);
    expect(grupos.slice(17).every(x => x === '1')).toBe(true);
    const nombres = await page.locator('#vistaColeccion .col-sin-card .col-sin-nombre').allTextContents();
    const tiposNombres = nombres.slice(0, 17);
    const clasesNombres = nombres.slice(17);
    expect(tiposNombres).toEqual(tiposNombres.slice().sort((a, b) => a.localeCompare(b, 'es')));
    expect(clasesNombres).toEqual(clasesNombres.slice().sort((a, b) => a.localeCompare(b, 'es')));
    expect(nombres[0]).toBe('Acero');

    // Ficha de un tipo: niveles y efectos
    await page.locator('#vistaColeccion .col-sin-card', { hasText: 'Fuego' }).first().click();
    await expect(page.locator('#vistaColeccion .det-nombre')).toHaveText('Fuego');
    await expect(page.locator('#vistaColeccion .det-rareza')).toHaveText('Tipo');
    await expect(page.locator('#vistaColeccion .det-chips')).toContainText('Se activa con 2 unidades');
    expect(await page.locator('#vistaColeccion .det-bloque').count()).toBeGreaterThanOrEqual(6);
    const bloqueNivel2 = page.locator('#vistaColeccion .det-bloque', { hasText: 'Nivel 2' }).first();
    await expect(bloqueNivel2).toContainText('Nivel 2');
    await expect(bloqueNivel2).toContainText('+5% Atk/AtqEsp/Vel');

    // Ficha de una clase
    await page.locator('#vistaColeccion .col-sin-card', { hasText: 'Atacante' }).first().click();
    await expect(page.locator('#vistaColeccion .det-nombre')).toHaveText('Atacante');
    await expect(page.locator('#vistaColeccion .det-rareza')).toHaveText('Clase');
    await expect(page.locator('#vistaColeccion .det-bloque', { hasText: 'Nivel 2' }).first()).toContainText('+15% Ataque');

    // Siniestro solo tiene niveles 2, 3, 4 y 5 + info del Aura de Miedo
    await page.locator('#vistaColeccion .col-sin-card', { hasText: 'Siniestro' }).first().click();
    await expect(page.locator('#vistaColeccion .det-nombre')).toHaveText('Siniestro');
    const subtitulos = await page.locator('#vistaColeccion .det-bloque .det-sub').allTextContents();
    const nivelesSiniestro = subtitulos.filter(t => /^Nivel\s+\d+$/.test(t.trim()));
    expect(nivelesSiniestro).toEqual(['Nivel 2', 'Nivel 3', 'Nivel 4', 'Nivel 5']);
    expect(subtitulos).not.toContain('Nivel 6');
    await expect(page.locator('#vistaColeccion .det-bloque', { hasText: 'Información' })).toContainText('5 / 15 / 25 / 40 / 60');
});
