// ============================================================
// E2E · Botón NIVEL + EXPERIENCIA (el círculo se rellena por dentro)
// ============================================================
const { test, expect } = require('@playwright/test');

async function iniciarPartida(page) {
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
    await page.waitForTimeout(700);
}

test('el botón de XP integra el nivel y sube con cada compra', async ({ page }) => {
    test.setTimeout(60000);
    await iniciarPartida(page);

    // El nivel y la XP viven DENTRO del botón de experiencia.
    await expect(page.locator('#btnAdelantarNivel #levelNumber')).toHaveCount(1);
    await expect(page.locator('#btnAdelantarNivel #expActual')).toHaveCount(1);
    await expect(page.locator('#btnAdelantarNivel #expMax')).toHaveCount(1);

    // Desbloqueado (ronda 2) y con oro: comprar +4 XP sube de nivel.
    const antes = await page.evaluate(() => {
        fase = 2; oro = 10;
        experiencia = 0; nivelJugador = 1;
        actualizarVisibilidadBotonTienda();
        actualizarInfoJugador();
        const btn = document.getElementById('btnAdelantarNivel');
        return {
            pct: btn.style.getPropertyValue('--xp-pct'),
            nivel: document.getElementById('levelNumber').textContent,
            habilitado: !btn.disabled
        };
    });
    expect(antes.habilitado).toBe(true);
    expect(antes.nivel).toBe('1');

    await page.locator('#btnAdelantarNivel').click();

    // 🆙 Subida de nivel: primero el relleno se completa hasta arriba (100%)...
    await page.waitForTimeout(250);
    const llenando = await page.evaluate(() => ({
        oro,
        nivel: document.getElementById('levelNumber').textContent,
        max: document.getElementById('expMax').textContent,
        pct: document.getElementById('btnAdelantarNivel').style.getPropertyValue('--xp-pct'),
        subiendo: document.getElementById('btnAdelantarNivel').classList.contains('exp-subiendo-nivel')
    }));
    expect(llenando.oro).toBe(6);
    expect(llenando.nivel).toBe('2');
    expect(llenando.max).toBe('8');
    expect(llenando.pct).toBe('100%');
    expect(llenando.subiendo).toBe(true);

    // ...y después baja hasta el nuevo valor de experiencia (0%)
    await page.waitForTimeout(1000);
    const despues = await page.evaluate(() => ({
        pct: document.getElementById('btnAdelantarNivel').style.getPropertyValue('--xp-pct'),
        subiendo: document.getElementById('btnAdelantarNivel').classList.contains('exp-subiendo-nivel'),
        progreso: document.getElementById('btnAdelantarNivel').classList.contains('exp-con-progreso')
    }));
    expect(despues.pct).toBe('0%');
    expect(despues.subiendo).toBe(false);
    expect(despues.progreso).toBe(false);
});

