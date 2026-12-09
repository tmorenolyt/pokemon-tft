// ============================================================
// E2E · Hielo 6: Articuno aparece a los 10s de combate, lanza la
// ventisca visual, daña a los rivales vivos y se marcha.
// ============================================================
const { test, expect } = require('@playwright/test');

test('Hielo 6: Articuno aparece a los 10s, ventisca visual y daño a rivales', async ({ page }) => {
    test.setTimeout(60000);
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

    const preparado = await page.evaluate(() => {
        function crear(nombre, i) {
            const p = (typeof TODOS_POKEMONS !== 'undefined' ? TODOS_POKEMONS : POKEMONS)
                .find(x => x.nombre === nombre);
            const u = new Unidad(p, 1, p.id, p.coste);
            u.equipo = 'player';
            u._indiceActual = i;
            u._indiceTablero = 'player';
            u._filaGlobal = Math.floor(i / 4);
            u._colGlobal = i % 4;
            u.actualizarStats();
            return u;
        }
        for (let i = 0; i < 20; i++) { tablero[i] = null; enemyBoard[i] = null; }
        ['Swinub', 'Cubchoo', 'Vulpix', 'Glaceon', 'Lapras'].forEach((n, i) => { tablero[i] = crear(n, i); });
        tablero[0].objetos = ['Chip Hielo'];
        aplicarSinergias();

        // Rival vivo de combate (clon)
        const p = (typeof TODOS_POKEMONS !== 'undefined' ? TODOS_POKEMONS : POKEMONS)
            .find(x => x.nombre === 'Pikachu');
        const rival = new Unidad(p, 1, p.id, p.coste);
        rival.equipo = 'enemy';
        rival._indiceActual = 0;
        rival._indiceTablero = 'enemy';
        rival._filaGlobal = 0;
        rival._colGlobal = 4;
        rival.actualizarStats();
        rival.hp = rival.maxHp;
        window.rivales = [rival];
        window.jugadores = [];
        window.__rivalVentisca = rival;

        const sin = getSinergiasActivas();
        return {
            nivel: sin.types['Hielo'] ? sin.types['Hielo'].nivel : 0,
            // En preparación NO debe existir todavía
            articunoPrevio: !!articunoUnidad || !!document.querySelector('.ventisca-hielo'),
            // Arrancar el timer y forzar que hayan pasado 10s
            inicio: (iniciarTimerArticuno(), true)
        };
    });

    expect(preparado.nivel).toBe(6);
    expect(preparado.articunoPrevio).toBe(false);

    const aparicion = await page.evaluate(() => {
        combatiendo = true;
        // Forzar 10s de combate para no esperar en el test
        _articunoTiempoRealInicio = performance.now() - 11000;
        actualizarArticunoTimer();

        const ov = window._articunoFlotantePlayer;
        const idx = 8; // A3
        const cell = document.getElementById('playerBoard').children[idx];
        const ro = ov ? ov.getBoundingClientRect() : null;
        const rc = cell ? cell.getBoundingClientRect() : null;
        const centroOk = !!(ro && rc &&
            Math.abs((ro.left + ro.right) / 2 - (rc.left + rc.right) / 2) <= 2 &&
            Math.abs((ro.top + ro.bottom) / 2 - (rc.top + rc.bottom) / 2) <= 2);
        return {
            articuno: !!articunoUnidad,
            ventiscaVisual: !!document.querySelector('.ventisca-hielo'),
            ventiscaPersistente: !!document.querySelector('.ventisca-hielo.ventisca-persistente'),
            sprite: !!ov,
            posicionOk: centroOk,
            flip: !!(ov && String(ov.style.transform).indexOf('scaleX(-1)') !== -1),
            grande: !!(ov && rc && parseFloat(ov.style.width) > rc.width),
            sinCarta: !window._cartaArticunoOverlay && !document.querySelector('body > .board-cell.articuno-cell'),
            src: ov ? ov.getAttribute('src') : null
        };
    });
    expect(aparicion.articuno).toBe(true);
    expect(aparicion.ventiscaVisual).toBe(true);
    expect(aparicion.ventiscaPersistente).toBe(true);
    expect(aparicion.sprite).toBe(true);
    expect(aparicion.posicionOk).toBe(true);
    expect(aparicion.flip).toBe(true); // en tu equipo mira hacia la derecha
    expect(aparicion.grande).toBe(true);
    expect(aparicion.sinCarta).toBe(true);
    expect(aparicion.src).toContain('144');

    // 750ms después usa Blizzard sobre los rivales vivos
    await page.waitForTimeout(950);
    const lanzada = await page.evaluate(() => {
        const r = window.__rivalVentisca;
        return {
            hp: r.hp,
            maxHp: r.maxHp,
            frozen: r.frozen === true,
            ventiscaVisual: !!document.querySelector('.ventisca-hielo'),
            persistenteSigue: !!document.querySelector('.ventisca-hielo.ventisca-persistente'),
            spriteSigue: !!window._articunoFlotantePlayer
        };
    });
    expect(lanzada.hp).toBeLessThan(lanzada.maxHp);
    expect(lanzada.frozen).toBe(true);
    expect(lanzada.ventiscaVisual).toBe(true);
    expect(lanzada.persistenteSigue).toBe(true);
    expect(lanzada.spriteSigue).toBe(true);

    // El sprite y la ventisca deben seguir visibles más allá de los 2s
    await page.waitForTimeout(2300);
    const persiste = await page.evaluate(() => ({
        sprite: !!window._articunoFlotantePlayer,
        ventisca: !!document.querySelector('.ventisca-hielo.ventisca-persistente')
    }));
    expect(persiste.sprite).toBe(true);
    expect(persiste.ventisca).toBe(true);

    // Articuno del rival debe aparecer en H3
    const enemigo = await page.evaluate(() => {
        mostrarArticunoEnCasilla('enemy');
        const img = window._articunoFlotanteEnemy;
        const cell = document.getElementById('enemigoBoard').children[11]; // H3
        const ri = img ? img.getBoundingClientRect() : null;
        const rc = cell ? cell.getBoundingClientRect() : null;
        return {
            sprite: !!img,
            posicionOk: !!(ri && rc &&
                Math.abs((ri.left + ri.right) / 2 - (rc.left + rc.right) / 2) <= 2 &&
                Math.abs((ri.top + ri.bottom) / 2 - (rc.top + rc.bottom) / 2) <= 2),
            miraIzquierda: !!(img && String(img.style.transform).indexOf('scaleX(-1)') === -1)
        };
    });
    expect(enemigo.sprite).toBe(true);
    expect(enemigo.posicionOk).toBe(true);
    expect(enemigo.miraIzquierda).toBe(true);
});
