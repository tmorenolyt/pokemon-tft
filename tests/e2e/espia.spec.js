// ============================================================
// E2E · Modo espía: el tablero propio debe seguir viéndose y
// debe haber una forma clara de volver a tu equipo.
// ============================================================
const { test, expect } = require('@playwright/test');

test('espía: tu equipo sigue visible y tu fila del ranking vuelve a tu tablero', async ({ page }) => {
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
    await page.evaluate(() => { initModoCreativo(); cerrarPanelCreativo(); });
    await page.waitForTimeout(1000);

    const res = await page.evaluate(() => {
        const p = TODOS_POKEMONS.find(x => x.nombre === 'Bulbasaur');
        const u = new Unidad(p, 1, p.id, p.coste);
        u.equipo = 'player'; u._indiceActual = 0; u._indiceTablero = 'player';
        u._filaGlobal = 0; u._colGlobal = 0; u.objetos = [];
        u.actualizarStats(); u.hp = u.maxHp;
        tablero[0] = u;
        renderizar();

        window.enRondaPvE = false;
        fase = 2;
        const rival = window.torneoRivales.find(r => !r.eliminado && (!window.rivalActual || r.nombre !== window.rivalActual.nombre));
        abrirInspeccionRival(rival.nombre);

        const cell = document.querySelector('#playerBoard .board-cell[data-indice="0"]');
        const cs = getComputedStyle(cell);
        const avisoEl = document.getElementById('avisoEspia');
        const estiloAviso = avisoEl ? getComputedStyle(avisoEl) : null;
        return {
            espia: document.body.classList.contains('modo-espia'),
            aviso: !!avisoEl,
            textoAviso: avisoEl ? avisoEl.textContent.trim() : null,
            boton: document.querySelector('#avisoEspia button') ? true : false,
            fondoAviso: estiloAviso ? estiloAviso.backgroundColor : null,
            opacidad: cs.opacity,
            pointer: cs.pointerEvents,
            rival: window.rivalActual ? window.rivalActual.nombre : null
        };
    });

    expect(res.espia).toBe(true);
    expect(res.aviso).toBe(true);
    expect(res.textoAviso).toContain('👀');
    expect(res.textoAviso).toContain(res.rival);
    expect(res.textoAviso).not.toContain('Espiando');
    // Solo texto blanco: sin botón ni fondo rojo.
    expect(res.boton).toBe(false);
    expect(res.fondoAviso).toBe('rgba(0, 0, 0, 0)');
    // El tablero propio no se atenúa ni se bloquea.
    expect(res.opacidad).toBe('1');
    expect(res.pointer).not.toBe('none');

    // Volver a mi equipo pulsando tu fila del ranking.
    await page.evaluate(() => {
        const fila = document.querySelector('.ranking-item[data-es-jugador="true"]');
        if (fila) fila.click();
    });
    const after = await page.evaluate(() => ({
        espia: document.body.classList.contains('modo-espia'),
        aviso: !!document.getElementById('avisoEspia'),
        opacidad: getComputedStyle(document.querySelector('#playerBoard .board-cell[data-indice="0"]')).opacity,
        rival: window.rivalActual ? window.rivalActual.nombre : null
    }));
    expect(after.espia).toBe(false);
    expect(after.aviso).toBe(false);
    expect(after.opacidad).toBe('1');
});

test('espía: al entrar el rival de la ronda se sale del espía y se ve SU equipo', async ({ page }) => {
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
    await page.waitForTimeout(900);

    const res = await page.evaluate(() => {
        // Contexto de torneo (ronda PvP)
        window.enRondaPvE = false;
        fase = 2;
        const vivos = window.torneoRivales.filter(r => !r.eliminado);
        const A = vivos[0]; // rival de la ronda
        const B = vivos[1]; // rival que se espía

        // El rival de la ronda es A, con su equipo cargado
        window.rivalActual = { nombre: A.nombre, avatar: A.avatar, estrategia: A.estrategia, frases: A.frases };
        rivalActual = window.rivalActual;
        restaurarEquipoRival(A, '(test)');

        // Espiar a B
        abrirInspeccionRival(B.nombre);
        const alEspiar = {
            espia: document.body.classList.contains('modo-espia'),
            nombre: (document.getElementById('enemyName') || {}).textContent || '',
            board: enemyBoard.filter(Boolean).map(u => u.pokemon.nombre)
        };

        // “Empieza la ronda”: se asigna el rival que toca (sólo A queda vivo sin combatir)
        window._rivalesYaCombatidos = vivos.filter(r => r.nombre !== A.nombre).map(r => r.nombre);
        window._ultimoRivalCombatido = null;
        asignarRivalAleatorioInmediato();

        const guardadoA = ((A._equipoGuardado && A._equipoGuardado.tablero) || [])
            .filter(Boolean).map(u => u.pokemon.nombre);

        return {
            alEspiar,
            espia: document.body.classList.contains('modo-espia'),
            rival: window.rivalActual ? window.rivalActual.nombre : null,
            nombreDom: (document.getElementById('enemyName') || {}).textContent || '',
            board: enemyBoard.filter(Boolean).map(u => u.pokemon.nombre),
            guardadoA,
            A: A.nombre,
            B: B.nombre
        };
    });

    // Al espiar, el tablero enemigo es el del rival espiado
    expect(res.alEspiar.espia).toBe(true);
    expect(res.alEspiar.nombre).toContain('ESPÍA');
    expect(res.alEspiar.board.length).toBeGreaterThan(0);

    // Al entrar el rival de la ronda, se sale del espía automáticamente…
    expect(res.espia).toBe(false);
    expect(res.rival).toBe(res.A);
    expect(res.nombreDom).toBe(res.A);
    // …y el tablero enemigo es SU equipo (no el del rival espiado)
    expect(res.board.length).toBeGreaterThan(0);
    expect(res.board.slice().sort()).toEqual(res.guardadoA.slice().sort());
});
