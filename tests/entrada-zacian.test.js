const test=require('node:test');
const assert=require('node:assert/strict');
const {mundo}=require('./helpers');
function entorno(){
 let now=0,timers=[],reduced=false;
 const el=()=>({className:'',style:{setProperty(k,v){this[k]=v;}},setAttribute(){},remove(){this.removed=true;}});
 const ctx=mundo(['js/ui/render.js'],{
  getSpriteUrlOriginal(){},
  performance:{now:()=>now},matchMedia:()=>({matches:reduced}),
  document:{getElementById:()=>({}),createElement:el,hidden:false},
  setTimeout:(f,n)=>{timers.push({f,at:now+n});}
 });
 const cell=(sprite={animate(frames,opts){this.calls=(this.calls||0)+1;this.frames=frames;return {opts};}})=>{
  const c={children:[],sprite,querySelector(q){return q==='.unit-sprite'?sprite:this.children.find(x=>!x.removed&&x.className.includes('zacian-invocacion'));},appendChild(fx){this.children.push(fx);}};
  return c;
 };
 const unit=(equipo='player',nivel=1)=>({esZacian:true,equipo,nivel,hp:500,pokemon:{nombre:'Zacian',spriteId:nivel===3?10188:888}});
 return {api:ctx.EntradaZacian,cell,unit,ctx,advance(n){now=n;for(const t of timers.filter(x=>x.at<=now))t.f();timers=timers.filter(x=>x.at>now);},reduce(){reduced=true;}};
}
test('Zacian: animación de primera invocación, localizada y única',()=>{
 const h=entorno(),u=h.unit(),c=h.cell();
 h.api.marcar(u);assert(h.api.pintar(u,c));assert.equal(c.children.length,1);assert.equal(c.sprite.calls,1);
 assert.equal(h.api.pintar(u,c),false);
 h.advance(300);const otro=h.cell(c.sprite);assert(h.api.pintar(u,otro));assert.equal(otro.children[0].style['--zacian-retardo'],'-300ms');assert.equal(c.sprite.calls,1);
 h.advance(1140);assert(c.children[0].removed);assert(otro.children[0].removed);assert.equal(h.api.pintar(u,h.cell()),false);
});
test('Zacian rival oculto: pendiente hasta la primera aparición en combate',()=>{
 const h=entorno(),u=h.unit('enemy',3),clon={...u};h.api.transferir(u,clon,true);
 const c=h.cell();assert(h.api.pintar(clon,c,true));assert(c.children[0].className.includes('corona'));
 assert(c.sprite.frames.every(k=>!('translate' in k)));assert.equal(clon.pokemon.spriteId,10188);assert.equal(clon.hp,500);
 const otro={...u};h.api.transferir(u,otro,true);assert.equal(h.api.pintar(otro,h.cell(),true),false);
});
test('Zacian: enlace preparación-combate sin reiniciar efecto',()=>{
 const h=entorno(),u=h.unit();h.api.marcar(u);h.api.pintar(u,h.cell());h.advance(500);
 const clon={...u};h.api.transferir(u,clon);const c=h.cell();assert(h.api.pintar(clon,c,true));assert.equal(c.children[0].style['--zacian-retardo'],'-500ms');
 h.advance(1200);assert.equal(h.api.pintar(clon,h.cell(),true),false);assert.equal(h.api.pintar(u,h.cell()),false);
});
test('Zacian: movimiento reducido y unidades ajenas no crean capas',()=>{
 const h=entorno(),u=h.unit();h.reduce();h.api.marcar(u);assert.equal(h.api.pintar(u,h.cell()),false);
 assert.equal(h.api.pintar({hp:1,pokemon:{nombre:'Otro'}},h.cell()),false);
});

test('Zacian: el sello sigue la altura del sprite en cartas compactas',()=>{
 const h=entorno(),u=h.unit(),c=h.cell();
 c.getBoundingClientRect=()=>({top:10,height:80});
 c.sprite.getBoundingClientRect=()=>({bottom:48,height:40});
 h.api.marcar(u);assert(h.api.pintar(u,c));
 assert.equal(c.children[0].style['--zacian-pies'],'44.5%');
});
