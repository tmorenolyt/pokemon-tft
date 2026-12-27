const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {mundo,ROOT} = require('./helpers');
const source = p => fs.readFileSync(ROOT + '/' + p, 'utf8');

test('online: inspeccionar rivales cambia su terreno aunque el último combate fuera PvE; salir mantiene estadio final', () => {
    const c = mundo(['js/config.js','js/main/audio.js','js/main/rivales.js']);
    const props = {};
    let espia = true;
    c.document.body.style.setProperty = (k,v) => props[k]=v;
    c.document.body.classList.contains = k => k === 'modo-espia' && espia;
    c._modoOnline = true;
    c._modoSpectador = true;
    c.enRondaPvE = true;
    c.monstruoActual = { terreno: 'terreno-pantano.webp' };
    c._torneoOnline = { participantes: Array.from({length:8},(_,i)=>({hp:i<4?12:0,eliminado:i>=4})) };
    c.aplicarTerrenoActual({ estrategia:{tipos:['Fuego']} });
    assert.match(props['--terreno-actual'],/terreno-fuego\.webp/);
    c.aplicarTerrenoActual({ estrategia:{tipos:['Psíquico']} });
    assert.match(props['--terreno-actual'],/terreno-psiquico\.webp/);
    c.aplicarTerrenoActual({ tipo:'humano',mapa:'agua' });
    assert.match(props['--terreno-actual'],/terreno-agua\.webp/);
    c.aplicarTerrenoActual({ tipo:'humano',mapa:'pradera' });
    assert.match(props['--terreno-actual'],/terreno\.webp/);
    espia=false;
    c.aplicarTerrenoActual(null);
    assert.match(props['--terreno-actual'],/terreno-final\.webp/);
});

test('online: el ranking pasa identidad estable, retrato humano, vida, daño y resultado al HUD compartido', () => {
    let calls=0, filas;
    const c=mundo(['js/online/amistoso.js'],{URLSearchParams,location:{search:'?pid=yo'},
        HudPartida:{actualizarRanking(p,d,o){calls++;filas=Array.from(d);assert.equal(o.vidaMax,50)}}});
    const panel={style:{}};
    c.document.getElementById=id=>id==='rankingTorneo'?panel:null;
    const t={ronda:4,maxHp:50,rivales:{yo:'amigo'},participantes:[
        {id:'yo',tipo:'humano',nombre:'MismoNombre',hp:50,nivel:3},
        {id:'amigo',tipo:'humano',nombre:'MismoNombre',avatar:'verde',hp:43,nivel:2,estadoRonda:'loss',danoRonda:7}
    ]};
    c.pintarRankingTorneoOnline(t);
    assert.equal(filas[0].id,'online:yo');assert.equal(filas[1].id,'online:amigo');
    assert.equal(filas[1].tipo,'humano');assert.equal(filas[1].avatar,'verde');
    assert.equal(filas[1].vida,43);assert.equal(filas[1].estadoRonda,'loss');assert.equal(filas[1].danoRonda,7);
    c.pintarRankingTorneoOnline(t);assert.equal(calls,1);
    c._ticksOnlineOcultos=true;c.pintarRankingTorneoOnline(t);
    assert.equal(filas[1].estadoRonda,null);assert.equal(filas[1].danoRonda,0);
    assert.equal(filas[1].vida,43);
});

test('tienda: cerrar manualmente no repinta ni vuelve a calcular equipos', () => {
    const classes = new Set(['visible']);
    const overlay={style:{display:'flex'},classList:{contains:k=>classes.has(k),remove:k=>classes.delete(k),add:k=>classes.add(k)}};
    const c=mundo([],{tiendaAbierta:true,modoTiendaObjetos:false,_tiendaCierreTimer:null,
        renderizar(){assert.fail('Cerrar tienda no puede reconstruir el tablero');},
        setTimeout:()=>1,matchMedia:()=>({matches:true})});
    c.document.getElementById=id=>id==='tiendaOverlay'?overlay:null;
    const s=source('js/systems/tiendaOverlay.js');
    vm.runInContext(s.slice(s.indexOf('function cerrarTienda(opciones)'),s.indexOf('// Punto de entrada único')),c);
    c.cerrarTienda();
    assert.equal(c.tiendaAbierta,false);assert.equal(overlay.style.display,'none');
});

test('oro: en móvil aparecen monedas compactas y el contador vuelve al saldo real', () => {
    const elementos=[];
    function el(){
        return {style:{},classList:{add(){},remove(){}},isConnected:true,appendChild(x){elementos.push(x);},
            setAttribute(){},remove(){},getBoundingClientRect:()=>({left:600,top:300,width:20,height:20}),
            animate(){return {finished:new Promise(()=>{}),cancel(){}}}};
    }
    const btn=el(), oroEl=el(), gem=el();
    btn.querySelector=()=>gem;
    const c=mundo([],{innerWidth:844,innerHeight:350,oro:30,
        getComputedStyle:()=>({display:'flex'}),setTimeout:()=>1,clearTimeout(){}});
    c.document.getElementById=id=>id==='btnAbrirTiendaAccion'?btn:id==='tiendaOroBtn'?oroEl:null;
    c.document.createElement=()=>el();
    const s=source('js/ui/animaciones.js');
    vm.runInContext(s.slice(s.indexOf('const goldFX ='),s.indexOf('window.animarMonedaTienda = animarMonedaTienda;')+'window.animarMonedaTienda = animarMonedaTienda;'.length),c);
    c.animarMonedaTienda(6,24);
    const coins=elementos.filter(x=>x.className?.includes('moneda-cae-tienda'));
    assert.equal(coins.length,6);assert.ok(coins.every(x=>x.style.width==='17px'));
    assert.equal(oroEl.textContent,'24');
    c.cancelarAnimacionOro(30);assert.equal(oroEl.textContent,'30');
});
