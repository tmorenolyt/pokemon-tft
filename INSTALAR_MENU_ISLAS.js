/* Instalación idempotente: conserva las modificaciones locales de index.html. */
'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=__dirname, index=path.join(root,'index.html');
const files=['css/menu-islas.css','js/ui/menuIslas.js','assets/backgrounds/menu-islas/bosque-original.webp','assets/backgrounds/menu-islas/bosque.webp','assets/backgrounds/menu-islas/glaciar.webp','assets/backgrounds/menu-islas/ruinas.webp','assets/backgrounds/menu-islas/ruinas-velas.webp','assets/backgrounds/menu-islas/volcan.webp'];
try{
 if(!fs.existsSync(path.join(root,'package.json'))||!fs.existsSync(index))throw Error('Extrae el ZIP en la carpeta principal del juego, junto a index.html y package.json.');
 for(const file of files)if(!fs.existsSync(path.join(root,file)))throw Error('Falta '+file+'. Extrae todas las carpetas del ZIP.');
 let html=fs.readFileSync(index,'utf8'),out=html;
 if(!/id=["']vistaMenu["']/.test(html)||!/<\/head\s*>/i.test(html)||!/<\/body\s*>/i.test(html))throw Error('No se reconoce la portada de esta version. No se modifico index.html.');
 const eol=html.includes('\r\n')?'\r\n':'\n';
 if(!html.includes('css/menu-islas.css'))out=out.replace(/<\/head\s*>/i,'    <link rel="stylesheet" href="css/menu-islas.css?v=1" />'+eol+'</head>');
 if(!html.includes('js/ui/menuIslas.js'))out=out.replace(/<\/body\s*>/i,'    <script defer src="js/ui/menuIslas.js?v=1"></script>'+eol+'</body>');
 if(out!==html){const backup=path.join(root,'index.antes-menu-islas.bak');if(!fs.existsSync(backup))fs.writeFileSync(backup,html);fs.writeFileSync(index,out);console.log('Portada instalada. Copia de seguridad: index.antes-menu-islas.bak');}
 else console.log('La portada ya estaba instalada. No se han duplicado enlaces.');
 console.log('No es necesario recompilar. Abre el juego y recarga con Ctrl+F5.');
}catch(e){console.error(e.message);process.exitCode=1;}
