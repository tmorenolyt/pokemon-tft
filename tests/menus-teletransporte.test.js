const assert = require('node:assert/strict');
const fs=require('fs'),vm=require('vm');
class El {
 constructor(tag='div',cls='',id=''){this.tag=tag;this.className=cls;this.id=id;this.children=[];this.parentNode=null;this.attrs={};this.events={};this.style={setProperty(k,v){this[k]=v}};this._text='';this.clientWidth=1920;this.clientHeight=1080;this.scrollLeft=0;}
 get classList(){const e=this;const a=()=>e.className.split(/\s+/).filter(Boolean);return {contains:k=>a().includes(k),add:(...k)=>e.className=[...new Set([...a(),...k])].join(' '),remove:(...k)=>e.className=a().filter(x=>!k.includes(x)).join(' '),toggle(k,v){if(v===undefined)v=!this.contains(k);v?this.add(k):this.remove(k);return v;}}}
 set textContent(t){this._text=''+t;this.children=[];} get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}
 get firstChild(){return this.children[0]||null;}
 appendChild(e){return this.insertBefore(e,null);}
 append(...es){es.forEach(e=>this.appendChild(e))}
 insertBefore(e,b){e.remove();let i=b?this.children.indexOf(b):this.children.length;if(i<0)throw Error('wrong parent');this.children.splice(i,0,e);e.parentNode=this;return e;}
 remove(){if(this.parentNode){let p=this.parentNode;p.children.splice(p.children.indexOf(this),1);this.parentNode=null;}}
 setAttribute(k,v){this.attrs[k]=''+v;} getAttribute(k){return this.attrs[k]??null;} removeAttribute(k){delete this.attrs[k];}
 set src(v){this.setAttribute('src',v)} get src(){return this.getAttribute('src');}
 matches(s){const not=s.match(/:not\(([^)]+)\)/);if(not){if(this.matches(not[1]))return false;s=s.replace(not[0],'');}const tag=s.match(/^[a-z][a-z0-9-]*/i);if(tag&&tag[0]!==this.tag)return false;const id=s.match(/#([\w-]+)/);if(id&&this.id!==id[1])return false;return [...s.matchAll(/\.([\w-]+)/g)].every(m=>this.classList.contains(m[1]));}
 matchPath(s){let parts=s.trim().split(/\s+/),cur=this;if(!cur.matches(parts.pop()))return false;while(parts.length){const p=parts.pop();cur=cur.parentNode;while(cur&&!cur.matches(p))cur=cur.parentNode;if(!cur)return false;}return true;}
 querySelectorAll(s){let all=[];let walk=e=>e.children.forEach(c=>{all.push(c);walk(c)});walk(this);return all.filter(c=>s.split(',').some(q=>c.matchPath(q)));}
 querySelector(s){return this.querySelectorAll(s)[0]||null}
 addEventListener(k,fn,capture){(this.events[k]??=[]).push(fn)} closest(s){let e=this;while(e&&!e.matches(s))e=e.parentNode;return e;} dispatchEvent(e){for(const f of this.events[e.type]||[])f(e);} focus(){this.focused=true;} getBoundingClientRect(){return {left:0,right:this.clientWidth,width:this.clientWidth,height:this.clientHeight}}
}
const root=new El('body');
function add(p,tag,cls='',id='',text){const e=new El(tag,cls,id);if(text!==undefined)e.textContent=text;p.appendChild(e);return e}
const pr=add(root,'div','activa','vistaPartidaRapida'),pw=add(pr,'div','pr-wrap'),pb=add(pw,'div','pr-cuerpo'),pc=add(pb,'div','pr-col-izq'),pp=add(pc,'section','pr-panel-izq'),pcr=add(pp,'div','pr-carrusel'),pca=add(pcr,'div','','prCards'),p1=add(pca,'button','pr-card seleccionada'),p2=add(pca,'button','pr-card'),pdet=add(pp,'div','pr-detalle'),pf=add(pc,'div','pr-pie'),pstart=add(pf,'button','','prIniciar');
const cs=add(root,'div','activa','vistaCrearSala'),cw=add(cs,'div','cs-wrap'),cab=add(cw,'div','cs-titulos'),ct=add(cab,'h1','','','CREAR SALA'),cb=add(cw,'div','cs-cuerpo'),cf=add(cb,'div','cs-filas'),cap=add(cf,'div','cs-panel-arena'),cpt=add(cap,'div','cs-ptxt'),cti=add(cpt,'b','','','Arena'),ccr=add(cap,'div','cs-carrusel'),cca=add(ccr,'div','','csArenaCards'),c1=add(cca,'button','cs-arena-card seleccionada'),c1t=add(c1,'span','cs-arena-thumb'),c2=add(cca,'button','cs-arena-card'),c2t=add(c2,'span','cs-arena-thumb'),cpass=add(cf,'input','','csClave'),cprofile=add(cb,'aside','','csPanelDer');
c1.title='Bosque';c1t.style.backgroundImage='url(bosque.webp)';c2.title='Costa';c2t.style.backgroundImage='url(costa.webp)';cpass.value='prueba';
const un=add(root,'div','activa','vistaUnirseSala'),uw=add(un,'div','un-wrap'),ut=add(uw,'div','un-titulos'),uh=add(ut,'h1','','','UNIRSE A SALA'),up=add(ut,'p','','','Introduce el código'),ub=add(uw,'div','un-cuerpo'),uc=add(ub,'section','un-card'),uct=add(uc,'div','un-card-top'),uch=add(uct,'h2'),ucs=add(uct,'p','un-sub'),uf=add(uc,'div','un-form'),uco=add(uf,'div','','unCodigos'),ucells=add(uco,'div','un-casillas'),ui=add(uco,'input','','usCodigo'),uj=add(uf,'button','','usUnirse'),ua=add(uf,'p','un-ayuda'),uficha=add(ub,'aside','','unPanelDer'),ur=add(uw,'section','','unRecientes'),urn=add(ur,'p','un-rec-nota'),url=add(ur,'div','','unRecLista');
for(let i=0;i<4;i++)add(ucells,'span','un-casilla');
ui.value='';
function reciente(code,arena){const row=add(url,'div','un-rec-fila');add(row,'div','un-rec-cod','',code);const inf=add(row,'div','un-rec-info');add(inf,'div','un-rec-meta','',arena);add(inf,'div','un-rec-jug','','1/8 jugadores');add(row,'span','un-rec-hace','','Hace 1 h');add(row,'button','un-rec-entrar','','Entrar');add(row,'button','un-rec-quitar','','X');return row;}
const r1=reciente('7WWU','Arena: Bosque · Pública'),r2=reciente('ABCD','Sala online');
const originalEnter=r1.querySelector('.un-rec-entrar');
const l=add(root,'div','activa','vistaSalaEspera'),lw=add(l,'div','se-wrap'),lcab=add(lw,'div','se-titulos'),lt=add(lcab,'h1'),top=add(lw,'div','se-top'),code=add(top,'b','','seCodigo','ABCD'),preview=add(top,'div','','seConfigImg'),lb=add(lw,'div','se-cuerpo'),ll=add(lb,'div','se-col','seColIzq'),lr=add(lb,'div','se-col','seColDer'),chat=add(lw,'div','','seChatPanel'),log=add(chat,'div','','seChatLog'),lf=add(lw,'div','se-pie'),bt=add(lf,'button','','seChat'),start=add(lf,'button','','seEmpezar');
function lobbySlots(players){[ll,lr].forEach(x=>{x.children.slice().forEach(e=>e.remove());});for(let i=0;i<8;i++){const p=players[i];const s=add(i<4?ll:lr,'div','se-slot'+(p?(p.yo?' se-slot-yo':''):' se-slot-vacio'));if(!p){add(s,'span','se-slot-avatar se-slot-avatar-vacio','','?');add(s,'span','se-slot-nombre','','Esperando');continue;}if(p.yo)add(s,'span','se-corona');let av=add(s,'span','se-slot-avatar'),img=add(av,'img','se-slot-img');img.src='assets/avatars/jugador/'+p.avatar+'.webp';let d=add(s,'span','se-slot-datos');add(d,'b','','',p.nombre);add(d,'small',p.listo?'se-listo':'se-no-listo','','estado');if(p.yo)add(s,'button','','','Listo');}}
const player={nombre:'TmorenoL',avatar:'rojo',yo:true,listo:false},rival={nombre:'Rival',avatar:'azul',yo:false,listo:false};
lobbySlots([player]);add(log,'div','se-chat-sistema','','TmorenoL se ha unido');
const observers=[],timers=new Map();let tid=0;
class MO{constructor(cb){this.cb=cb;observers.push(this)}observe(el,opts){this.el=el;this.opts=opts;}};
const window={requestAnimationFrame(fn){fn();},Logros:{MAPAS:[{nombre:'Bosque',id:'planta',archivo:'terreno-planta.webp'}]},abrirUnirseSala(){return 45;},_salaConfig:{arenaArchivo:'terreno.webp'},addEventListener(){},abrirPartidaRapida(){return 42;},abrirCrearSala(){return 43;},abrirSalaEspera(){return 44;}};
const document={readyState:'complete',createElement:t=>new El(t),getElementById:id=>root.querySelector('#'+id)};
const warnings=[]; let sonidos=0, paradas=0;
window.urlTerrenoActual = nombre => "url('assets/backgrounds/" + nombre + "?v=1122334455667788')";
vm.runInNewContext(fs.readFileSync(require('path').join(__dirname,'../js/ui/menusPartidaSalas.js'),'utf8'),{window,document,playSonidoTeletransporteSala(){sonidos++},detenerSonidoTeletransporteSala(){paradas++},MutationObserver:MO,navigator:{clipboard:{async readText(){return '7w wu';}}},Event:class{constructor(type,opts){this.type=type;}},console:{warn(...m){warnings.push(m)}},setTimeout:f=>{timers.set(++tid,f);return tid;},clearTimeout:id=>timers.delete(id),Promise});
const api=window.MenusPartidaSalas;
assert.equal(sonidos,1,'entrada inicial');
api.actualizarSala(l);assert.equal(sonidos,1,'sin sonido al actualizar');
assert.equal(window.abrirPartidaRapida(),42);assert.equal(window.abrirCrearSala(),43);
assert.equal(pdet.parentNode,pp);assert.ok(pp.children.indexOf(pdet)<pp.children.indexOf(pcr));assert.equal(pf.parentNode,pw);assert.equal(pstart.parentNode,pf);assert.equal(p1.getAttribute('aria-pressed'),'true');assert.equal(p2.getAttribute('aria-pressed'),'false');
assert.equal(cap.parentNode,cb);assert.equal(cprofile.parentNode,cf);assert.equal(cpass.value,'prueba');assert.equal(cs.querySelector('.mr-create-name').textContent,'Bosque');
c1.classList.remove('seleccionada');c2.classList.add('seleccionada');api.prepararCrear(cs);
assert.equal(cs.querySelector('.mr-create-name').textContent,'Costa');assert.equal(cs.querySelector('.mr-create-preview').style.backgroundImage,'url(costa.webp)');
assert.equal(l.querySelectorAll('.mr-actor').length,1);const first=l.querySelector('.mr-actor');assert.equal(first.querySelector('img').src,'assets/avatars/entrenador-rojo.webp');assert.equal(lb.getAttribute('aria-hidden'),'true');assert.equal(l.querySelectorAll('.mr-cpu-seat').length,0);assert.equal(chat.querySelector('.mr-chat-title').textContent,'Chat');assert.equal(l.querySelector('.mr-lobby-human-count').textContent,'Jugadores 1/4');assert.equal(l.querySelector('.mr-lobby-cpu-count').textContent,'· 7 CPU');
assert.equal(first.querySelector('.mr-actor-name').textContent,'♛ TmorenoL');
assert.equal(first.querySelector('.mr-actor-action').getAttribute('data-se-listo'),'1');
assert.equal(first.querySelector('.mr-actor-action').hidden,false);
assert.equal(first.querySelector('.mr-actor-state').hidden,true);
assert.ok(first.classList.contains('mr-arriving'));const timerCount=timers.size;for (const [,f] of timers)f();assert.ok(!first.classList.contains('mr-arriving'));
lobbySlots([{...player,listo:true}]);api.actualizarSala(l);assert.equal(l.querySelector('.mr-actor'),first);assert.ok(first.classList.contains('mr-actor-ready'));assert.equal(first.querySelector('.mr-actor-action').getAttribute('data-se-no-listo'),'1');assert.equal(first.querySelector('.mr-actor-action').getAttribute('data-se-listo'),null);assert.equal(timers.size,timerCount);assert.ok(!first.classList.contains('mr-arriving'));
assert.equal(sonidos,1,'Listo no vuelve a reproducir');
lobbySlots([player,rival]);api.actualizarSala(l);assert.equal(sonidos,2,'entrada rival');api.actualizarSala(l);assert.equal(sonidos,2,'sondeo repetido');assert.equal(l.querySelectorAll('.mr-actor').length,2);const second=l.querySelectorAll('.mr-actor')[1];assert.equal(second.querySelector('img').src,'assets/avatars/entrenador-gary.webp');assert.ok(second.classList.contains('mr-arriving'));assert.equal(second.querySelector('.mr-actor-action').hidden,true);assert.equal(second.querySelector('.mr-actor-state').textContent,'Preparando…');assert.equal(l.querySelector('.mr-lobby-human-count').textContent,'Jugadores 2/4');
lobbySlots([player]);api.actualizarSala(l);assert.equal(sonidos,2,'salida silenciosa');assert.equal(l.querySelectorAll('.mr-actor').length,1);assert.equal(l.querySelector('.mr-actor'),first);
lobbySlots([player,rival]);api.actualizarSala(l);assert.equal(sonidos,3,'reentrada real');assert.notEqual(l.querySelectorAll('.mr-actor')[1],second);
assert.equal(bt.getAttribute('aria-hidden'),'true');
assert.equal(chat.querySelectorAll('.mr-chat-title').length,1);
assert.equal(l.querySelector('.mr-lobby-cpu-count').textContent,'· 6 CPU');
const t3={nombre:'Tres',avatar:'verde',listo:true},t4={nombre:'Cuatro',avatar:'rojo',listo:false};
lobbySlots([player,rival,t3]);api.actualizarSala(l);
assert.equal(l.querySelectorAll('.mr-actor').length,3);
assert.equal(l.querySelector('.mr-lobby-human-count').textContent,'Jugadores 3/4');
assert.equal(l.querySelector('.mr-lobby-cpu-count').textContent,'· 5 CPU');
const tercero=l.querySelectorAll('.mr-actor')[2];
lobbySlots([player,rival,t3,t4]);api.actualizarSala(l);
assert.equal(l.querySelectorAll('.mr-actor').length,4);
assert.equal(l.querySelectorAll('.mr-actor')[2],tercero);
assert.equal(l.querySelector('.mr-lobby-human-count').textContent,'Jugadores 4/4');
assert.equal(l.querySelector('.mr-lobby-cpu-count').textContent,'· 4 CPU');
window._salaMaxHumanos=8;
const many=[player,rival,...Array.from({length:6},(_,i)=>({nombre:'Invitado'+i,avatar:'verde',listo:true}))];
lobbySlots(many);api.actualizarSala(l);
const all=l.querySelectorAll('.mr-actor');assert.equal(all.length,8);
assert.equal(l.querySelector('.mr-lobby-human-count').textContent,'Jugadores 8/8');
assert.equal(l.querySelector('.mr-lobby-cpu-count').textContent,'');
assert.equal(new Set(all.map(a=>a.style.left+','+a.style.top)).size,8);
assert.equal(new Set(all.map(a=>a.style.top)).size,2);
assert.equal(all.filter(a=>!a.querySelector('.mr-actor-action').hidden).length,1);
window._salaMaxHumanos=4;
lobbySlots([player,rival]);api.actualizarSala(l);

