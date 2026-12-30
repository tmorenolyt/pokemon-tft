/* Portada de islas — usa datos y sprites del juego, sin alterar el combate. */
(function () {
'use strict';
const base='assets/backgrounds/menu-islas/';
const arenas={bosque:{nombre:'Bosque',mapa:'planta',archivo:'bosque-original.webp'},glaciar:{nombre:'Glaciar',mapa:'hielo',archivo:'glaciar.webp'},ruinas:{nombre:'Ruinas',mapa:'fantasma',archivo:'ruinas.webp'},volcan:{nombre:'Volcán',mapa:'fuego',archivo:'volcan.webp'}};
const spots={"glaciar": [{"key": "bosque", "x": 32.5, "y": 31.0, "w": 13.0, "h": 12.5}, {"key": "ruinas", "x": 71.2, "y": 20.5, "w": 15.5, "h": 15.5}, {"key": "volcan", "x": 30.0, "y": 60.0, "w": 12.0, "h": 15.5}], "bosque": [{"key": "glaciar", "x": 31.7, "y": 30.5, "w": 15, "h": 17}, {"key": "ruinas", "x": 71.8, "y": 21.5, "w": 16, "h": 18}, {"key": "volcan", "x": 28.4, "y": 58, "w": 17, "h": 22}], "volcan": [{"key": "bosque", "x": 32, "y": 36.5, "w": 14, "h": 17}, {"key": "glaciar", "x": 72.5, "y": 21, "w": 14, "h": 15}, {"key": "ruinas", "x": 30.5, "y": 65, "w": 14, "h": 16}], "ruinas": [{"key": "bosque", "x": 33.2, "y": 32, "w": 14, "h": 15}, {"key": "glaciar", "x": 72, "y": 20.5, "w": 16, "h": 16}, {"key": "volcan", "x": 30.5, "y": 60, "w": 13, "h": 18}]};
const pets={
143:['Snorlax',18.1,8,1],149:['Dragonite',19.2,8,-1],130:['Gyarados',22.3,10,-1,true],6:['Charizard',24.6,10,-1],9:['Blastoise',17.2,8,-1],3:['Venusaur',16.5,9,-1],150:['Mewtwo',18.8,8,-1],250:['Ho-Oh',25.2,10,1,true],1008:['Miraidon',21.9,9,-1,true],133:['Eevee',5.7,3.9,1],25:['Pikachu',6.1,3.9,1],197:['Umbreon',7.1,4,1],1:['Bulbasaur',5.5,4,1]};
const route=[{x:57.8,y:59.3,wait:2.5,d:4},{x:68.1,y:59,wait:2,d:3.6},{x:68.8,y:52.5,wait:1.7,d:3.6},{x:61.2,y:50.5,wait:1.6,d:3.2},{x:57.2,y:54.8,wait:1.3,d:2.9}];
const period=route.reduce((a,p)=>a+p.wait+p.d,0);
function position(time){let t=((time%period)+period)%period;for(let i=0;i<route.length;i++){const a=route[i],b=route[(i+1)%route.length],prev=route[(i+route.length-1)%route.length];const face=Math.abs(a.x-prev.x)>.1?Math.sign(a.x-prev.x):1;if(t<a.wait)return{x:a.x,y:a.y,walking:false,face};t-=a.wait;if(t<a.d){const u=t/a.d,ease=u*u*(3-2*u);return{x:a.x+(b.x-a.x)*ease,y:a.y+(b.y-a.y)*ease,walking:true,face:Math.sign(b.x-a.x)||face};}t-=a.d;}return{x:route[0].x,y:route[0].y,walking:false,face:1};}
function iniciar(){
 const vista=document.getElementById('vistaMenu'),container=vista?.querySelector('.menu-container');
 if(!container||vista.querySelector('.mi-islas-scene'))return;
 const scene=document.createElement('div');scene.className='mi-islas-scene';scene.setAttribute('aria-label','Islas de la portada');
 scene.innerHTML='<div class="mi-islas-detail"></div><div class="mi-islas-fade"></div><div class="mi-islas-actor mi-islas-trainer"><div class="mi-islas-shadow"></div><img alt="Entrenador"></div><div class="mi-islas-actor mi-islas-pet"><div class="mi-islas-shadow"></div><img alt=""></div>'+Array.from({length:3},()=>'<button type="button" class="mi-islas-link"><span></span></button>').join('');
 vista.insertBefore(scene,container);vista.classList.add('mi-islas-activo');
 const tools=document.createElement('div');tools.className='mi-islas-tools';
 tools.innerHTML='<div class="mi-islas-row"><label for="miIslasMascota">Acompañante</label><select id="miIslasMascota"><option value="none">Sin acompañante</option></select></div><div class="mi-islas-row"><span class="mi-islas-label" aria-live="polite"></span><button type="button" data-mi-islas-volver hidden>Volver a mi arena</button><button type="button" data-mi-islas-cambiar>Cambiar arena</button></div>';
 container.append(tools);
 const fade=scene.querySelector('.mi-islas-fade');let fadeAnim=null;
 const trainer=scene.querySelector('.mi-islas-trainer'),pet=scene.querySelector('.mi-islas-pet'),trainerImg=trainer.querySelector('img'),petImg=pet.querySelector('img'),links=[...scene.querySelectorAll('.mi-islas-link')],select=tools.querySelector('select'),label=tools.querySelector('.mi-islas-label'),volver=tools.querySelector('[data-mi-islas-volver]'),cambiar=tools.querySelector('[data-mi-islas-cambiar]');
 for(const [id,p] of Object.entries(pets)){const o=document.createElement('option');o.value=id;o.textContent=p[0];select.append(o);}
 let petId='143';try{petId=localStorage.getItem('menuIslasAcompanante')||petId;}catch{}if(petId!=='none'&&!pets[petId])petId='143';select.value=petId;
 let actual='bosque',equipped=null,shown=false,time=0,last=0,frame=0;const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const realArena=()=>{try{return window.Logros?.mapaSeleccionado()||window.PerfilUsuario?.datos()?.mapa||'auto';}catch{return 'auto';}};
 const keyFor=id=>Object.keys(arenas).find(k=>arenas[k].mapa===id)||'bosque';
 function resize(){const {width,height}=vista.getBoundingClientRect();const w=Math.min(width,height*16/9);scene.style.width=w+'px';scene.style.height=w*9/16+'px';}
 function updateLabel(){const key=keyFor(equipped);label.textContent=(actual===key?(arenas[actual].mapa===equipped?'Arena equipada · ':'Portada · '):'Visitando · ')+arenas[actual].nombre;volver.hidden=actual===key;}
 function choose(key){if(!arenas[key])return;
 if(key!==actual&&shown&&!reduce.matches&&typeof fade.animate==='function'){fadeAnim?.cancel();fade.dataset.arena=actual;fade.style.backgroundImage='url("'+base+arenas[actual].archivo+'")';fadeAnim=fade.animate([{opacity:1},{opacity:0}],{duration:500,easing:'ease-in-out'});}
 actual=key;scene.dataset.arena=key;scene.style.backgroundImage='url("'+base+arenas[key].archivo+'")';for(let i=0;i<links.length;i++){const b=links[i],s=spots[key][i];for(const [n,v] of [['left',s.x],['top',s.y],['width',s.w],['height',s.h]])b.style.setProperty('--'+n,v+'%');b.setAttribute('aria-label','Visitar '+arenas[s.key].nombre);b.querySelector('span').textContent=arenas[s.key].nombre;b.onclick=()=>choose(s.key);}updateLabel();}
 function updatePet(){pet.hidden=petId==='none';if(!pet.hidden){petImg.onerror=()=>{petImg.onerror=null;petImg.src='assets/sprites/pokemon/'+petId+'.webp';};petImg.src='assets/sprites/pokemon/'+petId+'.gif';petImg.alt=pets[petId][0];}}
 select.addEventListener('change',()=>{petId=select.value;try{localStorage.setItem('menuIslasAcompanante',petId);}catch{}updatePet();render();});
 volver.onclick=()=>choose(keyFor(equipped));
 cambiar.onclick=()=>{if(window.PerfilUsuario?.abrir)window.PerfilUsuario.abrir('apariencia','arenas');else document.getElementById('miBtnMiAvatar')?.click();};
 function refresh(){const bounds=vista.getBoundingClientRect();const active=!document.hidden&&bounds.width>0&&bounds.height>0&&vista.classList.contains('activa')&&!document.body.classList.contains('mi-modos')&&!document.documentElement.classList.contains('intro-pendiente')&&getComputedStyle(vista).display!=='none';
 if(!active){shown=false;if(frame){cancelAnimationFrame(frame);frame=0;}return;}
 const id=realArena();if(id!==equipped||!shown){equipped=id;choose(keyFor(id));}
 try{const perfil=window.PerfilUsuario?.datos()||{};const avatar=(typeof avatarJugador!=='undefined'&&avatarJugador)||perfil.avatar||'rojo';const src=window.rutaSpriteEntrenador?.(avatar);if(src&&trainerImg.getAttribute('src')!==src){trainer.hidden=false;trainerImg.onerror=()=>{trainer.hidden=true;};trainerImg.src=src;}}catch{}
 resize();shown=true;if(!frame){last=performance.now();frame=requestAnimationFrame(tick);} }
 function draw(el,p,t,isPet){const spec=pets[petId]||pets[143],depth=.76+(p.y-49)*.024,feet=isPet?spec[1]:14.5,pulse=p.walking?Math.sin(t*(isPet?19:16)):0,sway=p.walking?Math.sin(t*8):0,floating=isPet&&spec[4],lift=floating?(-4.5-2*Math.sin(t*2.7)):0;for(const [k,v] of Object.entries({x:p.x+'%',y:p.y+'%',h:feet*depth+'%',face:p.face*(isPet?spec[3]:1),bounce:lift-Math.abs(pulse)*(isPet?(spec[1]>12?1.6:6):2.2)+'%',lean:sway*(isPet?(spec[1]>12?.8:3):1.7)+'deg'}))el.style.setProperty('--'+k,v);el.style.zIndex=Math.round(p.y*10);}
 function render(){const p=position(time),f=position(Math.max(0,time-.70)),spec=pets[petId]||pets[143];draw(trainer,p,time,false);if(!pet.hidden)draw(pet,{...f,x:Math.min(79.4,Math.max(59,f.x+spec[2])),y:f.y+1},time-.95,true);}
 function tick(now){frame=0;if(!shown)return;const dt=Math.min(.05,(now-last)/1000);last=now;if(!reduce.matches)time+=dt;render();frame=requestAnimationFrame(tick);}
 new MutationObserver(refresh).observe(vista,{attributes:true,attributeFilter:['class']});
 new MutationObserver(refresh).observe(document.body,{attributes:true,attributeFilter:['class']});
 new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
 const cap=document.getElementById('profileCapsuleBtn');if(cap)new MutationObserver(refresh).observe(cap,{childList:true,subtree:true});
 if(typeof ResizeObserver==='function')new ResizeObserver(refresh).observe(vista);else window.addEventListener('resize',resize);
 window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);
 const menu=document.getElementById('menuPrincipal');if(menu)new MutationObserver(refresh).observe(menu,{attributes:true,attributeFilter:['class','style']});
 updatePet();trainer.hidden=true;choose('bosque');refresh();render();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar);else iniciar();
})();
