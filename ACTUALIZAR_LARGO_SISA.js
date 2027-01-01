'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=__dirname,jsRel='js/ui/avatarRopaV2.js',idxRel='index.html';
function patch(s){
 if(!s.includes('function tankForegroundGarment(sex,garment)'))throw Error('Instala primero el pulido de sisas y perfiles.');
 const pairs=[
 ["M 575 279 L 588 279 L 588 348 L 556 348 L 558 302 Q 560 287 575 279 Z","M 588 295 L 588 348 L 556 348 L 558 305 Q 572 307 577 299 Q 581 295 588 295 Z"],
 ["M 753 279 L 767 279 Q 778 285 781 300 L 783 348 L 753 348 Z","M 753 295 Q 761 295 765 299 Q 770 307 783 305 L 783 348 L 753 348 Z"]
 ];
 for(const [old,next] of pairs){
  if(s.split(next).length===2 && !s.includes(old))continue;
  if(s.split(old).length!==2 || s.includes(next))throw Error('Versión incompatible del editor.');
  s=s.replace(old,next);
 }
 new vm.Script(s);return s;
}
function install(){
 const js=path.join(root,jsRel),idx=path.join(root,idxRel);
 let oldJS,oldIndex,modified=false;
 try{
  for(const p of [js,idx])if(!fs.existsSync(p))throw Error('Extrae todo el ZIP junto a index.html.');
  oldJS=fs.readFileSync(js,'utf8');oldIndex=fs.readFileSync(idx,'utf8');
  const next=patch(oldJS),re=/(src="js\/ui\/avatarRopaV2\.js)(?:\?[^"]*)?"/;
  if(!re.test(oldIndex))throw Error('No se encuentra el editor activo de ropa.');
  const html=oldIndex.replace(re,'$1?v=10-sisa-largo"');
  if(next===oldJS&&html===oldIndex){console.log('La corrección ya está instalada.');return;}
  for(const [rel,content] of [[jsRel,oldJS],[idxRel,oldIndex]]){const b=path.join(root,'_revision','avatar-sisa-largo',rel);fs.mkdirSync(path.dirname(b),{recursive:true});if(!fs.existsSync(b))fs.writeFileSync(b,content);}
  modified=true;fs.writeFileSync(js,next);fs.writeFileSync(idx,html);
  console.log('Ribetes laterales de chico y chica corregidos. Abre el juego y pulsa Ctrl+F5.');
 }catch(e){if(modified){fs.writeFileSync(js,oldJS);fs.writeFileSync(idx,oldIndex);}console.error(e.message);process.exitCode=1;}
}
if(require.main===module)install();
module.exports={patch};
