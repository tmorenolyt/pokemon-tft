'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=__dirname,jsRel='js/ui/avatarRopaV2.js',idxRel='index.html',marker='// Pulido de sisas y perfiles V8';
function patch(s,fragment){
 if(s.includes(marker))return s;
 const a=s.indexOf('// Adaptación del compositor de la camiseta sin mangas:'),b=s.indexOf('function applyClothes(',a);
 if(a<0||b<0||!s.slice(a,b).includes('function removeTankSleeves'))throw Error('Instala primero la corrección de camiseta sin mangas.');
 s=s.slice(0,a)+fragment+'\n'+s.slice(b);
 const old='g.drawImage(garment,0,0);return c;';
 if(s.split(old).length!==2)throw Error('Versión incompatible del compositor.');
 s=s.replace(old,'g.drawImage(clothes===1?tankForegroundGarment(sex,garment):garment,0,0);return c;');
 new vm.Script(s);return s;
}
function install(){
 const js=path.join(root,jsRel),idx=path.join(root,idxRel);
 let oldJS,oldIndex,modified=false;
 try{
  for(const p of [js,idx])if(!fs.existsSync(p))throw Error('Extrae todo el ZIP junto a index.html.');
  oldJS=fs.readFileSync(js,'utf8');oldIndex=fs.readFileSync(idx,'utf8');
  const next=patch(oldJS,fs.readFileSync(path.join(root,'avatar-mangas-pulido','brazos.js.txt'),'utf8'));
  const re=/(src="js\/ui\/avatarRopaV2\.js)(?:\?[^"]*)?"/;
  if(!re.test(oldIndex))throw Error('No se encuentra el editor activo de ropa.');
  const html=oldIndex.replace(re,'$1?v=8-perfiles"');
  if(next===oldJS&&html===oldIndex){console.log('La corrección ya está instalada.');return;}
  for(const [rel,content] of [[jsRel,oldJS],[idxRel,oldIndex]]){const b=path.join(root,'_revision','avatar-mangas-pulido',rel);fs.mkdirSync(path.dirname(b),{recursive:true});if(!fs.existsSync(b))fs.writeFileSync(b,content);}
  modified=true;fs.writeFileSync(js,next);fs.writeFileSync(idx,html);
  console.log('Sisas y perfiles corregidos. Abre el juego y pulsa Ctrl+F5.');
 }catch(e){if(modified){fs.writeFileSync(js,oldJS);fs.writeFileSync(idx,oldIndex);}console.error(e.message);process.exitCode=1;}
}
if(require.main===module)install();
module.exports={patch};
