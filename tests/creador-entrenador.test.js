const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{test}=require('node:test'),path=require('node:path');
const base=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(base,p),'utf8');
function entorno(initial={}){
 const nodes=new Map(),storage=new Map(Object.entries(initial)),steps=Array.from({length:5},()=>new N);
 let applied=null,tutorial=0,host=null;
 function N(){this.value='';this.hidden=false;this.dataset={};this.events={};this.children=[];this.attrs={};this.className='';this.style={setProperty:(k,v)=>this.style[k]=v};this.classList={toggle:(k,on)=>{let set=new Set(this.className.split(' '));on?set.add(k):set.delete(k);this.className=[...set].join(' ').trim();},remove:()=>{}}}
 N.prototype.setAttribute=function(k,v){this.attrs[k]=v};
 N.prototype.removeAttribute=function(k){delete this.attrs[k]};
 N.prototype.addEventListener=function(k,f){this.events[k]=f};
 N.prototype.append=function(...ns){this.children.push(...ns)};
 N.prototype.appendChild=function(n){this.children.push(n);return n};
 N.prototype.querySelector=function(){return this.dot??=new N};
 N.prototype.focus=function(){this.focused=true};
 N.prototype.click=function(){if(!this.disabled)this.events.click?.({preventDefault(){}})};
 N.prototype.dispatchEvent=function(e){this.events[e.type]?.(e)};
 N.prototype.remove=function(){this.removed=true;this.parentNode=null};
 Object.defineProperty(N.prototype,'textContent',{get(){return this._text||''},set(v){this._text=v;this.children=[]}});
 const $=id=>{if(!nodes.has(id))nodes.set(id,new N);return nodes.get(id)};
 const shadow={getElementById:$,prepend(){},querySelectorAll:s=>s==='.steps li'?steps:s==='.avatar'?$('avatarGrid').children:s==='.companion'?$('companionGrid').children:[]};
 const document={readyState:'loading',getElementById:$,documentElement:new N,body:{appendChild(n){host=n;n.parentNode=this}},createElement:()=>{let n=new N;n.attachShadow=()=>shadow;return n},querySelectorAll:()=>[],querySelector:()=>null,addEventListener(){},removeEventListener(){}};
 const localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)};
 const window={AVATARES_JUGADOR:[{id:'aventurero'},{id:'aventurera'}],aplicarPerfilJugador:p=>applied=p,actualizarAvisoAvatarPerfil(){},scrollTo(){}};
 $('jmVerTutorial').addEventListener('click',()=>tutorial++);
 const context=vm.createContext({document,window,localStorage,console,Event:class{constructor(type){this.type=type}},setTimeout(){},clearTimeout(){},clearInterval(){},performance:{now:()=>0}});
 for(const file of ['js/ui/perfilPanel.js','js/ui/creadorEntrenador.js','js/ui/bienvenida.js'])vm.runInContext(read(file),context,{filename:file});
 return {$,window,storage,localStorage,get tutorial(){return tutorial},get applied(){return applied},get host(){return host}};
}
function avanzar(e,avatar=1,pet=3){
 const {$}=e;
 e.window.BienvenidaNuevo.mostrar();assert.ok(e.host);
 $('start').click();$('next').click();assert.match($('error').textContent,/nombre/);
 $('trainerName').value='Toni';$('trainerName').events.input();
 $('next').click();assert.match($('error').textContent,/hombre o mujer/);
 assert.equal($('avatarGrid').children.length,2);
 $('avatarGrid').children[avatar].click();$('colorGrid').children[2].click();
 for(const label of ['Perfil izquierdo','Vista posterior','Perfil derecho','Vista frontal']){ $('turnRight').click();assert.equal($('viewLabel').textContent,label);}
 $('phrase').value='Buena suerte';$('phrase').events.input();$('next').click();
 assert.equal($('step3').hidden,false);$('viewFace').click();assert.equal($('appearanceFace').hidden,false);assert.equal($('appearanceArt').hidden,true);assert.match($('appearanceStage').className,/face-mode/);$('viewBody').click();assert.equal($('appearanceArt').hidden,false);
 $('backAppearance').click();$('next').click();$('nextAppearance').click();
 assert.equal($('companionGrid').children.length,5);assert.equal($('nextCompanion').disabled,true);
 $('companionGrid').children[pet].click();$('nextCompanion').click();assert.equal($('step5').hidden,false);
 $('backEdit').click();$('backProfile').click();$('nextAppearance').click();assert.equal($('companionGrid').children[pet].attrs['aria-pressed'],'true');$('nextCompanion').click();
 assert.equal(e.storage.has('pktft_perfil_v1'),false);
}
test('Cinco fases: validación, rotación, zoom, vuelta y perfil real con tutorial',()=>{
 const e=entorno();avanzar(e);e.$('tutorial').click();
 const saved=JSON.parse(e.storage.get('pktft_perfil_v1'));assert.equal(saved.nombre,'Toni');assert.equal(saved.avatar,'aventurera');assert.equal(saved.sexo,'mujer');assert.equal(saved.colorBorde,'#ba9df1');assert.equal(saved.frase,'Buena suerte');assert.equal(e.storage.get('menuIslasAcompanante'),'25');assert.equal(e.applied.avatar,'aventurera');assert.equal(e.window.PerfilUsuario.datos().nombre,'Toni');assert.equal(e.tutorial,1);assert.equal(e.host.removed,true);assert.equal(e.window.BienvenidaNuevo.debeMostrar(),false);
});
test('Confirmación al menú guarda Charmander y no inicia tutorial',()=>{
 const e=entorno();avanzar(e,0,1);e.$('menu').click();assert.equal(e.storage.get('menuIslasAcompanante'),'4');assert.equal(e.applied.avatar,'aventurero');assert.equal(e.tutorial,0);assert.equal(e.host.removed,true);
});
test('Perfil anterior intacto: no aparece la bienvenida ni se reemplaza',()=>{
 const old=JSON.stringify({nombre:'Veterano',avatar:'rojo'});const e=entorno({pktft_perfil_v1:old,menuIslasAcompanante:'143'});assert.equal(e.window.BienvenidaNuevo.debeMostrar(),false);e.window.BienvenidaNuevo.mostrar();assert.equal(e.host,null);assert.equal(e.window.PerfilUsuario.crearInicial({nombre:'Nuevo',avatar:'aventurero'},4),false);assert.equal(e.storage.get('pktft_perfil_v1'),old);assert.equal(e.storage.get('menuIslasAcompanante'),'143');
});
test('Error de almacenaje: se conserva acompañante previo y se puede reintentar',()=>{
 const e=entorno({menuIslasAcompanante:'143'});avanzar(e,0,2);const set=e.localStorage.setItem;e.localStorage.setItem=(k,v)=>{if(k==='pktft_perfil_v1')throw Error('cuota');set(k,v)};
 e.$('menu').click();assert.equal(e.storage.has('pktft_perfil_v1'),false);assert.equal(e.storage.get('menuIslasAcompanante'),'143');assert.match(e.$('saveError').textContent,/No se ha podido guardar/);assert.equal(e.$('menu').disabled,false);e.localStorage.setItem=set;e.$('menu').click();assert.equal(e.storage.get('menuIslasAcompanante'),'7');assert.ok(e.host.removed);
});
