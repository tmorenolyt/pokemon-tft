'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=__dirname,jsRel='js/ui/avatarRopaV2.js',idxRel='index.html',marker='// Adaptación del compositor de la camiseta sin mangas: seis siluetas por modelo.';
function patch(s,fragment){
 if(s.includes(marker))return s;
 const fn=s.indexOf('function applyClothes('),start=s.indexOf(' if(clothes===1){',fn),end=s.indexOf(' }else if(clothes>=2){',start);
 if(fn<0||start<0||end<0||!s.slice(start,end).includes('shoulderPaths'))throw Error('Versión incompatible del editor de ropa.');
 s=s.slice(0,start)+' if(clothes===1){removeTankSleeves(sex,base,g,gm);\n'+s.slice(end);
 s=s.replace('function applyClothes(',fragment+'\nfunction applyClothes(');
 new vm.Script(s);return s;
}
function install(){
 const js=path.join(root,jsRel),idx=path.join(root,idxRel);
 let oldJS,oldIndex,modified=false;
 try{
  for(const p of [js,idx])if(!fs.existsSync(p))throw Error('Extrae el ZIP junto a index.html. Requiere organización V5.');
  oldJS=fs.readFileSync(js,'utf8');oldIndex=fs.readFileSync(idx,'utf8');
  const next=patch(oldJS,fs.readFileSync(path.join(root,'avatar-mangas','brazos.js.txt'),'utf8'));
  const re=/(src="js\/ui\/avatarRopaV2\.js)(?:\?[^"]*)?"/;
  if(!re.test(oldIndex))throw Error('No se encuentra el editor activo de ropa V2.');
  const html=oldIndex.replace(re,'$1?v=6-mangas"');
  if(next===oldJS&&html===oldIndex){console.log('La corrección ya está instalada.');return;}
  for(const [rel,content] of [[jsRel,oldJS],[idxRel,oldIndex]]){const b=path.join(root,'_revision','avatar-mangas-v2',rel);fs.mkdirSync(path.dirname(b),{recursive:true});if(!fs.existsSync(b))fs.writeFileSync(b,content);}
  modified=true;fs.writeFileSync(js,next);fs.writeFileSync(idx,html);
  console.log('Camiseta sin mangas corregida. Abre el juego y pulsa Ctrl+F5.');
 }catch(e){if(modified){fs.writeFileSync(js,oldJS);fs.writeFileSync(idx,oldIndex);}console.error(e.message);process.exitCode=1;}
}
if(require.main===module)install();
module.exports={patch};
