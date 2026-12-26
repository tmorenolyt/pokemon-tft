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

function mundoAudio() {
    const clock = reloj(), pistas = [];
    class AudioSim extends EventTarget {
        constructor(url) {
            super(); this.src = url; this.paused = true; this.currentTime = 0;
            this.volume = 1; this.loop = false; this.plays = 0; pistas.push(this);
        }
        play(){ this.paused=false; this.plays++; return Promise.resolve(); }
        pause(){ this.paused=true; }
    }
    const c = vm.createContext({...clock, Audio:AudioSim, Event, console,
        CONFIG:{UI_SOUND_URL:'assets/'}, audioContext:{}, uiAudioCache:{}, combatiendo:false,
        fondoPreparacionAudio:null, fondoPreparacionActivo:false, combateAudioActual:null,
        _victoriaAudioActual:null, _derrotaAudioActual:null, vidaJugador:50});
    c.window = c;
    vm.runInContext(src('js/main/audio.js'), c);
    return {c, clock, pistas};
}

test('música: una única pista al pasar de preparación a combate y resultado', async () => {
    const {c, clock, pistas} = mundoAudio();
    c.iniciarFondoPreparacion();
    await Promise.resolve();
    c.reproducirMusicaCombate();
    c.playVictoriaSound();
    assert.equal(pistas.filter(a=>!a.paused).length,1);
    assert.match(pistas.find(a=>!a.paused).src,/victoria/);
    c.playDerrotaSound();
    assert.equal(pistas.filter(a=>!a.paused).length,1);
    assert.match(pistas.find(a=>!a.paused).src,/derrota/);
    clock.advance(7500);
    clock.advance(600);
    assert.ok(c._derrotaAudioActual.volume < 0.075);
    const fin = c.esperarFinMusicaResultado();
    clock.advance(600);
    await fin;
    assert.equal(pistas.filter(a=>!a.paused).length,0);
    assert.equal(c._derrotaAudioActual,null);
});

test('música: preparación espera el fundido y solo se reanuda una vez', async () => {
    const {c, clock, pistas} = mundoAudio();
    c.playVictoriaSound();
    c.reanudarFondoPreparacion();
    c.reanudarFondoPreparacion();
    assert.equal(pistas.length,1);
    clock.advance(8700);
    await Promise.resolve();
    const prep=pistas.find(a=>/fondo-preparacion/.test(a.src));
    assert.ok(prep && !prep.paused);
    assert.equal(prep.plays,1);
    assert.equal(pistas.filter(a=>!a.paused).length,1);
});

test('música: salir de la partida cancela la reanudación y los temporizadores', async () => {
    const {c, clock, pistas} = mundoAudio();
    c.playVictoriaSound(); c.reanudarFondoPreparacion();
    const fin = c.esperarFinMusicaResultado();
    c.pararMusicasPartida();
    clock.advance(20000); await fin;
    assert.equal(pistas.filter(a=>!a.paused).length,0);
    assert.equal(pistas.length,1);
    assert.equal(clock.pending.size,0);
});

test('música: error de reproducción no bloquea la siguiente preparación', async () => {
    const {c, pistas} = mundoAudio();
    const a=c.playVictoriaSound();
    const fin=c.esperarFinMusicaResultado();
    c.reanudarFondoPreparacion();
    a.dispatchEvent(new Event('error'));
    await fin;
    assert.ok(pistas.some(a=>/fondo-preparacion/.test(a.src)&&!a.paused));
});

test('música: pista final empieza con cuatro participantes, incluido el jugador', () => {
    const {c, pistas} = mundoAudio();
    c.torneoRivales=Array.from({length:4},()=>({vida:20,eliminado:false}));
    c.iniciarFondoPreparacion();
    assert.match(pistas[0].src,/fondo-preparacion\.mp3$/);
    c.torneoRivales[0].eliminado=true;
    c.reanudarFondoPreparacion();
    assert.match(pistas.at(-1).src,/fondo-preparacion-final\.mp3$/);
    assert.equal(pistas.filter(a=>!a.paused).length,1);
});

