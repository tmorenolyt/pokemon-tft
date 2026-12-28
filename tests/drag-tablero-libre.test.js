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
test('el banco conserva el encaje animado al reorganizar y devolver unidades',()=>{
    for(const o of ['banquillo','enemigoBanquillo']){
        assert.deepEqual(simular(o,o),['desacoplar','reset',['mover',o,0,o,1],'encajar']);
        assert.deepEqual(simular(o,null),['devolver','reset']);
        assert.deepEqual(simular(o,o,{cancelar:true}),['quitar','reset']);
    }
});
test('el clon no entra en el mapa de sprites reutilizables ni cambia de formato',()=>{
    const crear=source.slice(source.indexOf('    function crearFantasma('),source.indexOf('    function activarFantasma('));
    assert.match(crear,/ghost\.removeAttribute\('data-sprite-uid'\)/);
    assert.doesNotMatch(crear,/getSpriteUrlEstaticoDesdeUrl|setAttribute\('src'/);
    assert.match(source,/#playerBoard \.board-cell:not\(\.drag-ghost\)/);
    const css=fs.readFileSync(path.join(root,'css/tablero-sprites-libres.css'),'utf8');
    assert.match(css,/\.board-cell\.has-unit\.drag-ghost \{\s*background: transparent !important;\s*background-image: none !important;\s*border-color: transparent !important;\s*box-shadow: none !important;\s*outline: none !important;/);
});
