// ============================================================
// E2E · Los objetos equipados en la carta no deben montarse
// sobre la barra de la definitiva (ulti).
// ============================================================
const { test, expect } = require('@playwright/test');

test('objetos equipados: quedan por debajo de la barra de definitiva', async ({ page }) => {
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
    await page.evaluate(() => { initModoCreativo(); cerrarPanelCreativo(); });
    await page.waitForTimeout(900);

    const geo = await page.evaluate(() => {
        const p = TODOS_POKEMONS.find(x => x.nombre === 'Venusaur');
        const u = new Unidad(p, 2, p.id, p.coste);
        u.equipo = 'player'; u._indiceActual = 0; u._indiceTablero = 'player';
        u._filaGlobal = 0; u._colGlobal = 0;
        u.objetos = []; u.actualizarStats(); u.hp = u.maxHp;
        aplicarObjeto(u, 'Disco Definitivo');
        aplicarObjeto(u, 'Restos');
        u.ultiCarga = 50;
        tablero[0] = u;
        renderizar();
        const cell = document.querySelector('#playerBoard .board-cell[data-indice="0"]');
        const ulti = cell.querySelector('.ulti-bar');
        const obj = cell.querySelector('.objetos-equipados');
        const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return { t: b.top, b: b.bottom }; };
        return { ulti: r(ulti), obj: r(obj) };
    });

    expect(geo.ulti).not.toBeNull();
    expect(geo.obj).not.toBeNull();
    // Sin solaparse: el objeto empieza al menos 3 px por debajo de la barra.
    expect(geo.obj.t).toBeGreaterThanOrEqual(geo.ulti.b + 3);
});
