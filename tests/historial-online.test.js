const test = require('node:test');
const assert = require('node:assert/strict');
const {mundo} = require('./helpers');

function cliente(id, espectador) {
    const almacenamiento = new Map(), nodos = new Map();
    const nodo = () => ({textContent:'', innerHTML:'', style:{}, classList:{toggle(){},add(){},remove(){}},
        addEventListener(){}, querySelector(s){ if(!nodos.has(s)) nodos.set(s,nodo()); return nodos.get(s); }});
    const overlay=nodo();
    const c=mundo([
        'js/config.js','js/data/pokemon.js','js/data/sinergias.js','js/data/objetos.js',
        'js/systems/sinergiasCombate.js','js/ui/historialPartidas.js','js/ui/resumenPartida.js','js/online/amistoso.js'
    ],{
        URLSearchParams, location:{search:'?pid='+id},
        localStorage:{getItem:k=>almacenamiento.get(k)||null,setItem:(k,v)=>almacenamiento.set(k,v),removeItem:k=>almacenamiento.delete(k)},
        _modoOnline:true,_modoSpectador:espectador,
        _onlineJugadorObservado:espectador ? {id:'amigo',nombre:'Amigo',avatar:'verde'} : null,
        fase:22,nivelJugador:8, nombreJugador:id, avatarJugador:'rojo',
        requestAnimationFrame:fn=>fn(),
        getSpriteUrl:(_id,n)=>n+'.webp', getSpriteUrlWebp:(_id,n)=>n+'.webp'
    });
    c.document.getElementById=id=>id==='resumenPartidaOverlay'?overlay:null;
    c.tablero = [{pokemon:c.getPokemonPorNombre('Pikachu'),nivel:3,objetos:[]}];
    c.sinergiasActuales={player:[{nombre:'Eléctrico',nivelActual:6,activa:true}]};
    return {c,overlay,nodos};
}
const posiciones = [
    {id:'amigo',pos:1,tipo:'humano',nombre:'Amigo',avatar:'verde',hp:12,nivel:8,board:[{nombre:'Pikachu',nivel:3},{nombre:'Zeraora',nivel:2}]},
    {id:'ia',pos:2,tipo:'ia',nombre:'Sabrina',avatar:'sabrina',hp:0,nivel:6,board:[{nombre:'Ralts'}]},
    {id:'propio',pos:3,tipo:'humano',nombre:'Propio',avatar:'rojo',hp:0,nivel:4,board:[
        {nombre:'Charmander',nivel:2,shiny:true,objetos:['Pañuelo Combo']},{nombre:'Scorbunny',nivel:1}
    ]}
];

test('historial: el eliminado conserva su equipo, objetos, shiny y sinergias aunque observe a otro',()=>{
    const {c,nodos}=cliente('propio',true);
    c._registrarHistorialOnline({posiciones,puesto:3,total:3,ronda:22,victoria:false});
    const h=c.HistorialPartidas.listar()[0];
    assert.equal(h.modo,'online');
    assert.equal(h.puesto,3);
    assert.equal(h.nivel,4);
    assert.equal(h.equipo.map(u=>u.nombre).join(','),'Charmander,Scorbunny');
    assert.equal(h.equipo[0].esShiny,true);
    assert.equal(h.equipo[0].objetos[0],'Pañuelo Combo');
    assert.ok(h.sinergias.some(s=>s.nombre==='Fuego'));
    assert.ok(!h.sinergias.some(s=>s.nombre==='Eléctrico'));
    const propio=h.jugadores.find(p=>p.esJugador);
    assert.equal(propio.id,'propio');
    assert.deepEqual(propio.equipo,h.equipo);
    assert.equal(h.jugadores[0].equipo[0].nombre,'Pikachu');
    assert.equal(h.jugadores[0].carpeta,'jugador');
    c.mostrarFinTorneoOnline(posiciones);
    assert.match(nodos.get('#rpEquipo').innerHTML,/Charmander/);
    assert.doesNotMatch(nodos.get('#rpEquipo').innerHTML,/Pikachu/);
    assert.equal(c.HistorialPartidas.listar().length,1,'el resumen no debe registrar otra partida');
    assert.equal(c.tablero[0].pokemon.nombre,'Pikachu','el cálculo no altera el tablero observado');
});

test('historial: cada cliente recibe su propia fila, no la del campeón ni la primera fila',()=>{
    const {c}=cliente('amigo',false);
    c._registrarHistorialOnline({posiciones:[posiciones[2],posiciones[0],posiciones[1]],total:3,ronda:22});
    const h=c.HistorialPartidas.listar()[0];
    assert.equal(h.puesto,1);
    assert.equal(h.victoria,true);
    assert.equal(h.jugadores[0].id,'amigo');
    assert.equal(h.equipo.map(u=>u.nombre).join(','),'Pikachu,Zeraora');
});
test('historial: un equipo final vacío sigue vacío, incluso con unidades del amigo en pantalla',()=>{
    const {c}=cliente('propio',true);
    const rows=posiciones.map(p=>p.id==='propio'?{...p,board:[]}:p);
    c._registrarHistorialOnline({posiciones:rows,total:3,ronda:22,victoria:false});
    const h=c.HistorialPartidas.listar()[0];
    assert.equal(h.equipo.length,0);
    assert.equal(h.sinergias.length,0);
    assert.equal(h.jugadores.find(p=>p.esJugador).equipo.length,0);
});
test('historial: sin equipo propio recuperable no se guarda el equipo espectado',()=>{
    const {c}=cliente('propio',true);
    c._registrarHistorialOnline({posiciones:posiciones.slice(0,2),puesto:3,total:3,ronda:22});
    const h=c.HistorialPartidas.listar()[0];
    assert.equal(h.equipo.length,0);
    assert.equal(h.nivel,0);
});
test('partida rápida: el resumen local sigue guardando el historial',()=>{
    const {c}=cliente('propio',false);
    c._modoOnline=false;
    c.torneoRivales=[];
    c.mostrarResumenPartida('derrota',4);
    const h=c.HistorialPartidas.listar()[0];
    assert.equal(h.modo,'1 jugador');
    assert.equal(h.puesto,4);
    assert.equal(h.equipo[0].nombre,'Pikachu');
});
