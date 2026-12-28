const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'js/ui/dragDrop.js'), 'utf8');
const handler = source.slice(source.indexOf('    function onPointerUp('), source.indexOf('    function resetEstado('));

function simular(origen, destino, {ocupado=false,cancelar=false, mismo=false, valido=true}={}) {
    const eventos = [];
    const el = { classList: {remove(){}}, querySelector(){return null;} };
    const ghost = { remove(){eventos.push('quitar');} };
    const dragState = {activo:true, pointerId:1, umbralSuperado:true, tipoOrigen:origen,
        indiceOrigen:0, celdaOrigen:el, fantasma:ghost, coloresAplicados:true};
    const celda = destino && {dataset:{tipo:destino,indice:mismo?'0':'1'},getBoundingClientRect:()=>({left:1,top:2,width:50,height:60})};
    const document = {getElementById:()=>null,elementFromPoint:()=>celda?{closest:()=>celda}:null,
        querySelector:()=>celda,body:{classList:{remove(){}}}};
    const c = {dragState, document,window:{removeEventListener(){}}, impedirScrollDuranteDrag(){}, onPointerMove(){},
        _limpiarMarcasDestino(){},limpiarColoresDeSeleccion(){},bloquearClicksGlobales(){},
        getBotonVenderSobre:()=>null,obtenerUnidadDe:()=>ocupado?{}:null,
        esDestinoValido:()=>valido,
        _desacoplarFantasma(){eventos.push('desacoplar');},
        _encajarFantasma(){eventos.push('encajar');},
        _devolverFantasmaAlOrigen(){eventos.push('devolver');},
        resetEstado(){eventos.push('reset');dragState.activo=false;},
        moverUnidad(...args){eventos.push(['mover',...args]);},console};
    vm.createContext(c);vm.runInContext(handler,c);
    c.onPointerUp({type:cancelar?'pointercancel':'pointerup',pointerId:1,clientX:20,clientY:20});
    return eventos;
}

