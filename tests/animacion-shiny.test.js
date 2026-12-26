const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const src = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

function reloj() {
    let now = 0, id = 0;
    const pending = new Map();
    function add(fn, ms, repeat) { pending.set(++id, { fn, at: now+ms, ms, repeat }); return id; }
    return {
        pending, now: () => now,
        setTimeout:(f,m)=>add(f,m,false), setInterval:(f,m)=>add(f,m,true),
        clearTimeout:i=>pending.delete(i), clearInterval:i=>pending.delete(i),
        advance(ms) {
            const end = now+ms;
            while (true) {
                const next = [...pending.entries()].sort((a,b)=>a[1].at-b[1].at)[0];
                if (!next || next[1].at > end) break;
                const [i, task] = next; now=task.at;
                if(task.repeat) task.at+=task.ms; else pending.delete(i);
                task.fn();
            }
            now=end;
        }
    };
}

function el(tag, rect={left:300,top:100,width:200,height:240}) {
    let clases=new Set();
    const out={
        tagName:tag, children:[], style:{setProperty(k,v){this[k]=v;}}, dataset:{},
        attrs:{}, parentNode:null, rect, textContent:'',
        get className(){return [...clases].join(' ');},
        set className(v){clases=new Set(v.split(' ').filter(Boolean));},
        classList:{add(...c){c.forEach(k=>clases.add(k));}, remove(...c){c.forEach(k=>clases.delete(k));},contains(k){return clases.has(k);}},
        appendChild(x){this.children.push(x);x.parentNode=this;return x;},
        remove(){if(this.parentNode)this.parentNode.children=this.parentNode.children.filter(c=>c!==this);this.parentNode=null;},
        setAttribute(k,v){this.attrs[k]=v;},
        getBoundingClientRect(){return this.rect;},
        querySelector(sel){return buscar(this,x=>x.classList.contains(sel.slice(1)));},
        get offsetWidth(){return this.rect.width;}
    };
    return out;
}
function buscar(root, p) {
    for(const child of root.children) {
        if(p(child))return child;
        const x=buscar(child,p); if(x)return x;
    }
    return null;
}
function todos(root, p) {
    return root.children.flatMap(x=>[...(p(x)?[x]:[]), ...todos(x,p)]);
}

function mundo({reducido=false, mute=false}={}) {
    const clock=reloj(), body=el('body'), head=el('head');
    const overlay=body.appendChild(el('div'));overlay.id='tiendaOverlay';overlay.classList.add('visible');
    const grid=overlay.appendChild(el('div'));grid.id='tiendaGridTienda';
    const p={id:123,nombre:'Auralis',spriteId:123,shiny:true}, acciones=[];
    const c=vm.createContext({
        ...clock, window:null, fase:3, vidaJugador:50, combatiendo:false,
        tiendaAbierta:true, modoTiendaObjetos:false, tienda:[null,p,null,null],
        innerWidth:900, innerHeight:506, console, _volumenEfectosActual:mute?0:.5,
        matchMedia:()=>({matches:reducido}),
        fondoPreparacionAudio:{currentTime:42}, _generacionMusicaPreparacion:0,
        document:{
            body, head, createElement:tag=>el(tag),
            getElementById:id=>buscar(body,x=>x.id===id)||buscar(head,x=>x.id===id),
            querySelector:sel=>{
                const m=sel.match(/data-index="(\d+)"/);
                return m?grid.children.find(x=>x.dataset.index===m[1]&&x.classList.contains('shiny-card'))||null:null;
            }
        },
        getSpriteUrl:()=>'/sprite/shiny.gif',getSpriteUrlEstatico:()=>'/sprite/shiny.webp',
        playSonidoShinyAparece:v=>acciones.push(['sonido',clock.now(),v]),
        detenerSonidoShinyAparece:()=>acciones.push(['detener',clock.now()]),
        playPokemonCry:id=>acciones.push(['grito',clock.now(),id])
    });
    c.window=c;
    c.pausarFondoPreparacion=()=>{acciones.push(['pausa',clock.now()]);c.fondoPreparacionAudio.currentTime=0;c._generacionMusicaPreparacion++;};
    c.reanudarFondoPreparacion=()=>acciones.push(['reanudar',clock.now(),c.fondoPreparacionAudio.currentTime]);
    function crearCarta(p,idx) {
        const card=grid.appendChild(el('div',{left:500,top:390,width:112,height:90}));
        card.className='shop-card shiny-card';card.dataset={index:String(idx),pokemon:p.nombre};
        const img=card.appendChild(el('img'));img.className='shop-sprite';img.src='/shop/shiny.webp';
        const badge=card.appendChild(el('span'));badge.className='shop-shiny-marker';
        return card;
    }
    let card=crearCarta(p,1);
    vm.runInContext(src('js/ui/animacionShiny.js'),c);
    return {c,clock,body,grid,p,card,crearCarta,acciones,
        getOverlay:()=>c.document.getElementById('shinyOverlay')};
}

