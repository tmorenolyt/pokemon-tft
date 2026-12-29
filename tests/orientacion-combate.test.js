const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const recorte=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
function entorno(){
    const grids={playerBoard:{children:Array(20).fill(null)},enemigoBoard:{children:Array(20).fill(null)}};
    const c=vm.createContext({window:null,document:{getElementById:id=>grids[id]},COLUMNAS_ARENA:4,FILAS_ARENA:5,COLUMNAS_GLOBALES:8,
        _spritesEnCombate:true,jugadores:[],rivales:[],getSpriteScale:()=>1.35,getSpriteOffsetX:()=>7,
        getSpriteUrlEstatico:()=> 'static',getSpriteUrlAnimado:()=> 'animated',_claveSpriteUnidad:u=>String(u.uid),
        movAsegurarPosicionGlobal(){}, performance:{now:()=>0}});
    c.window=c;
    vm.runInContext(read('js/systems/combate/navegacion.js'),c);
    vm.runInContext(recorte(read('js/systems/movimientos.js'),'function movSetPosicionGlobal','function movObtenerPosicionGlobal'),c);
    const render=read('js/ui/render.js');
    vm.runInContext(recorte(render,'const SPRITES_MIRAN_DERECHA','function obtenerRangoAtaque'),c);
    vm.runInContext(recorte(render,'function renderSpriteHtml','// 🔑 Reutilización'),c);
    let id=0;
    function unidad(equipo,col,fila=2,spriteId=359){
        const u={uid:++id,equipo,hp:100, _filaGlobal:fila,_colGlobal:col,pokemon:{nombre:'Prueba',spriteId}};
        (equipo==='player'?c.jugadores:c.rivales).push(u);return u;
    }
    function estilo(u,flip=1){
        const props={'--sprite-flip':String(flip),'--sprite-escala':'1.35','--sprite-offset-x':'7'};
        const sp={style:{transform:'',translate:'21px 0px',rotate:'8deg',getPropertyValue:k=>props[k],setProperty(k,v){props[k]=v;}}};
        const cell={dataset:{spriteUid:String(u.uid)},querySelector:()=>sp};
        grids[u._colGlobal<4?'playerBoard':'enemigoBoard'].children[u._filaGlobal*4+u._colGlobal%4]=cell;
        return {props,sp};
    }
    const flip=(u,combate=true)=>Number(c.renderSpriteHtml(u,'',u.equipo,combate).match(/--sprite-flip: (-?1)/)[1]);
    return {c,unidad,estilo,flip,grids};
}
test('Absol gira después de cruzar al rival y el rival responde al nuevo lado',()=>{
    for(const equipo of ['player','enemy']){
        const e=entorno(),d=equipo==='player'?1:-1;
        const a=e.unidad(equipo,equipo==='player'?2:5),b=e.unidad(equipo==='player'?'enemy':'player',a._colGlobal+d);
        e.c.orientarUnidadCombate(a,b);e.c.orientarUnidadCombate(b,a);
        assert.equal(e.flip(a),-d);assert.equal(e.flip(b),d);
        e.c.movSetPosicionGlobal(a,2,b._colGlobal+d,b);
        assert.equal(e.flip(a),d);assert.equal(e.flip(b),-d);
        assert.equal(a.equipo,equipo);
    }
});
test('ataque a izquierda/derecha: solo cambia flip, no escala, GIF ni traslaciones',()=>{
    const e=entorno(),a=e.unidad('player',4),b=e.unidad('enemy',2),d=e.unidad('enemy',6);
    const {props,sp}=e.estilo(a,-1);
    e.c.orientarUnidadCombate(a,b);assert.equal(props['--sprite-flip'],'1');
    assert.equal(props['--sprite-escala'],'1.35');assert.equal(props['--sprite-offset-x'],'7');
    assert.equal(sp.style.translate,'21px 0px');assert.equal(sp.style.rotate,'8deg');assert.equal(sp.style.transform,'');
    e.c.orientarUnidadCombate(a,d);assert.equal(props['--sprite-flip'],'-1');
    assert.match(e.c.renderSpriteHtml(a,'','player',true),/src="animated"/);
});
test('en vertical mantiene dirección; si muere el blanco elige otro, no gira por aliados',()=>{
    const e=entorno(),a=e.unidad('player',4),b=e.unidad('enemy',3),d=e.unidad('enemy',6),ally=e.unidad('player',7);
    e.c.orientarUnidadCombate(a,b);assert.equal(e.flip(a),1);
    b._colGlobal=4;b._filaGlobal=1;assert.equal(e.flip(a),1);
    e.c.orientarUnidadCombate(a,ally);assert.equal(e.flip(a),1);
    b.muerto=true;assert.equal(e.flip(a),-1);
    assert.equal(e.c.direccionVisualCombate(a),1);
    d.muerto=true;assert.equal(e.flip(a),-1);
});
test('espejado J2, sprites de orientación nativa distinta, shiny, preparación y banco',()=>{
    const e=entorno(),a=e.unidad('player',4,2,282),b=e.unidad('enemy',2,2,150);
    a.esShiny=true;e.c.orientarUnidadCombate(a,b);
    assert.equal(e.flip(a),-1);assert.equal(e.flip(a,false),1);
    e.c.modoDosJugadores=true;e.c.turnoJugador=2;
    assert.equal(e.flip(a),1);assert.equal(e.flip(a,false),-1);
    e.c.SPRITES_ESTATICOS=true;assert.match(e.c.renderSpriteHtml(a,'','player',true),/src="static"/);
    e.c._spritesEnCombate=false;assert.equal(e.flip(a),-1);
    e.c.reiniciarOrientacionesCombate();e.c._spritesEnCombate=true;
    e.c.rivales=[];assert.equal(e.flip(a),-1);
});
test('no cambia el sprite de otra unidad que esté aún en la casilla de salto',()=>{
    const e=entorno(),a=e.unidad('player',1),b=e.unidad('enemy',3),otro=e.unidad('enemy',4);
    const {props}=e.estilo(otro,-1);
    e.c.movSetPosicionGlobal(a,2,4,b);
    assert.equal(props['--sprite-flip'],'-1');assert.equal(e.flip(a),1);
});
test('la regla se usa en los ataques básicos, movimientos y render de combate',()=>{
    assert.match(read('js/systems/combate/combatir.js'),/orientarUnidadCombate\(at\.unidad, target\)/);
    assert.match(read('js/systems/movimientos.js'),/orientarUnidadCombate\(atacante, objetivo\)/);
    assert.match(read('js/ui/render.js'),/renderSpriteHtml\(unidad, '', unidad\.equipo === 'player' \? 'player' : 'enemy', true\)/);
    assert.match(read('js/systems/movimientos-registro-2.js'),/movSetPosicionGlobal\(atacante, destino\.fila, destino\.col, objetivoPrincipal\)/);
    assert.match(read('js/systems/movimientos-registro-3.js'),/movSetPosicionGlobal\(atacante, destino\.fila, destino\.col, tgt\)/);
});
