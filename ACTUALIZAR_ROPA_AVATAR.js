'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),cp=require('node:child_process');
const root=__dirname, panel=path.join(root,'js/ui/perfilPanel.js'),index=path.join(root,'index.html'),build=path.join(root,'tools/build-bundle.js'),addon=path.join(root,'js/ui/avatarRopaV1.js');
const marker='// Avatar ropa V1';
function replaceExact(s,a,b){if(s.includes(b))return s;if(s.split(a).length!==2)throw Error('Version de perfil incompatible. No se modifico el juego.');return s.replace(a,b);}
function patchPanel(s){
 if(s.includes(marker))return s;
 s=replaceExact(s,"const sel=look.style, lista=editor.opciones(id,'style');","const k=categoriaAspecto, sel=look[k]||0, lista=editor.opciones(id,k); "+marker+"\n        const titulo=editor.cats.find(c=>c[0]===k)?.[1]||'Personalización';");
 s=replaceExact(s,"const cards=[6,1,2,3,4,5,0].filter(i=>editor.disponible(id,'style',i)||sel===i).map(i=>{","const cards=(k==='style'?[6,1,2,3,4,5,0]:lista.map((_,i)=>i)).filter(i=>editor.disponible(id,k,i)||sel===i).map(i=>{");
 s=replaceExact(s,"const disponible=editor.disponible(id,'style',i);","const disponible=editor.disponible(id,k,i);");
 s=replaceExact(s,"<h2>Peinado</h2>","<h2>'+esc(titulo)+'</h2>");
 s=replaceExact(s,"+(id==='aventurera'?'<p class=\"aspecto-nota\">Más peinados próximamente.</p>':'');",";");
 s=replaceExact(s,"editor.renderImage(id,{style:Number(img.dataset.aspectoMini)},'frontal',true)","(editor.thumbnail?editor.thumbnail(id,{...editor.normalizar(draft.aspecto)[id],...(categoriaAspecto==='style'?{style:Number(img.dataset.aspectoMini)}:{style:editor.normalizar(draft.aspecto)[id].style||1,[categoriaAspecto]:Number(img.dataset.aspectoMini)})},categoriaAspecto):editor.renderImage(id,{style:Number(img.dataset.aspectoMini)},'frontal',true))");
 s=replaceExact(s,"draft.aspecto[draft.avatar][k] = i;","draft.aspecto[draft.avatar][k] = i;\n                if(k!=='style'&&draft.aspecto[draft.avatar].style===0)draft.aspecto[draft.avatar].style=1;");
 s=replaceExact(s,"draft.aspecto[draft.avatar] = {...editor.normalizar(null)[draft.avatar],style:1};","if(editor.thumbnail&&categoriaAspecto!=='base'){const k=categoriaAspecto;draft.aspecto[draft.avatar][k]=k==='style'?1:0;}else draft.aspecto[draft.avatar] = {...editor.normalizar(null)[draft.avatar],style:1};");
 return s;
}
function patchIndex(s){if(s.includes('js/ui/avatarRopaV1.js'))return s;const re=/(<script defer src="js\/ui\/avatarAspecto\.js[^"]*"\s*><\/script>)/;if(!re.test(s))throw Error('No se encontro el editor anterior en index.html.');return s.replace(re,'$1\n    <script defer src="js/ui/avatarRopaV1.js?v=1"></script>');}
if(require.main===module){
 let previousPanel,previousIndex,modified=false;
 try{
  for(const p of [panel,index,build,addon])if(!fs.existsSync(p))throw Error('Extrae el ZIP en la carpeta principal del juego, junto a index.html.');
  previousPanel=fs.readFileSync(panel,'utf8');previousIndex=fs.readFileSync(index,'utf8');
  const next=patchPanel(previousPanel.replace(/\r\n/g,'\n')),html=patchIndex(previousIndex);new vm.Script(next);new vm.Script(fs.readFileSync(addon,'utf8'));
  const backup=path.join(root,'_revision','avatar-ropa-v1');fs.mkdirSync(backup,{recursive:true});for(const [p,v] of [['perfilPanel.js',previousPanel],['index.html',previousIndex]])if(!fs.existsSync(path.join(backup,p)))fs.writeFileSync(path.join(backup,p),v);
  fs.writeFileSync(panel,next);fs.writeFileSync(index,html);modified=true;
  const r=cp.spawnSync(process.execPath,[build],{cwd:root,stdio:'inherit'});if(r.error||r.status!==0)throw Error('Fallo al recompilar; se restauraran los cambios.');
  // Some build configurations rewrite script tags: verify addon remains loaded.
  const ci=fs.readFileSync(index,'utf8');if(!ci.includes('js/ui/avatarRopaV1.js'))fs.writeFileSync(index,patchIndex(ci));
  console.log('Mi avatar: ropa V1 instalada. Abre el juego y pulsa Ctrl+F5.');
 }catch(e){if(modified){fs.writeFileSync(panel,previousPanel);fs.writeFileSync(index,previousIndex);cp.spawnSync(process.execPath,[build],{cwd:root,stdio:'inherit'});}console.error(e.message);process.exitCode=1;}
}module.exports={patchPanel,patchIndex};
