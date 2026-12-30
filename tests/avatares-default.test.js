const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {ROOT,mundo}=require('./helpers');
function entorno(perfil){
 const storage=new Map();if(perfil){storage.set('pktft_perfil_v1',JSON.stringify(perfil));storage.set('avatarJugador',perfil.avatar);}
 const c=mundo(['js/ui/menu.js'],{setTimeout(){},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)},document:{readyState:'loading',addEventListener(){},querySelector(){return null;},querySelectorAll(){return[]},getElementById(){return null}}});
 vm.runInContext(fs.readFileSync(path.join(ROOT,'js/ui/perfilPanel.js'),'utf8'),c);return {c,storage};
}
test('Los 44 recursos siguen resolviéndose pero solo hay dos seleccionables',()=>{
 const {c}=entorno();assert.equal(c.AVATARES_JUGADOR.length,44);assert.equal(Array.from(c.avataresSeleccionables(),a=>a.id).join(','),'aventurero,aventurera');assert.match(c.rutaSpriteEntrenador('ninja'),/entrenador-ninja/);assert.match(c.rutaSpriteEntrenador('rojo'),/entrenador-rojo/);
});
test('Migración por género conserva el ID anterior, nombre, frase, arena y otros datos',()=>{
 const anterior={nombre:'TmorenoL',avatar:'cientifica',sexo:'mujer',frase:'Hola',mapa:'hielo',colorBorde:'#ffffff',datoFuturo:42};const {c,storage}=entorno(anterior);const saved=JSON.parse(storage.get('pktft_perfil_v1'));
 assert.deepEqual(saved,{...anterior,avatar:'aventurera'});assert.equal(c.PerfilUsuario.datos().avatar,'aventurera');assert.equal(storage.get('avatarJugador'),'aventurera');assert.equal(storage.get('pktft_avatar_perfil_reserva_v1'),'cientifica');
});
test('La cuenta nueva no se crea ni se marca como completada antes de la bienvenida',()=>{
 const {c,storage}=entorno();assert.equal(c.PerfilUsuario.datos().avatar,'aventurero');assert.equal(storage.has('pktft_perfil_v1'),false);
});
test('Los perfiles base ya existentes no se reescriben y la selección se conserva',()=>{
 const perfil={nombre:'Toni',avatar:'aventurero',sexo:'hombre',frase:'Hola'};const {storage}=entorno(perfil);assert.equal(storage.get('pktft_perfil_v1'),JSON.stringify(perfil));assert.equal(storage.has('pktft_avatar_perfil_reserva_v1'),false);
});
test('Los dos retratos y las cuatro vistas son los nuevos recursos; originales guardados',()=>{
 const a=path.join(ROOT,'assets/avatars');for(const id of ['aventurero','aventurera']){for(const v of ['frontal','izquierda','derecha','posterior','retrato'])assert.ok(fs.statSync(path.join(a,'defaults-nuevos',id+'-'+v+'.webp')).size>1000);for(const [dest,src] of [['jugador/'+id+'.webp',id+'-retrato.webp'],['personajes/'+id+'full.webp',id+'-frontal.webp']]){assert.deepEqual(fs.readFileSync(path.join(a,dest)),fs.readFileSync(path.join(a,'defaults-nuevos',src)));assert.ok(fs.statSync(path.join(a,'reserva-defaults',dest)).size>1000);}}
});
