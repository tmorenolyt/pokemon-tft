'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=__dirname,jsRel='js/ui/avatarRopaV2.js',idxRel='index.html';
function patch(s){
 if(!s.includes('function tankForegroundGarment(sex,garment)'))throw Error('Instala primero el pulido de sisas y perfiles.');
 const old="if(sex===1)g.fill(new Path2D('M 180 334 L 187 334 Q 193 337 192 341 Q 190 344 189 348 L 180 348 Z'));";
 const next=old+"\n else g.fill(new Path2D('M 176 338 L 184 338 Q 190 341 190 345 Q 188 349 187 354 L 176 354 Z'));";
 if(s.includes(next))return s;
 if(s.split(old).length!==2)throw Error('Versión incompatible del editor.');
 s=s.replace(old,next);new vm.Script(s);return s;
}
function install(){
 const js=path.join(root,jsRel),idx=path.join(root,idxRel);
 let oldJS,oldIndex,modified=false;
 try{
  for(const p of [js,idx])if(!fs.existsSync(p))throw Error('Extrae todo el ZIP junto a index.html.');
  oldJS=fs.readFileSync(js,'utf8');oldIndex=fs.readFileSync(idx,'utf8');
  const next=patch(oldJS),re=/(src="js\/ui\/avatarRopaV2\.js)(?:\?[^"]*)?"/;
  if(!re.test(oldIndex))throw Error('No se encuentra el editor activo de ropa.');
  const html=oldIndex.replace(re,'$1?v=9-sisa-chico"');
  if(next===oldJS&&html===oldIndex){console.log('La corrección ya está instalada.');return;}
  for(const [rel,content] of [[jsRel,oldJS],[idxRel,oldIndex]]){const b=path.join(root,'_revision','avatar-sisa-chico',rel);fs.mkdirSync(path.dirname(b),{recursive:true});if(!fs.existsSync(b))fs.writeFileSync(b,content);}
  modified=true;fs.writeFileSync(js,next);fs.writeFileSync(idx,html);
  console.log('Sisa del chico redondeada. Abre el juego y pulsa Ctrl+F5.');
 }catch(e){if(modified){fs.writeFileSync(js,oldJS);fs.writeFileSync(idx,oldIndex);}console.error(e.message);process.exitCode=1;}
}
if(require.main===module)install();
module.exports={patch};
