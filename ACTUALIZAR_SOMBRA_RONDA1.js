const fs=require('fs'),path=require('path'),vm=require('vm'),cp=require('child_process');
const root=path.resolve(process.argv[2]||__dirname),rel='js/ui/celebracionCombate.js';
function rep(s,a,b){if(s.split(a).length!==2)throw Error('Versión no reconocida: '+a.slice(0,90));return s.replace(a,b);}
function patch(s){
 if(s.includes('SOMBRA_RONDA1_V2'))return s;
 if(!s.includes('FOCO_RONDA1_V1'))throw Error('Instala primero la actualización Foco Victoria Ronda 1.');
 s=rep(s,`        if (g.sombra && apoyo) {
            g.sombra.style.left=(apoyo.x-apoyo.sw/2)+'px';
            g.sombra.style.top=(apoyo.y-apoyo.sh/2)+'px';
            g.sombra.style.width=apoyo.sw+'px';
            g.sombra.style.height=apoyo.sh+'px';
        } else if (g.sombra && g.img) {`,`        // SOMBRA_RONDA1_V2: foco y sombra comparten el mismo contenedor.
        // Evita que la rejilla aplique un origen de coordenadas distinto
        // a una sombra absoluta insertada como hija de la casilla.
        if (g.sombra && g.ronda1 && g.foco) {
            const ir=medirRect(g.img);
            const sw=apoyo?apoyo.sw*escalaX:Math.max(4,ir.width*.8);
            const sh=apoyo?apoyo.sh*escalaY:Math.max(4,ir.height*.15);
            const sombra=g.sombra;
            if(sombra.parentNode!==g.foco)g.foco.appendChild(sombra);
            sombra.style.left='50%';
            sombra.style.top='calc(100% - var(--celebration-pie,9%))';
            sombra.style.marginLeft=(-sw/2)+'px';
            sombra.style.marginTop=(-sh/2)+'px';
            sombra.style.width=sw+'px';
            sombra.style.height=sh+'px';
            // La capa de foco no hereda los tiempos de la celda.
            for(const prop of ['--celebration-salto-ciclo','--celebration-salto-inicio','--celebration-saltos']){
                sombra.style.setProperty(prop,g.celda.style.getPropertyValue(prop));
            }
        } else if (g.sombra && g.img) {`);
 s=rep(s,`                celda.insertBefore(sombra, celda.firstChild);
            }`,`                if(Number(sesion.ronda)===1 && sesion.ganador==='jugador' && !sesion.duelo){
                    foco.appendChild(sombra);
                }else{
                    celda.insertBefore(sombra, celda.firstChild);
                }
            }`);
 return s;
}
const backups=new Map();let writing=false;
try{
 const file=path.join(root,rel),original=fs.readFileSync(file,'utf8'),s=patch(original.replace(/\r\n/g,'\n'));
 if(original.includes('SOMBRA_RONDA1_V2')){console.log('El ajuste ya está instalado.');process.exit(0);}
 new vm.Script(s);
 const build=path.join(root,'tools/build-bundle.js');if(!fs.existsSync(build))throw Error('No se encontró el generador del juego.');
 const dir=path.join(root,'_revision','sombra-ronda1-'+Date.now());
 for(const n of [rel,'index.html','js/bundle.js','js/bundle.js.gz','js/bundle.js.br','css/bundle.css','css/bundle.css.gz','css/bundle.css.br']){
  const f=path.join(root,n),d=fs.existsSync(f)?fs.readFileSync(f):null;backups.set(n,d);
  if(d!==null){const dest=path.join(dir,n);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,d);}
 }
 writing=true;fs.writeFileSync(file,s);
 const r=cp.spawnSync(process.execPath,[build],{cwd:root,stdio:'inherit'});if(r.error||r.status!==0)throw Error('No se pudo regenerar el juego.');
 const b=fs.readFileSync(path.join(root,'js/bundle.js'),'utf8');new vm.Script(b);if(!b.includes('SOMBRA_RONDA1_V2'))throw Error('El bundle no contiene la corrección.');
 console.log('Sombra de victoria Ronda 1 corregida. Copia de seguridad: '+dir);
}catch(e){if(writing)for(const [n,d]of backups){const f=path.join(root,n);if(d===null)fs.rmSync(f,{force:true});else fs.writeFileSync(f,d);}console.error(e.message);process.exitCode=1;}
