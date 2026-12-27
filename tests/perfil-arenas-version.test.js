const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { ROOT, mundo } = require('./helpers');

function perfilConRevision(revision, mapa = 'pradera', preview = null) {
    const c = mundo(['js/main/rivales.js', 'js/systems/logros.js'], {
        URL,
        setTimeout() {},
        document: {
            baseURI: 'https://juego.example/index.html',
            readyState: 'loading',
            querySelector: s => s.includes('arena-revision') ? { content: revision } : null,
            addEventListener() {},
            getElementById() { return null; }
        }
    });
    const source = fs.readFileSync(path.join(ROOT, 'js/ui/perfilPanel.js'), 'utf8');
    // Exponer las dos funciones privadas para verificar exactamente el HTML
    // que genera el panel, sin arrancar el menú ni modificar el perfil real.
    vm.runInContext(source.replace('window.PerfilUsuario = {', `
        window.__testPerfilArenas = function(mapa, preview) {
            draft = { mapa }; mapaPreview = preview;
            return { listado: renderArenas(), detalle: renderMapPreview() };
        };
        window.PerfilUsuario = {
    `), c);
    return { c, ...c.__testPerfilArenas(mapa, preview) };
}

test('Avatar > Arenas: todas las miniaturas usan el mismo archivo y revisión que el tablero', () => {
    const { c, listado, detalle } = perfilConRevision('0123456789abcdef');
    const urls = Array.from(listado.matchAll(/<img src="([^"]+)"/g), m => m[1]);
    assert.equal(urls.length, c.Logros.MAPAS.length);
    c.Logros.MAPAS.forEach((m, i) => {
        assert.equal(urls[i], c.rutaTerrenoVersionada(m.archivo), m.id);
        assert.ok(fs.existsSync(path.join(ROOT, 'assets/backgrounds', m.archivo)), m.archivo);
    });
    assert.ok(detalle.includes('src="' + c.rutaTerrenoVersionada('terreno.webp') + '"'));
    assert.doesNotMatch(listado, /background-image:/);
    assert.match(listado, /seleccionada/);
    assert.match(listado, /bloqueada/);
});

test('la vista previa de una arena bloqueada no conserva la revisión anterior', () => {
    const a = perfilConRevision('0123456789abcdef', 'pradera', 'fuego');
    const b = perfilConRevision('fedcba9876543210', 'pradera', 'fuego');
    const url = b.c.rutaTerrenoVersionada('terreno-fuego.webp');
    assert.ok(b.listado.includes(url));
    assert.ok(b.detalle.includes(url));
    assert.ok(a.detalle.includes('0123456789abcdef'));
    assert.doesNotMatch(b.listado + b.detalle, /0123456789abcdef/);
    assert.match(b.detalle, /perfil-map-preview-lock/);
});
