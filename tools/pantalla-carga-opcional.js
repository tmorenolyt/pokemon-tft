// Activa/desactiva la pantalla inicial sin borrar el diseño ni sustituir index.html.
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');

function preparar(html, bienvenida, activar) {
    const tag = '<div id="pantallaCarga">';
    const oculto = '<div id="pantallaCarga" hidden style="display:none!important">';
    const bloques = html.match(/<div\s+id="pantallaCarga"[^>]*>/g) || [];
    if (bloques.length !== 1 || ![tag, oculto].includes(bloques[0])) {
        throw new Error('No se reconoce la pantalla de carga. No se ha modificado el proyecto.');
    }
    const eol = bienvenida.includes('\r\n') ? '\r\n' : '\n';
    const marca = '        // Pantalla de carga opcional: sin esperas si está desactivada.';
    const inicio = '        // Se espera a que termine la carga real (o 5 s como máximo),';
    const bloque = [
        marca,
        "        const pantalla = document.getElementById('pantallaCarga');",
        '        if (!pantalla || pantalla.hidden) {',
        '            if (pantalla && pantalla.parentNode) pantalla.remove();',
        '            if (hayIntro) mostrar();',
        '            return;',
        '        }',
        ''
    ].join(eol);
    if (!bienvenida.includes(marca)) {
        if (bienvenida.split(inicio).length !== 2) throw new Error('No se reconoce el arranque original. No se ha modificado el proyecto.');
        bienvenida = bienvenida.replace(inicio, bloque + inicio);
    }
    return { html: html.replace(bloques[0], activar ? tag : oculto), bienvenida };
}

function aplicar(activar, dir = root) {
    const archivoHtml = path.join(dir,'index.html');
    const archivoJs = path.join(dir,'js/ui/bienvenida.js');
    const html = fs.readFileSync(archivoHtml,'utf8');
    const bienvenida = fs.readFileSync(archivoJs,'utf8');
    const nuevo = preparar(html,bienvenida,activar);
    // Validar ambos archivos antes de escribir ninguno.
    if (nuevo.html !== html) fs.writeFileSync(archivoHtml,nuevo.html);
    if (nuevo.bienvenida !== bienvenida) fs.writeFileSync(archivoJs,nuevo.bienvenida);

    const archivoTest = path.join(dir,'tests/e2e/menu.spec.js');
    if (fs.existsSync(archivoTest)) {
        const original = fs.readFileSync(archivoTest,'utf8');
        // La bienvenida sigue siendo obligatoria, tanto con carga como sin ella.
        const mod = original
            .replace("primer arranque: carga, bienvenida de Oak y menú", "primer arranque: bienvenida de Oak y menú")
            .replace(/    \/\/ Pantalla de carga\r?\n    await expect\(page\.locator\('#pantallaCarga'\)\)\.toBeVisible\(\);\r?\n\r?\n/, '')
            .replace('    // Tras la carga mínima (~3 s) aparece la bienvenida de Oak', '    // La bienvenida debe mostrarse con o sin pantalla de carga.')
            .replace(/(    await expect\(overlay\)\.toBeVisible\(\{ timeout: 10000 \}\);)(?!\r?\n    await expect\(page\.locator\('#pantallaCarga'\)\)\.toBeHidden)/, "$1"+(original.includes('\r\n')?'\r\n':'\n')+"    await expect(page.locator('#pantallaCarga')).toBeHidden();");
        if (mod !== original) fs.writeFileSync(archivoTest,mod);
    }
    console.log(activar ? 'Pantalla de carga recuperada.' : 'Pantalla de carga desactivada. El diseño permanece guardado.');
}
if (require.main === module) {
    try { aplicar(process.argv.includes('--restaurar')); }
    catch (e) { console.error(e.message); process.exitCode = 1; }
}
module.exports = { preparar, aplicar };