test('el círculo del botón se va rellenando con la experiencia', async ({ page }) => {
    test.setTimeout(60000);
    await iniciarPartida(page);

    const medir = async (xp) => {
        await page.evaluate((v) => {
            fase = 2; oro = 30; nivelJugador = 1;
            experiencia = v;
            actualizarExpBar();
        }, xp);
        // El relleno tiene transición: se espera a que termine antes de medir
        await page.waitForTimeout(550);
        return page.evaluate(() => {
        const btn = document.getElementById('btnAdelantarNivel');
        const fill = document.querySelector('.btn-exp .exp-fill-circulo');
        if (!fill) return null;
        // offsetHeight NO lleva la escala (transform) del botón, así que
        // se compara con el alto real del relleno en px de maquetación.
        const altoRelleno = parseFloat(getComputedStyle(fill, '::before').height);
        return {
            pct: btn.style.getPropertyValue('--xp-pct'),
            altoRelleno,
            altoCirculo: fill.offsetHeight || 1,
            progreso: btn.classList.contains('exp-con-progreso'),
            linea: getComputedStyle(fill, '::after').opacity
        };
        });
    };

    const coste = await page.evaluate(() => getExpNecesaria());

    // Sin experiencia: nada de relleno ni línea
    const vacio = await medir(0);
    expect(vacio.pct).toBe('0%');
    expect(vacio.altoRelleno).toBeLessThanOrEqual(1);
    expect(vacio.progreso).toBe(false);

    // A mitad: el relleno ocupa la mitad del círculo y aparece la línea
    const mitad = await medir(Math.round(coste / 2));
    expect(mitad.pct).toBe('50%');
    expect(Math.abs(mitad.altoRelleno / mitad.altoCirculo - 0.5)).toBeLessThan(0.05);
    expect(mitad.progreso).toBe(true);
    expect(mitad.linea).toBe('1');

    // Comprando de verdad: el relleno sube (nivel 2: 2/8 → 6/8 = 75%)
    await page.evaluate(() => { fase = 2; oro = 30; nivelJugador = 2; experiencia = 2; actualizarExpBar(); });
    // (el cambio de nivel del test dispara la animación de subida: se espera a que baje)
    await page.waitForTimeout(900);
    await page.locator('#btnAdelantarNivel').click();
    await page.waitForTimeout(600);
    const tras = await page.evaluate(() => ({
        xp: experiencia,
        nivel: nivelJugador,
        pct: document.getElementById('btnAdelantarNivel').style.getPropertyValue('--xp-pct')
    }));
    expect(tras.nivel).toBe(2);
    expect(tras.xp).toBe(6);
    expect(tras.pct).toBe('75%');
});

test('el botón muestra el Disco Definitivo cuando el siguiente nivel lo da', async ({ page }) => {
    test.setTimeout(60000);
    await iniciarPartida(page);

    const leer = (nivel) => page.evaluate((nv) => {
        fase = 2; oro = 20; nivelJugador = nv; experiencia = 0;
        actualizarExpBar();
        const btn = document.getElementById('btnAdelantarNivel');
        const ball = document.querySelector('.btn-exp .exp-ball');
        const disco = document.querySelector('.btn-exp .exp-disco-aviso');
        return {
            disco: btn.classList.contains('exp-disco-siguiente'),
            discoVisible: disco ? getComputedStyle(disco).display !== 'none' : false,
            ballVisible: ball ? getComputedStyle(ball).display !== 'none' : false,
            src: disco ? disco.getAttribute('src') : '',
            recorte: disco ? getComputedStyle(disco).clipPath : ''
        };
    }, nivel);

    // Nivel 3: el siguiente es 4 (sin Disco) → pokéball azul de siempre
    const n3 = await leer(3);
    expect(n3.disco).toBe(false);
    expect(n3.discoVisible).toBe(false);
    expect(n3.ballVisible).toBe(true);

    // Nivel 4: el siguiente es 5 → se ve el Disco Definitivo (no la pokéball)
    const n4 = await leer(4);
    expect(n4.disco).toBe(true);
    expect(n4.discoVisible).toBe(true);
    expect(n4.ballVisible).toBe(false);
    expect(n4.src).toContain('disco-definitivo');
    expect(n4.recorte).toContain('circle');

    // Nivel 5: el siguiente es 6 → vuelve la pokéball
    const n5 = await leer(5);
    expect(n5.disco).toBe(false);
    expect(n5.ballVisible).toBe(true);

    // Nivel 7: el siguiente es 8 (otro Disco) → disco
    expect((await leer(7)).discoVisible).toBe(true);

    // Nivel máximo: no hay siguiente nivel → pokéball
    const n8 = await leer(8);
    expect(n8.disco).toBe(false);
    expect(n8.ballVisible).toBe(true);
});