function mundoRonda(nextPve=false) {
    const acciones=[], clock=reloj();
    const c=vm.createContext({...clock, console, fase:nextPve?6:3, vidaJugador:50,
        window:null, combatiendo:false, enemyBoard:[], enemyBanquillo:[],
        TIEMPOS_FIN_RONDA:{RESULTADO_MS:1800,BOCADILLO_MS:3000,CAMBIO_RIVAL_MS:600,
            RESET_TABLERO_MS:500,IA_MS:800,TORNEO_MS:300,TIENDA_DELAY_MS:500},
        document:{body:{classList:{contains:()=>false}},querySelector:()=>null,getElementById:()=>null},
        esRondaPvE:()=>nextPve,
        simularCombatesRivales:()=>acciones.push('simular'),
        comprobarFinTorneo:()=>false,
        asignarRivalAleatorioInmediato:()=>acciones.push('rival'),
        spawnearMonstruoPvE:()=>acciones.push('monstruo'),
        upgradeEnemyTeam:async()=>acciones.push('IA'),
        renderizar:()=>{},
        actualizarRankingTorneo:()=>{},
        liberarEstadoCombate:()=>{},
        iniciarPrepAuto:()=>acciones.push('reloj'),
        reanudarFondoPreparacion:()=>acciones.push('musica'),
        mostrarPanelFasePreparacion:async()=>acciones.push('titulo'),
        mostrarTiendaPostRonda:()=>acciones.push('tienda')
    });
    c.window=c;
    vm.runInContext(src('js/main/ronda.js'),c);
    // Esperas deterministas; se registran para detectar la espera redundante.
    c.esperar=async ms=>acciones.push('espera:'+ms);
    c.actualizarContadorRondaVisual=()=>acciones.push('numero');
    return {c, acciones};
}

test('ronda: la preparación no repite la espera del resultado ya cerrado', async () => {
    const {c,acciones}=mundoRonda();
    await c.ejecutarFinDeRonda(true,false,{presentacionTerminada:true});
    assert.ok(!acciones.includes('espera:3000'));
    assert.ok(acciones.indexOf('simular')<acciones.indexOf('rival'));
    assert.ok(acciones.indexOf('IA')<acciones.indexOf('musica'));
    assert.deepEqual(acciones.filter(x=>['numero','musica','titulo','tienda','reloj'].includes(x)),
        ['numero','musica','titulo','tienda','reloj']);
});

test('ronda: el monstruo aparece tras la simulación, antes del título', async () => {
    const {c,acciones}=mundoRonda(true);
    await c.ejecutarFinDeRonda(true,false,{presentacionTerminada:true});
    assert.ok(acciones.indexOf('simular')<acciones.indexOf('monstruo'));
    assert.ok(acciones.indexOf('monstruo')<acciones.indexOf('titulo'));
    assert.ok(!acciones.includes('rival'));
});

test('ronda: un final de partida no inicia música, tienda ni reloj nuevos', async () => {
    const {c,acciones}=mundoRonda();
    c.vidaJugador=0;
    c.gameOver=()=>acciones.push('gameOver');
    await c.ejecutarFinDeRonda(false,false,{presentacionTerminada:true});
    assert.deepEqual(acciones,['gameOver']);
});

test('combate: una solicitud durante la celebración no cancela sus efectos', async () => {
    const acciones=[];
    const c=vm.createContext({combatiendo:true,window:null,console});
    c.window=c;
    c.CelebracionCombate={cancelar:()=>acciones.push('cancelar')};
    vm.runInContext(src('js/systems/combate/combatir.js'),c);
    await c.combatir();
    assert.deepEqual(acciones,[]);
});

test('ronda: abandonar mientras espera la IA evita preparar una ronda antigua', async () => {
    const {c,acciones}=mundoRonda();
    c.upgradeEnemyTeam=async()=>{acciones.push('IA');c._generacionTransicionPartida=1;};
    await c.ejecutarFinDeRonda(true,false,{presentacionTerminada:true});
    assert.ok(!acciones.includes('musica'));
    assert.ok(!acciones.includes('tienda'));
    assert.ok(!acciones.includes('reloj'));
});
