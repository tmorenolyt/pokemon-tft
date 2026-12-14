// ============================================================
// E2E · Animación de evolución: el icono de estrellas de abajo
// debe corresponder al nivel final (2★ o 3★), nunca quedarse en 2.
// ============================================================
const { test, expect } = require('@playwright/test');

async function abrirPartida(page) {
    await page.addInitScript(() => {
        localStorage.setItem('tutorial1jVisto', '1');
        localStorage.setItem('pktft_perfil_v1', JSON.stringify({
            nombre: 'Tester', avatar: 'rojo', titulo: 'Entrenador',
            frase: 'Hola', insignias: [], emote: '😀', efecto: 'ninguno',
            mapa: 'auto', colorBorde: '#4dd4f7'
        }));
    });
    await page.goto('/');
    await page.click('#miBtnJugar');
    await page.click('#jmRapida');
    await page.locator('#btnJugar').click();
    await page.locator('#playerBoard .board-cell').first().waitFor({ state: 'visible', timeout: 15000 });
    await page.waitForTimeout(1000);
}

async function lanzarEvolucion(page, nombreFinal, nivel, nombreOriginal, spriteOriginal) {
    await page.evaluate(({ nombreFinal, nivel, nombreOriginal, spriteOriginal }) => {
        const p = TODOS_POKEMONS.find(x => x.nombre === nombreFinal);
        animarEvolucionPokemon({
            pokemon: p, nivel, spriteId: p.spriteId,
            nombreOriginal, spriteIdOriginal: spriteOriginal, esShiny: false
        });
    }, { nombreFinal, nivel, nombreOriginal, spriteOriginal });
}

test('evolución 3★: el icono de abajo muestra 3 estrellas', async ({ page }) => {
    test.setTimeout(60000);
    await abrirPartida(page);
    await lanzarEvolucion(page, 'Venusaur', 3, 'Ivysaur', 2);

    await page.waitForFunction(() => !!document.querySelector('#evolucionOverlay img[alt="3★"]'), null, { timeout: 15000 });
    const info = await page.evaluate(() => {
        const img = document.querySelector('#evolucionOverlay img[alt="3★"]');
        const nombre = [...document.querySelectorAll('#evolucionOverlay *')]
            .find(e => e.children.length === 0 && e.textContent && e.textContent.trim() === 'Venusaur');
        const ri = img.getBoundingClientRect();
        const rn = nombre ? nombre.getBoundingClientRect() : null;
        return {
            alt: img.alt,
            src: img.getAttribute('src'),
            visible: getComputedStyle(img).display !== 'none',
            debajoDelNombre: rn ? ri.top >= rn.bottom - 2 : false
        };
    });
    expect(info.alt).toBe('3★');
    expect(info.src).toContain('rank3.webp');
    expect(info.visible).toBe(true);
    expect(info.debajoDelNombre).toBe(true);
});

test('evolución 2★: el icono de abajo muestra 2 estrellas', async ({ page }) => {
    test.setTimeout(60000);
    await abrirPartida(page);
    await lanzarEvolucion(page, 'Ivysaur', 2, 'Bulbasaur', 1);

    await page.waitForFunction(() => !!document.querySelector('#evolucionOverlay img[alt="2★"]'), null, { timeout: 15000 });
    const info = await page.evaluate(() => {
        const img = document.querySelector('#evolucionOverlay img[alt="2★"]');
        return { alt: img.alt, src: img.getAttribute('src') };
    });
    expect(info.alt).toBe('2★');
    expect(info.src).toContain('rank2.webp');
});

test('3★ sin evolución (Snorlax): carta de evolución con 3 estrellas', async ({ page }) => {
    test.setTimeout(60000);
    await abrirPartida(page);

    await page.evaluate(() => {
        const p = TODOS_POKEMONS.find(x => x.nombre === 'Snorlax');
        for (let i = 0; i < 20; i++) { tablero[i] = null; banquillo[i] = null; }
        for (let i = 0; i < 3; i++) {
            const u = new Unidad(p, 2, p.id, p.coste);
            u.equipo = 'player'; u.objetos = [];
            u.actualizarStats(); u.hp = u.maxHp;
            banquillo[i] = u;
        }
        verificarTodasLasFusiones();
    });

    await page.waitForFunction(() => !!document.querySelector('#evolucionOverlay img[alt="3★"]'), null, { timeout: 15000 });
    const info = await page.evaluate(() => {
        const img = document.querySelector('#evolucionOverlay img[alt="3★"]');
        const banner = [...document.querySelectorAll('#evolucionOverlay div')]
            .find(e => e.children.length === 0 && /MEJORA|EVOLUCIÓN/.test(e.textContent || ''));
        return {
            alt: img.alt,
            src: img.getAttribute('src'),
            banner: banner ? banner.textContent.trim() : null,
            nivel: banquillo.filter(Boolean)[0] ? banquillo.filter(Boolean)[0].nivel : null
        };
    });
    expect(info.alt).toBe('3★');
    expect(info.src).toContain('rank3.webp');
    expect(info.banner).toContain('EVOLUCIÓN');
    expect(info.nivel).toBe(3);
});

test('9 copias: solo se anima el primer 2★ y después el 3★', async ({ page }) => {
    test.setTimeout(60000);
    await abrirPartida(page);

    const niveles = await page.evaluate(async () => {
        window.__animNiveles = [];
        const orig = window.animarEvolucionPokemon;
        window.animarEvolucionPokemon = function (datos) {
            window.__animNiveles.push(datos && datos.nivel);
            return Promise.resolve();
        };

        const p = TODOS_POKEMONS.find(x => x.nombre === 'Bulbasaur');
        for (let i = 0; i < 20; i++) { tablero[i] = null; banquillo[i] = null; }
        for (let i = 0; i < 9; i++) {
            const u = new Unidad(p, 1, p.id, p.coste);
            u.equipo = 'player'; u.objetos = [];
            u.actualizarStats(); u.hp = u.maxHp;
            banquillo[i] = u;
        }
        verificarTodasLasFusiones();
        await new Promise(r => setTimeout(r, 600));
        window.animarEvolucionPokemon = orig;
        return window.__animNiveles.slice();
    });

    expect(niveles).toEqual([2, 3]);
    const final = await page.evaluate(() => banquillo.filter(Boolean).map(u => ({ n: u.pokemon.nombre, nivel: u.nivel })));
    expect(final).toEqual([{ n: 'Venusaur', nivel: 3 }]);
});
