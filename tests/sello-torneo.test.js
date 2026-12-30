const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const src = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

function reloj() {
    let now = 0, id = 0;
    const pending = new Map();
    function advance(ms) {
        const target = now + ms;
        while (true) {
            const next = [...pending.entries()].sort((a,b) => a[1].at-b[1].at)[0];
            if (!next || next[1].at > target) break;
            now = next[1].at; pending.delete(next[0]); next[1].fn();
        }
        now = target;
    }
    return {
        pending, advance,
        setTimeout(fn,ms){pending.set(++id,{fn,at:now+ms});return id;},
        clearTimeout(n){pending.delete(n);}
    };
}
class Nodo {
    constructor(tag='div') {
        this.tagName = tag;
        this.dataset = {}; this.props = {}; this.attrs = {}; this.children = [];
        this.clases = new Set(); this.nodos = new Map(); this.events = {};
        this.style = {setProperty:(k,v)=>{this.props[k]=v;}, removeProperty:k=>{delete this.props[k];}};
        this.classList = {contains:k=>this.clases.has(k),add:k=>this.clases.add(k),remove:k=>this.clases.delete(k)};
        this.parentNode = null; this.hidden = false; this.focused = false;
        this.offsetWidth = 350; this.offsetHeight = 220;
    }
    set className(value){this.clases=new Set(value.split(' '));}
    get className(){return [...this.clases].join(' ');}
    set textContent(value){this.text=String(value);this.children=[];}
    get textContent(){return this.text||'';}
    appendChild(n){this.children.push(n);n.parentNode=this;return n;}
    removeChild(n){this.children=this.children.filter(x=>x!==n);n.parentNode=null;return n;}
    insertBefore(n,b){this.children.splice(this.children.indexOf(b),0,n);n.parentNode=this;return n;}
    querySelector(s){if(!this.nodos.has(s))this.nodos.set(s,new Nodo());return this.nodos.get(s);}
    setAttribute(k,v){this.attrs[k]=String(v);}
    removeAttribute(k){delete this.attrs[k];}
    addEventListener(k,f){this.events[k]=f;}
    click(){if(this.events.click)this.events.click();}
    focus(){this.focused=true;}
}
function mundo(reducido=false) {
    const clock=reloj(), body=new Nodo('body'), banner=new Nodo(), arena=new Nodo();
    banner.className='phase-banner';body.appendChild(banner);
    const c=vm.createContext({
        setTimeout:clock.setTimeout, clearTimeout:clock.clearTimeout,
        document:{body,getElementById:id=>id==='phase-banner'?banner:null,
            createElement:tag=>new Nodo(tag),querySelector:s=>s==='.arena-row'?arena:null},
        console, matchMedia:()=>({matches:reducido}), vidaJugador:50, ronda:1,
        CONFIG:{UI_SOUND_URL:'assets/sounds/ui/'},
        Logros:{mapaActual:()=>({archivo:'terreno-hada.webp'})},
        torneoRivales: Array.from({length:7},(_,i)=>({nombre:'R'+i,vida:20,eliminado:false})),
        equipoRivalOcultoEnPreparacion:()=>true
    });
    c.window=c;
    for(const f of ['js/main/audio.js','js/main/rivales.js','js/ui/titulosFase.js','js/ui/resumenPartida.js','js/main/postcombate.js'])
        vm.runInContext(src(f),c);
    return {c,clock,body,banner,arena,velo:()=>body.children.find(n=>n.className==='tournament-seal-veil'),
        sello:()=>banner.children.find(n=>n.className==='tournament-seal')};
}
function dejarVivos(c,n) {
    c.torneoRivales.forEach((r,i)=>{r.vida=i<n?20:0;r.eliminado=i>=n;r._ordenEliminacion=i>=n?i-n+1:0;});
}

