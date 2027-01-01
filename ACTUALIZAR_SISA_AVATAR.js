'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=__dirname,jsRel='js/ui/avatarRopaV2.js',idxRel='index.html';
function patch(s){
 if(!s.includes('const tankArms=['))throw Error('Instala primero la corrección de camiseta sin mangas.');
 for(const [a,b] of [
 ['L 175 392 Q 174 376 180 360 Q 186 345 195 326 Q 205 302 194 287 Z','L 175 392 Q 174 376 180 360 Q 184 350 193 344 Q 202 333 202 318 Q 204 300 194 287 Z'],
 ['L 172 392 Q 173 374 179 355 Q 188 336 197 319 Q 203 300 195 288 Z','L 172 392 Q 173 374 179 355 Q 184 347 193 343 Q 203 332 203 317 Q 205 300 195 288 Z']
 ]){
  if(s.includes(b))continue;
  if(s.split(a).length!==2)throw Error('Versión incompatible de brazos. No se modificará el juego.');
  s=s.replace(a,b);
 }
 new vm.Script(s);return s;
}
function install(){
 const js=path.join(root,jsRel),idx=path.join(root,idxRel);
 let oldJS,oldIndex,modified=false;
 try{
  for(const p of [js,idx])if(!fs.existsSync(p))throw Error('Extrae el ZIP junto a index.html.');
  oldJS=fs.readFileSync(js,'utf8');oldIndex=fs.readFileSync(idx,'utf8');
  const next=patch(oldJS),re=/(src="js\/ui\/avatarRopaV2\.js)(?:\?[^"]*)?"/;
  if(!re.test(oldIndex))throw Error('No se encuentra el editor activo de ropa.');
  const html=oldIndex.replace(re,'$1?v=7-sisa"');
  if(next===oldJS&&html===oldIndex){console.log('La corrección ya está instalada.');return;}
  for(const [rel,content] of [[jsRel,oldJS],[idxRel,oldIndex]]){const b=path.join(root,'_revision','avatar-sisa',rel);fs.mkdirSync(path.dirname(b),{recursive:true});if(!fs.existsSync(b))fs.writeFileSync(b,content);}
  modified=true;fs.writeFileSync(js,next);fs.writeFileSync(idx,html);
  console.log('Sisa corregida. Abre el juego y pulsa Ctrl+F5.');
 }catch(e){if(modified){fs.writeFileSync(js,oldJS);fs.writeFileSync(idx,oldIndex);}console.error(e.message);process.exitCode=1;}
}
if(require.main===module)install();
module.exports={patch};
