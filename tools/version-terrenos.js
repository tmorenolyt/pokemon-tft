// Revisión de los archivos reales, independiente de la versión del código.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function versionTerrenos(root) {
    const carpeta = path.join(root, 'assets', 'backgrounds');
    const hash = crypto.createHash('sha256');
    const archivos = fs.readdirSync(carpeta).filter(n => /^terreno(?:-?[a-z0-9]+)?\.webp$/i.test(n)).sort();
    if (!archivos.length) throw new Error('No se encontraron terrenos');
    for (const nombre of archivos) {
        const bytes = fs.readFileSync(path.join(carpeta, nombre));
        hash.update(nombre + '\0' + bytes.length + '\0');
        hash.update(bytes);
    }
    return hash.digest('hex').slice(0, 16);
}
module.exports = { versionTerrenos };
