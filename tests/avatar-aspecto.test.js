const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {ROOT,mundo}=require('./helpers');
const source=fs.readFileSync(path.join(ROOT,'js/ui/avatarAspecto.js'),'utf8');
function entorno(perfil){
 const store=new Map();if(perfil)store.set('pktft_perfil_v1',JSON.stringify(perfil));
 const c=mundo(['js/ui/menu.js'],{setTimeout(){},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)},document:{readyState:'loading',addEventListener(){},querySelector(){return null},querySelectorAll(){return[]},getElementById(){return null},createElement(){const node={width:0,height:0,getContext(){return {drawImage(){},getImageData(x,y,w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(){},clearRect(){},translate(){},scale(){}}},toDataURL(){return 'data:image/webp;base64,'+this.width+'x'+this.height}};return node}},Image:class{set src(v){this.complete=true;this.naturalWidth=1344;this.onload?.()}}});
 vm.runInContext(fs.readFileSync(path.join(ROOT,'js/ui/avatarAspectoDatos.js'),'utf8'),c);
 vm.runInContext(source,c);
 const original=fs.readFileSync(path.join(ROOT,'js/ui/perfilPanel.js'),'utf8');
 vm.runInContext(original.replace('window.PerfilUsuario = {',`window.__aspectTest = {
  iniciar(id){datos=Object.assign({},DEFECTOS,{avatar:id});draft=JSON.parse(JSON.stringify(datos));draft.aspecto=window.AspectoAvatar.normalizar(null);snapshotGuardado=JSON.stringify(pickCampos(draft));categoriaAspecto='base';vistaAspecto='cuerpo';},
  click(sel,dataset){onClick({target:{closest(s){return s===sel?{dataset}:null;}}});},
  sugerir(){tabActiva='avatares';sugerenciaCapasMostrada=false;mostrarNuevasCapas();},
  grupos:()=>GRUPOS,
  draft:()=>draft, ref:()=>referenciaAspecto, listar:renderAvatares, pendiente:cambiosPendientes, guardar:guardarCambios
 }; window.PerfilUsuario = {`),c);
 return {c,store,p:c.__aspectTest,A:c.AspectoAvatar};
}
function comprobarWebp(url,height){
 assert.match(url,/^data:image\/webp;base64,/);
 const b=Buffer.from(url.split(',')[1],'base64');
 assert.equal(b.toString('ascii',8,16),'WEBPVP8X');
 assert.ok(b[20]&0x10);
 assert.equal(b.readUIntLE(24,3)+1,350);
 assert.equal(b.readUIntLE(27,3)+1,height);
}
test('Todos los nuevos peinados son visibles incluso sin acceso a rutas de imágenes ni Canvas',async()=>{
 const {A,c}=entorno();
 c.document.createElement=()=>{throw Error('Canvas bloqueado por el origen del archivo')};
 c.Image=class{constructor(){throw Error('Carga externa bloqueada')}};
 let total=0;
 for(const [id,n] of [['aventurero',5],['aventurera',2]])for(const i of [...Array.from({length:n},(_,j)=>j+1),6]){
  assert.equal(A.disponible(id,'style',i),true);
  for(const view of ['frontal','izquierda','posterior','derecha']){
   comprobarWebp(await A.renderImage(id,{style:i},view,false),745);
   comprobarWebp(await A.renderImage(id,{style:i},view,true),310);
   total+=2;
  }
 }
 assert.equal(total,72);
 assert.equal(A.disponible('aventurera','style',3),false);
 assert.equal(A.categoriaDisponible('hair'),false);
 assert.equal(A.categoriaDisponible('clothes'),false);
});
test('Perfil conserva los cambios por avatar y solo aplica las opciones equipables',()=>{
 const {p,store}=entorno({nombre:'Toni',avatar:'aventurero',sexo:'hombre'});p.iniciar('aventurero');
 p.click('[data-aspecto-cat]',{aspectoCat:'style'});assert.match(p.listar(),/Corte clásico/);
 p.click('[data-aspecto-opcion]',{aspectoOpcion:'2'});assert.equal(p.draft().aspecto.aventurero.style,2);
 p.click('[data-aspecto-cat]',{aspectoCat:'hair'});assert.equal(p.draft().aspecto.aventurero.hair,0);
 assert.equal(p.pendiente(),true);p.guardar();
 const saved=JSON.parse(store.get('pktft_perfil_v1'));assert.equal(saved.aspecto.aventurero.style,2);assert.equal(saved.aspecto.aventurera.style,0);assert.equal(p.pendiente(),false);
 p.click('[data-aspecto-restablecer]',{});assert.equal(p.draft().aspecto.aventurero.style,1);
 p.iniciar('aventurera');p.click('[data-aspecto-cat]',{aspectoCat:'style'});assert.match(p.listar(),/Dos coletas/);assert.doesNotMatch(p.listar(),/Trenzas/);
 p.click('[data-aspecto-opcion]',{aspectoOpcion:'3'});assert.equal(p.draft().aspecto.aventurera.style,0);
});
test('Anterior perfil sin aspecto y valores inválidos se normalizan a los originales',()=>{
 const {A}=entorno();const raw=A.normalizar({aventurero:{style:5,hair:99,eyes:-1,skin:3},aventurera:{style:4,hair:2,expression:5}});
 assert.equal(raw.aventurero.style,5);assert.equal(raw.aventurero.hair,0);assert.equal(raw.aventurero.skin,3);assert.equal(raw.aventurera.style,4);assert.equal(raw.aventurera.hair,2);assert.equal(raw.aventurera.expression,undefined);
});
test('El sprite personalizado se obtiene solo para el avatar propio guardado',async()=>{
 const {A}=entorno({avatar:'aventurera',aspecto:{aventurera:{style:2,hair:1}}});
 assert.equal(A.rutaLocal('aventurero'),'');assert.equal(A.rutaLocal('aventurera'),'');await A.renderImage('aventurera',{style:2,hair:1},'frontal');
 assert.match(A.rutaLocal('aventurera'),/^data:image\/webp/);assert.equal(A.rutaLocal('aventurero'),'');
});

