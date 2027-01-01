const fs = require('fs'), path = require('path'), cp = require('child_process'), vm = require('vm');
const root = __dirname, build = path.join(root,'tools/build-bundle.js');
const backup = path.join(root,'_revision','desplazamiento-v1');
const moduleSource = fs.readFileSync(path.join(root,'pasos-combate.js'),'utf8').replace(/\r\n/g,'\n');
const changes = [
 ['js/systems/combate.js','function renderizarCombate() {', moduleSource+'\n\nfunction renderizarCombate() {\n    window.PasosCombate?.limpiar();','// PASOS_COMBATE_V1'],
 ['js/systems/combate/combatir.js','            if (!manualLab) {\n            for (let j of jugadores) {','            if (!manualLab) {\n            const pasosAntes = window.PasosCombate?.capturar(jugadores, rivales);\n            for (let j of jugadores) {','const pasosAntes = window.PasosCombate?.capturar(jugadores, rivales);'],
 ['js/systems/combate/combatir.js','            if (huboMovimiento) {\n                renderizarCombate();\n                await _esperarCombate(MOVEMENT_DELAY_ACTUAL);','            if (huboMovimiento) {\n                renderizarCombate();\n                window.PasosCombate?.animar(pasosAntes, MOVEMENT_DELAY_ACTUAL);\n                await _esperarCombate(MOVEMENT_DELAY_ACTUAL);\n                window.PasosCombate?.limpiar();','window.PasosCombate?.animar(pasosAntes, MOVEMENT_DELAY_ACTUAL);'],
 ...['bloquearEstadoCombate','liberarEstadoCombate','restaurarPosicionesOriginales'].map(n=>['js/systems/combate/estado.js','function '+n+'() {','function '+n+'() {\n    window.PasosCombate?.limpiar();','function '+n+'() {\n    window.PasosCombate?.limpiar();'])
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
  if (normalized.split(old).length !== 2) throw Error('Version no compatible: '+file+'. No se modifico ningun archivo.');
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
 console.log('Desplazamiento actualizado. Abre el juego y pulsa Ctrl+F5.');
 console.log('Copia de seguridad: '+backup);
}catch(e){
 if(writing){
  for(const [file,data] of instant){ const p=path.join(root,file); if(data===null)fs.rmSync(p,{force:true}); else fs.writeFileSync(p,data); }
  console.error('Se restauraron los archivos anteriores.');
 }
 console.error(e.message); process.exitCode=1;
}
