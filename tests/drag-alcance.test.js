const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = f => fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const drag = read('js/ui/dragDrop.js');
const render = read('js/ui/render.js');
const config = read('js/config.js');
const fragment = (s,a,b) => s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
function entorno() {
    const cells = [];
    const ctx = {fills:0,setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){this.fills++;},stroke(){}};
    function nodo() {
        const n = {dataset:{},children:[],className:'',isConnected:false,
            setAttribute(){},
            getBoundingClientRect(){return this.rect || {left:0,top:0,right:1000,bottom:750,width:1000,height:750};},
            getContext(){return ctx;},
            appendChild(m){this.children.push(m);m.parent=this;m.isConnected=true;},
            remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);this.isConnected=false;}};
        n.classList = {
            contains:k=>n.className.split(' ').includes(k),
            toggle(k,on){const s=new Set(n.className.split(' ').filter(Boolean));if(on)s.add(k);else s.delete(k);n.className=[...s].join(' ');}
        };
        return n;
    }
    for(const tipo of ['tablero','enemigo']) for(let i=0;i<20;i++) {
        const c=nodo();c.dataset={tipo,indice:String(i)};cells.push(c);
    }
    const body=nodo(), arena=nodo();
    const orientar=(espejo=false,apilado=false)=>{for(const celda of cells){
        const i=+celda.dataset.indice, enemigo=celda.dataset.tipo==='enemigo';
        let col=i%4+(enemigo?4:0);
        if(espejo) col=7-col;
        if(apilado) col%=4;
        const left=100+col*100+(col>=4?6:0), top=20+Math.floor(i/4)*130+(apilado&&enemigo?700:0);
        celda.rect={left,top,right:left+94,bottom:top+120,width:94,height:120};
    }};
    orientar();
    const dragState={coloresAplicados:false};
    const tablero=Array(20).fill(null), enemyBoard=Array(20).fill(null);
    const c=vm.createContext({document:{body,createElement:nodo,querySelectorAll:()=>cells,querySelector:()=>arena},dragState,combatiendo:false,window:{modoCreativo:false},tablero,enemyBoard,maxUnidadesTablero:()=>4,obtenerUnidadDe:(tipo,i)=>(tipo==='tablero'?tablero:enemyBoard)[i]});
    vm.runInContext(fragment(config,'const COLUMNAS_ARENA =','function indiceDesdeCoords'),c);
    vm.runInContext(fragment(render,'function obtenerRangoAtaque','// 🎯 TOOLTIP DE OBJETOS'),c);
    vm.runInContext(fragment(drag,'    const marcasAlcance','    function posicionarBotonVenderDrag'),c);
    const get=(tipo,i)=>cells.find(x=>x.dataset.tipo===tipo&&Number(x.dataset.indice)===i);
    const marcar=(tipo,i,rango,hover=null)=>c.aplicarColoresDeSeleccion(tipo,i,{pokemon:{rangoAtaque:rango}},hover);
    const datos=()=>Array.from(vm.runInContext('zonaAlcanceActual.values()',c));
    const activos=()=>datos().map(d=>d.celda);
    const centro=()=>datos().find(d=>d.centro)?.celda;
    const canvas=()=>vm.runInContext('lienzoAlcance',c);
    const grupos=()=>c.agruparGeometriaAlcance(cells,vm.runInContext('zonaAlcanceActual',c));
    const colocables=()=>cells.filter(x=>x.children.some(m=>m.classList.contains('colocacion-suelo')));
    return {c,body,marcar,activos,colocables,get,dragState,cells,centro,canvas,arena,orientar,grupos,ctx};
}
test('rango 1 usa diagonales y cruza al tablero rival',()=>{
    const e=entorno();e.marcar('tablero',11,1);
    assert.equal(e.activos().length,9);
    assert.deepEqual(e.activos().filter(c=>c.dataset.tipo==='enemigo').map(c=>+c.dataset.indice),[4,8,12]);
    assert.equal(e.centro(),e.get('tablero',11));
});
test('rango 2 usa distancia Manhattan y se recorta en los límites',()=>{
    const e=entorno();e.marcar('tablero',11,2);assert.equal(e.activos().length,13);
    e.marcar('tablero',0,1);assert.equal(e.activos().length,4);
    e.marcar('tablero',11,99);assert.equal(e.activos().length,40);
});
test('banco, destino nuevo, creativo enemigo y limpieza de combate',()=>{
    const e=entorno();e.marcar('banquillo',0,1);assert.equal(e.activos().length,0);
    assert.equal(e.colocables().length,20);
    assert.ok(e.colocables().every(c=>c.dataset.tipo==='tablero'));
    e.marcar('banquillo',0,1,11);assert.equal(e.activos().length,9);
    assert.equal(e.colocables().length,0);
    assert.ok(e.cells.every(c=>c.children.length<=1));
    const comun=e.canvas(); assert.ok(comun);
    e.marcar('banquillo',0,1,10);assert.equal(e.canvas(),comun);
    assert.equal(e.centro(),e.get('tablero',10));
    e.c.window.modoCreativo=true;e.marcar('enemigoBanquillo',0,1,8);
    assert.ok(e.colocables().every(c=>c.dataset.tipo==='enemigo'));
    assert.deepEqual(e.activos().filter(c=>c.dataset.tipo==='tablero').map(c=>+c.dataset.indice),[7,11,15]);
    e.c.combatiendo=true;e.marcar('enemigo',8,3);assert.equal(e.activos().length,0);
    assert.equal(e.dragState.coloresAplicados,false);assert.equal(e.colocables().length,0);
});
test('el borde exterior respeta la orientación de jugador 2 y no queda tras limpiar',()=>{
    const e=entorno();e.marcar('tablero',0,1);
    assert.deepEqual(Array.from(e.grupos()[0].indices).sort((a,b)=>a-b),[0,1,8,9]);
    e.body.className='turno-j2';e.orientar(true);e.marcar('tablero',0,1);
    assert.deepEqual(Array.from(e.grupos()[0].indices).sort((a,b)=>a-b),[6,7,14,15]);
    assert.equal(e.arena.children.length,1);
    e.c.limpiarColoresDeSeleccion();assert.equal(e.activos().length,0);
});

