const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const src = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

function reloj() {
    let now = 0, seq = 0;
    const pending = new Map();
    function add(fn, ms, repeat) {
        const id = ++seq;
        pending.set(id, { fn, at: now + Math.max(0, ms), ms, repeat });
        return id;
    }
    function advance(ms) {
        const end = now + ms;
        while (true) {
            const next = [...pending.entries()].sort((a,b) => a[1].at-b[1].at)[0];
            if (!next || next[1].at > end) break;
            const [id, task] = next;
            now = task.at;
            if (task.repeat) task.at += task.ms;
            else pending.delete(id);
            task.fn();
        }
        now = end;
    }
    return { advance, setTimeout: (f,m)=>add(f,m,false), setInterval:(f,m)=>add(f,m,true),
        clearTimeout: id=>pending.delete(id), clearInterval:id=>pending.delete(id),
        performance:{now:()=>now}, pending };
}

function elemento() {
    const clases = new Set();
    const props = {};
    return {
        parentNode: {}, dataset: {}, props,
        style: { setProperty: (k,v) => { props[k]=v; }, removeProperty: k => { delete props[k]; } },
        classList: { contains: k => clases.has(k), add: k => clases.add(k), remove: k => clases.delete(k) },
        get className() { return [...clases].join(' '); },
        set className(v) { clases.clear(); v.split(' ').filter(Boolean).forEach(k => clases.add(k)); },
        querySelector: () => null, querySelectorAll: () => []
    };
}

function mundo({pve=false, reducido=false, dos=false, tutorial=false}={}) {
    const clock=reloj(), body=elemento(), banner=elemento(), overlay=elemento();
    const errores=[], fichas=[], fin=[];
    const c=vm.createContext({
        ...clock, fase: pve?1:3, vidaJugador:50, enemyHealth:42,
        enRondaPvE:pve, modoDosJugadores:dos, modoTutorial:tutorial,
        rivalActual:{nombre:'Rival',esMonstruo:pve},
        document:{body,getElementById: id=>({'phase-banner':banner,'combatOverlay':overlay}[id]||null),querySelectorAll:()=>[]},
        console:{log(){},warn(){},error:(...a)=>errores.push(a)},
        requestAnimationFrame: f=>f(), matchMedia:()=>({matches:reducido}),
        PanelEnfrentamiento:{montarResultado:(host,datos)=>fichas.push(datos),desmontar(){}}
    });
    c.window=c;
    for(const f of ['js/ui/titulosFase.js','js/systems/combate/hud.js']) vm.runInContext(src(f),c);
    return {c,clock,banner,overlay,body,errores,fichas,fin};
}
for(const modo of ['pvp','pve','2p','tutorial','sandbox']){
    for(const reducido of [false,true])for(const victoria of [true,false]){
        test(`resultado ${modo}, ${victoria?'victoria':'derrota'}, reducido=${reducido}`,()=>{
            const {c,clock,banner,overlay,body,errores,fichas,fin}=mundo({pve:modo==='pve',dos:modo==='2p',tutorial:modo==='tutorial',reducido});
            const sandbox=modo==='sandbox';
            c.mostrarResultadoCombate(victoria,3,7,1,n=>fin.push([n,clock.performance.now()]),sandbox,{duracionMs:8350});
            assert.equal(overlay.classList.contains('active'),true);
            assert.equal(fichas.length,modo==='pvp'?1:0);
            if(modo==='pvp'){
                assert.equal(fichas[0].salidaMs,5500);
                assert.equal(fichas[0][victoria?'rival':'jugador'].vidaNueva,victoria?35:43);
            }
            if(sandbox){
                assert.equal(banner.classList.contains('active'),false);
                clock.advance(4149);
                assert.deepEqual(fin,[]);
                clock.advance(1);
                assert.deepEqual(fin,[[true,4150]]);
            }else{
                const dur=reducido?3100:modo==='pvp'?5900:4300;
                assert.equal(banner.props['--phase-dur'],dur/1000+'s');
                assert.equal(banner.dataset.tipo,(victoria||modo==='2p')?'victory':'defeat');
                clock.advance(dur+29);
                assert.equal(banner.classList.contains('active'),true);
                assert.deepEqual(fin,[]);
                clock.advance(1);
                assert.equal(banner.classList.contains('active'),false);
                clock.advance(8700-dur-31);
                assert.deepEqual(fin,[]);
                clock.advance(1);
                assert.deepEqual(fin,[[true,8700]]);
            }
            assert.equal(overlay.classList.contains('active'),false);
            assert.equal(body.classList.contains('is-showing-result'),false);
            assert.deepEqual(errores,[]);
        });
    }
}
test('otros títulos mantienen su duración original y resultado corto no invade la siguiente fase',async()=>{
    for(const reducido of [false,true]){
        const {c,clock,banner,fin}=mundo({reducido});
        for(const tipo of ['preparation','combat','finalRound','finalVictory','gameOver']){
            const p=c.mostrarTituloFase(tipo,{});
            const dur=reducido?1600:2800;
            assert.equal(banner.props['--phase-dur'],dur/1000+'s');
            clock.advance(dur+30); await p;
            assert.equal(banner.classList.contains('active'),false);
        }
        c.mostrarResultadoCombate(true,3,7,1,n=>fin.push(n),false,{duracionMs:2000});
        assert.equal(banner.props['--phase-dur'],'2s');
        clock.advance(2350); assert.deepEqual(fin,[true]);
        assert.equal(banner.classList.contains('active'),false);
    }
});
test('la despedida conserva su duración y salir al menú cancela el resultado ampliado',()=>{
    const {c,clock,banner,overlay,fichas,fin}=mundo();
    c.mostrarResultadoCombate(true,3,42,1,n=>fin.push(n),false,{duracionMs:8350,despedida:true});
    assert.equal(fichas[0].salidaMs,6500);
    clock.advance(4700);
    assert.equal(banner.classList.contains('active'),true);
    c.cancelarResultadoCombate();
    c.TitulosFase.ocultar(); // el reinicio del juego también cancela el título
    clock.advance(10000);
    assert.deepEqual(fin,[false]);
    assert.equal(banner.classList.contains('active'),false);
    assert.equal(overlay.classList.contains('active'),false);
});

