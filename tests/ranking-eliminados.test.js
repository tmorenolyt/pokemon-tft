const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { mundo } = require('./helpers');

function local() {
    const panel = {};
    let filas = [], opciones = {};
    const rivalesInfo = Array.from({length:7},(_,i)=>({
        nombre:'R'+(i+1),avatar:'rojo',estrategia:{tipos:[],clases:[],prioridad:[]},frases:{}
    }));
    const m=mundo(['js/config.js','js/data/pokemon.js','js/data/sinergias.js','js/data/objetos.js','js/systems/torneo.js'],{
        RIVALES_INFO:rivalesInfo, fase:3, vidaJugador:50,nivelJugador:1,racha:0, tablero:[],banquillo:[],
        enemyBoard:[],enemyBanquillo:[],
        HudPartida:{actualizarRanking:(p,d,o)=>{filas=Array.from(d);opciones=o}},
        getDañoRealPorDerrota:()=>6
    });
    vm.runInContext('Math.random=()=>0',m);
    m.inicializarTorneo();
    m.document.getElementById=id=>id==='rankingTorneo'?panel:null;
    return {m,filas:()=>filas,opciones:()=>opciones,pintar:()=>{m.actualizarRankingTorneo(); return filas.map(r=>r.nombre)}};
}
function perder(r){ r.vida=0; r.eliminado=true; }

test('ranking: cada rival eliminado conserva su posición aunque los siguientes estén antes en el array',()=>{
    const {m,pintar}=local(), r=m.torneoRivales;
    r[6].vida=13;
    r[2].vida=23;
    perder(r[0]); assert.equal(pintar()[7],r[0].nombre);
    perder(r[6]); assert.deepEqual(pintar().slice(-2),[r[6].nombre,r[0].nombre]);
    perder(r[2]); assert.deepEqual(pintar().slice(-3),[r[2].nombre,r[6].nombre,r[0].nombre]);
    for(let i=0;i<5;i++){
        r[1].vida=35-i;
        r[3].vida=30+i;
        assert.deepEqual(pintar().slice(-3),[r[2].nombre,r[6].nombre,r[0].nombre]);
    }
    assert.equal(m._contadorEliminaciones,3);
    const final=Array.from(m.construirJugadoresFinales()).sort((a,b)=>a.eliminado!==b.eliminado?(a.eliminado?1:-1):(a.eliminado?b.ordenEliminacion-a.ordenEliminacion:b.vida-a.vida));
    assert.deepEqual(final.map(p=>p.nombre),pintar());
});

test('ranking: guarda la eliminación real y dos simuladas en la misma ronda antes de pintar',()=>{
    const {m,pintar}=local(),r=m.torneoRivales;
    perder(r[5]); // combate real
    r[6].vida=1;r[0].vida=1;
    m.simularCombatesRivales(r[5],[[r[1].nombre,r[6].nombre],[r[2].nombre,r[0].nombre],[r[3].nombre,r[4].nombre]]);
    assert.equal(r[5]._ordenEliminacion,1);
    assert.equal(r[6]._ordenEliminacion,2);
    assert.equal(r[0]._ordenEliminacion,3);
    assert.deepEqual(pintar().slice(-3),[r[0].nombre,r[6].nombre,r[5].nombre]);
    assert.equal(m._contadorEliminaciones,3);
});

test('ranking: caída en combate simulado sin pareja registra su puesto sin depender del DOM',()=>{
    const {m,pintar}=local(),r=m.torneoRivales;
    for(let i=0;i<5;i++) { perder(r[i]);m._registrarEliminacionesPendientes(); }
    r[6].vida=1;
    m.simularCombatesRivales(r[5],[]);
    assert.equal(r[6]._ordenEliminacion,6);
    assert.deepEqual(pintar().slice(-6),[r[6],r[4],r[3],r[2],r[1],r[0]].map(x=>x.nombre));
});

