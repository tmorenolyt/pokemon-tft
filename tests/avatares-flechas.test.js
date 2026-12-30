const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {ROOT,mundo}=require('./helpers');
test('Los sprites de partida son exactamente las nuevas vistas frontales y las anteriores están archivadas',()=>{
 const av=path.join(ROOT,'assets/avatars');
 for(const id of ['aventurero','aventurera']){
  const name='entrenador-'+id+'.webp';const base=fs.readFileSync(path.join(av,name));
  assert.deepEqual(base,fs.readFileSync(path.join(av,'defaults-nuevos',id+'-frontal.webp')));
  assert.notDeepEqual(base,fs.readFileSync(path.join(av,'reserva-defaults','sprites',name)));
 }
 assert.ok(fs.statSync(path.join(av,'entrenador-aventurero-victoria.webp')).size>0);
 assert.ok(fs.statSync(path.join(av,'entrenador-aventurera-derrota.webp')).size>0);
});
test('Ninguna ruta de victoria/derrota activa animaciones de los nuevos avatares',()=>{
 const c=mundo(['js/ui/menu.js'],{setTimeout(){},document:{readyState:'loading',addEventListener(){},querySelector(){return null;},querySelectorAll(){return[]},getElementById(){return null}}});
 for(const id of ['aventurero','aventurera']){
  const av=c.AVATARES_JUGADOR.find(a=>a.id===id);assert.equal(av.animaciones.length,0);assert.equal(av.reposoAnimado,false);
  const ruta=c.rutaSpriteEntrenador(id);assert.match(ruta,/default-2/);
  for(const a of ['victoria','derrota','reposo'])assert.equal(c.rutaSpriteEntrenador(id,a),ruta);
 }
 assert.equal(c.AVATARES_JUGADOR.length,44);assert.equal(c.avataresSeleccionables().length,2);
});
