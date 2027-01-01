const fs = require('fs'), path = require('path'), cp = require('child_process'), vm = require('vm');
const root = __dirname, build = path.join(root,'tools/build-bundle.js');
const backup = path.join(root,'_revision','desplazamiento-escudo-v2');
const changes = [
 ['js/systems/combate.js',
  "                        if (el === sprite || typeof el.animate !== 'function') continue;",
  "                        // El escudo ya sigue el rectángulo real del sprite fotograma a fotograma.\n                        // No sumar por segunda vez el desplazamiento del paso.\n                        if (el === sprite || el.classList?.contains('escudo-esfera') || typeof el.animate !== 'function') continue;",
  "el.classList?.contains('escudo-esfera') || typeof el.animate !== 'function'"]
];
const edits = new Map(), instant = new Map();
let writing = false;
try {
 if (!fs.existsSync(path.join(root,'index.html')) || !fs.existsSync(build)) throw Error('Extrae todos los archivos del ZIP junto a index.html, en la carpeta principal del juego.');
 for (const [file,old,next,marker] of changes) {
  const full = path.join(root,file);
  const original = fs.readFileSync(full,'utf8');
  const current = edits.get(file)?.next ?? original;
  const normalized = current.replace(/\r\n/g,'\n');
  if (normalized.includes(marker)) continue;
  if (normalized.split(old).length !== 2) throw Error('Instala primero Actualizacion_Desplazamiento_Pokemon.zip. Si ya la tienes, la version de '+file+' no es compatible. No se modifico ningun archivo.');
  const result = normalized.replace(old,()=>next);
  edits.set(file,{next:original.includes('\r\n')?result.replace(/\n/g,'\r\n'):result});
 }
 for (const [file,{next}] of edits) new vm.Script(next,{filename:file});
 const outputs=['index.html','js/bundle.js','js/bundle.js.gz','js/bundle.js.br','css/bundle.css','css/bundle.css.gz','css/bundle.css.br'];
 for(const file of [...edits.keys(),...outputs]){
  const p=path.join(root,file), data=fs.existsSync(p)?fs.readFileSync(p):null;
  instant.set(file,data);
  if(data!==null){
   const b=path.join(backup,file);
   fs.mkdirSync(path.dirname(b),{recursive:true});
   if(!fs.existsSync(b)) fs.writeFileSync(b,data,{flag:'wx'});
  }
 }
 writing=true;
 for(const [file,{next}] of edits) fs.writeFileSync(path.join(root,file),next);
 const result=cp.spawnSync(process.execPath,[build],{cwd:root,stdio:'inherit'});
 if(result.error||result.status!==0) throw Error('No se pudo regenerar el juego.');
 new vm.Script(fs.readFileSync(path.join(root,'js/bundle.js'),'utf8'),{filename:'js/bundle.js'});
 console.log('Escudos durante desplazamiento corregidos. Abre el juego y pulsa Ctrl+F5.');
 console.log('Copia de seguridad: '+backup);
}catch(e){
 if(writing){
  for(const [file,data] of instant){ const p=path.join(root,file); if(data===null)fs.rmSync(p,{force:true}); else fs.writeFileSync(p,data); }
  console.error('Se restauraron los archivos anteriores.');
 }
 console.error(e.message); process.exitCode=1;
}
