/* Portada de islas — usa datos y sprites del juego, sin alterar el combate. */
(function () {
'use strict';
const base='assets/backgrounds/menu-islas/';
const arenas={bosque:{nombre:'Bosque',mapa:'planta',archivo:'bosque-original.webp'},glaciar:{nombre:'Glaciar',mapa:'hielo',archivo:'glaciar.webp'},ruinas:{nombre:'Ruinas',mapa:'fantasma',archivo:'ruinas-velas.webp',fade:'ruinas.webp'},volcan:{nombre:'Volcán',mapa:'fuego',archivo:'volcan.webp'}};
const spots={"glaciar": [{"key": "bosque", "x": 32.5, "y": 31.0, "w": 13.0, "h": 12.5}, {"key": "ruinas", "x": 71.2, "y": 20.5, "w": 15.5, "h": 15.5}, {"key": "volcan", "x": 30.0, "y": 60.0, "w": 12.0, "h": 15.5}], "bosque": [{"key": "glaciar", "x": 31.7, "y": 30.5, "w": 15, "h": 17}, {"key": "ruinas", "x": 71.8, "y": 21.5, "w": 16, "h": 18}, {"key": "volcan", "x": 28.4, "y": 58, "w": 17, "h": 22}], "volcan": [{"key": "bosque", "x": 32, "y": 36.5, "w": 14, "h": 17}, {"key": "glaciar", "x": 72.5, "y": 21, "w": 14, "h": 15}, {"key": "ruinas", "x": 30.5, "y": 65, "w": 14, "h": 16}], "ruinas": [{"key": "bosque", "x": 33.2, "y": 32, "w": 14, "h": 15}, {"key": "glaciar", "x": 72, "y": 20.5, "w": 16, "h": 16}, {"key": "volcan", "x": 30.5, "y": 60, "w": 13, "h": 18}]};
const pets={
143:['Snorlax',18.1,8,1],149:['Dragonite',19.2,8,-1],130:['Gyarados',22.3,10,-1,true],6:['Charizard',24.6,10,-1],9:['Blastoise',17.2,8,-1],3:['Venusaur',16.5,9,-1],150:['Mewtwo',18.8,8,-1],250:['Ho-Oh',25.2,10,1,true],1008:['Miraidon',21.9,9,-1,true],133:['Eevee',5.7,3.9,1],25:['Pikachu',6.1,3.9,1],197:['Umbreon',7.1,4,1],1:['Bulbasaur',5.5,4,1],4:['Charmander',6.5,4,1],7:['Squirtle',5.9,4,1]};
const route=[{x:57.8,y:59.3,wait:2.5,d:4},{x:68.1,y:59,wait:2,d:3.6},{x:68.8,y:52.5,wait:1.7,d:3.6},{x:61.2,y:50.5,wait:1.6,d:3.2},{x:57.2,y:54.8,wait:1.3,d:2.9}];
const period=route.reduce((a,p)=>a+p.wait+p.d,0);
function position(time){let t=((time%period)+period)%period;for(let i=0;i<route.length;i++){const a=route[i],b=route[(i+1)%route.length],prev=route[(i+route.length-1)%route.length];const face=Math.abs(a.x-prev.x)>.1?Math.sign(a.x-prev.x):1;if(t<a.wait)return{x:a.x,y:a.y,walking:false,face};t-=a.wait;if(t<a.d){const u=t/a.d,ease=u*u*(3-2*u);return{x:a.x+(b.x-a.x)*ease,y:a.y+(b.y-a.y)*ease,walking:true,face:Math.sign(b.x-a.x)||face};}t-=a.d;}return{x:route[0].x,y:route[0].y,walking:false,face:1};}
function iniciar(){
 const vista=document.getElementById('vistaMenu'),container=vista?.querySelector('.menu-container');
 if(!container||vista.querySelector('.mi-islas-scene'))return;
 const scene=document.createElement('div');scene.className='mi-islas-scene';scene.setAttribute('aria-label','Islas de la portada');
 scene.innerHTML='<div class="mi-islas-detail"></div><div class="mi-islas-fade"></div><div class="mi-islas-actor mi-islas-trainer"><div class="mi-islas-shadow"></div><img alt="Entrenador"></div><div class="mi-islas-actor mi-islas-pet"><div class="mi-islas-shadow"></div><img alt=""></div><div class="mi-release-fx" hidden aria-hidden="true"><div class="mi-release-orb"><i class="upper"></i><i class="lower"></i><b class="clasp"></b></div><div class="mi-release-light"></div><div class="mi-release-bloom"></div>'+Array.from({length:14},()=>'<i class="mi-release-spark"></i>').join('')+'</div>'+Array.from({length:3},()=>'<button type="button" class="mi-islas-link"><span></span></button>').join('');
 // Velas encendidas de Ruinas: capa visual sobre ruinas-velas.webp (solo visible con data-arena="ruinas").
 // [x%, y% de la base de la llama, ancho y alto de la llama en cqw, tamano del halo en cqw, duracion de llama, duracion de halo, retardo, lejana]
 const VELAS_RUINAS=[
  {x:53.59,y:38.00,fw:1.05,fh:1.46,halo:3.4,fd:2.35,hd:3.2,dl:-.35},
  {x:54.13,y:38.00,fw:.64,fh:.98,halo:2.5,fd:2.75,hd:3.7,dl:-1.1},
  {x:80.06,y:37.20,fw:.66,fh:1.10,halo:2.8,fd:2.55,hd:3.5,dl:-.6},
  {x:80.60,y:36.56,fw:.72,fh:1.16,halo:3.0,fd:2.95,hd:4.0,dl:-1.7},
  {x:48.08,y:55.37,fw:.86,fh:1.60,halo:3.8,fd:2.65,hd:3.3,dl:-.9},
  {x:49.52,y:56.85,fw:.72,fh:1.10,halo:2.9,fd:3.05,hd:3.9,dl:-2.1},
  {x:86.41,y:56.22,fw:.74,fh:1.14,halo:2.9,fd:2.45,hd:3.6,dl:-1.45},
  {x:87.78,y:54.94,fw:.90,fh:1.38,halo:3.6,fd:2.85,hd:3.4,dl:-.15},
  {x:11.62,y:36.10,fw:.42,fh:.72,halo:1.9,fd:3.2,hd:4.2,dl:-.8,far:1},
  {x:40.30,y:69.25,fw:.30,fh:.55,halo:1.4,fd:3.5,hd:4.6,dl:-2.0,far:1},
  {x:98.26,y:61.95,fw:.28,fh:.52,halo:1.3,fd:3.4,hd:4.4,dl:-2.6,far:1}
 ];
 const velasRuinas=document.createElement('div');velasRuinas.className='mi-velas';velasRuinas.setAttribute('aria-hidden','true');
 VELAS_RUINAS.forEach(v=>{
  const el=document.createElement('span');el.className='mi-vela'+(v.far?' mi-vela-lejos':'');
  for(const [k,val] of [['--x',v.x+'%'],['--y',v.y+'%'],['--fw',v.fw],['--fh',v.fh],['--halo',v.halo],['--fd',v.fd+'s'],['--hd',v.hd+'s'],['--fn',(v.fd*.72).toFixed(2)+'s'],['--dl',v.dl+'s']])el.style.setProperty(k,val);
  el.innerHTML='<i class="mi-vela-luz"></i><i class="mi-vela-halo"></i>'+(v.far?'':'<i class="mi-vela-llama"></i>');
  velasRuinas.appendChild(el);
 });
 scene.insertBefore(velasRuinas,scene.children[2]);
 // Fondo de la misma isla para proporciones extremas: nunca dejar visible la portada antigua.
 const backdrop=document.createElement('div');backdrop.className='mi-islas-backdrop';backdrop.setAttribute('aria-hidden','true');
 vista.insertBefore(backdrop,container);vista.insertBefore(scene,container);vista.classList.add('mi-islas-activo');
 const tools=document.createElement('div');tools.className='mi-islas-tools';
 tools.innerHTML='<div class="mi-islas-row"><label for="miIslasMascota">Acompañante</label><select id="miIslasMascota"><option value="none">Sin acompañante</option></select></div><div class="mi-islas-row"><span class="mi-islas-label" aria-live="polite"></span><button type="button" data-mi-islas-volver hidden>Volver a mi arena</button><button type="button" data-mi-islas-cambiar>Cambiar arena</button></div>';
 container.append(tools);
 const fade=scene.querySelector('.mi-islas-fade');let fadeAnim=null;
 const trainer=scene.querySelector('.mi-islas-trainer'),pet=scene.querySelector('.mi-islas-pet'),trainerImg=trainer.querySelector('img'),petImg=pet.querySelector('img'),links=[...scene.querySelectorAll('.mi-islas-link')],select=tools.querySelector('select'),label=tools.querySelector('.mi-islas-label'),volver=tools.querySelector('[data-mi-islas-volver]'),cambiar=tools.querySelector('[data-mi-islas-cambiar]');
 for(const [id,p] of Object.entries(pets)){const o=document.createElement('option');o.value=id;o.textContent=p[0];select.append(o);}
 let petId='143';try{petId=localStorage.getItem('menuIslasAcompanante')||petId;}catch{}if(petId!=='none'&&!pets[petId])petId='143';select.value=petId;
 let actual='bosque',equipped=null,shown=false,time=0,last=0,frame=0;const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 // Audio de la portada: respeta los dos controles de sonido existentes.
 const releaseFX=scene.querySelector('.mi-release-fx');
 let releaseActive=false,releaseVersion=0,releaseTimers=[],cryAudio=null;
 const openingAudio=new Audio('assets/sounds/ui/acompanante-salida-rapida.mp3');
 openingAudio.preload='auto';
 // Preload the short cries while the menu is open to minimise playback delay.
 const cryCache=new Map(Object.keys(pets).map(id=>{const a=new Audio('assets/sounds/cries/'+id+'.ogg');a.preload='auto';return [id,a];}));
 function volumeFor(kind){
   const value=kind==='pokemon'?window._volumenPokemonActual:window._volumenEfectosActual;
   if(typeof value==='number'&&Number.isFinite(value))return Math.max(0,Math.min(1,value));
   try{const saved=localStorage.getItem(kind==='pokemon'?'volumenPokemon':'volumenEfectos');if(saved!==null&&Number.isFinite(Number(saved)))return Math.max(0,Math.min(1,Number(saved)/100*.20));}catch{}
   return .10;
 }
 function stopAudio(a){if(a){try{a.pause();a.currentTime=0;}catch{}}}
 function tryPlay(a,volume){if(!volume)return;try{a.volume=volume;const promise=a.play();if(promise?.catch)promise.catch(()=>{});}catch{}}
 function cancelRelease(){
   releaseVersion++;releaseTimers.forEach(clearTimeout);releaseTimers=[];
   releaseActive=false;stopAudio(openingAudio);stopAudio(cryAudio);cryAudio=null;
   releaseFX.hidden=true;releaseFX.classList.remove('active');pet.classList.remove('mi-releasing');
 }
 function summon(){
   cancelRelease();updatePet();
   if(petId==='none'||!shown){render();return;}
   const id=petId,token=releaseVersion,p=position(time),f=position(Math.max(0,time-.70)),spec=pets[id];
   const tx=Math.min(79.4,Math.max(59,f.x+spec[2])),ty=f.y+1,sx=p.x+1.6*p.face,sy=p.y-5.3,oy=ty-1.6;
   releaseFX.dataset.capture=['150','250','1008'].includes(id)?'legendary':'standard';
   pet.hidden=true;releaseActive=true;
   for(const [k,v] of Object.entries({sx:sx+'%',sy:sy+'%',mx:(sx+tx)/2+'%',my:(Math.min(sy,oy)-5.8)+'%',tx:tx+'%',ty:ty+'%',oy:oy+'%',diameter:Math.max(5.5,Math.min(15,spec[1]*.62))+'cqw'}))releaseFX.style.setProperty('--'+k,v);
   releaseFX.querySelectorAll('.mi-release-spark').forEach((el,i)=>{const a=i/14*Math.PI*2,r=2.7+Math.sin(i*3.1)*.8;el.style.setProperty('--dx',Math.cos(a)*r+'cqw');el.style.setProperty('--dy',Math.sin(a)*r*.8-2.2+'cqw');el.style.setProperty('--spark',(i%3===0?.32:.19)+'cqw');el.style.setProperty('--delay',(.39+(i%4)*.025)+'s');});
   releaseFX.hidden=false;void releaseFX.offsetWidth;releaseFX.classList.add('active');
   // The short, attenuated release audio is started directly by the user gesture.
   cryAudio=cryCache.get(id);
   tryPlay(openingAudio,volumeFor('efectos'));
   releaseTimers.push(setTimeout(()=>{if(token!==releaseVersion)return;pet.hidden=false;pet.classList.add('mi-releasing');render();},reduce.matches?50:410));
   // Stop the opening sound first: the Pokémon cry never overlaps it.
   releaseTimers.push(setTimeout(()=>{if(token!==releaseVersion||!shown)return;stopAudio(openingAudio);tryPlay(cryAudio,volumeFor('pokemon'));},560));
   releaseTimers.push(setTimeout(()=>{if(token!==releaseVersion)return;releaseFX.hidden=true;releaseFX.classList.remove('active');pet.classList.remove('mi-releasing');releaseActive=false;render();},1150));
 }

 const realArena=()=>{try{const id=window.Logros?.mapaSeleccionado?.();if(id)return id;}catch{}try{const id=localStorage.getItem('pktft_mapa_v1');if(id)return id;}catch{}try{return window.PerfilUsuario?.datos()?.mapa||'auto';}catch{return 'auto';}};
 const keyFor=id=>Object.keys(arenas).find(k=>arenas[k].mapa===id)||'bosque';
 function resize(){
 const {width,height}=vista.getBoundingClientRect();
 if(width<=0||height<=0)return;
 const aspect=width/height;
 // En ventanas normales, cubrir sin estirar. Para móviles verticales y ultrapanorámicos,
 // limitar el recorte; los márgenes se rellenan con la misma isla, no con la portada antigua.
 const w=aspect>=1.30&&aspect<=2.50?Math.max(width,height*16/9):Math.min(width,height*16/9);
 scene.style.width=w+'px';scene.style.height=w*9/16+'px';
 }
 // ISLAS_SIN_POPOUT_V2: esperar al fondo y las islas de detalle.
 let tokenArranque=0,esperaAspecto=0,esperaAspectoIntentos=0;
 function programarEsperaAspecto(){if(esperaAspecto)return;if(esperaAspectoIntentos++>60)return;esperaAspecto=setTimeout(()=>{esperaAspecto=0;refresh();},120);}
 function revelarPortada(key){
   const arranque=window.MenuIslasArranque;
   if(!arranque||!document.documentElement.classList.contains('mi-islas-arranque'))return;
   const token=++tokenArranque;
   arranque.cargar(key).then(()=>{
     if(token!==tokenArranque)return;
     // El mismo fotograma contiene paisaje, detalle y dimensiones definitivas.
     resize();
     requestAnimationFrame(()=>requestAnimationFrame(()=>{
       if(token!==tokenArranque)return;
       arranque.mostrar();arranque.precargar();
     }));
   });
 }
 function updateLabel(){const key=keyFor(equipped);label.textContent=(actual===key?(arenas[actual].mapa===equipped?'Arena equipada · ':'Portada · '):'Visitando · ')+arenas[actual].nombre;volver.hidden=actual===key;}
 function choose(key){if(!arenas[key])return;if(key!==actual){cancelRelease();updatePet();}
 if(key!==actual&&shown&&!reduce.matches&&typeof fade.animate==='function'){fadeAnim?.cancel();fade.dataset.arena=actual;fade.style.backgroundImage='url("'+base+(arenas[actual].fade||arenas[actual].archivo)+'")';fadeAnim=fade.animate([{opacity:1},{opacity:0}],{duration:500,easing:'ease-in-out'});}
 actual=key;scene.dataset.arena=key;scene.style.backgroundImage='url("'+base+arenas[key].archivo+'")';
 /* PORTADA_F5_V1 */
 vista.querySelectorAll('.menu-bg img').forEach(img=>{const src=base+arenas[key].archivo;if(img.getAttribute('src')!==src)img.src=src;});backdrop.style.backgroundImage='url("'+base+(key==='bosque'?'bosque.webp':arenas[key].archivo)+'")';for(let i=0;i<links.length;i++){const b=links[i],s=spots[key][i];for(const [n,v] of [['left',s.x],['top',s.y],['width',s.w],['height',s.h]])b.style.setProperty('--'+n,v+'%');b.setAttribute('aria-label','Visitar '+arenas[s.key].nombre);b.querySelector('span').textContent=arenas[s.key].nombre;b.onclick=()=>choose(s.key);}updateLabel();revelarPortada(key);}
 function updatePet(){pet.hidden=petId==='none';if(!pet.hidden){petImg.onerror=()=>{petImg.onerror=null;petImg.src='assets/sprites/pokemon/'+petId+'.webp';};petImg.src='assets/sprites/pokemon/'+petId+'.gif';petImg.alt=pets[petId][0];}}
 select.addEventListener('change',()=>{petId=select.value;try{localStorage.setItem('menuIslasAcompanante',petId);}catch{}summon();});
 volver.onclick=()=>choose(keyFor(equipped));
 cambiar.onclick=()=>{if(window.PerfilUsuario?.abrir)window.PerfilUsuario.abrir('apariencia','arenas');else document.getElementById('miBtnMiAvatar')?.click();};
 function refresh(){const bounds=vista.getBoundingClientRect();const active=!document.hidden&&bounds.width>0&&bounds.height>0&&vista.classList.contains('activa')&&!document.body.classList.contains('mi-modos')&&!document.documentElement.classList.contains('intro-pendiente')&&getComputedStyle(vista).display!=='none';
 if(!active){if(esperaAspecto){clearTimeout(esperaAspecto);esperaAspecto=0;}if(shown){cancelRelease();updatePet();}shown=false;if(frame){cancelAnimationFrame(frame);frame=0;}return;}
 const id=realArena();if(id!==equipped||!shown){equipped=id;choose(keyFor(id));}
 try{const perfil=window.PerfilUsuario?.datos()||{};const avatar=(typeof avatarJugador!=='undefined'&&avatarJugador)||perfil.avatar||'rojo';let src=window.AspectoAvatar?.rutaLocal(avatar)||'';const esperaPendiente=!src&&window.AspectoAvatar?.pendiente?.(avatar);if(!src&&!esperaPendiente)src=window.rutaSpriteEntrenador?.(avatar)||'';if(src){esperaAspectoIntentos=0;if(trainerImg.getAttribute('src')!==src){trainer.hidden=false;trainerImg.onerror=()=>{trainer.hidden=true;};trainerImg.src=src;}}else if(esperaPendiente){if(!trainer.hidden)trainer.hidden=true;programarEsperaAspecto();}}catch{}
 resize();shown=true;if(!frame){last=performance.now();frame=requestAnimationFrame(tick);} }
 function draw(el,p,t,isPet){const spec=pets[petId]||pets[143],depth=.76+(p.y-49)*.024,feet=isPet?spec[1]:14.5,pulse=p.walking?Math.sin(t*(isPet?19:16)):0,sway=p.walking?Math.sin(t*8):0,floating=isPet&&spec[4],lift=floating?(-4.5-2*Math.sin(t*2.7)):0;for(const [k,v] of Object.entries({x:p.x+'%',y:p.y+'%',h:feet*depth+'%',face:p.face*(isPet?spec[3]:1),bounce:lift-Math.abs(pulse)*(isPet?(spec[1]>12?1.6:6):2.2)+'%',lean:sway*(isPet?(spec[1]>12?.8:3):1.7)+'deg'}))el.style.setProperty('--'+k,v);el.style.zIndex=Math.round(p.y*10);}
 function render(){const p=position(time),f=position(Math.max(0,time-.70)),spec=pets[petId]||pets[143];draw(trainer,p,time,false);if(!pet.hidden)draw(pet,{...f,x:Math.min(79.4,Math.max(59,f.x+spec[2])),y:f.y+1},time-.95,true);}
 function tick(now){frame=0;if(!shown)return;const dt=Math.min(.05,(now-last)/1000);last=now;if(!reduce.matches&&!releaseActive)time+=dt;render();frame=requestAnimationFrame(tick);}
 new MutationObserver(refresh).observe(vista,{attributes:true,attributeFilter:['class']});
 new MutationObserver(refresh).observe(document.body,{attributes:true,attributeFilter:['class']});
 new MutationObserver(refresh).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
 const cap=document.getElementById('profileCapsuleBtn');if(cap)new MutationObserver(refresh).observe(cap,{childList:true,subtree:true});
 if(typeof ResizeObserver==='function')new ResizeObserver(refresh).observe(vista);else window.addEventListener('resize',resize);
 window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);
 const menu=document.getElementById('menuPrincipal');if(menu)new MutationObserver(refresh).observe(menu,{attributes:true,attributeFilter:['class','style']});
 updatePet();trainer.hidden=true;equipped=realArena();choose(keyFor(equipped));refresh();render();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',iniciar);else iniciar();
})();