test('al mover o intercambiar unidades del tablero, retirar el clon antes de repintar',()=>{
    for (const [o,d] of [['tablero','tablero'],['enemigo','enemigo'],['banquillo','tablero'],['tablero','banquillo'],['enemigoBanquillo','enemigo'],['enemigo','enemigoBanquillo']]) {
        for(const ocupado of [false,true]) assert.deepEqual(simular(o,d,{ocupado}),['quitar','reset',['mover',o,0,d,1]]);
    }
});
test('soltar fuera del tablero, cancelar y volver al mismo hueco no deja clon flotante',()=>{
    for(const o of ['tablero','enemigo']){
        assert.deepEqual(simular(o,null),['quitar','reset']);
        assert.deepEqual(simular(o,o,{mismo:true}),['quitar','reset']);
        assert.deepEqual(simular(o,o,{cancelar:true}),['quitar','reset']);
        assert.deepEqual(simular(o,o,{valido:false}),['quitar','reset']);
    }
});
test('el banco retira su sprite flotante antes del render y restaura sin clones',()=>{
    for(const o of ['banquillo','enemigoBanquillo']){
        for(const ocupado of [false,true]) assert.deepEqual(simular(o,o,{ocupado}),['quitar','reset',['mover',o,0,o,1]]);
        for(const d of [null,o]) {
            assert.deepEqual(simular(o,d,{cancelar:true}),['quitar','reset']);
        }
        assert.deepEqual(simular(o,null),['quitar','reset']);
        assert.deepEqual(simular(o,o,{mismo:true}),['quitar','reset']);
    }
});
test('el ghost solo contiene el sprite y no hereda clases de tarjeta ni cambia el GIF',()=>{
    const crear=source.slice(source.indexOf('    function crearFantasma('),source.indexOf('    function activarFantasma('));
    const elementos=[];
    function nodo(tag){
        const el={tag,style:{setProperty(k,v){this[k]=v;}},hijos:[],attrs:{},
            classList:{add(k){el.className+=' '+k;}},
            setAttribute(k,v){this.attrs[k]=v;},appendChild(h){this.hijos.push(h);}};
        elementos.push(el);return el;
    }
    const sprite={currentSrc:'shiny-original.gif',getBoundingClientRect:()=>({left:110,top:200,width:72,height:90})};
    const body=nodo('body'),html=nodo('html');
    const dragState={celdaOrigen:{querySelector:()=>sprite},startX:156,startY:270};
    let pos;
    const c={dragState,document:{body,documentElement:html,fullscreenElement:html,createElement:nodo},
        getComputedStyle:()=>({transform:'matrix(-1.3, 0, 0, 1.3, 0, 0)',objectFit:'contain',objectPosition:'center',getPropertyValue:()=>'-1'}),
        _moverFantasma:(x,y)=>{pos=[x,y];},activarFantasma(){throw Error('todavía oculto');}};
    vm.createContext(c);vm.runInContext(crear,c);
    c.crearFantasma({}, {clientX:156,clientY:270},true);
    const ghost=dragState.fantasma;
    assert.equal(body.hijos[0],ghost);
    assert.equal(ghost.className,'drag-ghost drag-sprite-libre ghost-pendiente');
    assert.equal(ghost.style.width,'72px');assert.equal(ghost.style.height,'90px');
    assert.equal(ghost.style['--drag-sprite-flip'],'-1');
    assert.equal(ghost.hijos.length,1);assert.equal(ghost.hijos[0].tag,'img');
    assert.equal(ghost.hijos[0].src,'shiny-original.gif');
    assert.deepEqual(pos,[110,200]);
    assert.doesNotMatch(crear,/cloneNode|drag-clon|data-sprite-uid/);
});
test('CSS de arrastre no modifica escala, posición ni animación de otras unidades',()=>{
    const css=fs.readFileSync(path.join(root,'css/drag-drop.css'),'utf8');
    for (const match of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        if (match[1].includes('body.dragging-active')) assert.doesNotMatch(match[2],/transform\s*:|scale\s*:|animation-play-state\s*:|width\s*:|height\s*:/);
    }
    assert.match(css,/\.drag-ghost\.drag-sprite-libre \{[^}]*background: transparent !important;[^}]*border: 0 !important;[^}]*box-shadow: none !important;/);
    assert.match(css,/\.drag-ghost\.drag-sprite-libre > img \{[^}]*width: 100%;[^}]*height: 100%;[^}]*transform: scaleX/);
});
test('engancharDrag inicializa una sola vez el bloqueo nativo incluso tras repintados',()=>{
    const funciones = source.slice(source.indexOf('    function engancharDrag('), source.indexOf('    window.initDragDrop ='));
    const eventos = new Map(), registros=[];
    const c = {
        dragState:{activo:false},
        document:{
            addEventListener(tipo,fn,capture){registros.push(tipo);eventos.set(tipo,{fn,capture});},
            getElementById(){return null;}
        },
        window:{addEventListener(){}},console:{log(){}},
        onPointerDown(){}
    };
    vm.createContext(c);vm.runInContext(funciones,c);
    const celda = ()=>({dataset:{},draggable:true,addEventListener(){}});
    const a=celda(),b=celda();
    c.engancharDrag(a,'tablero',0);c.engancharDrag(b,'banquillo',0);
    assert.equal(a.draggable,false);
    assert.equal(b.draggable,false);
    assert.equal(registros.filter(x=>x==='dragstart').length,1);
    assert.equal(eventos.get('dragstart').capture,true);
    let cancelado=0;
    eventos.get('dragstart').fn({target:{closest:()=>a},preventDefault(){cancelado++;}});
    assert.equal(cancelado,1);
    eventos.get('dragstart').fn({target:{closest:()=>null},preventDefault(){cancelado++;}});
    assert.equal(cancelado,1,'no bloquea otras zonas');
    c.dragState.activo=true;
    eventos.get('dragstart').fn({target:{},preventDefault(){cancelado++;}});
    assert.equal(cancelado,2,'bloquear incluso si el puntero sale del tablero');
});
test('el pointerdown cancela el inicio del drag nativo y no interfiere con objetos',()=>{
    const down = source.slice(source.indexOf('    function onPointerDown('),source.indexOf('    function impedirScrollDuranteDrag('));
    assert.match(down,/closest\('\.objetos-equipados[^\n]+\n\s*return;/);
    assert.match(down,/if \(e\.cancelable\) e\.preventDefault\(\);/);
    const css=fs.readFileSync(path.join(root,'css/drag-drop.css'),'utf8');
    assert.match(css,/:is\(\.board-cell,\.bank-cell\)\.drag-clon\s*\{\s*display: none !important;/);
});