test('online: presenta el duelo antes de combatir con retrato humano y HP real', async()=>{
    const {c,clock,banner,overlay,errores,fichas}=mundo();
    c._modoOnline=true;
    c._rivalOnlineActual={hp:31,tipo:'humano'};
    c.rivalActual={nombre:'Amigo',avatar:'verde',tipo:'humano'};
    c.PanelEnfrentamiento.montarPrecombate=(host,datos)=>fichas.push(datos);
    const fin=c.mostrarPanelFaseCombate(undefined,2200);
    assert.equal(banner.dataset.tipo,'combat');
    assert.equal(fichas.length,1);
    assert.equal(fichas[0].rival.avatar,'assets/avatars/jugador/verde.webp');
    assert.equal(fichas[0].rival.vidaNueva,31);
    clock.advance(4000);
    await fin;
    assert.equal(overlay.classList.contains('active'),false);
    assert.deepEqual(errores,[]);
});

test('panel espectado usa las vidas autoritativas aunque el replay haya dejado HP distintos',()=>{
    for(const victoria of [true,false]){
        const {c,clock,fichas}=mundo();
        c._modoOnline=true; c._modoSpectador=true;
        c._onlineJugadorObservado={nombre:'Móvil',avatar:'rojo',hp:50};
        c._onlineRivalObservado={nombre:'Karen',hp:42};
        const vidasServidor={jugadorAntes:19,jugadorDespues:victoria?19:12,rivalAntes:26,rivalDespues:victoria?19:26};
        c.mostrarResultadoCombate(victoria,0,99,0,()=>{},false,{vidasServidor,duracionMs:5900});
        assert.equal(fichas.length,1);
        assert.equal(fichas[0].jugador.vidaAnterior,19);
        assert.equal(fichas[0].jugador.vidaNueva,vidasServidor.jugadorDespues);
        assert.equal(fichas[0].rival.vidaAnterior,26);
        assert.equal(fichas[0].rival.vidaNueva,vidasServidor.rivalDespues);
        assert.equal(fichas[0].ganador,victoria?'jugador':'rival');
        clock.advance(7000);
    }
});
