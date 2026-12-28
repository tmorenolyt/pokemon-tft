// ============================================================
// E2E · El tablero mantiene su posición bajada también cuando
// se repinta para el combate.
// ============================================================
const { test, expect } = require('@playwright/test');

test('el tablero no se sube al renderizar el combate', async ({ page }) => {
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
    await page.locator('#prIniciar').click();
    await page.locator('#playerBoard .board-cell').first().waitFor({ state: 'visible', timeout: 15000 });
    await page.waitForTimeout(700);

    const res = await page.evaluate(() => {
        const g = document.getElementById('playerBoard');
        const antes = g.getBoundingClientRect().top;
        renderizarTablero('player', []);
        const despues = g.getBoundingClientRect().top;
        const d1 = document.querySelector('#playerBoard .board-cell[data-coord="D1"]').getBoundingClientRect();
        const e1 = document.querySelector('#enemigoBoard .board-cell[data-coord="E1"]').getBoundingClientRect();
        const a2 = document.querySelector('#playerBoard .board-cell[data-coord="A2"]').getBoundingClientRect();
        return {
            antes, despues,
            margin: getComputedStyle(g).marginTop,
            anchoCarta: d1.width,
            huecoCentro: e1.left - d1.right,
            separacionFilas: a2.top - d1.bottom
        };
    });

    const margen = parseFloat(res.margin);
    expect(margen).toBeGreaterThanOrEqual(30);
    expect(margen).toBeLessThanOrEqual(104);
    // Las filas van separadas (pero poquito).
    expect(res.separacionFilas).toBeGreaterThanOrEqual(6);
    expect(res.separacionFilas).toBeLessThanOrEqual(10);
    expect(Math.abs(res.despues - res.antes)).toBeLessThanOrEqual(1);
    // Cartas un poco más grandes y tableros más cerca en el centro.
    expect(res.anchoCarta).toBeGreaterThanOrEqual(74);
    // Pequeña separación de 16 px entre ambos equipos.
    expect(Math.abs(res.huecoCentro - 16)).toBeLessThanOrEqual(1);
});

test('tablero libre: sprites centrados, sin cartas ni marcos de estados', async ({ page }) => {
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
    await page.locator('#prIniciar').click();
    await page.locator('#playerBoard .board-cell').first().waitFor({ state: 'visible', timeout: 15000 });
    await page.waitForTimeout(800);

    const res = await page.evaluate(() => {
        for (const [i,nombre] of ['Lucario','Raboot'].entries()) {
            const p = TODOS_POKEMONS.find(x => x.nombre === nombre);
            const u = new Unidad(p, 2, p.id, p.coste);
            u.equipo = 'player'; u._indiceActual = i; u._indiceTablero = 'player';
            u._filaGlobal = 0; u._colGlobal = i; u.objetos = [];
            u.actualizarStats(); u.hp = u.maxHp;
            tablero[i] = u;
        }
        renderizar();
        const get = i => document.querySelector('#playerBoard .board-cell[data-indice="'+i+'"]');
        const gridColor = getComputedStyle(get(3)).borderColor;
        const medir = c => {
            const cs = getComputedStyle(c), sprite=c.querySelector('.unit-sprite');
            const r=c.getBoundingClientRect(), sr=sprite.getBoundingClientRect();
            return {bg:cs.backgroundImage,border:cs.borderColor,shadow:cs.boxShadow,delta:Math.abs((sr.left+sr.width/2)-(r.left+r.width/2))};
        };
        const normal=[medir(get(0)),medir(get(1))];
        get(0).classList.add('casilla-quemadura','tienda-fusion-resaltada');
        get(1).classList.add('casilla-veneno');
        const estado=[medir(get(0)),medir(get(1))];
        document.body.classList.add('sin-lineas-tablero');
        const oculto=medir(get(0));
        get(1).classList.add('is-celebrating');
        const celebra=medir(get(1));
        return {normal,estado,oculto,celebra,gridColor};
    });
    for(const c of [...res.normal,...res.estado]){
        expect(c.bg).toBe('none');
        expect(c.border).toBe(res.gridColor);
        expect(c.shadow).toBe('none');
        expect(c.delta).toBeLessThanOrEqual(2);
    }
    expect(res.oculto.border).toBe('rgba(0, 0, 0, 0)');
    expect(res.celebra.border).toBe('rgba(0, 0, 0, 0)');

});

