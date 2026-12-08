// ============================================================
// E2E · Panel de Jugadores (barra lateral + lista + ficha)
// ============================================================
const { test, expect } = require('@playwright/test');

const PERFIL = {
    nombre: 'TmorenoL', avatar: 'rojo', titulo: 'Entrenador',
    frase: 'Hola', victoria: 'Bien', derrota: 'Casi',
    insignias: [], emote: '😀', efecto: 'ninguno',
    mapa: 'auto', colorBorde: '#4dd4f7'
};

test('jugadores: barra lateral, pestañas, lista y ficha del amigo', async ({ page }) => {
    test.setTimeout(60000);

    await page.addInitScript((perfil) => {
        try {
            localStorage.setItem('tutorial1jVisto', '1');
            localStorage.setItem('pktft_perfil_v1', JSON.stringify(perfil));
            localStorage.setItem('nombreJugador', 'TmorenoL');
        } catch (e) { }
    }, PERFIL);

    await page.goto('/');
    await expect(page.locator('#miNav')).toBeVisible({ timeout: 15000 });

    // Jugadores recientes de prueba + amigos
    await page.evaluate(() => {
        if (typeof window.upRegistrarInicio === 'function') {
            window.upRegistrarInicio('JugadorPro');
            window.upRegistrarInicio('Estratega99');
            window.upRegistrarInicio('GameMaster');
        }
        localStorage.setItem('tft_amigos_v1', JSON.stringify(['JugadorPro', 'Estratega99', 'GameMaster', 'AmigoOffline']));
    });

    await page.click('#miBtnJugadoresInicio');
    await expect(page.locator('.jp-modal-grande')).toBeVisible({ timeout: 8000 });

    // Amigos: contador conectados / total (4 amigos, uno de ellos offline)
    await expect(page.locator('.jp-tab[data-jp-tab="amigos"]')).toContainText('/4', { timeout: 10000 });
    await expect(page.locator('#jp-lista')).toContainText('AmigoOffline', { timeout: 8000 });
    // El botón Actualizar ya no existe: la lista se refresca sola
    expect(await page.locator('[data-jp-actualizar]').count()).toBe(0);
    expect(await page.locator('[data-jp-limpiar]').count()).toBe(0);

    // Arriba a la derecha: cápsula + Logros/Pokédex/Ajustes (sin Añadir amigo)
    await expect(page.locator('.jp-top .profile-capsule')).toBeVisible();
    expect(await page.locator('.jp-top .menu-icon-btn').count()).toBe(3);
    expect(await page.locator('.jp-top .jp-add').count()).toBe(0);

    // Barra lateral y pestañas
    expect(await page.locator('.jp-side-btn').count()).toBe(4);
    expect(await page.locator('.jp-tab').count()).toBe(3);
    await expect(page.locator('#jp-lista .jp-fila').first()).toBeVisible();
    expect(await page.locator('#jp-lista .jp-fila').count()).toBeGreaterThanOrEqual(3);
    await expect(page.locator('#jp-pag')).toContainText('/');

    // Al pulsar un jugador aparece la ficha a la derecha
    await page.locator('#jp-lista .jp-fila').first().click();
    await expect(page.locator('.jp-card-name')).not.toBeEmpty();
    expect(await page.locator('.jp-card-btn').count()).toBeGreaterThanOrEqual(3);

    // Barra lateral: Bloqueados vacío
    await page.click('[data-jp-sec="bloqueados"]');
    await expect(page.locator('#jp-lista')).toContainText('No has bloqueado');

    // Volver a Amigos
    await page.click('[data-jp-sec="amigos"]');
    await expect(page.locator('#jp-lista .jp-fila').first()).toBeVisible();
});

