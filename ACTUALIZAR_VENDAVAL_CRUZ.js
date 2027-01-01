const fs=require('fs'),path=require('path'),vm=require('vm'),cp=require('child_process');
const root=__dirname,rel='js/systems/movimientos-registro-1.js',src=path.join(root,rel),build=path.join(root,'tools/build-bundle.js'),backup=path.join(root,'_revision','vendaval-cruz-v1');
const snapshots=new Map();let writing=false;
try{
 if(!fs.existsSync(path.join(root,'index.html'))||!fs.existsSync(src)||!fs.existsSync(build))throw Error('Extrae el ZIP junto a index.html, en la carpeta principal del juego.');
 const previous=fs.readFileSync(src,'utf8'),normalized=previous.replace(/\r\n/g,'\n');
 const start=normalized.indexOf('    "vendaval": {'),end=normalized.indexOf('\n    "trampa-rocas": {',start);
 if(start<0||end<0)throw Error('No se encontro el registro de Vendaval compatible.');
 const old=normalized.slice(start,end);
 let next=old;
 if(!old.includes('VENDAVAL_CRUZ_V1')){
  const primary='            const objetivoPrincipal = enemigosVivos[Math.floor(Math.random() * enemigosVivos.length)];';
  if(old.split(primary).length!==2)throw Error('La seleccion de Vendaval es de otra version; no se modifico el juego.');
  next=next.replace(primary,`            // VENDAVAL_CRUZ_V1: en laboratorio manual se prueba el objetivo seleccionado.
            const objetivoManual = window.CreativeMovLab?.manual && window.CreativeMovLab?.sesionActiva?.() && enemigosVivos.includes(objetivo);
            const objetivoPrincipal = objetivoManual ? objetivo : enemigosVivos[Math.floor(Math.random() * enemigosVivos.length)];`);
  const previousArea=[
`            // Radio de una casilla alrededor del objetivo, incluidas las diagonales.
            // No se propaga a vecinos de los vecinos.
            // VENDAVAL_MAX3: objetivo principal y hasta dos vecinos mas cercanos.
            const vecinos = [...new Set(enemigosVivos.filter(e =>
                e !== objetivoPrincipal && movDistanciaChebyshev(objetivoPrincipal, e) <= 1))];
            vecinos.sort((a,b) => movDistanciaManhattan(objetivoPrincipal,a) - movDistanciaManhattan(objetivoPrincipal,b));
            const afectados = [objetivoPrincipal,...vecinos.slice(0,2)];`,
`            // Radio de una casilla alrededor del objetivo, incluidas las diagonales.
            // No se propaga a vecinos de los vecinos.
            const afectados = [...new Set([objetivoPrincipal, ...enemigosVivos.filter(e =>
                e !== objetivoPrincipal && movDistanciaChebyshev(objetivoPrincipal, e) <= 1)])];`];
  const area=previousArea.find(v=>next.split(v).length===2);if(!area)throw Error('El area de Vendaval es de otra version; no se modifico el juego.');
  next=next.replace(area,`            // Cruz de una casilla, sin diagonales ni propagacion. Maximo tres rivales.
            const vecinos = [...new Set(enemigosVivos.filter(e =>
                e !== objetivoPrincipal && movDistanciaManhattan(objetivoPrincipal, e) === 1))];
            // Elegir dos vecinos al azar sin reemplazo, una sola vez por lanzamiento.
            for(let i=vecinos.length-1;i>0;i--){
                const j=Math.floor(Math.random()*(i+1));
                [vecinos[i],vecinos[j]]=[vecinos[j],vecinos[i]];
            }
            const afectados = [objetivoPrincipal,...vecinos.slice(0,2)];`);
 }
 const amended=normalized.slice(0,start)+next+normalized.slice(end);
 const output=previous.includes('\r\n')?amended.replace(/\n/g,'\r\n'):amended;
 new vm.Script(output,{filename:rel});
 for(const name of [rel,'index.html','js/bundle.js','js/bundle.js.gz','js/bundle.js.br','css/bundle.css','css/bundle.css.gz','css/bundle.css.br']){
  const p=path.join(root,name),data=fs.existsSync(p)?fs.readFileSync(p):null;snapshots.set(name,data);
  if(data!==null){const b=path.join(backup,name);fs.mkdirSync(path.dirname(b),{recursive:true});if(!fs.existsSync(b))fs.writeFileSync(b,data,{flag:'wx'});}
 }
 writing=true;
 if(output!==previous)fs.writeFileSync(src,output);
 const result=cp.spawnSync(process.execPath,[build],{cwd:root,stdio:'inherit'});
 if(result.error||result.status!==0)throw Error('No se pudo regenerar el juego.');
 new vm.Script(fs.readFileSync(path.join(root,'js/bundle.js'),'utf8'),{filename:'js/bundle.js'});
 console.log('Vendaval actualizado. Abre el juego y pulsa Ctrl+F5.\nCopia de seguridad: '+backup);
}catch(e){
 if(writing){for(const [name,data]of snapshots){const p=path.join(root,name);if(data===null)fs.rmSync(p,{force:true});else fs.writeFileSync(p,data);}console.error('Se restauraron los archivos anteriores.');}
 console.error(e.message);process.exitCode=1;
}
