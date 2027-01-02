const fs=require('fs'),path=require('path'),cp=require('child_process');
const root=path.resolve(process.argv[2]||__dirname);
const rel='css/tablero-sprites-libres.css';
const selector='html body.tft-layout #juegoContainer :is(#playerBoard, #enemigoBoard) > .board-cell.has-unit img.unit-sprite[data-sprite-id="190"]';
const rule=selector+' { --sprite-tablero-ajuste: .85; } /* Aipom: -15% solo en tablero */';
const backup=new Map();
let writing=false;
try{
 const file=path.join(root,rel),s=fs.readFileSync(file,'utf8'),build=path.join(root,'tools/build-bundle.js');
 if(!s.includes('--sprite-tablero-base:')||!s.includes('--sprite-tablero-ajuste')||!fs.existsSync(build))throw Error('Versión del juego no compatible con este ajuste.');
 if(s.includes(rule)){console.log('El ajuste ya está instalado.');process.exit(0);}
 if(/data-sprite-id\s*=\s*["']190["']/.test(s))throw Error('Ya existe una regla de Aipom diferente; revisa el tamaño antes de instalar.');
 const folder=path.join(root,'_revision','tamano-aipom-'+Date.now());
 for(const n of [rel,'index.html','js/bundle.js','js/bundle.js.gz','js/bundle.js.br','css/bundle.css','css/bundle.css.gz','css/bundle.css.br']){
  const f=path.join(root,n),data=fs.existsSync(f)?fs.readFileSync(f):null;backup.set(n,data);
  if(data!==null){const dest=path.join(folder,n);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,data);}
 }
 writing=true;
 fs.writeFileSync(file,s.trimEnd()+'\n\n'+rule+'\n');
 const result=cp.spawnSync(process.execPath,[build],{cwd:root,stdio:'inherit'});
 if(result.error||result.status!==0)throw Error('No se pudo regenerar el juego.');
 const bundle=fs.readFileSync(path.join(root,'css/bundle.css'),'utf8');
 if(!bundle.includes('data-sprite-id="190"')||!bundle.includes('--sprite-tablero-ajuste: .85'))throw Error('No se encontró el ajuste en el bundle.');
 console.log('Aipom reducido un 15%. Copia de seguridad: '+folder);
}catch(e){if(writing)for(const [n,d]of backup){const f=path.join(root,n);if(d===null)fs.rmSync(f,{force:true});else fs.writeFileSync(f,d);}console.error(e.message);process.exitCode=1;}