const totalAntes=sonidos;code.textContent='WXYZ';api.actualizarSala(l);assert.equal(sonidos,totalAntes+1,'un sonido para el grupo que aparece junto');assert.equal(paradas,1,'detiene sonido de sala anterior');assert.notEqual(l.querySelector('.mr-actor'),first);assert.equal(l.querySelectorAll('.mr-actor').length,2);
l.classList.remove('activa');api.limpiarSala(l);assert.equal(paradas,2,'detiene sonido al salir');assert.equal(l.querySelectorAll('.mr-actor').length,0);assert.equal(warnings.length,0);
assert.equal(window.abrirUnirseSala(),45);
assert.equal(ur.parentNode,ub);assert.equal(uficha.parentNode,ur);assert.equal(uj.parentNode,uf);
assert.equal(r1.querySelector('.mr-recent-thumb').style.backgroundImage,"url('assets/backgrounds/terreno-planta.webp?v=1122334455667788')");
assert.equal(r2.querySelector('.mr-recent-thumb').classList.contains('mr-recent-unknown'),true);
assert.equal(r1.querySelector('.un-rec-entrar'),originalEnter);
assert.equal(r1.querySelector('.un-rec-info').querySelector('.un-rec-cod').textContent,'7WWU');
assert.equal(uc.querySelectorAll('.mr-paste-code').length,1);
assert.ok(uco.classList.contains('mr-code-segments'));
uco.events.click[0]();assert.equal(ui.focused,true);
ui.value='a2b3';ui.dispatchEvent({type:'input'});
assert.equal(ui.value,'A2B3');
assert.deepEqual(ucells.children.map(c=>c.textContent),['A','2','B','3']);
ui.value='';ui.dispatchEvent({type:'input'});
assert.deepEqual(ucells.children.map(c=>c.textContent),['','','','']);
assert.ok(ucells.children.every(c=>!c.classList.contains('llena')));
ucells.children[0].clientHeight=0;api.prepararUnirse(un);
assert.ok(!uco.classList.contains('mr-code-segments'),'campo nativo de respaldo');
ucells.children[0].clientHeight=90;api.prepararUnirse(un);
assert.ok(uco.classList.contains('mr-code-segments'),'recupera las cuatro casillas');
const removed=ucells.children[3];removed.remove();api.prepararUnirse(un);
assert.ok(!uco.classList.contains('mr-code-segments'),'sin cuatro casillas, campo nativo');
ucells.appendChild(removed);api.prepararUnirse(un);
assert.ok(uco.classList.contains('mr-code-segments'));
api.prepararUnirse(un);assert.equal(uc.querySelectorAll('.mr-paste-code').length,1);
let blocked=0;const ev={target:uj,preventDefault(){blocked++},stopImmediatePropagation(){blocked++}};
ui.value='AB';un.events.click[0](ev);assert.equal(blocked,2);assert.equal(ui.getAttribute('aria-invalid'),'true');assert.ok(uco.classList.contains('error'));
ui.value='ABCD';ui.dispatchEvent({type:'input'});assert.ok(uj.classList.contains('mr-code-complete'));assert.equal(ui.getAttribute('aria-invalid'),null);
un.events.click[0](ev);assert.equal(blocked,2);
(async()=>{await uc.querySelector('.mr-paste-code').events.click[0]();assert.equal(ui.value,'7WWU');assert.equal(warnings.length,0);console.log('OK: nuevo código, pegado, validación, historial local, ocho posiciones, botón listo y chat fijo.');})().catch(err=>{console.error(err);process.exitCode=1;});
console.log('OK: orden y nodos de menú, cambio de arena, plazas, identidad, listo, entrada/salida/reentrada, nueva sala, chat y limpieza (DOM simulado).');