test('creativo: mismo botón que en partida normal, sin bloqueo al máximo', async ({ page }) => {
    test.setTimeout(90000);
    await iniciarPartida(page);

    // Activar creativo y situarse en el nivel máximo
    const res = await page.evaluate(() => {
        window.modoCreativo = true;
        modoCreativo = true;
        document.body.classList.add('modo-creativo');
        nivelJugador = CONFIG.NIVEL_MAXIMO;
        experiencia = 0;
        actualizarExpBar();
        if (typeof actualizarBotonCombatir === 'function') actualizarBotonCombatir();
        if (typeof actualizarVisibilidadBotonTienda === 'function') actualizarVisibilidadBotonTienda();
        const btn = document.getElementById('btnAdelantarNivel');
        const antes = {
            nivel: Number(nivelJugador),
            deshabilitado: btn.disabled,
            claseMax: btn.classList.contains('btn-exp-max'),
            texto: btn.querySelector('.exp-name').textContent,
            gain: btn.querySelector('.exp-gain').textContent
        };
        btn.click();
        btn.click();
        return {
            antes,
            nivelDespues: Number(nivelJugador),
            deshabilitadoDespues: btn.disabled,
            slots: maxUnidadesTablero()
        };
    });

    // En creativo no existe el bloqueo por nivel máximo
    expect(res.antes.deshabilitado).toBe(false);
    expect(res.antes.claseMax).toBe(false);
    // El botón es IDÉNTICO al de partida normal: +4 y "COMPRAR XP"
    expect(res.antes.texto).toBe('COMPRAR XP');
    expect(res.antes.gain).toBe('4');

    // Cada click sube exactamente un nivel, incluso por encima del máximo
    expect(res.nivelDespues).toBe(res.antes.nivel + 2);
    expect(res.deshabilitadoDespues).toBe(false);
    // Los slots del tablero no se rompen por encima del máximo
    expect(res.slots).toBe(6);
});

test('el relleno del botón refleja la experiencia acumulada', async ({ page }) => {
    test.setTimeout(60000);
    await iniciarPartida(page);

    const res = await page.evaluate(() => {
        experiencia = 4;
        if (typeof nivelJugador !== 'undefined') nivelJugador = 1;
        const coste = getExpNecesaria();
        experiencia = Math.round(coste / 2);
        actualizarExpBar();
        const relleno = document.querySelector('.btn-exp .exp-fill-circulo');
        const btn = document.getElementById('btnAdelantarNivel');
        const b = document.querySelector('.btn-exp .exp-badge').getBoundingClientRect();
        const caja = btn.getBoundingClientRect();
        const tablero = document.querySelector('#playerBoard .board-cell[data-coord="A5"]').getBoundingClientRect();
        return {
            pct: btn.style.getPropertyValue('--xp-pct'),
            ancho: b.width, alto: b.height,
            xpDerecha: caja.right, xpArriba: caja.top,
            tableroIzquierda: tablero.left, tableroAbajo: tablero.bottom,
            tieneRelleno: !!relleno,
            tieneAnillo: !!document.querySelector('.btn-exp .exp-ring')
        };
    });
    // El progreso se ve DENTRO del círculo; ya no hay anillo alrededor
    expect(res.tieneRelleno).toBe(true);
    expect(res.tieneAnillo).toBe(false);
    expect(res.pct).toBe('50%');
    // El cuerpo del botón es un círculo.
    expect(Math.abs(res.alto - res.ancho)).toBeLessThanOrEqual(1);
    expect(res.alto).toBeGreaterThanOrEqual(40);
    // La barra es transparente y no recibe clics; lo que no debe pisar el
    // tablero es el botón de XP, que se aparta solo.
    const pisaTablero = res.xpDerecha > res.tableroIzquierda + 1 && res.xpArriba < res.tableroAbajo - 1;
    expect(pisaTablero).toBe(false);
});

