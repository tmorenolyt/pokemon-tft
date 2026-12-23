// ============================================================
// E2E · Zacian cambia al sprite coronado (10188.gif) con 3★
// ============================================================
const { test, expect } = require('@playwright/test');

test('Zacian: 2★ usa 888.gif y 3★ usa 10188.gif', async ({ page }) => {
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

    const res = await page.evaluate(() => {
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
        function probar(nombres) {
            for (let i = 0; i < 20; i++) tablero[i] = null;
            nombres.forEach((n, i) => { tablero[i] = crear(n, i); });
            aplicarSinergias();
            renderizar();
            const z = tablero.find(u => u && u.esZacian);
            if (!z) return null;
            const img = document.querySelector('#playerBoard img.unit-sprite[src*="' + z.pokemon.spriteId + '"]');
            return {
                nivel: z.nivel,
                spriteId: z.pokemon.spriteId,
                escala: getSpriteScale(z.pokemon.spriteId),
                offsetX: getSpriteOffsetX(z.pokemon.spriteId),
                url: getSpriteUrl(z.pokemon.spriteId, 'Zacian', false),
                renderizado: img ? img.getAttribute('src') : null
            };
        }
        return {
            dosEstrellas: probar(['Marill', 'Mr. Mime', 'Tinkatuff']),
            tresEstrellas: probar(['Marill', 'Mr. Mime', 'Tinkatuff', 'Clefable'])
        };
    });

    expect(res.dosEstrellas.nivel).toBe(2);
    expect(res.dosEstrellas.spriteId).toBe(888);
    // En preparación el tablero usa el WebP estático pixel art del sprite coronado
    expect(res.dosEstrellas.url).toContain('888.gif');
    expect(res.dosEstrellas.renderizado).toContain('888.webp');

    expect(res.tresEstrellas.nivel).toBe(3);
    expect(res.tresEstrellas.spriteId).toBe(10188);
    expect(res.tresEstrellas.escala).toBe(1.4);
    expect(res.tresEstrellas.offsetX).toBe('-7%');
    expect(res.tresEstrellas.url).toContain('10188.gif');
    expect(res.tresEstrellas.renderizado).toContain('10188.webp');
});
