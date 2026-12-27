// ============================================================
// EMPAQUETADOR (sin dependencias)
// ------------------------------------------------------------
// Une todos los JS/CSS listados en tools/bundle-manifest.json en
// dos archivos (js/bundle.js y css/bundle.css) respetando el orden,
// y actualiza el hash ?v=... de index.html para que el navegador
// no sirva una versión antigua desde caché.
//
// Uso:  node tools/build-bundle.js        (minificado, para jugar/subir)
//       node tools/build-bundle.js --dev  (sin minificar, para depurar)
// Cuando añadas o quites un archivo, actualiza bundle-manifest.json.
//
// La minificación usa esbuild si está instalado (npm install esbuild).
// Si no está, el build sigue funcionando sin minificar.
//
// También genera bundle.js.gz/.br y bundle.css.gz/.br precomprimidos
// para que el servidor los sirva directamente.
// ============================================================
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');

const ROOT = path.join(__dirname, '..');
const revisionTerrenos = require('./version-terrenos').versionTerrenos(ROOT);
const DEV = process.argv.includes('--dev');
let esbuild = null;
if (!DEV) {
    // En este equipo C:\tmp no es escribible para esbuild: usar una
    // carpeta temporal dentro del propio proyecto.
    try {
        const tmp = path.join(ROOT, '.tmp-esbuild');
        fs.mkdirSync(tmp, { recursive: true });
        process.env.TEMP = tmp;
        process.env.TMP = tmp;
    } catch (e) { }
    try { esbuild = require('esbuild'); } catch (e) { esbuild = null; }
}
const kb = n => (n / 1024).toFixed(0) + ' KB';

const manifestPath = path.join(__dirname, 'bundle-manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

function read(rel) {
    return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

// JS: separador con salto de línea + `;` para que un comentario `//`
// sin salto final no se coma el archivo siguiente.
let js = 'window.__revisionTerrenosBuild = ' + JSON.stringify(revisionTerrenos) + ';\n';
for (const rel of manifest.js) {
    js += `\n/* ==================== ${rel} ==================== */\n`;
    js += read(rel);
    js += '\n;\n';
}
let css = '';
for (const rel of manifest.css) {
    css += `\n/* ==================== ${rel} ==================== */\n`;
    css += read(rel).replace(/\?v=arenas-20261227/g, '?v=' + revisionTerrenos);
    css += '\n';
}

// ── Minificación (esbuild) ──────────────────────────────────
// Se conservan los identificadores porque los archivos son scripts
// clásicos y comparten globals entre sí (window.*, funciones sueltas).
if (esbuild) {
    try {
        const t = Date.now();
        js = esbuild.transformSync(js, {
            loader: 'js',
            target: 'es2019',
            minifyWhitespace: true,
            minifySyntax: true,
            minifyIdentifiers: false,
            legalComments: 'none'
        }).code;
        css = esbuild.transformSync(css, {
            loader: 'css',
            target: 'es2019',
            minify: true
        }).code;
        console.log(`   ⚡ Minificado con esbuild (${Date.now() - t} ms)`);
    } catch (e) {
        console.warn('   ⚠️ No se pudo minificar:', e.message);
    }
}

fs.writeFileSync(path.join(ROOT, 'js', 'bundle.js'), js);
fs.writeFileSync(path.join(ROOT, 'css', 'bundle.css'), css);

const hash = crypto.createHash('sha1').update(js).update(css).digest('hex').slice(0, 10);

const indexPath = path.join(ROOT, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');
const antes = html;
const metaTerrenos = '<meta name="arena-revision" content="' + revisionTerrenos + '" />';
if (/<meta name="arena-revision" content="[^"]*"\s*\/?\s*>/.test(html)) {
    html = html.replace(/<meta name="arena-revision" content="[^"]*"\s*\/?\s*>/, metaTerrenos);
} else {
    html = html.replace('<head>', '<head>\n    ' + metaTerrenos);
}
html = html.replace(/(href="css\/bundle\.css)\?v=[a-f0-9]*(")/, `$1?v=${hash}$2`);
html = html.replace(/(src="js\/bundle\.js)\?v=[a-f0-9]*(")/, `$1?v=${hash}$2`);
if (indexPath && html !== antes) fs.writeFileSync(indexPath, html);

// ── Precompresión gzip + brotli ──────────────────────────────
// El servidor sirve estos .gz/.br si el navegador los acepta, sin
// comprimir en cada petición.
function precomprimir(rel) {
    try {
        const fp = path.join(ROOT, rel);
        const buf = fs.readFileSync(fp);
        const gz = zlib.gzipSync(buf, { level: 9 });
        const br = zlib.brotliCompressSync(buf, {
            params: {
                [zlib.constants.BROTLI_PARAM_QUALITY]: 11,
                [zlib.constants.BROTLI_PARAM_SIZE_HINT]: buf.length
            }
        });
        fs.writeFileSync(fp + '.gz', gz);
        fs.writeFileSync(fp + '.br', br);
        console.log(`   🗜️ ${rel}: ${kb(buf.length)} → gzip ${kb(gz.length)} · br ${kb(br.length)}`);
    } catch (e) {
        console.warn(`   ⚠️ No se pudo precomprimir ${rel}:`, e.message);
    }
}
precomprimir('js/bundle.js');
precomprimir('css/bundle.css');

console.log(`✅ Bundle generado (v=${hash}; terrenos=${revisionTerrenos})`);
console.log(`   js/bundle.js  ${kb(Buffer.byteLength(js))}  (${manifest.js.length} archivos)`);
console.log(`   css/bundle.css ${kb(Buffer.byteLength(css))}  (${manifest.css.length} archivos)`);
