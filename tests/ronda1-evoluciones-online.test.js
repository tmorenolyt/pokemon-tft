const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {mundo,ROOT} = require('./helpers');
const source = p => fs.readFileSync(ROOT + '/' + p, 'utf8');

test('colocación online: usa la unidad existente y el alcance, no modifica tablero ya preparado', () => {
    const s = source('js/online/amistoso.js');
    const c = mundo(['js/config.js'], {pid:'yo',tablero:Array(20).fill(null),banquillo:Array(8).fill(null),renderizar(){},actualizarInfoJugador(){}});
    vm.runInContext(s.slice(s.indexOf('    function colocarInicialOnline(msg)'),s.indexOf('    // ---------- Sync ----------')),c);
    const unidad = {pokemon:{nombre:'Pikachu',rangoAtaque:4,rol:'frontline'},objetos:['objeto'],esShiny:true};
    c.banquillo[5]=unidad;
    assert.equal(c.colocarInicialOnline({round:1,jugadores:{yo:{colocacionInicial:{desde:5,hasta:8,nombre:'Pikachu'}}}}),true);
    assert.equal(c.tablero[8],unidad);
    assert.equal(c.banquillo[5],null);
    const otra = {pokemon:{nombre:'Charmander',rangoAtaque:1}};
    c.banquillo[0]=otra;
    assert.equal(c.colocarInicialOnline({round:1}),false);
    assert.equal(c.banquillo[0],otra);
    c.tablero.fill(null);
    assert.equal(c.colocarInicialOnline({round:2}),false);
    assert.equal(c.colocarInicialOnline({round:1}),true);
    assert.equal(c.tablero[11],otra);
});

test('ranking: recibe evolución humana y CPU aun sin cambios en firma; una sola chapa por evento', () => {
    const make = () => ({children:[],classList:{contains:()=>false,add(){}},style:{},appendChild(o){this.children.push(o);o.parentNode=this;},remove(){}});
    const filas = ['yo','cpu'].map(id=>{
        const slot = make();
        return {...make(),dataset:{onlinePid:id},querySelector:()=>slot,slot};
    });
    let renderCount=0;
    const c=mundo(['js/online/amistoso.js'],{URLSearchParams,location:{search:'?pid=yo'},setTimeout:()=>1,
        getSpriteUrlWebp:id=>'sprite-'+id,HudPartida:{actualizarRanking(){renderCount++;}}});
    const panel={style:{},querySelectorAll:()=>filas};
    c.document.getElementById=id=>id==='rankingTorneo'?panel:null;
    c.document.querySelectorAll=()=>filas;
    c.document.createElement=make;
    const torneo={ronda:4,participantes:[{id:'yo',tipo:'humano',nombre:'Yo',hp:50,nivel:3},{id:'cpu',tipo:'ia',nombre:'CPU',hp:45,nivel:3,equipoRonda:4}]};
    c.pintarRankingTorneoOnline(torneo);
    torneo.participantes[0].evoluciones=[{id:'a',ronda:4,nombre:'Zoroark',nivel:2,spriteId:571}];
    torneo.participantes[1].evoluciones=[{id:'b',nombre:'Charmeleon',nivel:2,spriteId:5}];
    c.pintarRankingTorneoOnline(torneo);
    assert.equal(renderCount,1);
    assert.equal(filas[0].slot.children.length,1);
    assert.equal(filas[0].slot.children[0].title,'Zoroark');
    assert.equal(filas[1].slot.children[0].title,'Charmeleon');
    c.pintarRankingTorneoOnline(torneo);
    assert.equal(filas[0].slot.children.length,1);
    assert.equal(filas[1].slot.children.length,1);
});

test('terrenos: misma URL versionada con el bundle en PC y móvil', () => {
    const c=mundo(['js/main/rivales.js']);
    c.document.querySelector=()=>({src:'https://local/js/bundle.js?v=abcdef1234'});
    assert.equal(c.urlTerrenoActual('terreno-agua.webp'),"url('../assets/backgrounds/terreno-agua.webp?v=abcdef1234')");
    c.innerWidth=844;c.innerHeight=350;
    assert.equal(c.urlTerrenoActual('terreno-agua.webp'),"url('../assets/backgrounds/terreno-agua.webp?v=abcdef1234')");
    assert.match(c.urlTerrenoActual('../malicioso.webp'),/\/terreno\.webp\?/);
    assert.match(source('css/mobile.css'), /background-image: var\(--terreno-actual\) !important;\s*background-attachment: scroll/);
});