test('shiny: una sola sesión, estrellas desde el centro, vuelo a la carta actual y resolución a 2.8 s',async()=>{
    const m=mundo(), {c,clock,p,acciones}=m;
    const promise=c.animarShinyTienda(p,1);
    assert.equal(c.animarShinyTienda(p,1),promise);
    assert.equal(c.fondoPreparacionAudio.currentTime,42);
    assert.ok(m.getOverlay());
    clock.advance(350);
    assert.deepEqual(acciones,[['pausa',0],['sonido',350,.65]]);
    clock.advance(650);
    const stars=todos(m.getOverlay(),x=>x.classList.contains('shiny-burst-star'));
    assert.equal(stars.length,26);
    assert.equal(stars.filter(x=>x.classList.contains('shiny-burst-large')).length,9);
    const field=buscar(m.getOverlay(),x=>x.classList.contains('shiny-star-field'));
    assert.equal(field.style.left,'400px');
    assert.equal(field.style.top,'220px');
    assert.ok(buscar(m.getOverlay(),x=>x.classList.contains('shiny-cinema-revealed')));
    // Rerender sin cambiar la oferta: debe usar la carta nueva y no el nodo viejo.
    m.card.remove();const nueva=m.crearCarta(p,1);nueva.rect.left=600;
    assert.equal(c.validarAnimacionShinyTienda(),true);
    clock.advance(1180);
    const carta=buscar(m.getOverlay(),x=>x.classList.contains('shiny-cinema-card'));
    assert.match(carta.style.transform,/256px/);
    assert.ok(carta.classList.contains('shiny-cinema-flight'));
    clock.advance(480);
    assert.ok(nueva.querySelector('.shop-shiny-marker').classList.contains('shop-shiny-arrived'));
    clock.advance(140);
    assert.equal(await promise,true);
    assert.equal(m.getOverlay(),null);
    assert.equal(clock.pending.size,0);
    assert.deepEqual(acciones,[['pausa',0],['sonido',350,.65],['grito',1450,123],['reanudar',2800,42]]);
});
test('shiny: cerrar la tienda antes del sonido cancela la animación y libera la música',async()=>{
    const m=mundo();const promise=m.c.animarShinyTienda(m.p,1);
    m.clock.advance(200);m.c.tiendaAbierta=false;m.c.cancelarAnimacionShinyTienda();
    m.clock.advance(5000);
    assert.equal(await promise,false);
    assert.equal(m.getOverlay(),null);
    assert.deepEqual(m.acciones,[['pausa',0],['detener',200],['reanudar',200,42]]);
    assert.equal(m.clock.pending.size,0);
});
test('shiny: una compra o renovación que elimina la oferta no apunta al nuevo slot',async()=>{
    const m=mundo();const p=m.c.animarShinyTienda(m.p,1);
    m.clock.advance(900);
    m.c.tienda[1]={...m.p}; // misma especie, otra oferta
    m.clock.advance(80);
    assert.equal(await p,false);
    assert.equal(m.getOverlay(),null);
    assert.ok(!m.card.querySelector('.shop-shiny-marker').classList.contains('shop-shiny-arrived'));
    assert.ok(!m.acciones.some(a=>a[0]==='grito'));
});
test('shiny: nueva oferta cancela la anterior, no duplica el overlay ni reanuda en mitad del reveal',async()=>{
    const m=mundo();const p1=m.c.animarShinyTienda(m.p,1);
    m.clock.advance(400);const otro={...m.p,nombre:'Brumio'};
    m.c.tienda[1]=otro;m.card.remove();m.crearCarta(otro,1);
    const p2=m.c.animarShinyTienda(otro,1);
    assert.equal(await p1,false);
    assert.equal(todos(m.body,x=>x.id==='shinyOverlay').length,1);
    assert.ok(!m.acciones.some(a=>a[0]==='reanudar'));
    m.clock.advance(2800);
    assert.equal(await p2,true);
    assert.equal(m.acciones.filter(a=>a[0]==='reanudar').length,1);
});
test('shiny: comenzar combate o volver al menú no reanuda la pista antigua',async()=>{
    for(const modo of ['combate','menu','tokenAudio']){
        const m=mundo();const p=m.c.animarShinyTienda(m.p,1);m.clock.advance(400);
        if(modo==='combate')m.c.combatiendo=true;
        if(modo==='menu')m.c._generacionTransicionPartida=1;
        if(modo==='tokenAudio')m.c._generacionMusicaPreparacion++;
        m.clock.advance(5000);
        await p;
        assert.equal(m.getOverlay(),null);
        assert.equal(m.clock.pending.size,0);
        assert.ok(!m.acciones.some(a=>a[0]==='reanudar'));
    }
});
test('shiny: movimiento reducido y efectos silenciados respetan los ajustes',async()=>{
    const m=mundo({reducido:true,mute:true});
    const p=m.c.animarShinyTienda(m.p,1);
    m.clock.advance(1100);
    assert.equal(todos(m.getOverlay(),x=>x.classList.contains('shiny-burst-star')).length,0);
    m.clock.advance(1050);
    assert.equal(await p,true);
    assert.ok(!m.acciones.some(a=>a[0]==='sonido'));
    assert.equal(m.clock.pending.size,0);
});
test('shiny: no activa una aparición durante el combate ni para una carta normal',async()=>{
    const m=mundo();
    assert.equal(await m.c.animarShinyTienda({...m.p,shiny:false},1),false);
    m.c.combatiendo=true;
    assert.equal(await m.c.animarShinyTienda(m.p,1),false);
    assert.deepEqual(m.acciones,[]);
    assert.equal(m.getOverlay(),null);
});
test('sonido shiny: audio en caché también se detiene, y rechazos tardíos no disparan el respaldo',async()=>{
    const audios=[],rechazos=[];
    class AudioSim {
        constructor(){audios.push(this);this.paused=true;this.currentTime=0;}
        play(){this.paused=false;return new Promise((resolve,reject)=>rechazos.push(reject));}
        pause(){this.paused=true;}
    }
    const c=vm.createContext({window:null,Audio:AudioSim,CONFIG:{UI_SOUND_URL:'assets/'},console});
    c.window=c;vm.runInContext(src('js/ui/sonidosShiny.js'),c);
    let fallback=0;c._sintetizarShiny=()=>fallback++;
    c.playSonidoShinyAparece(.65);
    const a=audios[0];a.oncanplaythrough();
    c.playSonidoShinyAparece(.65);
    assert.equal(audios.length,1);assert.equal(a.paused,false);
    c.detenerSonidoShinyAparece();
    assert.equal(a.paused,true);assert.equal(a.currentTime,0);
    rechazos.forEach(r=>r(new Error('cancelado')));
    await Promise.resolve();
    assert.equal(fallback,0);
});
test('tienda: anuncios por oferta, no por render ni por ronda; combate y objetos no los consumen',()=>{
    const a={nombre:'Auralis',shiny:true},b={nombre:'Brumio',shiny:true},normal={nombre:'Nimbea'};
    const c=vm.createContext({window:null,console,tienda:[a,b,normal],combatiendo:true});
    c.window=c;
    vm.runInContext(src('js/systems/tiendaOverlay.js'),c);
    assert.equal(c._obtenerShinyNuevoTienda(false),null);
    c.combatiendo=false;
    assert.equal(c._obtenerShinyNuevoTienda(true),null);
    assert.equal(c._obtenerShinyNuevoTienda(false),a);
    assert.equal(c._obtenerShinyNuevoTienda(false),null);
    c.tienda=[a,null,normal];  // compra o siguiente ronda con candado
    assert.equal(c._obtenerShinyNuevoTienda(false),null);
    const nueva={...a};
    c.tienda=[nueva,b,normal]; // nueva copia de la misma especie
    assert.equal(c._obtenerShinyNuevoTienda(false),nueva);
    assert.equal(c._obtenerShinyNuevoTienda(false),null);
});
test('shiny: anticipar el panel de combate tiene prioridad sobre la aparición',async()=>{
    const m=mundo();const p=m.c.animarShinyTienda(m.p,1);
    m.clock.advance(1100);m.body.classList.add('anticipo-combate');m.clock.advance(80);
    assert.equal(await p,false);
    assert.equal(m.getOverlay(),null);
    assert.ok(!m.acciones.some(a=>a[0]==='grito'));
    assert.equal(m.clock.pending.size,0);
});
