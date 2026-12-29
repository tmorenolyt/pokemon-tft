const test=require('node:test');
const assert=require('node:assert/strict');
const {mundo}=require('./helpers');
function entorno() {
    const ids={}, clases=()=>({add(){},remove(){}});
    function elemento(id) {
        const el={id,style:{},classList:clases(),children:[],dataset:{},hidden:false,disabled:false,
            setAttribute(){},add(o){this.children.push(o)},append(o){this.children.push(o);ids[o.id]=o;},
            replaceChildren(){this.children=[]},querySelector(){return this.small||(this.small={})}};
        Object.defineProperty(el,'innerHTML',{set(html){for(const m of html.matchAll(/id="([^"]+)"/g)) ids[m[1]]=elemento(m[1]);}});
        return el;
    }
    ids.dockLateral=elemento('dockLateral');ids.juegoContainer=elemento('juegoContainer');
    const unit=n=>({pokemon:{nombre:n},nivel:1,hp:100,muerto:false,energy:20});
    const a=unit('A'),b=unit('B');let session;
    const m=mundo(['js/creative/creativeMovLab.js'],{
        document:{getElementById:id=>ids[id],createElement:()=>elemento(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener(){},body:{classList:clases()}},
        Option:function(t,v){this.text=t;this.value=v},
        modoCreativo:true,tablero:[a],enemyBoard:[b],combatiendo:false,
        MOVIMIENTOS_POKEMON:{A:[{nombre:'Principal'},{nombre:'Secundario'}],B:[{nombre:'Otro'}]},
        ULTIS_POKEMON:{A:{id:'ulti',nombre:'Definitiva'}},
        combatir(op){session=op.laboratorio;return new Promise(()=>{});},
        obtenerPosicionUnidadActual:()=>({elemento:null}),
        ejecutarMovimiento:()=>true
    });
    return {m,ids,a,b,session:()=>session};
}
test('laboratorio creativo permite órdenes reales, reconoce movimiento no disponible y restaura la sesión',()=>{
    const {m,ids,a,b,session}=entorno();
    const l=m.CreativeMovLab;l.abrir();
    assert.equal(l.visible,true);assert.equal(ids.labMovAccion3.disabled,false);
    ids.labMovAccion1.onclick();
    const s=session();assert.ok(l.valida(s));
    const ac={...a},bc={...b};
    l.conectar(s,[ac],[bc],[0],[0]);
    const o=l.tomarOrden(s);assert.equal(o.tipo,1);assert.equal(o.a,ac);assert.equal(o.b,bc);
    m.ejecutarMovimiento=(u,target,indice)=>{assert.equal(u,ac);assert.equal(target,bc);assert.equal(indice,0);return true;};
    l.ejecutar(o,[ac],[bc]);assert.equal(ac.energy,0);
    bc.hp=0;bc.muerto=true;assert.equal(bc.hp,1);assert.equal(bc.muerto,false);
    a.hp=17;b.hp=20;ids.labMovReset.onclick();assert.equal(s.stop,true);
    l.finalizar(s);assert.equal(a.hp,100);assert.equal(b.hp,100);assert.equal(l.sesionActiva(),false);
    ids.labMovAtacante.onchange({target:{value:'enemy:0'}});
    assert.equal(ids.labMovAccion2.disabled,true);assert.equal(ids.labMovAccion3.disabled,true);
    l.ocultar();assert.equal(l.visible,false);
});
test('laboratorio no se abre en una partida normal u online',()=>{
    const {m,ids}=entorno();
    m.modoCreativo=false;m.CreativeMovLab.abrir();assert.equal(ids.labMovPanel,undefined);
    m.modoCreativo=true;m._modoOnline=true;m.CreativeMovLab.abrir();assert.equal(ids.labMovPanel,undefined);
});
test('temporizadores de una prueba no ejecutan efectos tras restablecer',async()=>{
    const {m,ids,session}=entorno();const l=m.CreativeMovLab;l.abrir();ids.labMovAccion0.onclick();
    let fired=false;l.timeout(()=>fired=true,10);l.finalizar(session());
    await new Promise(r=>setTimeout(r,25));assert.equal(fired,false);
});