test('el botón de XP es casi el doble y no tapa el tablero', async ({ page }) => {
    test.setTimeout(60000);
    await iniciarPartida(page);
    await page.waitForTimeout(500);

    const r = await page.evaluate(() => {
        const btn = document.getElementById('btnAdelantarNivel');
        const b = btn.getBoundingClientRect();
        const tablero = document.getElementById('playerBoard').getBoundingClientRect();
        return {
            escala: Number(btn.style.getPropertyValue('--xp-escala') || 0),
            w: b.width, h: b.height,
            l: b.left, r: b.right, t: b.top, b: b.bottom,
            tablero: { l: tablero.left, t: tablero.top, r: tablero.right, b: tablero.bottom }
        };
    });

    // Se agranda bastante (casi el doble) manteniendo la proporción.
    expect(r.escala).toBeGreaterThan(1.6);
    expect(r.h).toBeGreaterThan(100);
    expect(Math.abs(r.w / r.h - 77 / 73)).toBeLessThan(0.08);

    // Sin solapar la zona del tablero (ni por la izquierda ni por arriba).
    const solapa = r.r > r.tablero.l + 1 && r.t < r.tablero.b - 1;
    expect(solapa).toBe(false);
});

test('al abrir la tienda no sale la barra oscura y el XP mantiene su tamaño', async ({ page }) => {
    test.setTimeout(60000);
    await iniciarPartida(page);

    await page.evaluate(() => {
        fase = 2; oro = 30;
        renderizar();
        actualizarVisibilidadBotonTienda();
        actualizarInfoJugador();
        if (typeof generarTienda === 'function') generarTienda(2);
    });
    await page.waitForTimeout(400);

    const antes = await page.evaluate(() => {
        const b = document.getElementById('btnAdelantarNivel').getBoundingClientRect();
        return { w: b.width, h: b.height };
    });

    await page.evaluate(() => { if (typeof abrirTienda === 'function') abrirTienda(false); });
    await page.waitForTimeout(700);

    const despues = await page.evaluate(() => {
        const btn = document.getElementById('btnAdelantarNivel');
        const b = btn.getBoundingClientRect();
        const barra = getComputedStyle(document.querySelector('.action-bar'));
        return {
            abierta: document.body.classList.contains('tienda-abierta'),
            w: b.width, h: b.height,
            fondo: barra.backgroundColor,
            sombra: barra.boxShadow,
            escala: Number(btn.style.getPropertyValue('--xp-escala') || 0)
        };
    });

    expect(despues.abierta).toBe(true);
    // Mismo tamaño que antes de abrir la tienda
    expect(Math.abs(despues.w - antes.w)).toBeLessThanOrEqual(1);
    expect(Math.abs(despues.h - antes.h)).toBeLessThanOrEqual(1);
    expect(despues.escala).toBeGreaterThan(1.6);
    // Nada de franja oscura a lo ancho de la pantalla
    expect(despues.fondo).toBe('rgba(0, 0, 0, 0)');
    expect(despues.sombra).toBe('none');
});

// 🖥️ En pantalla completa (o con la ventana maximizada) el tablero es más
// ancho y antes el botón se encogía y se pegaba al banco. Ahora se aparta a la
// izquierda y mantiene el mismo tamaño que en ventana.
test('en pantalla completa el XP mantiene su tamaño y no tapa el tablero', async ({ page }) => {
    test.setTimeout(90000);
    await iniciarPartida(page);

    const leer = () => page.evaluate(() => {
        const btn = document.getElementById('btnAdelantarNivel');
        const b = btn.getBoundingClientRect();
        const t = document.getElementById('playerBoard').getBoundingClientRect();
        return {
            escala: Number(btn.style.getPropertyValue('--xp-escala') || 0),
            w: b.width, h: b.height, l: b.left, r: b.right, t: b.top, b: b.bottom,
            tablero: { l: t.left, t: t.top, b: t.bottom }
        };
    });

    const ventana = await leer();

    // Pantalla completa típica de 1080p (misma proporción, más resolución)
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.waitForTimeout(700);
    const completa = await leer();

    // Mismo tamaño que en ventana (no se encoge)
    expect(completa.escala).toBeGreaterThanOrEqual(1.85);
    expect(Math.abs(completa.h - ventana.h)).toBeLessThanOrEqual(2);
    // Sigue entero dentro de la pantalla y sin pisar el tablero
    expect(completa.l).toBeGreaterThanOrEqual(0);
    const solapa = completa.r > completa.tablero.l + 1 && completa.t < completa.tablero.b - 1;
    expect(solapa).toBe(false);
});
