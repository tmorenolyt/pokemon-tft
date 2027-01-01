'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),cp=require('node:child_process');
const root=__dirname, panel='js/ui/perfilPanel.js';
function patch(s){
 if(!s.includes('// Avatar organización V5'))throw Error('Instala primero la organización del avatar V5.');
 for(const [a,b] of [
  ["const indices=k==='style'?[1,2,3,4,5,6]:lista.map((_,i)=>i);","const indices=k==='style'?[6,1,2,3,4,5]:lista.map((_,i)=>i);"],
  ["        mostrarAviso('✅ Cambios guardados');","        if(tabActiva!=='avatares') mostrarAviso('✅ Cambios guardados');"]
 ]){
  if(s.includes(b))continue;
  if(s.split(a).length!==2)throw Error('Versión incompatible del editor. No se modificará el juego.');
  s=s.replace(a,b);
 }
 new vm.Script(s);return s;
}
function install(){
 const originals=new Map();let changed=false;
 try{
  for(const n of [panel,'index.html','tools/build-bundle.js'])if(!fs.existsSync(path.join(root,n)))throw Error('Extrae el ZIP en la carpeta principal del juego.');
  const old=fs.readFileSync(path.join(root,panel),'utf8'),next=patch(old);
  if(old===next){console.log('La corrección ya está instalada.');return;}
  for(const n of [panel,'index.html','js/bundle.js','js/bundle.js.br','js/bundle.js.gz','css/bundle.css','css/bundle.css.br','css/bundle.css.gz']){
   const p=path.join(root,n);const b=fs.existsSync(p)?fs.readFileSync(p):null;originals.set(n,b);
   if(b!==null){const backup=path.join(root,'_revision','avatar-guardado-peinado',n);fs.mkdirSync(path.dirname(backup),{recursive:true});if(!fs.existsSync(backup))fs.writeFileSync(backup,b);}
  }
  changed=true;fs.writeFileSync(path.join(root,panel),next);
  const build=cp.spawnSync(process.execPath,[path.join(root,'tools/build-bundle.js')],{cwd:root,stdio:'inherit'});
  if(build.error||build.status!==0)throw Error('No se pudo recompilar.');
  console.log('Mi avatar actualizado. Abre el juego y pulsa Ctrl+F5.');
 }catch(e){if(changed)for(const [n,b] of originals){const p=path.join(root,n);if(b===null){if(fs.existsSync(p))fs.unlinkSync(p);}else fs.writeFileSync(p,b);}console.error(e.message);process.exitCode=1;}
}
if(require.main===module)install();
module.exports={patch};
