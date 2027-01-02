const fs=require('fs'),path=require('path'),vm=require('vm'),cp=require('child_process');
const root=path.resolve(process.argv[2]||__dirname);
function rep(s,a,b){if(s.split(a).length!==2)throw Error('Versión no reconocida: '+a.slice(0,100));return s.replace(a,b);}
const gate='window._vfxMovimientosCerrados';
const patches={
 'js/ui/vfxFamilias.js':s=>{
  s=rep(s,'function start(id,u,target,targets=[],opts={}){\n try{','function start(id,u,target,targets=[],opts={}){\n // Consumir llamadas tardías sin activar el efecto antiguo de respaldo.\n if('+gate+')return true;\n try{');
  s=rep(s,'function area(id,u,center,radio,contexto={}){','function area(id,u,center,radio,contexto={}){\n if('+gate+')return true;');
  s=rep(s,'function retarget(id,u,targets,tiles){','function retarget(id,u,targets,tiles){\n if('+gate+')return;');
  return s;
 },
 'js/ui/vfxCombateNuevo.js':s=>rep(s,'function start(type,u,target,targets,opts={}){\n try{','function start(type,u,target,targets,opts={}){\n if('+gate+')return true;\n try{'),
 'js/systems/movimientos.js':s=>rep(s,'function registrar(p,tipo=actual?.tipo,ms=560,ctx=actual){','function registrar(p,tipo=actual?.tipo,ms=560,ctx=actual){\n        if('+gate+')return;'),
 'js/systems/combate/estado.js':s=>{
  s=rep(s,'function bloquearEstadoCombate() {','function bloquearEstadoCombate() {\n    '+gate+' = false;');
  s=rep(s,'function liberarEstadoCombate() {\n    window.PasosCombate?.limpiar();\n    window.vfxFamilias?.clear();\n    window.EscudosEsfera?.limpiar();\n    window.vfxCombateNuevo?.limpiar();',`// Terminar los efectos de ataques SIN cambiar el estado lógico del combate.
function limpiarVfxFinCombate() {
    ${gate} = true;
    const limpiezas = [
        () => window.PasosCombate?.limpiar(),
        () => window.vfxFamilias?.clear(),
        () => window.vfxCombateNuevo?.limpiar(),
        () => window.movAreas?.limpiar()
    ];
    for (const limpiar of limpiezas) {
        try { limpiar(); } catch (e) { console.warn('[VFX fin de combate]', e); }
    }
}

function liberarEstadoCombate() {
    limpiarVfxFinCombate();
    window.EscudosEsfera?.limpiar();`);
  return s;
 },
 'js/systems/combate/combatir.js':s=>rep(s,'        if (window.statsCombateEnVivo) window.statsCombateEnVivo.activo = false;\n\n        if (_esLab) return;',`        if (window.statsCombateEnVivo) window.statsCombateEnVivo.activo = false;

        // Antes de la celebración: cancelar vínculos, proyectiles y zonas de ataque.
        limpiarVfxFinCombate();

        if (_esLab) return;`)
};
function hasPatch(n,s){return n.endsWith('/combatir.js')?s.includes('limpiarVfxFinCombate();'):s.includes(gate);}
function bundleCorrecto(b){return b.includes(gate)&&b.includes('limpiarVfxFinCombate')&&b.includes('[VFX fin de combate]');}
const backups=new Map();let writing=false;
try{
 const cambios=new Map();
 for(const [rel,patch] of Object.entries(patches)){
  const s=fs.readFileSync(path.join(root,rel),'utf8'),normalized=s.replace(/\r\n/g,'\n');
  const next=hasPatch(rel,s)?s:patch(normalized);
  new vm.Script(next);cambios.set(rel,next);
 }
 const bundle=path.join(root,'js/bundle.js');
 if([...cambios].every(([rel,s])=>s===fs.readFileSync(path.join(root,rel),'utf8'))&&fs.existsSync(bundle)&&bundleCorrecto(fs.readFileSync(bundle,'utf8'))){console.log('La corrección ya está instalada.');process.exit(0);}
 const build=path.join(root,'tools/build-bundle.js');
 if(!fs.existsSync(build))throw Error('Coloca los archivos en la carpeta principal del juego.');
 const dir=path.join(root,'_revision','efectos-fin-ronda-'+Date.now());
 for(const n of [...cambios.keys(),'index.html','js/bundle.js','js/bundle.js.gz','js/bundle.js.br','css/bundle.css','css/bundle.css.gz','css/bundle.css.br']){
  const f=path.join(root,n),d=fs.existsSync(f)?fs.readFileSync(f):null;backups.set(n,d);
  if(d!==null){const dest=path.join(dir,n);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,d);}
 }
 writing=true;
 for(const [rel,s] of cambios)fs.writeFileSync(path.join(root,rel),s);
 const r=cp.spawnSync(process.execPath,[build],{cwd:root,stdio:'inherit'});
 if(r.error||r.status!==0)throw Error('No se pudo regenerar el juego.');
 const b=fs.readFileSync(bundle,'utf8');new vm.Script(b);
 // Verificar código ejecutable y literal real, nunca comentarios que esbuild borra.
 if(!bundleCorrecto(b))throw Error('El bundle no contiene la corrección.');
 console.log('Actualización instalada: efectos de ataques limpiados antes de la celebración.');
 console.log('Copia de seguridad: '+dir);
}catch(e){
 if(writing)for(const [n,d]of backups){const f=path.join(root,n);if(d===null)fs.rmSync(f,{force:true});else fs.writeFileSync(f,d);}
 console.error(e.message);process.exitCode=1;
}