test('fase final: cinco participantes conservan arena y pista normal, cuatro activan ambas',()=>{
    const {c,body}=mundo();
    dejarVivos(c,4); // cuatro rivales + jugador
    assert.equal(c.esFaseFinalTorneo(),false);
    c.aplicarTerrenoActual(null);
    assert.match(body.props['--terreno-actual'],/terreno-hada\.webp/);
    assert.match(c._urlFondoPreparacion(),/fondo-preparacion\.mp3$/);
    dejarVivos(c,3);
    assert.equal(c.esFaseFinalTorneo(),true);
    c.aplicarTerrenoActual(null);
    assert.match(body.props['--terreno-actual'],/terreno-final\.webp/);
    assert.match(c._urlFondoPreparacion(),/fondo-preparacion-final\.mp3$/);
    c.modoTutorial=true;
    assert.equal(c.esFaseFinalTorneo(),false);
    c.modoTutorial=false;c.modoCreativo=true;
    assert.equal(c.esFaseFinalTorneo(),false);
    c.modoCreativo=false;c.vidaJugador=0;
    assert.equal(c.esFaseFinalTorneo(),false);
});
test('el resultado final selecciona el terreno por el puesto, no por el número de vivos',()=>{
    const {c,body}=mundo();
    dejarVivos(c,1);c.vidaJugador=0;
    for(let p=1;p<=8;p++) {
        c.aplicarTerrenoActual(null,{puestoFinal:p});
        assert.match(body.props['--terreno-actual'],p<=4?/terreno-final\.webp/:/terreno-hada\.webp/);
    }
    c.Logros.mapaActual=()=>null;c.aplicarTerrenoActual(null,{puestoFinal:5});
    assert.match(body.props['--terreno-actual'],/\/terreno\.webp/);
});
test('los ocho puestos muestran el número correcto, partículas solo en podio y esperan Continuar',async()=>{
    const {c,clock,banner,sello,velo,body}=mundo();
    for(let p=1;p<=8;p++){
        let resultado=null;
        const prom=c.mostrarTituloFase('tournamentSeal',{puesto:p,nombre:'<TmorenoL>'});
        prom.then(r=>resultado=r);
        assert.equal(banner.dataset.tipo,'tournamentSeal');
        assert.equal(sello().querySelector('.seal-digit').textContent,String(p));
        assert.equal(sello().querySelector('.seal-name').textContent,'<TmorenoL>');
        assert.equal(banner.attrs.role,'dialog');
        assert.equal(velo().hidden,false);
        assert.match(body.props['--terreno-actual'],p<=4?/terreno-final/:/terreno-hada/);
        const particles=sello().querySelector('.seal-sparks').children;
        assert.equal(particles.filter(n=>n.className==='seal-spark').length,p===1?24:p===2?11:p===3?7:0);
        assert.equal(particles.filter(n=>n.className==='seal-shard').length,p<=3?6:0);
        clock.advance(30000);
        await Promise.resolve();
        assert.equal(resultado,null,'el sello no debe desaparecer automáticamente');
        sello().querySelector('.seal-continue').click();
        const r=await prom;
        assert.equal(r.fin,true);
        assert.equal(velo().hidden,true);
        assert.equal(sello().hidden,true);
        assert.equal(banner.attrs.role,'status');
        assert.equal(banner.classList.contains('active'),false);
    }
});
test('sello encolado tras un resultado, sin pisar el cartel anterior',async()=>{
    const {c,clock,banner,sello,velo}=mundo();
    const previo=c.mostrarTituloFase('victory',{duracion:1200});
    const fin=c.mostrarTituloFase('tournamentSeal',{puesto:1,encolar:true});
    assert.equal(banner.dataset.tipo,'victory');assert.equal(sello(),undefined);
    clock.advance(1230);await previo;
    assert.equal(banner.dataset.tipo,'tournamentSeal');
    assert.equal(velo().hidden,false);
    sello().querySelector('.seal-continue').click();
    await fin;
    assert.equal(velo().hidden,true);
    const normal=c.mostrarTituloFase('preparation',{duracion:500});
    assert.equal(banner.dataset.tipo,'preparation');
    assert.equal(sello().hidden,true);
    clock.advance(530);assert.equal((await normal).fin,true);
});
test('movimiento reducido: no crea partículas; cerrar partida cancela el sello',async()=>{
    const {c,sello,velo}=mundo(true);
    const fin=c.mostrarTituloFase('tournamentSeal',{puesto:1});
    assert.equal(sello().querySelector('.seal-sparks').children.length,0);
    c.TitulosFase.ocultar();
    assert.equal((await fin).cancelado,true);
    assert.equal(velo().hidden,true);
});
test('fin de partida sustenta el sello y resumen en el mismo puesto y evita duplicados',async()=>{
    const {c,sello}=mundo();
    c.vidaJugador=0;dejarVivos(c,3);
    c._ordenEliminacionJugador=4;
    c.torneoRivales[6]._ordenEliminacion=5; // un rival cayó después
    assert.equal(c.obtenerPuestoFinalPartida('derrota'),5);
    // 3 rivales vivos + uno que cayó después + tú = quinta posición.
    const llamados=[];
    c._mostrarTituloFinPartida('gameOver',p=>llamados.push(p));
    c._mostrarTituloFinPartida('gameOver',p=>llamados.push(p));
    assert.equal(sello().dataset.puesto,'5');
    c.torneoRivales[0].eliminado=true;c.torneoRivales[0]._ordenEliminacion=1; // simula repintado tardío
    sello().querySelector('.seal-continue').click();
    await Promise.resolve();await Promise.resolve();
    assert.deepEqual(llamados,[5]);
});
test('reiniciar la partida cancela la continuación pendiente',async()=>{
    const {c}=mundo();
    let llamadas=0;c._mostrarTituloFinPartida('finalVictory',()=>llamadas++);
    c._generacionTransicionPartida=1;
    c.TitulosFase.ocultar();
    await Promise.resolve();await Promise.resolve();
    assert.equal(llamadas,0);
});

