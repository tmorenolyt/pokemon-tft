'use strict';
const fs=require('node:fs'),path=require('node:path');
try{
 const index=path.join(__dirname,'index.html');
 if(!fs.existsSync(index)||!fs.existsSync(path.join(__dirname,'css/menu-islas.css'))||!fs.existsSync(path.join(__dirname,'js/ui/menuIslas.js')))throw Error('Extrae todo el ZIP junto a index.html en la carpeta principal del juego.');
 const html=fs.readFileSync(index,'utf8');
 const css=/(href=["']css\/menu-islas\.css)(?:\?[^"']*)?(["'])/g;
 const js=/(src=["']js\/ui\/menuIslas\.js)(?:\?[^"']*)?(["'])/g;
 if(!css.test(html)||!js.test(html))throw Error('No se encuentra la portada de cuatro islas instalada.');
 const out=html.replace(css,'$1?v=5$2').replace(js,'$1?v=5$2');
 if(out!==html)fs.writeFileSync(index,out);
 console.log('Grito sincronizado con la aparicion. Pulsa Ctrl+F5 al abrir el juego.');
}catch(e){console.error(e.message);process.exitCode=1;}
