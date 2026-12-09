// ============================================================
// E2E · Ho-Oh revive a un aliado caído
//  - Debe volver a SU mitad (aunque haya muerto cruzado).
//  - Debe conservar el aura de Fuego y el borde del movimiento.
// ============================================================
const { test, expect } = require('@playwright/test');

test('Ho-Oh revive a un aliado en su propia mitad, con aura y borde', async ({ page }) => {
    test.setTimeout(90000);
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

    await page.evaluate(() => {
        function crear(nombre, equipo, idx, lado) {
            const p = (typeof TODOS_POKEMONS !== 'undefined' ? TODOS_POKEMONS : POKEMONS)
                .find(x => x.nombre === nombre);
            const u = new Unidad(p, 1, p.id, p.coste);
            u.equipo = equipo;
            u._indiceActual = idx;
            u._indiceTablero = lado;
            u._filaGlobal = Math.floor(idx / 4);
            u._colGlobal = lado === 'player' ? (idx % 4) : (4 + (idx % 4));
            return u;
        }
        for (let i = 0; i < 16; i++) { tablero[i] = null; enemyBoard[i] = null; }
        tablero[0] = crear('Ho-Oh', 'player', 0, 'player');
        tablero[1] = crear('Charmeleon', 'player', 1, 'player');
        tablero[2] = crear('Fennekin', 'player', 2, 'player');
        enemyBoard[0] = crear('Bulbasaur', 'enemy', 0, 'enemy');
        enemyBoard[1] = crear('Rowlet', 'enemy', 1, 'enemy');

        const jugadores = [
            tablero[0].clonarParaCombate(),
            tablero[1].clonarParaCombate(),
            tablero[2].clonarParaCombate()
        ];
        const rivales = [enemyBoard[0].clonarParaCombate(), enemyBoard[1].clonarParaCombate()];
        jugadores.forEach((u, i) => { u._indiceTablero = 'player'; u._indiceActual = i; u._filaGlobal = 0; u._colGlobal = i; });
        rivales.forEach((u, i) => { u._indiceTablero = 'enemy'; u._indiceActual = i; u._filaGlobal = 0; u._colGlobal = 4 + i; });

        window.jugadores = jugadores;
        window.rivales = rivales;
        renderizarCombate();

        // Charmeleon muere CRUZADO en la mitad enemiga (caso que fallaba)
        const ch = jugadores[1];
        ch._colGlobal = 4;
        ch._filaGlobal = 0;
        ch._indiceActual = -1;
        ch._indiceTablero = 'player';
        ch.hp = 0;
        ch.muerto = true;
        const pos = obtenerPosicionUnidadActual(ch);
        if (pos.elemento) ocultarUnidadMuerta(pos.elemento);

        window.__hooh = jugadores[0];
        window.__ch = ch;
    });

    await page.waitForTimeout(700);

    await page.evaluate(() => {
        MOVIMIENTOS_REGISTRO['llama-reavivadora'].ejecutar(window.__hooh, null, {});
    });

    await page.waitForTimeout(500);

    const dom = await page.evaluate(() => {
        function infoBoard(id) {
            return [...document.querySelectorAll('#' + id + ' .board-cell')].map((cell, i) => {
                const name = cell.querySelector('.unit-name');
                if (!name) return null;
                return {
                    i,
                    name: name.textContent,
                    movEffect: cell.classList.contains('mov-effect-cell'),
                    aura: !!cell.querySelector('.fuego-aura-ring')
                };
            }).filter(Boolean);
        }
        return {
            player: infoBoard('playerBoard'),
            enemy: infoBoard('enemigoBoard'),
            ch: {
                vivo: !window.__ch.muerto,
                hp: window.__ch.hp,
                col: window.__ch._colGlobal,
                lado: window.__ch._indiceTablero
            }
        };
    });

    // El aliado revive vivo y en la mitad del jugador
    expect(dom.ch.vivo).toBe(true);
    expect(dom.ch.col).toBeLessThanOrEqual(3);
    expect(dom.ch.lado).toBe('player');

    // No debe aparecer en el tablero enemigo
    expect(dom.enemy.some(u => u.name === 'Charmeleon')).toBe(false);

    const chPlayer = dom.player.find(u => u.name === 'Charmeleon');
    expect(chPlayer).toBeTruthy();
    expect(chPlayer.aura).toBe(true);
    expect(chPlayer.movEffect).toBe(true);

    const hooh = dom.player.find(u => u.name === 'Ho-Oh');
    expect(hooh.aura).toBe(true);
    expect(hooh.movEffect).toBe(true);
});
