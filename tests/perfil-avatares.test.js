const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { ROOT, mundo } = require('./helpers');

function iniciar() {
    const store = new Map();
    const c = mundo(['js/ui/menu.js'], {
        setTimeout() {},
        localStorage: {getItem: k => store.get(k) || null, setItem: (k,v) => store.set(k,v), removeItem: k => store.delete(k)},
        document: {readyState:'loading', addEventListener(){}, querySelector(){return null;}, querySelectorAll(){return [];}, getElementById(){return null;}}
    });
    vm.runInContext(fs.readFileSync(path.join(ROOT,'js/ui/perfilPanel.js'),'utf8').replace('window.PerfilUsuario = {', `
        window.__avatarTest = {
            iniciar(id) { datos = Object.assign({}, DEFECTOS, {avatar:id}); draft = JSON.parse(JSON.stringify(datos)); snapshotGuardado = JSON.stringify(pickCampos(draft)); filtroAvatares = 'todos'; animacionAvatar = 'reposo'; },
            state: () => ({avatar:draft.avatar, sexo:draft.sexo, filtro:filtroAvatares}),
            listado: renderAvatares, preview: renderTrainerPreview,
            click(selector, valor) { onClick({target:{closest(s) {return s === selector ? {getAttribute:()=>valor} : null;}}}); },
            anim(val) {onChange({target:{id:'perfilTrainerAnimacion',value:val}});},
            guardar:guardarCambios
        };
        window.PerfilUsuario = {
    `), c);
    return {c, store, p:c.__avatarTest};
}
function bytes(url) {return fs.readFileSync(path.join(ROOT,url.split('?')[0]));}
function frames(url) {
    const b = bytes(url); assert.equal(b.toString('ascii',0,4),'RIFF'); assert.equal(b.toString('ascii',8,12),'WEBP');
    let n=0; for(let i=12;i+8<=b.length;){const len=b.readUInt32LE(i+4); if(b.toString('ascii',i,i+4)==='ANMF')n++; i+=8+len+(len%2);}
    return n;
}
test('44 entrenadores: los 8 previos y 36 nuevos con imágenes y animaciones reales', () => {
    const {c}=iniciar();
    const all=c.AVATARES_JUGADOR, nuevos=all.filter(a=>a.nuevo);
    assert.equal(all.length,44); assert.equal(nuevos.length,36);
    assert.equal(new Set(all.map(a=>a.id)).size,44);
    for(const a of all) {
        assert.ok(bytes('assets/avatars/jugador/'+a.archivo).length,a.id);
        assert.ok(bytes('assets/avatars/personajes/'+a.id+'full.webp').length,a.id);
        const idle=c.rutaSpriteEntrenador(a.id); assert.ok(bytes(idle).length,a.id);
        if(a.nuevo) {
            assert.equal(frames(idle),a.reposoAnimado===false?0:12,a.id);
            for(const anim of a.animaciones||[]) assert.equal(frames(c.rutaSpriteEntrenador(a.id,anim)),12,a.id);
        }
    }
    assert.equal(c.rutaSpriteEntrenador('no-existe'),'');
    assert.equal(c.rutaSpriteEntrenador('AVENTURERO','victoria'),c.rutaSpriteEntrenador('aventurero'));
});
test('solo dos seleccionables: el resto permanece en el catálogo', () => {
    const {c,store,p}=iniciar(); p.iniciar('aventurero');
    const cards=s=>Array.from(s.matchAll(/data-perfil-avatar="/g)).length;
    assert.equal(cards(p.listado()),2);assert.equal(c.AVATARES_JUGADOR.length,44);
    p.click('[data-perfil-filtro-avatar]','mujer');assert.equal(cards(p.listado()),1);
    p.click('[data-perfil-avatar]','cientifica');assert.equal(p.state().avatar,'aventurero');
    p.click('[data-perfil-avatar]','aventurera');assert.equal(p.state().sexo,'mujer');assert.match(p.preview(),/aventurera-frontal/);
    p.click('[data-perfil-cancelar-avatar]');assert.equal(p.state().avatar,'aventurero');
    p.click('[data-perfil-avatar]','aventurera');p.guardar();assert.equal(JSON.parse(store.get('pktft_perfil_v1')).avatar,'aventurera');
});
test('rotación con flechas y sin animaciones para los avatares base',()=>{
    const {c,p}=iniciar();p.iniciar('aventurero');
    assert.match(p.preview(),/aventurero-frontal/);
    for(const v of ['izquierda','posterior','derecha','frontal']){p.click('[data-perfil-girar-avatar]','1');assert.ok(p.preview().includes('aventurero-'+v+'.webp'));}
    p.click('[data-perfil-girar-avatar]','-1');assert.match(p.preview(),/aventurero-derecha/);
    assert.doesNotMatch(p.preview(),/perfilTrainerAnimacion|Sprite de partida|Victoria|Derrota/);
    p.iniciar('aventurera');p.click('[data-perfil-girar-avatar]','1');assert.match(p.preview(),/aventurera-izquierda/);
    for(const id of ['aventurero','aventurera'])for(const anim of ['victoria','derrota'])assert.equal(c.rutaSpriteEntrenador(id,anim),c.rutaSpriteEntrenador(id));
});
test('el entrenador nuevo se resuelve en tablero propio, rival humano y espectador', () => {
    const {c}=iniciar();
    vm.runInContext(fs.readFileSync(path.join(ROOT,'js/main/rivales.js'),'utf8'),c);
    function elemento() {
        const classes=new Set(),img={removeAttribute(){this.src='';}};
        return {img,dataset:{},querySelector:()=>img,classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),
            contains:k=>classes.has(k),toggle:(k,v)=>v?classes.add(k):classes.delete(k)}};
    }
    const player=elemento(),enemy=elemento();
    c.document.getElementById=id=>id==='entrenadorSpritePlayer'?player:id==='entrenadorSpriteEnemy'?enemy:null;
    c.avatarJugador='ninja'; c.actualizarSpriteJugador(); assert.equal(player.img.src,c.rutaSpriteEntrenador('ninja'));
    c._onlineJugadorObservado={avatar:'cientifica'}; c.actualizarSpriteJugador(); assert.equal(player.img.src,c.rutaSpriteEntrenador('cientifica'));
    c._modoOnline=true; c._onlineCombateVisible=true; c.rivalActual={tipo:'humano',avatar:'cocinera'};
    c.actualizarSpriteRival(); assert.equal(enemy.img.src,c.rutaSpriteEntrenador('cocinera'));
    enemy.img.onload(); assert.ok(enemy.classList.contains('visible'));
});
