const test = require('node:test');
const assert = require('node:assert/strict');
const {mundo}=require('./helpers');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function badge(protocol='https:', server='1234567890', css='1234567890', localArena='', arenaServer='') {
    const classes=new Set(), handlers={}; let calls=0;
    const el={dataset:{},classList:{toggle:(k,v)=>v?classes.add(k):classes.delete(k)},addEventListener:(k,fn)=>handlers[k]=fn};
    const c=mundo(['js/ui/menu.js'],{
        document:{getElementById:()=>el,querySelector:s=>({content:s.startsWith('meta')?localArena:undefined,getAttribute:()=>s.startsWith('script')?'js/bundle.js?v=1234567890':'css/bundle.css?v='+css}),addEventListener(){}},
        location:{protocol},fetch:async()=>{calls++;if(server===null)throw Error('offline');return {ok:true,json:async()=>({version:'0.2.0',commit:'abcdefg',build:server,terrenos:arenaServer})};}
    });
    c.initVersionBadge();
    c.initVersionBadge();
    return {el,classes,handlers,calls:()=>calls};
}
test('versión visible: hash local y coincidencia con servidor',async()=>{
    const b=badge();await tick();
    assert.match(b.el.textContent,/abcdefg/);assert.match(b.el.textContent,/1234567890 · ✓ Actualizado/);
    assert.ok(b.classes.has('nueva'));assert.equal(b.calls(),1);
});
test('versión visible: servidor diferente o CSS antiguo',async()=>{
    for(const b of [badge('https:','1111111111'),badge('https:','1234567890','1111111111')]){
        await tick();assert.match(b.el.textContent,/1234567890 · Recarga necesaria/);assert.ok(b.classes.has('desactualizada'));assert.ok(!b.classes.has('nueva'));
    }
});
test('versión local y sin conexión conservan el hash',async()=>{
    const local=badge('file:');assert.match(local.el.textContent,/local\nCompilación: 1234567890/);assert.equal(local.calls(),0);
    const offline=badge('https:',null);await tick();assert.match(offline.el.textContent,/1234567890 · Sin conexión/);assert.ok(!offline.classes.has('nueva'));
});
test('audio de entrada: usa clip, volumen de efectos, silencio y cancelación',()=>{
    const audios=[];
    class Audio {constructor(url){this.url=url;audios.push(this);} play(){this.plays=(this.plays||0)+1;return Promise.resolve();}pause(){this.paused=true;}}
    const c=mundo(['js/main/audio.js'],{Audio,CONFIG:{UI_SOUND_URL:'assets/sounds/ui/'},uiAudioCache:{},_volumenEfectosActual:0});
    c.playSonidoTeletransporteSala();assert.equal(audios.length,0);
    c._volumenEfectosActual=.12;c.playSonidoTeletransporteSala();assert.equal(audios.length,1);assert.equal(audios[0].url,'assets/sounds/ui/teleport-room.mp3');assert.equal(audios[0].volume,.12);
    c.playSonidoTeletransporteSala();assert.equal(audios.length,1);assert.equal(audios[0].plays,2);
    c.detenerSonidoTeletransporteSala();assert.equal(audios[0].paused,true);assert.equal(audios[0].currentTime,0);
});

test('versión visible: detecta terrenos antiguos aunque JS y CSS coincidan',async()=>{
    const b=badge('https:','1234567890','1234567890','1111111111111111','2222222222222222');
    await tick();assert.match(b.el.textContent,/Recarga necesaria/);
    assert.match(b.el.title,/Terrenos del navegador: 1111111111111111/);
    assert.match(b.el.title,/Terrenos desplegados: 2222222222222222/);
    const ok=badge('https:','1234567890','1234567890','2222222222222222','2222222222222222');
    await tick();assert.match(ok.el.textContent,/Actualizado/);
});
