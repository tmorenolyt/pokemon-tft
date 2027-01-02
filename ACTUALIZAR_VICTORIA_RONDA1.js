const fs=require('fs'),path=require('path'),vm=require('vm'),cp=require('child_process');
const root=path.resolve(process.argv[2]||__dirname),rel='js/ui/celebracionCombate.js';
function rep(s,a,b){if(s.split(a).length!==2)throw Error('Versión no reconocida: '+a.slice(0,90));return s.replace(a,b);}
function patchFoco(s){
 if(s.includes('FOCO_RONDA1_V1'))return s;
 s=rep(s,'    function colocarGrupo(g) {',`    // FOCO_RONDA1_V1: un único apoyo visual para foco y sombra.
    // Medir la silueta de los pies una vez, sin modificar ni sustituir el sprite.
    function apoyoVisibleRonda1(g) {
        const img=g.img, celda=g.celda;
        if(!img||img.offsetParent!==celda||!img.offsetWidth||!img.offsetHeight)return null;
        const iw=img.offsetWidth, ih=img.offsetHeight;
        const cs=window.getComputedStyle(img);
        const flip=Number(cs.getPropertyValue('--sprite-flip'))<0?-1:1;
        const rawOffset=cs.getPropertyValue('--sprite-offset-x').trim();
        const n=parseFloat(rawOffset)||0;
        const ox=(rawOffset.endsWith('%')?iw*n/100:n)*flip;
        const nw=img.naturalWidth||iw, nh=img.naturalHeight||ih;
        const fit=Math.min(iw/nw,ih/nh), sw=nw*fit, sh=nh*fit;
        // Leer alfa del fotograma visible; si la imagen no es legible por
        // CORS, usar su caja visual ajustada (no se bloquea la celebración).
        if(!g.apoyoAlfa){
            let ax=.5, ay=1, span=.5;
            try {
                const cv=document.createElement('canvas');
                const f=Math.min(1,256/Math.max(nw,nh));
                cv.width=Math.max(1,Math.round(nw*f));cv.height=Math.max(1,Math.round(nh*f));
                const cx=cv.getContext('2d',{willReadFrequently:true});
                cx.drawImage(img,0,0,cv.width,cv.height);
                const w=cv.width,h=cv.height,a=cx.getImageData(0,0,w,h).data;
                let top=h,bottom=-1;
                for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(a[(y*w+x)*4+3]>100){top=Math.min(top,y);bottom=Math.max(bottom,y);}
                if(bottom>=top){
                    const start=Math.max(top,bottom-Math.max(2,Math.round((bottom-top)*.12)));
                    let sum=0,count=0,l=w,r=-1;
                    for(let y=start;y<=bottom;y++)for(let x=0;x<w;x++)if(a[(y*w+x)*4+3]>100){
                        const weight=1+(y-start)/Math.max(1,bottom-start);
                        sum+=(x+.5)*weight;count+=weight;l=Math.min(l,x);r=Math.max(r,x);
                    }
                    if(count){ax=sum/count/w;ay=(bottom+1)/h;span=(r-l+1)/w;}
                }
            }catch(e){}
            g.apoyoAlfa={ax,ay,span};
        }
        const {ax,ay,span}=g.apoyoAlfa;
        const posX=flip<0?1-ax:ax;
        // offsetTop/Left no incluyen translate de salto o ataque: el suelo
        // permanece fijo, también al cambiar tamaño de ventana en pleno salto.
        return {
            x:img.offsetLeft+ox+(iw-sw)/2+sw*posX,
            y:img.offsetTop+ih-sh+sh*ay,
            sw:Math.max(4,Math.min(iw*.8,Math.max(iw*.45,sw*span*1.65))),
            sh:Math.max(4,ih*.15)
        };
    }

    function colocarGrupo(g) {`);
 s=rep(s,'        g.alto = h;\n\n        if (g.foco) {',`        g.alto = h;
        const apoyo=g.ronda1?apoyoVisibleRonda1(g):null;
        const escalaX=w/Math.max(1,g.celda.offsetWidth||w);
        const escalaY=h/Math.max(1,g.celda.offsetHeight||h);
        const focoX=apoyo?x+(apoyo.x+g.celda.clientLeft)*escalaX-w/2:x;

        if (g.foco) {`);
 s=rep(s,"g.foco.style.left = x + 'px';","g.foco.style.left = focoX + 'px';");
 s=rep(s,'            if (g.img && !Number.isFinite(g.pieRatio)) {','            if(apoyo)g.pieRatio=Math.max(.45,Math.min(1,(apoyo.y+g.celda.clientTop)*escalaY/Math.max(1,h)));\n            else if (g.img && !Number.isFinite(g.pieRatio)) {');
 s=rep(s,"g.confeti.style.left = x + 'px';","g.confeti.style.left = focoX + 'px';");
 s=rep(s,'        if (g.sombra && g.img) {',`        if (g.sombra && apoyo) {
            g.sombra.style.left=(apoyo.x-apoyo.sw/2)+'px';
            g.sombra.style.top=(apoyo.y-apoyo.sh/2)+'px';
            g.sombra.style.width=apoyo.sw+'px';
            g.sombra.style.height=apoyo.sh+'px';
        } else if (g.sombra && g.img) {`);
 s=rep(s,'                celda: celda,\n                img: img,','                celda: celda,\n                ronda1: Number(sesion.ronda)===1 && sesion.ganador===\'jugador\' && !sesion.duelo,\n                img: img,');
 return s;
}
function patch(s){
 if(s.includes('SOMBRA_RONDA1_V2'))return s;
 if(!s.includes('FOCO_RONDA1_V1'))s=patchFoco(s);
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
// Verify an executable string literal, not a removable source comment.
function bundleCorrecto(b){return b.includes('calc(100% - var(--celebration-pie,9%))');}
const backups=new Map();let writing=false;
try{
 const file=path.join(root,rel),original=fs.readFileSync(file,'utf8'),s=patch(original.replace(/\r\n/g,'\n'));
 if(original.includes('SOMBRA_RONDA1_V2')&&fs.existsSync(path.join(root,'js/bundle.js'))&&bundleCorrecto(fs.readFileSync(path.join(root,'js/bundle.js'),'utf8'))){console.log('El ajuste ya está instalado.');process.exit(0);}
 new vm.Script(s);
 const build=path.join(root,'tools/build-bundle.js');if(!fs.existsSync(build))throw Error('No se encontró el generador del juego.');
 const dir=path.join(root,'_revision','sombra-ronda1-'+Date.now());
 for(const n of [rel,'index.html','js/bundle.js','js/bundle.js.gz','js/bundle.js.br','css/bundle.css','css/bundle.css.gz','css/bundle.css.br']){
  const f=path.join(root,n),d=fs.existsSync(f)?fs.readFileSync(f):null;backups.set(n,d);
  if(d!==null){const dest=path.join(dir,n);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,d);}
 }
 writing=true;fs.writeFileSync(file,s);
 const r=cp.spawnSync(process.execPath,[build],{cwd:root,stdio:'inherit'});if(r.error||r.status!==0)throw Error('No se pudo regenerar el juego.');
 const b=fs.readFileSync(path.join(root,'js/bundle.js'),'utf8');new vm.Script(b);if(!bundleCorrecto(b))throw Error('El bundle no contiene la corrección.');
 console.log('Sombra de victoria Ronda 1 corregida. Copia de seguridad: '+dir);
}catch(e){if(writing)for(const [n,d]of backups){const f=path.join(root,n);if(d===null)fs.rmSync(f,{force:true});else fs.writeFileSync(f,d);}console.error(e.message);process.exitCode=1;}
