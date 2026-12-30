const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {preparar} = require('../tools/pantalla-carga-opcional');
const root = path.join(__dirname,'..');
const html = fs.readFileSync(path.join(root,'index.html'),'utf8');
const bienvenida = fs.readFileSync(path.join(root,'js/ui/bienvenida.js'),'utf8');

test('conserva diseño y permite activar/desactivar repetidamente',()=>{
    const off=preparar(html,bienvenida,false);
    const on=preparar(off.html,off.bienvenida,true);
    assert.match(off.html,/id="pantallaCarga" hidden style="display:none!important"/);
    assert.match(on.html,/<div id="pantallaCarga">/);
    assert.match(on.html,/animation: pcProgreso 3s/);
    assert.deepEqual(preparar(on.html,on.bienvenida,false),off);
    assert.deepEqual(preparar(off.html,off.bienvenida,false),off);
    assert.match(off.bienvenida,/3000 - \(performance.now\(\) - inicio\)/);
    assert.equal(on.html.replace('<div id="pantallaCarga">','<div id="pantallaCarga" hidden style="display:none!important">'),off.html);
});
test('rechaza origen inesperado sin sobrescribir',()=>{
    assert.throws(()=>preparar('<html></html>',bienvenida,false));
});

function arrancar({perfil,oculto}) {
    const timers=[], listeners=[], clases=new Set(['intro-pendiente']), hijos=[];
    const clase = {add(){},remove(){}};
    const texto={textContent:'',appendChild(){},querySelectorAll(){return[];}};
    const boton={addEventListener(){}};
    let eliminado=false;
    const carga={hidden:oculto,parentNode:true,remove(){eliminado=true;this.parentNode=null;},classList:clase};
    const ctx={
        document:{readyState:'interactive',
            documentElement:{classList:{remove:k=>clases.delete(k)}},
            getElementById(id){return id==='pantallaCarga'?(!eliminado?carga:null):id==='bienvenidaTexto'?texto:id==='bienvenidaBtn'?boton:null;},
            createElement(){return {classList:clase,addEventListener(){}};},createTextNode(s){return s;},
            body:{appendChild(n){hijos.push(n);}},addEventListener(){},removeEventListener(){},querySelector(){return null;},querySelectorAll(){return[];}},
        localStorage:{getItem:()=>perfil?'{}':null},
        performance:{now:()=>0},
        setTimeout:(fn,ms)=>{timers.push({fn,ms});return 1;},setInterval:()=>1,clearInterval(){},
        addEventListener:(e,fn)=>listeners.push([e,fn])
    };
    ctx.window=ctx;
    const off=preparar(html,bienvenida,false);
    vm.runInNewContext(off.bienvenida,ctx);
    return {timers,listeners,clases,hijos,eliminado};
}

test('perfil existente entra sin esperar load ni temporizadores',()=>{
    const r=arrancar({perfil:true,oculto:true});
    assert.equal(r.eliminado,true);assert.equal(r.timers.length,0);
    assert.equal(r.listeners.length,0);assert.equal(r.clases.has('intro-pendiente'),false);
    assert.equal(r.hijos.length,0);
});
test('perfil nuevo conserva la bienvenida inmediatamente',()=>{
    const r=arrancar({perfil:false,oculto:true});
    assert.equal(r.eliminado,true);assert.equal(r.timers.length,0);
    assert.equal(r.hijos.length,1);assert.equal(r.hijos[0].className,'bienvenida-overlay');
});
test('restaurar vuelve a activar la espera original',()=>{
    const r=arrancar({perfil:true,oculto:false});
    assert.equal(r.eliminado,false);assert.equal(r.listeners[0][0],'load');
    assert.equal(r.timers[0].ms,5000);
    r.listeners[0][1]();
    assert.equal(r.timers[1].ms,3000);
});
