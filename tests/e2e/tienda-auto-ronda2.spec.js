// ============================================================
// E2E · Primera tienda (ronda 2): si no compras ningún Pokémon,
// al combatir se compra uno al azar de los 3 ofrecidos.
// ============================================================
const { test, expect } = require('@playwright/test');

async function abrirPartidaRonda2(page) {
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

async function prepararPrimeraTienda(page) {
    return page.evaluate(() => {
        fase = 2;
        ronda = 2;
        tiendaRonda2Comprada = false;
        oro = 10;
        // Una unidad en el tablero para que el combate pueda empezar.
        const p = (typeof TODOS_POKEMONS !== 'undefined' ? TODOS_POKEMONS : POKEMONS)
            .find(x => x.nombre === 'Pikachu');
        const u = new Unidad(p, 1, p.id, p.coste);
        u.equipo = 'player'; u._indiceActual = 0; u._indiceTablero = 'player';
        u._filaGlobal = 0; u._colGlobal = 0;
        u.objetos = [];
        u.actualizarStats(); u.hp = u.maxHp;
        tablero[0] = u;
        // Limpiar banco para saber exactamente qué se compra.
        for (let i = 0; i < banquillo.length; i++) banquillo[i] = null;

        generarTienda();
        abrirTienda();
        return {
            oro,
            cartas: tienda.filter(Boolean).map(x => x.nombre),
            costes: tienda.filter(Boolean).map(x => x.coste),
            tiendaRonda2Comprada
        };
    });
}

test('ronda 2: combatir sin comprar compra un Pokémon al azar de la tienda', async ({ page }) => {
    test.setTimeout(90000);
    await abrirPartidaRonda2(page);
    const antes = await prepararPrimeraTienda(page);

    expect(antes.cartas.length).toBe(3);
    expect(antes.tiendaRonda2Comprada).toBe(false);

    await page.evaluate(() => { combatir(); });
    await page.waitForFunction(() => tiendaRonda2Comprada === true, null, { timeout: 8000 });
    await page.waitForFunction(() => document.body.classList.contains('combatiendo'), null, { timeout: 8000 });

    const despues = await page.evaluate(() => ({
        oro,
        comprada: tiendaRonda2Comprada,
        banco: banquillo.filter(Boolean).map(u => u.pokemon.nombre),
        tablero: tablero.filter(Boolean).map(u => u.pokemon.nombre),
        combatiendo: document.body.classList.contains('combatiendo')
    }));

    expect(despues.comprada).toBe(true);
    expect(despues.banco.length).toBe(1);
    expect(antes.cartas).toContain(despues.banco[0]);
    const costeComprado = antes.costes[antes.cartas.indexOf(despues.banco[0])];
    expect(despues.oro).toBe(antes.oro - costeComprado);
    expect(despues.combatiendo).toBe(true);
});

test('ronda 2: al acabar la cuenta atrás también se auto-compra', async ({ page }) => {
    test.setTimeout(90000);
    await abrirPartidaRonda2(page);
    const antes = await prepararPrimeraTienda(page);

    await page.evaluate(() => { lanzarCombateAuto(); });
    await page.waitForFunction(() => tiendaRonda2Comprada === true, null, { timeout: 8000 });
    await page.waitForFunction(() => document.body.classList.contains('combatiendo'), null, { timeout: 8000 });

    const despues = await page.evaluate(() => ({
        oro,
        comprada: tiendaRonda2Comprada,
        banco: banquillo.filter(Boolean).map(u => u.pokemon.nombre),
        tablero: tablero.filter(Boolean).map(u => u.pokemon.nombre),
        combatiendo: document.body.classList.contains('combatiendo')
    }));

    expect(despues.comprada).toBe(true);
    // La auto-compra va al banco; el tablero puede tener la unidad inicial
    // (Pikachu) que, por azar, también podría estar en la tienda.
    const comprados = despues.banco.filter(n => antes.cartas.includes(n));
    expect(comprados.length).toBe(1);
    const costeComprado = antes.costes[antes.cartas.indexOf(comprados[0])];
    expect(despues.oro).toBe(antes.oro - costeComprado);
    expect(despues.combatiendo).toBe(true);
});

test('online: la primera tienda también se auto-compra como en PC', async ({ page }) => {
    test.setTimeout(90000);
    await abrirPartidaRonda2(page);
    const antes = await prepararPrimeraTienda(page);

    const res = await page.evaluate(async () => {
        window._modoOnline = true;
        const ok = await _autoComprarPokemonRonda2SiToca();
        window._modoOnline = false;
        return {
            ok,
            comprada: tiendaRonda2Comprada,
            oro,
            banco: banquillo.filter(Boolean).map(u => u.pokemon.nombre)
        };
    });

    expect(res.ok).toBe(true);
    expect(res.comprada).toBe(true);
    expect(res.banco.length).toBe(1);
    expect(antes.cartas).toContain(res.banco[0]);
    const coste = antes.costes[antes.cartas.indexOf(res.banco[0])];
    expect(res.oro).toBe(antes.oro - coste);
});