test('Ocho láminas WebP de juego tienen alfa real y la misma geometría',()=>{
 const dir=path.join(ROOT,'assets/avatars/personalizacion');
 for(const name of ['f-bob','f-coleta-alta','f-dos-coletas','f-melena-larga','f-trenzas','m-clasico','m-despeinado','m-rizado']){
  const b=fs.readFileSync(path.join(dir,name+'.webp'));
  assert.equal(b.toString('ascii',8,16),'WEBPVP8X',name);
  assert.ok(b[20]&0x10,name+' sin canal alfa');
  assert.equal(b.readUIntLE(24,3)+1,1672,name);assert.equal(b.readUIntLE(27,3)+1,941,name);
 }
});

test('El editor muestra los modelos nuevos sin modificar el perfil hasta guardar y conserva el original elegido',()=>{
 const original={nombre:'Toni',avatar:'aventurero',sexo:'hombre'};
 const {p,store}=entorno(original);p.iniciar('aventurero');p.sugerir();
 assert.equal(p.draft().aspecto.aventurero.style,1);
 assert.equal(p.draft().aspecto.aventurera.style,1);
 assert.deepEqual(JSON.parse(store.get('pktft_perfil_v1')),original);
 assert.equal(p.pendiente(),true);
 p.click('[data-aspecto-cat]',{aspectoCat:'style'});
 p.click('[data-aspecto-opcion]',{aspectoOpcion:'0'});
 p.guardar();p.sugerir();
 assert.equal(p.draft().aspecto.aventurero.style,0);
 assert.equal(JSON.parse(store.get('pktft_perfil_v1')).aspecto.versionCapas,1);
 const groups=JSON.parse(JSON.stringify(p.grupos()));
 assert.deepEqual(groups.map(g=>g.nombre),['Mi avatar','Perfil','Colección','Historial']);
 assert.deepEqual(groups.flatMap(g=>g.tabs).sort(),['avatares','perfil','titulo','insignias','arenas','emotes','marcos','efectos','historial'].sort());
});
