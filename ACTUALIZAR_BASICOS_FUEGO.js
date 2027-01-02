const fs=require('fs'),path=require('path'),vm=require('vm'),cp=require('child_process');
const root=__dirname,rel='js/ui/animaciones.js',src=path.join(root,rel),build=path.join(root,'tools/build-bundle.js'),backup=path.join(root,'_revision','basicos-fuego-default');
const snapshots=new Map();let writing=false;
try{
 if(!fs.existsSync(path.join(root,'index.html'))||!fs.existsSync(src)||!fs.existsSync(build))throw Error('Extrae el ZIP junto a index.html, en la carpeta principal del juego.');
 const previous=fs.readFileSync(src,'utf8'),normalized=previous.replace(/\r\n/g,'\n');
 const old=`    const vfxBasicoNuevo = esMeleeVisual && origen?.unidad && destino?.unidad &&
        window.vfxCombateNuevo?.movimiento('charmander-basico', origen.unidad, destino.unidad, null, {origin: origen.elemento, target: destino.elemento});
    if (!vfxBasicoNuevo && origen && origen.elemento && origen.elemento.style) {`;
 const replacement=`    // BASICOS_MELEE_DEFAULT: sin llamarada especial en el ataque basico. Se usa el golpe comun.
    if (origen && origen.elemento && origen.elemento.style) {`;
 if(!normalized.includes(replacement)&&normalized.split(old).length!==2)throw Error('La animacion de basicos es de otra version; no se modifico el juego.');
 const updated=normalized.includes(replacement)?normalized:normalized.replace(old,replacement);
 const output=previous.includes('\r\n')?updated.replace(/\n/g,'\r\n'):updated;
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
 console.log('Basicos melee por defecto restaurados. Abre el juego y pulsa Ctrl+F5.\nCopia de seguridad: '+backup);
}catch(e){
 if(writing){for(const [name,data]of snapshots){const p=path.join(root,name);if(data===null)fs.rmSync(p,{force:true});else fs.writeFileSync(p,data);}console.error('Se restauraron los archivos anteriores.');}
 console.error(e.message);process.exitCode=1;
}
