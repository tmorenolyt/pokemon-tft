const { test, expect } = require('@playwright/test');
test.use({ viewport: { width: 1920, height: 1080 } });

test('arrastre libre: sin carta en tablero y otros sprites del banco mantienen medidas', async ({page}) => {
    await page.addInitScript(() => {
        localStorage.setItem('tutorial1jVisto','1');
        localStorage.setItem('nombreJugador','Tester');
        localStorage.setItem('pktft_perfil_v1', JSON.stringify({
            nombre:'Tester', avatar:'rojo', titulo:'Entrenador', insignias:[],
            emote:'😀', efecto:'ninguno', mapa:'auto', colorBorde:'#4dd4f7'
        }));
    });
    await page.goto('/');
    await page.click('#miBtnJugar');
    await page.click('#jmRapida');
    await page.locator('#prIniciar').click();
    await page.locator('#playerBoard .board-cell').first().waitFor({state:'visible'});
    await page.evaluate(() => {
        fase = 2; ronda = 2; nivelJugador = 4; combatiendo = false;
        tablero.fill(null); banquillo.fill(null); enemyBoard.fill(null);
        const poner = (lista, i, nombre) => {
            const p = TODOS_POKEMONS.find(x=>x.nombre===nombre);
            lista[i] = new Unidad(p, 1, p.id, 1);
        };
        poner(tablero, 5, 'Cramorant');
        poner(banquillo, 0, 'Phantump');
        poner(banquillo, 1, 'Charmander');
        renderizar();
    });
    const nativo = await page.locator('#playerBoard .board-cell.has-unit').first().evaluate(el => {
        const evento = new Event('dragstart', {bubbles:true,cancelable:true});
        el.dispatchEvent(evento);
        return {cancelado:evento.defaultPrevented,version:window.__dragPerfV,
            inicializado:window.diagnosticoArrastre().inicializado};
    });
    expect(nativo).toEqual({cancelado:true,version:30,inicializado:true});
    const centro = async sel => {
        const r = await page.locator(sel).boundingBox();
        return [r.x+r.width/2,r.y+r.height/2];
    };
    const medir = sel => page.locator(sel).evaluate(el=>{
        const r=el.getBoundingClientRect();
        return [r.width,r.height];
    });
    const banco = '#banquilloGrid .bank-cell[data-indice="1"] .unit-sprite';
    const antes = await medir(banco);
    const b0 = await centro('#banquilloGrid .bank-cell[data-indice="0"]');
    const b2 = await centro('#banquilloGrid .bank-cell[data-indice="2"]');
    await page.mouse.move(...b0);
    await page.mouse.down();
    await page.mouse.move(...b2,{steps:10});
    await expect(page.locator('.drag-sprite-libre')).toBeVisible();
    await expect(page.locator(".alcance-perimetro-canvas")).toHaveCount(0);
    await expect(page.locator("#playerBoard .colocacion-suelo")).toHaveCount(20);
    const durante = await medir(banco);
    expect(durante[0]).toBeCloseTo(antes[0],0);
    expect(durante[1]).toBeCloseTo(antes[1],0);
    await page.mouse.up();
    await expect(page.locator('.drag-ghost')).toHaveCount(0);
    await expect(page.locator('.indicador-suelo-drag,.alcance-perimetro-canvas')).toHaveCount(0);
    await expect(page.locator('#banquilloGrid .bank-cell[data-indice="2"]')).toHaveClass(/has-unit/);
    const origen = '#playerBoard .board-cell[data-indice="5"]';
    const destino = '#playerBoard .board-cell[data-indice="6"]';
    const medida = await medir(origen+' .unit-sprite');
    await page.mouse.move(...await centro(origen));
    await page.mouse.down();
    await page.waitForTimeout(300);
    await page.mouse.move(...await centro(destino),{steps:10});
    const ghost = page.locator('.drag-sprite-libre');
    await expect(ghost).toBeVisible();
    await expect(page.locator(".alcance-perimetro-canvas")).toHaveCount(1);
    expect(await ghost.evaluate(el=>({
        hijos:el.children.length, tag:el.firstElementChild.tagName,
        fondo:getComputedStyle(el).backgroundColor,
        carta:el.matches('.board-cell,.bank-cell,.has-unit')
    }))).toEqual({ hijos:1, tag:'IMG', fondo:'rgba(0, 0, 0, 0)', carta:false });
    await page.mouse.up();
    await expect(page.locator('.drag-ghost')).toHaveCount(0);
    await expect(page.locator('.indicador-suelo-drag,.alcance-perimetro-canvas')).toHaveCount(0);
    await expect(page.locator(".alcance-perimetro-canvas")).toHaveCount(0);
    await expect(page.locator(destino)).toHaveClass(/has-unit/);
    expect(await page.locator(destino).evaluate(el=>getComputedStyle(el).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
    const final = await medir(destino+' .unit-sprite');
    expect(final[0]).toBeCloseTo(medida[0],0);
    expect(final[1]).toBeCloseTo(medida[1],0);
});