test('el tablero nunca se mete debajo de la barra de acciones', async ({ browser }) => {
    for (const vp of [{ width: 1280, height: 720 }, { width: 1366, height: 768 }, { width: 1920, height: 1080 }]) {
        const ctx = await browser.newContext({ viewport: vp });
        const page = await ctx.newPage();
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
        await page.locator('#prIniciar').click();
        await page.locator('#playerBoard .board-cell').first().waitFor({ state: 'visible', timeout: 15000 });
        await page.waitForTimeout(500);
        const r = await page.evaluate(() => {
            const ultima = document.querySelector('#playerBoard .board-cell[data-coord="A5"]').getBoundingClientRect();
            const barra = document.querySelector('.action-bar');
            const carta = document.querySelector('#playerBoard .board-cell[data-coord="A1"]').getBoundingClientRect();
            return { bottom: ultima.bottom, barraTop: barra.getBoundingClientRect().top, w: carta.width, h: carta.height };
        });
        expect(r.bottom, `tablero vs barra en ${vp.width}x${vp.height}`).toBeLessThan(r.barraTop);
        expect(r.h, `carta más alta que ancha en ${vp.width}x${vp.height}`).toBeGreaterThan(r.w);
        await ctx.close();
    }
});

test('los dos tableros conservan una separación discreta en PC, móvil y vista invertida', async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width: 1920, height: 900 });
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
    await page.locator('#prIniciar').click();
    await page.locator('#playerBoard .board-cell').first().waitFor({ state: 'visible', timeout: 15000 });

    for (const viewport of [
        { width: 1920, height: 900 },
        { width: 1920, height: 1080 },
        { width: 1366, height: 768 },
        { width: 844, height: 390 }
    ]) {
        await page.setViewportSize(viewport);
        if (viewport.width <= 1100) {
            await page.waitForFunction(() => document.body.classList.contains('bancos-horizontal-movil'));
        }
        let dimensiones;
        try {
            for (const invertido of [false, true]) {
                await page.evaluate(j2 => document.body.classList.toggle('turno-j2', j2), invertido);
                const res = await page.evaluate(j2 => {
                    const p = document.getElementById('playerBoard').getBoundingClientRect();
                    const e = document.getElementById('enemigoBoard').getBoundingClientRect();
                    const izq = j2 ? e : p;
                    const der = j2 ? p : e;
                    return {
                        centro: der.left - izq.right,
                        xIzq: izq.left, xDer: der.right,
                        ancho: p.width, alto: p.height,
                        filas: document.querySelectorAll('#playerBoard .board-cell').length
                    };
                }, invertido);
                const caso = viewport.width + '×' + viewport.height + ' J' + (invertido ? 2 : 1);
                expect(res.centro, caso + ': sin superposición').toBeGreaterThanOrEqual(-1);
                expect(Math.abs(res.centro - (viewport.width > 1100 ? 16 : 6)), caso + ': separación central').toBeLessThanOrEqual(1);
                expect(res.filas).toBe(20);
                if (dimensiones) {
                    expect(Math.abs(res.ancho - dimensiones.ancho)).toBeLessThanOrEqual(1);
                    expect(Math.abs(res.alto - dimensiones.alto)).toBeLessThanOrEqual(1);
                }
                dimensiones = res;
            }
        } finally {
            await page.evaluate(() => document.body.classList.remove('turno-j2'));
        }
    }
});
