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

test('espectador: terreno del humano observado en preparación y casa, del rival fuera y del jefe en PvE', () => {
    const c=mundo(['js/config.js','js/main/rivales.js']);
    const props={}; c.document.body.style.setProperty=(k,v)=>props[k]=v;
    c._modoOnline=true; c._modoSpectador=true; c._onlineJugadorObservado={mapa:'agua'};
    c.Logros={mapaActual:()=>({archivo:'terreno-fuego.webp'})};
    const rv={mapa:'planta'};
    c.ronda=2; c._onlineCombateVisible=false;
    c.aplicarTerrenoActual(rv); assert.match(props['--terreno-actual'],/terreno-agua\.webp/);
    c._onlineCombateVisible=true;
    c.aplicarTerrenoActual(rv); assert.match(props['--terreno-actual'],/terreno-planta\.webp/);
    c.ronda=3;
    c.aplicarTerrenoActual(rv); assert.match(props['--terreno-actual'],/terreno-agua\.webp/);
    c.ronda=6;c.enRondaPvE=true;c.monstruoActual={terreno:'terreno-araquanid.webp'};
    c.aplicarTerrenoActual(rv); assert.match(props['--terreno-actual'],/terreno-araquanid\.webp/);
});

test('servidor: con participantes impares y alguna CPU, todos los humanos tienen pareja real', () => {
    const server=source('servidor-online.js');
    const c=vm.createContext({console:{log(){}}});
    vm.runInContext(server.slice(server.indexOf('function _esRondaPvETorneo'),server.indexOf('function _danoBaseTorneo'))+
        server.slice(server.indexOf('function emparejarTorneoOnline'),server.indexOf('function simularTorneoOnline')),c);
    for(const n of [3,5,7]) for(let h=1;h<=Math.min(4,n-1);h++){
        const torneo={ronda:2,participantes:Array.from({length:n},(_,i)=>({id:'j'+i,tipo:i<h?'humano':'ia',eliminado:false}))};
        for(let r=2;r<25;r++){
            if(c._esRondaPvETorneo(r))continue;
            torneo.ronda=r;c.emparejarTorneoOnline({torneo});
            assert.equal(torneo.parejas.length,(n-1)/2);
            assert.equal(new Set(torneo.parejas.flat()).size,n-1);
            assert.equal(torneo.sueltos.length,1);
            assert.equal(torneo.participantes.find(p=>p.id===torneo.sueltos[0]).tipo,'ia');
            for(const p of torneo.participantes.filter(p=>p.tipo==='humano'))assert.ok(torneo.rivales[p.id]);
        }
    }
});

test('servidor: victoria humana real ante CPU descuenta HP y publica el resultado exacto del espectador', () => {
    const server=source('servidor-online.js');
    const c=vm.createContext({console:{log(){},warn(){},error(){}}});
    vm.runInContext(server.slice(server.indexOf('function _esRondaPvETorneo'),server.indexOf('function actualizarParticipanteHumano'))+
        server.slice(server.indexOf('function emparejarTorneoOnline'),server.indexOf('// Instantánea de la última formación')),c);
    const humano={id:'movil',nombre:'Móvil',tipo:'humano',hp:30,nivel:3,victorias:1,derrotas:0,racha:1,oro:5};
    const cpu={id:'ia',nombre:'Karen',tipo:'ia',hp:12,nivel:3,victorias:0,derrotas:0,racha:0,oro:5};
    const muerto={id:'pc',tipo:'humano',hp:0,eliminado:true};
    const room={torneo:{ronda:3,participantes:[humano,cpu,muerto],parejas:[['movil','ia']],sueltos:[],resultados:[]},
        players:{movil:{hp:30}},_won:{movil:true},_vivas:{movil:3},_hpInicioRonda:{movil:30},
        _asignaciones:{movil:{rivalId:'ia',hp:12}},_motorCPU:{avanzar(){}}};
    c.simularTorneoOnline(room,3);
    assert.equal(cpu.hp,8);
    assert.equal(cpu.danoRonda,4);
    const res=room._resultadosVisuales.movil;
    assert.equal(res.victoria,true);
    assert.equal(res.rivalAntes,12);
    assert.equal(res.rivalDespues,8);
    assert.equal(res.jugadorAntes,30);
    assert.equal(res.jugadorDespues,30);
    assert.equal(room._resultadosVisuales.pc,undefined);
});

