const fs=require('fs'),path=require('path'),cp=require('child_process'),vm=require('vm');
const root=__dirname,build=path.join(root,'tools/build-bundle.js'),changes=JSON.parse(fs.readFileSync(path.join(root,'changes.json'),'utf8'));
const dest='js/ui/shinyTableroFX.js',backup=path.join(root,'_revision','ultimos-combate-v1'),edits=new Map(),instant=new Map();
let writing=false;
try{
 if(!fs.existsSync(path.join(root,'index.html'))||!fs.existsSync(build))throw Error('Extrae todos los archivos junto a index.html, en la carpeta principal del juego.');
 for(const {file,old,new:next,marker} of changes){
  const original=fs.readFileSync(path.join(root,file),'utf8'),current=edits.get(file)??original,normalized=current.replace(/\r\n/g,'\n');
  if(normalized.includes(marker))continue;
  if(normalized.split(old).length!==2)throw Error('Version no compatible: '+file+' ('+marker+'). Instala primero las actualizaciones anteriores. No se modifico ningun archivo.');
  const result=normalized.replace(old,()=>next);edits.set(file,original.includes('\r\n')?result.replace(/\n/g,'\r\n'):result);
 }
 const oldModule=fs.existsSync(path.join(root,dest))?fs.readFileSync(path.join(root,dest),'utf8'):'';
 if(oldModule&&!/SHINY_TABLERO_FX_V[12]\b/.test(oldModule))throw Error('El efecto shiny existente es de otra version; no se ha sobrescrito.');
 const module=fs.readFileSync(path.join(root,'shiny-tablero-fx.js'),'utf8');edits.set(dest,module);
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),re=/<script\b[^>]*src=["']js\/ui\/shinyTableroFX\.js(?:\?[^"']*)?["'][^>]*><\/script>/gi,tag='<script defer src="js/ui/shinyTableroFX.js?v=2"></script>';
 if(!/<\/body\s*>/i.test(html)||!html.includes('id="playerBoard"')||!html.includes('id="enemigoBoard"'))throw Error('No se han encontrado los tableros.');
 const matches=html.match(re)||[];if(matches.length>1)throw Error('Referencias duplicadas al efecto shiny.');
 edits.set('index.html',matches.length?html.replace(re,tag):html.replace(/<\/body\s*>/i,'    '+tag+'\n</body>'));
 for(const [file,next] of edits)if(file.endsWith('.js'))new vm.Script(next,{filename:file});
 const outputs=['index.html','js/bundle.js','js/bundle.js.gz','js/bundle.js.br','css/bundle.css','css/bundle.css.gz','css/bundle.css.br'];
 for(const file of new Set([...edits.keys(),...outputs])){
  const p=path.join(root,file),data=fs.existsSync(p)?fs.readFileSync(p):null;instant.set(file,data);
  if(data!==null){const b=path.join(backup,file);fs.mkdirSync(path.dirname(b),{recursive:true});if(!fs.existsSync(b))fs.writeFileSync(b,data,{flag:'wx'});}
 }
 writing=true;
 for(const [file,next] of edits)fs.writeFileSync(path.join(root,file),next);
 const result=cp.spawnSync(process.execPath,[build],{cwd:root,stdio:'inherit'});
 if(result.error||result.status!==0)throw Error('No se pudo regenerar el juego.');
 new vm.Script(fs.readFileSync(path.join(root,'js/bundle.js'),'utf8'),{filename:'js/bundle.js'});
 console.log('Actualizacion instalada. Abre el juego y pulsa Ctrl+F5.\nCopia de seguridad: '+backup);
}catch(e){
 if(writing){for(const [file,data] of instant){const dest=path.join(root,file);if(data===null)fs.rmSync(dest,{force:true});else fs.writeFileSync(dest,data);}console.error('Se restauraron los archivos anteriores.');}
 console.error(e.message);process.exitCode=1;
}