test('tablero lleno: solo se pueden intercambiar unidades; creativo conserva todas las casillas',()=>{
    const e=entorno();for(const i of [1,5,7,10])e.c.tablero[i]={};
    e.marcar('banquillo',0,2);
    assert.deepEqual(e.colocables().map(c=>+c.dataset.indice),[1,5,7,10]);
    e.marcar('banquillo',0,2,11);assert.equal(e.activos().length,0);
    e.marcar('banquillo',0,2,7);assert.equal(e.activos().length,12);
    assert.equal(e.centro(),e.get('tablero',7));
    e.c.window.modoCreativo=true;e.marcar('banquillo',0,2);
    assert.equal(e.colocables().length,20);
    e.c.limpiarColoresDeSeleccion();assert.equal(e.cells.flatMap(c=>c.children).length,0);
});
test('salir del tablero vuelve a mostrar colocación; mover desde tablero no pinta toda la rejilla',()=>{
    const e=entorno();
    Object.assign(e.dragState,{tipoOrigen:'banquillo',indiceOrigen:0,unidad:{pokemon:{rangoAtaque:2}}});
    e.marcar('banquillo',0,2,11);
    e.c.mostrarSoloColocacion();assert.equal(e.activos().length,0);assert.equal(e.colocables().length,20);
    e.dragState.tipoOrigen='tablero';
    e.c.mostrarSoloColocacion();assert.equal(e.colocables().length,0);
});

test('solo un contorno exterior y area exacta para todos los centros y rangos',()=>{
    const e=entorno();
    for(const tipo of ['tablero','enemigo']) for(let i=0;i<20;i++) for(const rango of [1,2,3,4,8]){
        e.marcar(tipo,i,rango);
        const g=e.grupos()[0];
        const caminos=e.c.contornosAlcance(g.indices,g.ancho,g.alto);
        assert.equal(caminos.length,1);
        let area=0;
        for(const camino of caminos) for(let j=1;j<camino.length;j++){
            const [a,b]=camino[j-1].split(':').map(Number), [x,y]=camino[j].split(':').map(Number);
            area+=a*y-x*b;
        }
        assert.equal(Math.abs(area)/2,e.activos().length);
        assert.equal(e.arena.children.length,1);
        assert.equal(e.cells.flatMap(c=>c.children).length,0);
    }
    e.c.limpiarColoresDeSeleccion();
    assert.equal(e.canvas(),null);assert.equal(e.arena.children.length,0);
});
test('tableros apilados no pintan un puente entre ambos',()=>{
    const e=entorno();e.orientar(false,true);e.marcar('tablero',11,2);
    assert.equal(e.grupos().length,2);
    assert.equal(e.grupos().reduce((n,g)=>n+g.indices.size,0),e.activos().length);
});