test('espectador: panel exacto espera su cierre y evita duplicados, sin modificar perfil local', async () => {
    const c=mundo([], {URLSearchParams,location:{search:''},_modoOnline:true,_modoSpectador:true,
        vidaJugador:0,_onlineJugadorObservado:{id:'movil',hp:24},_onlineRivalObservado:{hp:12}});
    let llamadas=0,cerrar,recibido;
    c.mostrarResultadoCombate=(victoria,oro,dano,racha,callback,sandbox,opts)=>{
        llamadas++; recibido={victoria,dano,opts}; cerrar=callback;
    };
    const online=source('js/online/amistoso.js').replace('window.amistoso = {',
        "window._testRes={mostrarResultadoEspectador, ronda:r=>{rondaEnCombate=r;}};\n    window.amistoso = {");
    vm.runInContext(online,c);
    c._testRes.ronda(3);
    const res={ronda:3,id:'movil',victoria:true,pve:false,jugadorAntes:24,jugadorDespues:24,rivalAntes:12,rivalDespues:8};
    let termino=false;
    const tarea=c._testRes.mostrarResultadoEspectador({resultadosCombate:{movil:res}}).then(()=>{termino=true;});
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(llamadas,1); assert.equal(termino,false);
    assert.equal(recibido.dano,4); assert.equal(recibido.opts.vidasServidor,res);
    cerrar(); await tarea;
    assert.equal(c._onlineRivalObservado.hp,8);
    assert.equal(c._onlineJugadorObservado.hp,24);
    await c._testRes.mostrarResultadoEspectador({resultadosCombate:{movil:res}});
    assert.equal(llamadas,1);
});

test('espectador: las compras y XP no pueden ejecutarse ni llamando al código directamente', async () => {
    const c=mundo(['js/config.js','js/systems/tiendaOverlay.js','js/main/ronda.js','js/systems/objetos.js'],
        {_modoOnline:true,_modoSpectador:true,oro:20,fase:4,experiencia:0});
    await c.abrirTienda();
    await c.comprarDesdeTiendaIndependiente({},0);
    c.comprarObjetoDesdeTienda('objeto',null);
    c.comprarObjeto('objeto');
    c.adelantarNivel();
    c.refrescarTiendaIndependiente();
    assert.equal(c.oro,20); assert.equal(c.experiencia,0);
    const crear=()=>({dataset:{},style:{},classList:{toggle(){}},setAttribute(){}});
    const tienda=crear(),xp=crear();
    c.document.getElementById=id=>id==='btnAbrirTiendaAccion'?tienda:id==='btnAdelantarNivel'?xp:null;
    c._actualizarVisibilidadBotonTienda();
    assert.equal(tienda.disabled,true);
    assert.equal(xp.disabled,true);
});

test('iniciar y liberar combate conserva los datos y bloquea combatir al espectador',()=>{
    const botones={btnCombatirFijo:{},btnPostCombate:{style:{}}};
    const c=mundo(['js/systems/combate/estado.js'],{_modoOnline:true,_modoSpectador:true,
        combatiendo:false,enemyCombatiendo:false,metronomoGlobalStacks:0,debugLogCombate(){}});
    c.document.getElementById=id=>botones[id]||null;
    c.bloquearEstadoCombate();
    assert.equal(c.combatiendo,true);
    assert.equal(botones.btnPostCombate.disabled,false);
    c.liberarEstadoCombate();
    assert.equal(c.combatiendo,false);
    assert.equal(botones.btnCombatirFijo.disabled,true);
    assert.equal(botones.btnPostCombate.disabled,false);
    c._modoSpectador=false;
    c.liberarEstadoCombate();
    assert.equal(botones.btnCombatirFijo.disabled,false);
});
