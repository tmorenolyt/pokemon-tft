// ============================================================
// VALIDADOR DE DATOS Y RECURSOS
// Uso:  node tools/validar-datos.js
// ------------------------------------------------------------
// Comprueba que los datos del juego son coherentes y que los
// recursos referenciados existen (sprites WebP/GIF, iconos,
// fondos, sonidos...). Así los errores de datos se detectan en
// el build y no en mitad de una partida.
// ============================================================
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const errores = [];
const avisos = [];

function err(msg) { errores.push(msg); }
function warn(msg) { avisos.push(msg); }
function existe(rel) {
    try { return fs.existsSync(path.join(ROOT, rel)); } catch (e) { return false; }
}

// ¿Existe el mismo archivo con otra extensión? (p. ej. menu.ogg → menu.mp3
// usado como formato de respaldo: no es un recurso roto).
function existeAlternativa(rel) {
    try {
        const dir = path.dirname(path.join(ROOT, rel));
        const base = path.basename(rel).replace(/\.[^.]+$/, '').toLowerCase();
        return fs.readdirSync(dir).some(f => f.replace(/\.[^.]+$/, '').toLowerCase() === base);
    } catch (e) { return false; }
}

function cargarDatos(rel, extra) {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    const ctx = Object.assign({
        window: {},
        console: console,
        CONFIG: { ICON_BASE_URL: 'assets/icons/', SPRITE_BASE_URL: 'assets/sprites/pokemon/' }
    }, extra || {});
    vm.createContext(ctx);
    vm.runInContext(code + `
        ;this.__datos = {
            POKEMONS: typeof POKEMONS !== 'undefined' ? POKEMONS : null,
            POKEMONS_EVOLUCIONES: typeof POKEMONS_EVOLUCIONES !== 'undefined' ? POKEMONS_EVOLUCIONES : null,
            TODOS_POKEMONS: typeof TODOS_POKEMONS !== 'undefined' ? TODOS_POKEMONS : null,
            OBJETOS: typeof OBJETOS !== 'undefined' ? OBJETOS : null,
            MOVIMIENTO_ICONS: typeof MOVIMIENTO_ICONS !== 'undefined' ? MOVIMIENTO_ICONS : null
        };`, ctx, { filename: rel });
    return ctx.__datos;
}

// ── 1. Pokémon ───────────────────────────────────────────────
const datos = cargarDatos('js/data/pokemon.js');
const pokemons = datos.TODOS_POKEMONS || [].concat(datos.POKEMONS || [], datos.POKEMONS_EVOLUCIONES || []);
if (!pokemons.length) err('No se ha podido cargar la lista de Pokémon.');

const nombres = new Set();
const ids = new Set();
const esNumero = v => typeof v === 'number' && isFinite(v);
const esStatValida = v => {
    if (esNumero(v)) return true;
    if (Array.isArray(v)) return v.every(esNumero);
    if (v && typeof v === 'object') {
        const claves = Object.keys(v);
        return claves.length > 0 && claves.every(k => !isNaN(Number(k)) && esNumero(v[k]));
    }
    return false;
};

for (const p of pokemons) {
    const nombre = p && p.nombre ? String(p.nombre) : '(sin nombre)';
    if (!p || !p.nombre) { err('Pokémon sin nombre.'); continue; }
    if (nombres.has(nombre)) err(`Pokémon duplicado: ${nombre}`);
    nombres.add(nombre);
    if (p.id != null) {
        if (ids.has(p.id)) err(`id duplicado ${p.id} (${nombre})`);
        ids.add(p.id);
    }

    if (!Number.isInteger(p.coste) || p.coste < 1 || p.coste > 5) {
        err(`${nombre}: coste inválido (${p.coste})`);
    }
    if (!Array.isArray(p.tipos) || !p.tipos.length || p.tipos.some(t => typeof t !== 'string' || !t)) {
        err(`${nombre}: tipos inválidos`);
    }
    if (typeof p.clase !== 'string' || !p.clase) err(`${nombre}: clase inválida`);

    ['hp', 'ataque', 'spAttack'].forEach(k => {
        if (!esStatValida(p[k])) err(`${nombre}: ${k} con formato inválido (${JSON.stringify(p[k])})`);
    });
    ['defense', 'spDefense', 'attackSpeed', 'critRate', 'critDamage', 'startingEnergy', 'energyGauge'].forEach(k => {
        if (p[k] != null && !esStatValida(p[k])) err(`${nombre}: ${k} no numérico`);
    });

    if (p.evolucion && !pokemons.some(x => x.nombre === p.evolucion)) {
        err(`${nombre}: evoluciona a "${p.evolucion}", que no existe`);
    }

    // Sprite estático (WebP) o animado (GIF)
    const spriteId = p.spriteId || p.id;
    if (spriteId != null) {
        const opciones = [
            `assets/sprites/pokemon/${spriteId}.webp`,
            `assets/sprites/pokemon/${spriteId}.gif`,
            `assets/sprites/pokemon/static/${spriteId}.webp`
        ];
        if (!opciones.some(existe)) err(`${nombre}: falta el sprite ${spriteId} (.webp/.gif)`);
    }
}

