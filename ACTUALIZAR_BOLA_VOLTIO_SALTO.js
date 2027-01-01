'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),cp=require('node:child_process');
const root=__dirname, archivo=path.join(root,'js/ui/vfxFamilias.js'),build=path.join(root,'tools/build-bundle.js');
const anterior="if(m==='bola-voltio'){const grow=smooth(t/320);if(t<320){bodyCharge(a,s,t,grow,dir);orb(origin.x,origin.y,s*(.045+.135*grow),t,Math.min(1,grow+.20));}else if(t<770){const p=clamp((t-320)/450),x=mix(origin.x,dest.x,ease(p)),y=mix(origin.y,dest.y,p)-Math.sin(PI*p)*s*.11;electricWind(x,y,s,t,dir,.85);orb(x,y,s*.19,t,1);}sparks(dest.x,dest.y,s,(t-770)/620,1.35);}";
const nuevo="if(m==='bola-voltio'){\n const lanzamiento=320,impacto=770,aterrizaje=660,altura=s*.56;\n // Salto vertical en su casilla; la bola se prepara durante la subida.\n const elevacion=t<lanzamiento?altura*Math.sin(PI*.5*clamp(t/lanzamiento)):\n   altura*(1-Math.pow(clamp((t-lanzamiento)/(aterrizaje-lanzamiento)),2));\n motion(j,0,-elevacion);\n const carga={...a,cy:a.cy-elevacion};\n const salida={x:origin.x,y:origin.y-altura};\n if(t>=90&&t<lanzamiento){\n   const grow=smooth((t-90)/(lanzamiento-90));\n   bodyCharge(carga,s,t,grow,dir);\n   orb(origin.x,origin.y-elevacion,s*(.045+.135*grow),t,Math.min(1,grow+.20));\n }else if(t>=lanzamiento&&t<impacto){\n   const p=clamp((t-lanzamiento)/(impacto-lanzamiento)),x=mix(salida.x,dest.x,ease(p)),y=mix(salida.y,dest.y,p)-Math.sin(PI*p)*s*.11;\n   electricWind(x,y,s,t,dir,.85);orb(x,y,s*.19,t,1);\n }\n sparks(dest.x,dest.y,s,(t-impacto)/620,1.35);\n}";
try {
 if(!fs.existsSync(path.join(root,'index.html'))||!fs.existsSync(build)||!fs.existsSync(archivo))throw Error('Extrae el ZIP en la carpeta principal del juego, junto a index.html.');
 const actual=fs.readFileSync(archivo,'utf8');
 if(!actual.includes(nuevo)){
   if(actual.split(anterior).length!==2)throw Error('La animacion de Bola Voltio no coincide con la version prevista. No se modifico ningun archivo.');
   const siguiente=actual.replace(anterior,nuevo);
   new vm.Script(siguiente);
   if(!fs.existsSync(archivo+'.antes-bola-voltio'))fs.writeFileSync(archivo+'.antes-bola-voltio',actual);
   fs.writeFileSync(archivo,siguiente);
 }
 const result=cp.spawnSync(process.execPath,[build],{cwd:root,stdio:'inherit'});
 if(result.error||result.status!==0)throw Error('La animacion se ha actualizado, pero fallo la recompilacion. Revisa el error y vuelve a ejecutar el instalador.');
 console.log('Bola Voltio actualizada. Pulsa Ctrl+F5 una vez.');
}catch(e){console.error(e.message);process.exitCode=1;}
