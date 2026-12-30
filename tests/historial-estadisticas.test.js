const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname,'..');
function cliente() {
    const storage = new Map();
    const c = {localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}, console};
    c.window=c;
    vm.createContext(c);
    vm.runInContext(fs.readFileSync(path.join(root,'js/ui/historialPartidas.js'),'utf8'), c);
    return c;
}
const pika = (damageDealt, nivel=1, esShiny=false)=>({nombre:'Pikachu',spriteId:25,nivel,esShiny,damageDealt,damageTaken:10,healingDone:5,damageBlocked:3});
const ronda = (...unidades)=>({victoria:true,statsJugadores:unidades,statsRivales:[pika(999999)]});
const save = (c,modo='1 jugador')=>{c.HistorialPartidas.registrar({modo,puesto:4,ronda:12});return c.HistorialPartidas.listar()[0];};
test('acumulación y selección de ronda: suma duplicados, separa shiny, no cuenta rivales',()=>{
    const c=cliente(), h=c.HistorialPartidas;
    assert.equal(h.registrarCombate(1,ronda(pika(100),pika(50),pika(20,1,true)),20),true);
    assert.equal(h.registrarCombate(1,ronda(pika(999))),false);
    assert.equal(h.registrarCombate(2,ronda(pika(200,2)),50),true);
    const e=save(c), r=h.rendimiento(e);
    assert.equal(r.totales.damageDealt,370);
    assert.equal(r.totales.damageTaken,40);
    assert.equal(r.totales.healingDone,20);
    assert.equal(r.totales.damageBlocked,12);
    assert.equal(r.equipo.length,2);
    assert.equal(r.equipo.find(u=>!u.esShiny).nivel,2);
    assert.equal(r.ganadas,2);
    assert.equal(r.segundos,50);
    assert.equal(h.rendimiento(e,'1').totales.damageDealt,170);
    assert.equal(h.rendimiento(e,99),null);
});
test('reinicio de generación y modos no mezclan partidas',()=>{
    const c=cliente(), h=c.HistorialPartidas;
    h.registrarCombate(1,ronda(pika(100)));
    c._generacionTransicionPartida=1;
    assert.equal(h.registrarCombate(1,ronda(pika(7))),true);
    assert.equal(h.rendimiento(save(c)).totales.damageDealt,7);
    c._generacionTransicionPartida=2;
    h.registrarCombate(2,ronda(pika(100)));
    c._modoOnline=true;
    h.registrarCombate(3,ronda(pika(20)));
    h.registrar({modo:'online',puesto:3,ronda:3});
    assert.equal(h.rendimiento(h.listar()[0]).totales.damageDealt,20);
});
test('espectador, tutorial y creativo nunca contaminan los datos propios',()=>{
    const c=cliente(),h=c.HistorialPartidas;
    c._modoOnline=true;
    h.registrarCombate(1,ronda(pika(31)));
    for(const modo of ['_modoSpectadorCombate','_modoSpectador','_modoEspectadorActivo','modoTutorial','modoCreativo','modoDosJugadores']){
        c[modo]=true;
        assert.equal(h.registrarCombate(2,ronda(pika(999))),false);
        c[modo]=false;
    }
    assert.equal(h.rendimiento(save(c,'online')).totales.damageDealt,31);
});
test('historial antiguo no fabrica datos y valores no válidos no suman',()=>{
    const c=cliente(),h=c.HistorialPartidas;
    assert.equal(h.rendimiento({equipo:[]}),null);
    h.registrarCombate(1,ronda({...pika(-1),healingDone:Infinity,damageBlocked:NaN}));
    const r=h.rendimiento(save(c));
    assert.equal(r.totales.damageDealt,0);
    assert.equal(r.totales.healingDone,0);
    assert.equal(r.totales.damageBlocked,0);
});
test('render de la tabla: cifras reales, selector, orden y fallback para datos antiguos',()=>{
    const c=cliente(),h=c.HistorialPartidas;
    h.registrarCombate(1,ronda(pika(50)));
    h.registrarCombate(2,ronda({...pika(200,2),nombre:'Raichu',spriteId:26}));
    save(c);
    // Ejecutar el mismo script de UI y exponer únicamente sus funciones privadas en el contexto de prueba.
    c.document={readyState:'loading',addEventListener(){},getElementById(){return null;},querySelector(){return null;}};
    c.setTimeout=()=>0;
    c.getSpriteUrlWebp=(id)=>'sprites/'+id+'.webp';
    const src=fs.readFileSync(path.join(root,'js/ui/perfilPanel.js'),'utf8')
        .replace('    window.PerfilUsuario = {','    window._testHist = {renderHistorial, set(ronda,orden,desc){rdHistTab="estadisticas";rdHistRonda=ronda;rdHistOrden=orden;rdHistDesc=desc;}};\n    window.PerfilUsuario = {');
    vm.runInContext(src,c);
    c._testHist.set('','damageDealt',true);
    let html=c._testHist.renderHistorial();
    assert.match(html,/Rendimiento del equipo/);
    assert.match(html,/Toda la partida/);
    assert.match(html,/Ronda 2/);
    assert.match(html,/<b>250<\/b>/);
    assert.ok(html.indexOf('sprites/26.webp',html.indexOf('rd-perf-table'))<html.indexOf('sprites/25.webp',html.indexOf('rd-perf-table')));
    c._testHist.set('1','damageDealt',true);
    html=c._testHist.renderHistorial();
    assert.match(html,/<b>50<\/b>/);
    assert.doesNotMatch(html.slice(html.indexOf('rd-perf-table'),html.indexOf('</table>')),/Raichu/);
});