test('ranking: el jugador eliminado conserva su puesto y una partida nueva reinicia el contador',()=>{
    const {m,pintar}=local(),r=m.torneoRivales;
    perder(r[2]); pintar();
    perder(r[0]); pintar();
    m.vidaJugador=0;
    m._ordenEliminacionJugador=++m._contadorEliminaciones;
    assert.deepEqual(pintar().slice(-3),['Tú',r[0].nombre,r[2].nombre]);
    perder(r[4]);
    assert.deepEqual(pintar().slice(-4),[r[4].nombre,'Tú',r[0].nombre,r[2].nombre]);
    m.vidaJugador=50;m.inicializarTorneo();pintar();
    assert.equal(m._ordenEliminacionJugador,0);
    assert.equal(m._contadorEliminaciones,0);
    const rr=m.torneoRivales; perder(rr[0]);pintar();
    assert.equal(rr[0]._ordenEliminacion,1);
});

test('ranking: los vivos cambian de posición por HP, se mantienen los resultados de la ronda',()=>{
    const {m,pintar,filas,opciones}=local(),r=m.torneoRivales;
    perder(r[6]);r[0].vida=7;r[1].vida=45;r[0]._estadoRonda='loss';r[0]._danoRonda=9;
    m._rankingResultadosListos=false;
    pintar();
    assert.equal(opciones().resultadosListos,false);
    assert.equal(filas().find(x=>x.nombre===r[0].nombre).estadoRonda,null);
    m._rankingResultadosListos=true;
    let orden=pintar();
    assert.ok(orden.indexOf(r[1].nombre)<orden.indexOf(r[0].nombre));
    assert.equal(filas().find(x=>x.nombre===r[0].nombre).danoRonda,9);
    r[1].vida=1;
    orden=pintar();
    assert.ok(orden.indexOf(r[0].nombre)<orden.indexOf(r[1].nombre));
    assert.equal(orden[7],r[6].nombre);
});

test('resumen: cuenta a los rivales que cayeron después del jugador',()=>{
    const nodos=new Map(),clas={toggle(){},add(){}};
    const overlay={style:{},classList:clas,querySelector(sel){if(!nodos.has(sel))nodos.set(sel,{classList:clas,style:{}});return nodos.get(sel)}};
    const m=mundo(['js/ui/resumenPartida.js'],{
        vidaJugador:0,fase:10,tablero:[],banquillo:[],_ordenEliminacionJugador:3,
        torneoRivales:[{eliminado:true,_ordenEliminacion:1},{eliminado:true,_ordenEliminacion:2},{eliminado:true,_ordenEliminacion:4},...Array.from({length:4},()=>({eliminado:false}))],
        requestAnimationFrame:f=>f()
    });
    m.document.getElementById=()=>overlay;
    m.mostrarResumenPartida('derrota');
    assert.equal(nodos.get('#rpPuesto').textContent,'6º');
});

test('ranking online: usa el orden de caída del servidor, también tras repintados',()=>{
    const panel={style:{}};
    let pintados = [];
    const m=mundo(['js/online/amistoso.js'],{URLSearchParams,location:{search:''},HudPartida:{
        actualizarRanking(panel, datos){pintados=Array.from(datos)}
    }});
    m.document.getElementById=id=>id==='rankingTorneo'?panel:null;
    const participantes=Array.from({length:8},(_,i)=>({id:'j'+i,nombre:'J'+i,avatar:'rojo',tipo:'ia',hp:50,nivel:1,eliminado:false}));
    const t={participantes,ronda:3,maxHp:50};
    const orden=()=>{m.pintarRankingTorneoOnline(t);return pintados.map(v=>v.onlinePid)};
    const cae=(i,n)=>{Object.assign(participantes[i],{hp:0,eliminado:true,orden:n})};
    cae(1,1);assert.equal(orden()[7],'j1');
    cae(7,2);assert.deepEqual(orden().slice(-2),['j7','j1']);
    cae(4,3);assert.deepEqual(orden().slice(-3),['j4','j7','j1']);
    // Una corrección del orden en un mismo snapshot debe invalidar la firma.
    participantes[4].orden=2;participantes[7].orden=3;
    assert.deepEqual(orden().slice(-3),['j7','j4','j1']);
    t.ronda=4;assert.deepEqual(orden().slice(-3),['j7','j4','j1']);
});
