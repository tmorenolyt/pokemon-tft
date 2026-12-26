const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {mundo,ROOT} = require('./helpers');
const {crearMotorCPU} = require('../motor-cpu-online');
test('online: la preparación y la espera de listo ocultan al rival; PvE y espía visibles',()=>{
    const c=mundo(['js/config.js']);
    c._modoOnline=true;
    c.modoDosJugadores=true;
    c._fasePreparacionActiva=false; // espera del servidor, no combate real
    assert.equal(c.equipoRivalOcultoEnPreparacion(),true);
    c.enRondaPvE=true;
    assert.equal(c.equipoRivalOcultoEnPreparacion(),false);
    c.enRondaPvE=false; c._onlineEspiando=true;
    assert.equal(c.equipoRivalOcultoEnPreparacion(),false);
    c._onlineEspiando=false; c._onlineCombateVisible=true;
    assert.equal(c.equipoRivalOcultoEnPreparacion(),false);
    c._onlineCombateVisible=false;
    assert.equal(c.equipoRivalOcultoEnPreparacion(),true);
    c._modoOnline=false; c.modoDosJugadores=false; c._fasePreparacionActiva=true;
    assert.equal(c.equipoRivalOcultoEnPreparacion(),true);
});
test('online: retrato y vida del rival humano frente a CPU',()=>{
    const c=mundo(['js/systems/combate/hud.js'],{_modoOnline:true,enemyHealth:50,_rivalOnlineActual:{hp:31}});
    assert.equal(c._hudAvatarRivalUrl({tipo:'humano',avatar:'verde'}),'assets/avatars/jugador/verde.webp');
    assert.equal(c._hudAvatarRivalUrl({tipo:'ia',avatar:'erika'}),'assets/avatars/rivales/erika.webp');
    assert.equal(c._hudVidaRivalVisual(),31);
    c._modoOnline=false;
    assert.equal(c._hudVidaRivalVisual(),50);
});
test('online: entrenador humano se carga y mira hacia el jugador; CPU conserva su sprite',()=>{
    const c=mundo(['js/config.js','js/main/rivales.js']);
    const classes=new Set(),img={removeAttribute(){this.src='';}};
    const cont={dataset:{},querySelector:()=>img,classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),
        contains:k=>classes.has(k),toggle:(k,v)=>v?classes.add(k):classes.delete(k)}};
    c.document.getElementById=id=>id==='entrenadorSpriteEnemy'?cont:null;
    c._modoOnline=true; c._onlineCombateVisible=true;
    c.rivalActual={tipo:'humano',avatar:'verde'};
    c.actualizarSpriteRival(); img.onload();
    assert.match(img.src,/entrenador-verde\.webp/);
    assert.ok(classes.has('visible') && classes.has('sprite-rival-humano'));
    c.rivalActual={tipo:'ia',avatar:'erika'};
    c.actualizarSpriteRival(); img.onload();
    assert.match(img.src,/rivales-entrenador\/erika\.webp/);
    assert.ok(!classes.has('sprite-rival-humano'));
    c._onlineCombateVisible=false;
    c.actualizarSpriteRival();
    assert.equal(classes.has('visible'),false);
});
test('CPU online: unidades iniciales a distancia atrás, melee delante (rondas 1 y 2)',()=>{
    const c=mundo(['js/config.js','js/data/pokemon.js']);
    let ranged=0, melee=0;
    for(let seed=1;seed<=8;seed++){
        let n=seed;
        const motor=crearMotorCPU({random:()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)});
        for(const cfg of motor.seleccionar(6)){
            const p={id:'ia'+cfg.nombre,nombre:cfg.nombre,racha:0,victorias:0,derrotas:0};
            motor.inicializar(p,cfg);
            for(let r=1;r<=2;r++){
                if(r===2)motor.avanzar(p,2,0);
                for(const u of p.board){
                    const data=c.getPokemonPorNombre(u.nombre);
                    if(data.rangoAtaque>1){ranged++;assert.equal(u.pos%4,3,u.nombre);}
                    else if(data.rangoAtaque===1){melee++;assert.equal(u.pos%4,0,u.nombre);}
                }
            }
        }
    }
    assert.ok(ranged>0 && melee>0);
});
test('tienda compacta aplica los mismos colores y círculo del rediseño',()=>{
    const css=fs.readFileSync(ROOT+'/css/ui-inferior.css','utf8').split('/* Tienda de objetos: misma identidad')[1];
    assert.match(css,/@media \(max-width: 1100px\)/);
    assert.match(css,/grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/);
    assert.match(css,/border-radius: 50% !important/);
    assert.match(css,/background: var\(--cyan-button\)/);
});
