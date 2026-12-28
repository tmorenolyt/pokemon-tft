const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { ROOT, mundo } = require('./helpers');
const source = p => fs.readFileSync(ROOT + '/' + p, 'utf8');
const ajustes = source('js/ui/ajustes.js');

function preparar(valores = {}) {
    const datos = new Map(Object.entries(valores)), clases = new Set(), botones = new Map();
    const classList = set => ({
        contains: k => set.has(k),
        toggle(k, on) { if (on === undefined) on = !set.has(k); on ? set.add(k) : set.delete(k); }
    });
    const mk = () => ({
        classList: classList(new Set()), aria: {}, callback: null,
        setAttribute(k,v) { this.aria[k] = v; },
        addEventListener(event, callback) { if(event === 'click') this.callback = callback; },
        click() { this.callback({preventDefault(){}}); }
    });
    for (const id of ['btnPausarAjustes','btnMostrarCoordenadas','btnMostrarNombresTablero','btnMostrarCasillasTablero','btnConfirmarAbandonar']) botones.set(id, mk());
    const c = mundo([], {
        localStorage: {getItem:k=>datos.has(k)?datos.get(k):null,setItem:(k,v)=>datos.set(k,v)},
        document: {body:{classList:classList(clases)},getElementById:id=>botones.get(id)||null}
    });
    // Carga de las preferencias del juego y del enlace de los switches reales, sin audio ni DOM de otros paneles.
    vm.runInContext(ajustes.slice(ajustes.indexOf('const AJ_PREF_PAUSAR'),ajustes.indexOf('// Estado global de pausa')), c);
    vm.runInContext(ajustes.slice(ajustes.indexOf('function _ajAplicarCoordenadas'),ajustes.indexOf('// 🎨 Gráficos: calidad')), c);
    vm.runInContext(ajustes.slice(ajustes.indexOf('    function conectarSwitchJuego'),ajustes.indexOf('    // ============================================================\n    // Gráficos: calidad, resolución, FPS y partículas')), c);
    return {datos,clases,botones};
}
test('preferencias del tablero independientes, guardadas y restauradas',()=>{
    const a=preparar();
    assert.equal(a.clases.has('sin-nombres-tablero'),false);
    assert.equal(a.clases.has('sin-lineas-tablero'),false);
    a.botones.get('btnMostrarNombresTablero').click();
    assert.equal(a.datos.get('pktft_mostrarNombresTablero'),'0');
    assert.equal(a.clases.has('sin-nombres-tablero'),true);
    assert.equal(a.clases.has('sin-lineas-tablero'),false);
    a.botones.get('btnMostrarCasillasTablero').click();
    assert.equal(a.datos.get('pktft_mostrarCasillasTablero'),'0');
    assert.equal(a.botones.get('btnMostrarCasillasTablero').aria['aria-checked'],'false');
    const b=preparar(Object.fromEntries(a.datos));
    assert.equal(b.clases.has('sin-nombres-tablero'),true);
    assert.equal(b.clases.has('sin-lineas-tablero'),true);
    b.botones.get('btnMostrarNombresTablero').click();
    assert.equal(b.clases.has('sin-nombres-tablero'),false);
    assert.equal(b.clases.has('sin-lineas-tablero'),true);
});
test('estilo solo en ambos tableros, nombres no ocultan estados y rejilla no desactiva interacción',()=>{
    const css=source('css/tablero-sprites-libres.css'),html=source('index.html');
    assert.match(css,/sin-nombres-tablero[^\n]+\.unit-name:not\(\.estado-nombre-combate\)/);
    assert.match(css,/sin-lineas-tablero\s*\{\s*--tablero-linea: transparent/);
    assert.match(css,/border-color: var\(--tablero-linea\)/);
    assert.match(css,/\.casilla-quemadura,\.casilla-veneno,\.is-celebrating/);
    assert.match(css,/\.drag-over-intercambio/);
    assert.doesNotMatch(css,/#banquilloGrid|#enemyBanquilloGrid|#tiendaOverlay|pointer-events\s*:\s*none/);
    for(const id of ['btnMostrarNombresTablero','btnMostrarCasillasTablero']) assert.match(html,new RegExp('id="'+id+'"[^>]+role="switch"[^>]+aria-checked="true"'));
    const manifest=JSON.parse(source('tools/bundle-manifest.json'));
    assert.equal(manifest.css.at(-1),'css/tablero-sprites-libres.css');
});

test('celebración no crea un marco de carta y estados no reponen bordes',()=>{
    const css=source('css/tablero-sprites-libres.css'),cele=source('js/ui/celebracionCombate.js');
    assert.match(css,/\.celebracion-borde\s*\{ display: none !important/);
    assert.doesNotMatch(cele,/borde.className = 'celebracion-borde'/);
    assert.match(cele,/const borde = null/);
    assert.match(cele,/celebracion-confeti/);
    assert.match(css,/\.is-celebrating,\.celebracion-destino\) \{\s*border-color: transparent !important/);
    assert.match(css,/\#juegoContainer\#juegoContainer[^\n]*tienda-fusion-resaltada/);
});
test('reutilizar GIF devuelve sprite desplazado a su anclaje y actualiza orientación',()=>{
    const render=source('js/ui/render.js'),c=mundo([]);
    vm.runInContext(render.slice(render.indexOf('function _restablecerSpriteReutilizado'),render.indexOf('function _reutilizarSpriteEnCelda')),c);
    const values=new Map([['--vfx-familia-x','45px'],['--vfx-familia-y','-12px'],['--vfx-familia-rot','20deg']]);
    const old={style:{transform:'scale(1.2)',translate:'38px -8px',rotate:'15deg',scale:'1.2',visibility:'hidden',removeProperty:k=>values.delete(k),setProperty:(k,v)=>values.set(k,v)}};
    const next={style:{getPropertyValue:k=>k==='--sprite-flip'?'-1':'1'}};
    c._restablecerSpriteReutilizado(old,next);
    for(const k of ['transform','translate','rotate','scale','visibility'])assert.equal(old.style[k],'');
    assert.equal(values.has('--vfx-familia-x'),false);
    assert.equal(values.get('--sprite-flip'),'-1');
});

test('proporciones de familias revisadas se ajustan después del límite de casilla, solo en tablero',()=>{
    const css=source('css/tablero-sprites-libres.css');
    const esperado={1:.80,183:.90,220:.90,133:.90,25:.95,708:1.10,280:.935,3:1.15,4:.95,6:1.25,66:.90,68:1.0925,709:1.15,281:.95,282:1.10,571:1.10,221:.90,473:1.25,24:1.15,613:.90,614:1.15,815:1.21,653:.95,655:1.10,722:.85,724:1.10,134:1.15,813:.95,814:.95,8:.95,9:1.2075,888:1.15,958:.95,959:1.25,10104:1.15,807:1.10,829:.95,10188:1.25,830:.9025,891:.8075,892:1.05,250:1.771,131:1.155,248:1.155,1008:1.518,818:1.05,145:1.43,149:1.267875,130:1.573,143:1.2075};
    const encontrados={};
    for (const match of css.matchAll(/^([^\n{}]+)\{\s*--sprite-tablero-ajuste:\s*([\d.]+);\s*\}/gm)) {
        const selector=match[1];
        assert.match(selector,/:is\(#playerBoard, #enemigoBoard\) > \.board-cell\.has-unit img\.unit-sprite/);
        for (const id of selector.matchAll(/data-sprite-id="(\d+)"/g)) encontrados[id[1]]=Number(match[2]);
    }
    assert.deepEqual(encontrados,esperado);
    assert.match(css,/--sprite-tablero-lado: calc\(var\(--sprite-tablero-base\) \* var\(--sprite-tablero-ajuste, 1\)\)/);
    assert.match(css,/left: calc\(50% - var\(--sprite-tablero-lado\) \/ 2\)/);
    assert.match(css,/--sprite-tablero-lado: min\(calc\(var\(--sprite-tablero-base\) \* var\(--sprite-tablero-ajuste, 1\)\), 112cqw\)/);
    assert.match(css,/data-sprite-id="282"\] \{\s*--sprite-tablero-lado: min\(calc\(var\(--sprite-tablero-base\) \* var\(--sprite-tablero-ajuste, 1\)\), 62cqh\)/);
    assert.match(css,/--sprite-tablero-lado: min\(calc\(var\(--sprite-tablero-base\) \* var\(--sprite-tablero-ajuste, 1\)\), 62cqh, 112cqw\)/);
    assert.match(css,/bottom: 9% !important/);
    assert.match(css,/image-rendering: pixelated !important/);
});

test('marco rectangular de especies grandes conserva proporciones y límite vertical',()=>{
    const css=source('css/tablero-sprites-libres.css');
    assert.match(css,/height: min\(var\(--sprite-tablero-lado\), var\(--sprite-tablero-altura-segura\)\) !important/);
    assert.match(css,/--sprite-tablero-altura-segura: 62cqh/);
    assert.match(css,/--sprite-tablero-altura-segura: 66cqh/);
    assert.match(css,/--sprite-tablero-altura-segura: 70cqh/);
    assert.match(css,/data-sprite-id="815"[^\n]*data-sprite-id="9"[^\n]*\.energy-bar \{ top: 17% !important/);
    assert.match(css,/object-fit: contain !important/);
    assert.match(css,/bottom: 9% !important/);
});

test('Mewtwo mira al lado correcto en los dos equipos, incluso shiny, estatico y J2',()=>{
    const render=source('js/ui/render.js');
    const c=mundo([],{
        getSpriteUrlEstatico: (id,nombre,shiny)=>'static-'+id+'-'+shiny,
        getSpriteUrlAnimado: (id,nombre,shiny)=>'animated-'+id+'-'+shiny,
        getSpriteScale: ()=>1,
        getSpriteOffsetX: ()=>0
    });
    vm.runInContext(render.slice(render.indexOf('const SPRITES_MIRAN_DERECHA'),render.indexOf('function obtenerRangoAtaque')),c);
    vm.runInContext(render.slice(render.indexOf('function renderSpriteHtml'),render.indexOf('function _recogerSpritesPrevios')),c);
    assert.equal(c._spriteMiraDerecha(150),false);
    assert.equal(c._spriteMiraDerecha(282),true);
    for(const esShiny of [false,true]) for(const estatico of [false,true]) for(const j2 of [false,true]){
        c.SPRITES_ESTATICOS=estatico;
        c.modoDosJugadores=j2;
        c.turnoJugador=j2?2:1;
        const unidad={pokemon:{spriteId:150,nombre:'Mewtwo'},esShiny};
        for(const lado of ['player','enemy']){
            const html=c.renderSpriteHtml(unidad,'',lado);
            const esperado=(lado==='player'?-1:1)*(j2?-1:1);
            assert.match(html,new RegExp('--sprite-flip: '+esperado+'"'));
            assert.ok(html.includes('data-sprite-shiny="'+(esShiny?'1':'0')+'"'));
            assert.ok(html.includes('src="'+(estatico?'static':'animated')+'-150-'+esShiny+'"'));
        }
    }
});

test('ajustes V2: los cuatro sprites ganan margen sin cambiar el HUD ni el anclaje',()=>{
    const css=source('css/tablero-sprites-libres.css');
    const bloque=css.slice(css.indexOf('/* Ajuste óptico V2'),css.indexOf('/* El sprite apaisado coronado'));
    const reglas=[...bloque.matchAll(/([^{}]+)\{\s*--sprite-tablero-altura-segura: (\d+)cqh;\s*\}/g)];
    assert.equal(reglas.length,6);
    const limites={};
    for (const [,selector,alto] of reglas){
        assert.match(selector,/:is\(#playerBoard, #enemigoBoard\) > \.board-cell\.has-unit/);
        for(const m of selector.matchAll(/data-sprite-id="(\d+)"/g)){
            (limites[m[1]]??=[]).push(Number(alto));
        }
    }
    assert.deepEqual(limites,{130:[66,70],149:[65,69],250:[68,72],1008:[66,70]});
    assert.doesNotMatch(bloque,/\.(?:energy-bar|unit-hp-container|unit-name|unit-stars-right)|\b(?:top|bottom|left|transform):/);
});