// ── 2. Objetos ───────────────────────────────────────────────
const datosObj = cargarDatos('js/data/objetos.js');
const objetos = datosObj.OBJETOS || {};
for (const [nombre, o] of Object.entries(objetos)) {
    if (!o || typeof o !== 'object') { err(`Objeto inválido: ${nombre}`); continue; }
    if (o.emoji && String(o.emoji).startsWith('assets/') && !existe(o.emoji)) {
        err(`Objeto "${nombre}": falta el icono ${o.emoji}`);
    }
    if (!o.descripcion) warn(`Objeto "${nombre}" sin descripción`);
}

// ── 3. Iconos de movimientos ─────────────────────────────────
const datosMov = cargarDatos('js/data/movimientoIcons.js');
const iconosMov = datosMov.MOVIMIENTO_ICONS || {};
let movsRevisados = 0;
for (const [clave, archivo] of Object.entries(iconosMov)) {
    if (!archivo) continue;
    movsRevisados++;
    const rel = 'assets/icons/movimientos/' + archivo;
    if (!existe(rel)) err(`Icono de movimiento "${clave}": falta ${rel}`);
}

// ── 4. Iconos de tipo y clase (config.js) ────────────────────
const configSrc = fs.readFileSync(path.join(ROOT, 'js/config.js'), 'utf8');
for (const m of configSrc.matchAll(/"(tipos|clases)\/([^"]+\.webp)"/g)) {
    const rel = 'assets/icons/' + m[1] + '/' + m[2];
    if (!existe(rel)) err(`Icono ${m[1]}: falta ${rel}`);
}

// ── 5. Fondos de las arenas (logros.js) ──────────────────────
const logrosSrc = fs.readFileSync(path.join(ROOT, 'js/systems/logros.js'), 'utf8');
for (const m of logrosSrc.matchAll(/archivo:\s*'([^']+\.(?:webp|gif|png))'/g)) {
    const rel = 'assets/backgrounds/' + m[1];
    if (!existe(rel)) err(`Arena: falta el fondo ${rel}`);
}

// ── 6. Recursos estáticos citados en JS/CSS/HTML ─────────────
function walk(dir, out) {
    for (const f of fs.readdirSync(dir)) {
        const p = path.join(dir, f);
        const st = fs.statSync(p);
        if (st.isDirectory()) walk(p, out);
        else out.push(p);
    }
    return out;
}
const fuentes = [].concat(
    walk(path.join(ROOT, 'js'), []).filter(f => !/bundle\.js$/.test(f)),
    walk(path.join(ROOT, 'css'), []).filter(f => !/bundle\.css$/.test(f)),
    [path.join(ROOT, 'index.html'), path.join(ROOT, 'online.html'), path.join(ROOT, 'manifest.webmanifest')]
);
const RE = /assets\/[^"'`\s)]+\.(?:webp|gif|mp3|ogg|wav|svg|ico|woff2?)/g;
const vistos = new Set();
for (const f of fuentes) {
    let txt;
    try { txt = fs.readFileSync(f, 'utf8'); } catch (e) { continue; }
    for (const m of txt.matchAll(RE)) {
        const rel = m[0];
        if (rel.includes('$') || rel.includes('+') || rel.includes('{')) continue;
        if (rel.includes('*') || rel.includes('?')) continue; // comodines de comentarios
        if (vistos.has(rel)) continue;
        vistos.add(rel);
        if (existe(rel)) continue;
        if (existeAlternativa(rel)) {
            warn(`${path.relative(ROOT, f)}: ${rel} no existe, pero hay alternativa de otro formato`);
            continue;
        }
        err(`${path.relative(ROOT, f)}: falta ${rel}`);
    }
}

// ── Resultado ────────────────────────────────────────────────
console.log(`📊 Validación: ${pokemons.length} Pokémon · ${Object.keys(objetos).length} objetos · ${movsRevisados} iconos de movimiento · ${vistos.size} recursos estáticos`);

if (avisos.length) {
    console.log(`\n⚠️  ${avisos.length} aviso(s):`);
    avisos.slice(0, 20).forEach(a => console.log('   ·', a));
}
if (errores.length) {
    console.log(`\n❌ ${errores.length} error(es):`);
    errores.slice(0, 60).forEach(e => console.log('   ✗', e));
    if (errores.length > 60) console.log(`   … y ${errores.length - 60} más`);
    process.exit(1);
}
console.log('\n✅ Datos y recursos correctos.');