test('jugadores: amigo desconectado muestra avatar y "Visto hace X"', async ({ page }) => {
    test.setTimeout(60000);

    await page.addInitScript((perfil) => {
        try {
            localStorage.setItem('tutorial1jVisto', '1');
            localStorage.setItem('pktft_perfil_v1', JSON.stringify(perfil));
            localStorage.setItem('nombreJugador', 'TmorenoL');
            localStorage.setItem('tft_amigos_v1', JSON.stringify(['AmigoOffline']));
            localStorage.setItem('tft_niveles_jugadores_v1', JSON.stringify({
                amigooffline: {
                    avatar: 'rojo',
                    lastSeen: Date.now() - 10 * 60 * 1000,
                    nivel: 6,
                    titulo: 'Campeón',
                    frase: 'Nos vemos en la arena',
                    insignias: ['campeon', 'racha_5'],
                    emote: '😎'
                }
            }));
        } catch (e) { }
    }, PERFIL);

    await page.goto('/');
    await expect(page.locator('#miNav')).toBeVisible({ timeout: 15000 });

    await page.click('#miBtnJugadoresInicio');
    await expect(page.locator('.jp-modal-grande')).toBeVisible({ timeout: 8000 });

    await page.click('.jp-tab[data-jp-tab="amigos"]');
    const fila = page.locator('#jp-lista .jp-fila', { hasText: 'AmigoOffline' });
    await expect(fila).toBeVisible({ timeout: 8000 });
    await expect(fila).toContainText('Visto hace 10 min');
    await expect(fila.locator('img.jp-avatar-img')).toBeVisible();
    await expect(fila.locator('img.jp-avatar-img')).toHaveAttribute('src', /rojo\.webp/);
    await expect(fila).toContainText('Nv. 6');

    // Ficha: título real (no "Sin racha") y las insignias seleccionadas
    await fila.click();
    await expect(page.locator('.jp-card-titulo')).toContainText('Campeón');
    await expect(page.locator('.jp-card-titulo')).not.toContainText('Sin racha');
    await expect(page.locator('.jp-card-medal[title="Campeón"]')).toContainText('👑');
    await expect(page.locator('.jp-card-medal[title="Racha imparable"]')).toContainText('🔥');
    await expect(page.locator('.jp-card-emote')).toContainText('😎');
});

test('mensajes: avatar delante del nick y el chat no parpadea al refrescar', async ({ page }) => {
    test.setTimeout(70000);

    await page.addInitScript(() => {
        try {
            localStorage.setItem('tutorial1jVisto', '1');
            localStorage.setItem('pktft_perfil_v1', JSON.stringify({
                nombre: 'TmorenoL', avatar: 'rojo', titulo: 'Entrenador',
                frase: 'Hola', victoria: 'Bien', derrota: 'Casi',
                insignias: [], emote: '😀', efecto: 'ninguno',
                mapa: 'auto', colorBorde: '#4dd4f7'
            }));
            localStorage.setItem('nombreJugador', 'TmorenoL');
            localStorage.setItem('tft_amigos_v1', JSON.stringify(['AmigoOffline']));
            localStorage.setItem('tft_niveles_jugadores_v1', JSON.stringify({
                amigooffline: { avatar: 'azul', lastSeen: Date.now() - 5 * 60 * 1000, nivel: 4 }
            }));
            localStorage.setItem('tft_mensajes_v1', JSON.stringify([
                { id: 'm1', de: 'AmigoOffline', para: 'TmorenoL', texto: 'hola', ts: Date.now() - 60000 },
                { id: 'm2', de: 'TmorenoL', para: 'AmigoOffline', texto: 'qué tal', ts: Date.now() - 30000 }
            ]));
        } catch (e) { }
    });

    await page.goto('/');
    await expect(page.locator('#miNav')).toBeVisible({ timeout: 15000 });
    await page.click('#miBtnJugadoresInicio');
    await expect(page.locator('.jp-modal-grande')).toBeVisible({ timeout: 8000 });

    await page.click('.jp-tab[data-jp-tab="mensajes"]');
    const fila = page.locator('.jp-fila-mensaje').first();
    await expect(fila).toBeVisible({ timeout: 8000 });
    // Una sola fila por conversación, no una por mensaje
    expect(await page.locator('.jp-fila-mensaje').count()).toBe(1);
    // 1 mensaje recibido sin leer
    await expect(fila.locator('.jp-no-leidos')).toHaveText('1');
    // Imagen del entrenador delante del nick
    await expect(fila.locator('img.jp-avatar-img')).toHaveAttribute('src', /azul\.webp/);

    await fila.click();
    await expect(page.locator('#jp-chat-log')).toContainText('hola');
    await page.fill('#jp-chat-input', 'borrador sin enviar');

    // Tras un ciclo de refresco automático (15 s) el chat sigue igual
    await page.waitForTimeout(16500);
    await expect(page.locator('#jp-chat-input')).toHaveValue('borrador sin enviar');
    await expect(page.locator('#jp-chat-log')).toContainText('hola');
    expect(await page.locator('#jp-lista').innerText()).not.toContain('Cargando jugadores');

    // Al volver, la conversación ya está leída y el número desaparece
    await page.click('[data-jp-chat-volver]');
    await expect(page.locator('.jp-fila-mensaje')).toHaveCount(1);
    expect(await page.locator('.jp-no-leidos').count()).toBe(0);
    await expect(page.locator('.jp-tab[data-jp-tab="mensajes"]')).toHaveText('Mensajes');
});
