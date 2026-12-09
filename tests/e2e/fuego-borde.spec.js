// ============================================================
// E2E · Llamas continuas alrededor de todo el tablero (Fuego 5+)
// ============================================================
const { test, expect } = require('@playwright/test');

test('fuego: un único cerco de llamas rodea todo el tablero sin hueco central', async ({ page }) => {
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

    const res = await page.evaluate(() => {
        const nombres = ['Charmander', 'Ceruledge', 'Fennekin', 'Scorbunny', 'Ho-Oh'];
        nombres.forEach((n, i) => {
            const p = POKEMONS.find(x => x.nombre === n);
            const u = new Unidad(p, 1, p.id, p.coste);
            u.equipo = 'player';
            if (i === 0) u.objetos = ['Chip Fuego'];
            tablero[i] = u;
        });
        const sin = getSinergiasActivas();
        actualizarBordeLlamasCombate();

        const pb = document.getElementById('playerBoard');
        const eb = document.getElementById('enemigoBoard');
        const ca = document.querySelector('.arena-row > canvas.fuego-canvas-arena');
        const rp = pb.getBoundingClientRect();
        const re = eb.getBoundingClientRect();
        const unionW = Math.max(rp.right, re.right) - Math.min(rp.left, re.left);
        const unionH = Math.max(rp.bottom, re.bottom) - Math.min(rp.top, re.top);
        const rc = ca ? ca.getBoundingClientRect() : null;
        const activo = !!ca;
        // El canvas se extiende 48px por fuera de las casillas (fuego fuera del borde)
        const ajustado = !!(rc && Math.abs(rc.width - (unionW + 96)) <= 3 && Math.abs(rc.height - (unionH + 96)) <= 3);

        // El canvas debe sobrevivir a un repintado del tablero
        renderizarTablero('player', tablero.filter(Boolean));
        const persiste = !!document.querySelector('.arena-row > canvas.fuego-canvas-arena');

        // Quitar Fuego del jugador → se limpia
        for (let i = 0; i < 5; i++) tablero[i] = null;
        actualizarBordeLlamasCombate();
        const limpio = !document.querySelector('.fuego-canvas-arena');

        return { nivel: sin.types['Fuego'] ? sin.types['Fuego'].nivel : 0, activo, ajustado, persiste, limpio };
    });

    expect(res.nivel).toBe(6); // 5 familias + Chip Fuego
    expect(res.activo).toBe(true);
    expect(res.ajustado).toBe(true);
    expect(res.persiste).toBe(true);
    expect(res.limpio).toBe(true);

    // Solo el rival tiene Fuego 5+: también debe rodear todo el tablero
    const resEnemy = await page.evaluate(() => {
        const nombres = ['Charmander', 'Ceruledge', 'Fennekin', 'Scorbunny', 'Ho-Oh'];
        nombres.forEach((n, i) => {
            const p = POKEMONS.find(x => x.nombre === n);
            const u = new Unidad(p, 1, p.id, p.coste);
            u.equipo = 'enemy';
            if (i === 0) u.objetos = ['Chip Fuego'];
            enemyBoard[i] = u;
        });
        const sin = getSinergiasActivasEnemigo();
        actualizarBordeLlamasCombate();
        return {
            nivel: sin.types['Fuego'] ? sin.types['Fuego'].nivel : 0,
            activo: !!document.querySelector('.arena-row > canvas.fuego-canvas-arena')
        };
    });

    expect(resEnemy.nivel).toBe(6);
    expect(resEnemy.activo).toBe(true);
});
