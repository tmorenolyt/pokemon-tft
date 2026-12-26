const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {mundo,ROOT} = require('./helpers');
const source = p => fs.readFileSync(ROOT + '/' + p, 'utf8');

test('online: estadio y música final desde cuatro vivos, también con espectador eliminado', () => {
    const c = mundo(['js/config.js','js/main/audio.js','js/main/rivales.js']);
    const props = {};
    c.document.body.style.setProperty = (k,v) => props[k]=v;
    c._modoOnline=true; c.modoDosJugadores=true; c.vidaJugador=0;
    c.enRondaPvE=true; c.monstruoActual={nombre:'Último jefe'};
    c._torneoOnline={participantes:Array.from({length:8},(_,i)=>({hp:i<5?10:0,eliminado:i>=5}))};
    assert.equal(c.esFaseFinalTorneo(),false);
    c._torneoOnline.participantes[4].hp=0;
    c._torneoOnline.participantes[4].eliminado=true;
    c._modoSpectador=true;
    assert.equal(c.esFaseFinalTorneo(),true);
    c.aplicarTerrenoActual({esMonstruo:true,terreno:'terreno-salvaje.webp'});
    assert.match(props['--terreno-actual'],/terreno-final\.webp/);
    assert.match(c._urlFondoPreparacion(),/fondo-preparacion-final\.mp3$/);
});

test('espectador: snapshot real del amigo, baúl y banco, no sobrescribir perfil y restaurar el equipo propio', () => {
    const c=mundo(['js/config.js','js/systems/combate/hud.js','js/main/rivales.js'],{
        URLSearchParams, location:{search:'?pid=muerto'}, nombreJugador:'Local', avatarJugador:'rojo',
        tablero:[{pokemon:{nombre:'Propio'}}], banquillo:[null,null], baulObjetos:['Objeto local'],
        enemyBoard:[{pokemon:{nombre:'Rival anterior'}}], enemyBanquillo:[null], enemyBaulObjetos:['Obj rival anterior'],
        vidaJugador:0, oro:2, nivelJugador:3, experiencia:1, racha:-2, victorias:2,
        enemyHealth:50, enemyLevel:3, enemyGold:1, enemyWinStreak:2, enemyLossStreak:0,
        getPokemonPorNombre:n=>({nombre:n,id:1,coste:1}),
        Unidad:class{constructor(p,n){this.pokemon={...p};this.nivel=n;}},
        _modoOnline:true,_modoSpectador:true,
        _torneoOnline:{participantes:[{id:'muerto',tipo:'humano',eliminado:true},{id:'vivo',tipo:'humano',nombre:'Amigo',hp:17}]}
    });
    const online=source('js/online/amistoso.js').replace('window.amistoso = {','window._testVista={datosObservado,cargarLadoObservado,restaurarVistaEspectador,elegirObservado};\n    window.amistoso = {');
    vm.runInContext(online,c);
    const msg={players:['vivo'], jugadores:{vivo:{nombre:'Amigo',avatar:'verde',hp:17,nivel:6,xp:4,oro:12,racha:3,board:[{nombre:'Unidad amiga',pos:0}],bench:[{nombre:'Reserva amiga',pos:1}],baul:['Objeto amigo']}}};
    assert.equal(c._testVista.elegirObservado(msg),'vivo');
    c._testVista.cargarLadoObservado(c._testVista.datosObservado('vivo',msg));
    assert.equal(c._hudNombreJugador(),'Amigo');
    assert.match(c._hudAvatarJugadorUrl(),/jugador\/verde\.webp/);
    assert.equal(c.tablero[0].pokemon.nombre,'Unidad amiga');
    assert.equal(c.banquillo[1].pokemon.nombre,'Reserva amiga');
    assert.equal(c.baulObjetos[0],'Objeto amigo');
    assert.equal(c.vidaJugador,17);
    assert.equal(c.nombreJugador,'Local');
    c._onlineRivalObservado={hp:9}; c._rivalOnlineActual={hp:50};
    assert.equal(c._hudVidaRivalVisual(),9);
    c.amistoso.cargarEnemigo([],[],[]);
    c._testVista.restaurarVistaEspectador();
    assert.equal(c._hudNombreJugador(),'Local');
    assert.equal(c.tablero[0].pokemon.nombre,'Propio');
    assert.equal(c.baulObjetos[0],'Objeto local');
    assert.equal(c.enemyBoard[0].pokemon.nombre,'Rival anterior');
    assert.equal(c.vidaJugador,0);
});

test('servidor: no repetir duelo humano en cuatro vivos cuando hay alternativas; final de dos admite revancha', () => {
    const server=source('servidor-online.js');
    const c=vm.createContext({console:{log(){}}});
    vm.runInContext(server.slice(server.indexOf('function _esRondaPvETorneo'),server.indexOf('function _danoBaseTorneo'))+
        server.slice(server.indexOf('function emparejarTorneoOnline'),server.indexOf('function simularTorneoOnline')),c);
    assert.equal(c._esRondaPvETorneo(18),true);
    assert.equal(c._esRondaPvETorneo(24),false);
    for(let i=0;i<30;i++){
        const torneo={ronda:19,participantes:['h1','h2','ia1','ia2'].map(id=>({id,tipo:id.startsWith('h')?'humano':'ia',eliminado:false})),
            _ultimoRival:{h1:'h2',h2:'h1',ia1:'ia2',ia2:'ia1'},_historialRivales:{h1:['h2'],h2:['h1'],ia1:['ia2'],ia2:['ia1']}};
        c.emparejarTorneoOnline({torneo});
        assert.notEqual(torneo.rivales.h1,'h2');
        const anterior=torneo.rivales.h1;
        torneo.ronda++;
        c.emparejarTorneoOnline({torneo});
        assert.notEqual(torneo.rivales.h1,anterior);
        torneo.participantes[2].eliminado=torneo.participantes[3].eliminado=true;
        torneo.ronda++;
        c.emparejarTorneoOnline({torneo});
        assert.equal(torneo.rivales.h1,'h2');
    }
});
