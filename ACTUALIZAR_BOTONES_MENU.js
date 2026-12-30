'use strict';
const fs = require('node:fs');
const path = require('node:path');
try {
    const index = path.join(__dirname, 'index.html');
    const css = path.join(__dirname, 'css/menu-botones-dorados.css');
    if (!fs.existsSync(index) || !fs.existsSync(css) || !fs.existsSync(path.join(__dirname,'css/menu-islas.css'))) {
        throw Error('Extrae el ZIP en la carpeta principal del juego, junto a index.html.');
    }
    const original = fs.readFileSync(index, 'utf8');
    const anchor = /<link\b[^>]*\bhref\s*=\s*["']css\/menu-islas\.css(?:\?[^"']*)?["'][^>]*>/i;
    const existing = /<link\b[^>]*\bhref\s*=\s*["']css\/menu-botones-dorados\.css(?:\?[^"']*)?["'][^>]*>/i;
    if (!anchor.test(original) || !original.includes('id="miNav"')) {
        throw Error('No se encuentra la portada de islas compatible; no se ha modificado index.html.');
    }
    const tag = '<link rel="stylesheet" href="css/menu-botones-dorados.css?v=1" />';
    const newline = original.includes('\r\n') ? '\r\n' : '\n';
    const html = existing.test(original) ? original.replace(existing,tag) : original.replace(anchor,match=>match+newline+'    '+tag);
    if (html !== original) fs.writeFileSync(index,html,'utf8');
    console.log('Botones dorados del menu instalados. Abre el juego y pulsa Ctrl+F5.');
} catch (e) { console.error(e.message); process.exitCode = 1; }