// Tablero visual de 8 columnas y 5 filas, sin alterar los datos reales.
function equipoDePrueba(reducido=false) {
    const m=mundo(reducido);
    const {c,body}=m;
    const jugador=new Nodo(),rival=new Nodo();
    let escala=1;
    const celdas=lado=>Array.from({length:20},(_,i)=>({
        getBoundingClientRect(){
            const col=(i%4)+lado*4,fila=Math.floor(i/4);
            const left=(400+col*128)*escala,top=(175+fila*158)*escala;
            return {left,top,right:left+120*escala,bottom:top+150*escala,width:120*escala,height:150*escala};
        }
    }));
    jugador.querySelectorAll=()=>celdas(0);
    rival.querySelectorAll=()=>celdas(1);
    jugador.getBoundingClientRect=()=>({left:400*escala,right:912*escala,top:175*escala,bottom:957*escala,width:512*escala,height:782*escala});
    rival.getBoundingClientRect=()=>({left:912*escala,right:1424*escala,top:175*escala,bottom:957*escala,width:512*escala,height:782*escala});
    const get=c.document.getElementById;
    c.document.getElementById=id=>id==='playerBoard'?jugador:id==='enemigoBoard'?rival:get(id);
    c.tablero=Array.from({length:20},(_,i)=>i<6?{pokemon:{nombre:'Unidad '+i,spriteId:i+1},hp:i===1?0:100,muerto:i===1}:null);
    c.banquillo=[{pokemon:{nombre:'Reserva'}}];
    c.renderSpriteHtml=(u)=>'<img src="local-'+u.pokemon.spriteId+'">';
    const capa=()=>body.children.find(n=>n.className==='tournament-team-lineup');
    return {...m,capa,redimensionar:()=>{escala=.8;c.TitulosFase.reposicionar();}};
}
test('equipo final completo en seis casillas centrales de la última fila, celebra los puestos 1–4',async()=>{
    const {c,body,capa,sello,redimensionar}=equipoDePrueba();
    const antes=JSON.stringify(c.tablero);
    for(let puesto=1;puesto<=8;puesto++){
        const fin=c.mostrarTituloFase('tournamentSeal',{puesto});
        const equipo=capa();
        assert.equal(equipo.children.length,6);
        assert.equal(equipo.children[1].children[1].textContent,'Unidad 1'); // derrotado incluido
        assert.equal(equipo.dataset.celebra,puesto<=4?'1':'0');
        assert.equal(body.classList.contains('equipo-fin-torneo-visible'),true);
        if(puesto===1){
            assert.equal(equipo.children[0].style.left,'588px');
            assert.equal(equipo.children[0].style.top,'807px');
            assert.equal(equipo.children[5].style.left,'1228px');
            redimensionar();
            assert.ok(Math.abs(parseFloat(equipo.children[0].style.left)-470.4)<.001);
        }
        assert.equal(JSON.stringify(c.tablero),antes);
        sello().querySelector('.seal-continue').click();
        await fin;
        assert.equal(capa(),undefined);
        assert.equal(body.classList.contains('equipo-fin-torneo-visible'),false);
    }
});
test('equipo sin saltos con movimiento reducido y limpieza al cancelar',async()=>{
    const {c,body,capa}=equipoDePrueba(true);
    const fin=c.mostrarTituloFase('tournamentSeal',{puesto:1});
    assert.equal(capa().dataset.celebra,'0');
    c.TitulosFase.ocultar();
    assert.equal((await fin).cancelado,true);
    assert.equal(capa(),undefined);
    assert.equal(body.classList.contains('equipo-fin-torneo-visible'),false);
});
