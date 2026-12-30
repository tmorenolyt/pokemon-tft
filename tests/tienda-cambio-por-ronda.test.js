const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const {mundo}=require('./helpers');

function iniciar() {
    const btn={disabled:false,innerHTML:'',title:'',setAttribute(k,v){this[k]=v}};
    const m=mundo(['js/config.js','js/data/monstruosPvE.js','js/data/pokemon.js','js/data/objetos.js','js/systems/tienda.js','js/systems/pve.js','js/systems/tiendaOverlay.js'],{
        objetoCompradoEstaRonda:false,
        baulObjetos:[],
        addConsoleMessage(){},playButtonSound(){}
    });
    let cambios=0;
    m.document.getElementById=id=>id==='btnRerollObjetos'?btn:null;
    m.generarObjetosTienda=()=>['A','B','C'+(++cambios)];
    m.abrirTienda=()=>{};
    vm.runInContext('tiendaAbierta=true; modoTiendaObjetos=true;',m);
    return {m,btn,cuenta:()=>cambios};
}

test('cada tienda normal tiene exactamente un cambio gratis y se conserva al reabrir',()=>{
    const {m,btn,cuenta}=iniciar();
    for (const [i,r] of [3,9,15,21].entries()) {
        m.ronda=r;
        m.objetoCompradoEstaRonda=false;
        m.actualizarBotonCambioObjetos();
        assert.equal(btn.disabled,false);
        assert.match(btn.innerHTML,/1\/1/);
        m.rerollObjetosGratis();
        assert.equal(cuenta(),i+1);
        assert.equal(btn.disabled,true);
        assert.match(btn.innerHTML,/0\/1/);
        m.rerollObjetosGratis();
        m.actualizarBotonCambioObjetos();
        assert.equal(cuenta(),i+1);
        assert.equal(btn.disabled,true);
    }
});
test('en PvE y las recompensas tras PvE el cambio queda bloqueado',()=>{
    const {m,btn,cuenta}=iniciar();
    for (const r of [1,6,7,12,13,18,19]) {
        m.ronda=r;
        m.actualizarBotonCambioObjetos();
        assert.equal(btn.disabled,true);
        assert.match(btn.innerHTML,/0\/0/);
        m.rerollObjetosGratis();
    }
    assert.equal(cuenta(),0);
    // La ronda 24 sin monstruo configurado no es PvE real.
    if (!m.esRondaPvE(24)) {
        m.ronda=25;
        m.actualizarBotonCambioObjetos();
        assert.equal(btn.disabled,false);
    }
});
test('no cambia fuera de tienda, tras elegir objeto ni en modo espectador',()=>{
    const {m,btn,cuenta}=iniciar();
    m.ronda=4;m.rerollObjetosGratis();
    m.ronda=3;m.objetoCompradoEstaRonda=true;m.rerollObjetosGratis();
    assert.equal(btn.disabled,true);
    m.objetoCompradoEstaRonda=false;
    vm.runInContext('tiendaAbierta=false;',m);m.rerollObjetosGratis();
    vm.runInContext('tiendaAbierta=true; modoTiendaObjetos=false;',m);m.rerollObjetosGratis();
    vm.runInContext('modoTiendaObjetos=true;',m);m._modoOnline=true;m._modoSpectador=true;m.rerollObjetosGratis();
    assert.equal(cuenta(),0);
});
test('reinicio de partida devuelve el cambio de la primera tienda',()=>{
    const {m,btn,cuenta}=iniciar();
    m.ronda=3;m.rerollObjetosGratis();
    vm.runInContext('rondaUltimoCambioObjetos=null;',m);
    m.actualizarBotonCambioObjetos();
    assert.equal(btn.disabled,false);
    m.rerollObjetosGratis();
    assert.equal(cuenta(),2);
});
