// ============================================================
// SMOKE TEST · carga js/bundle.js en un DOM simulado
// ------------------------------------------------------------
// No sustituye a jugar la partida: sirve para detectar errores que
// `node --check` no ve (funciones que ya no existen, orden de carga,
// redeclaraciones, referencias rotas al inicializar).
//
// Uso:  node tools/smoke-test.js
// Salida 0 = OK · 1 = el bundle lanzó una excepción al cargar.
// ============================================================
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const BUNDLE = path.join(__dirname, '..', 'js', 'bundle.js');

function makeStyle() {
    const s = {};
    s.setProperty = (k, v) => { s[k] = v; };
    s.getPropertyValue = (k) => s[k] || '';
    s.removeProperty = (k) => { delete s[k]; };
    return s;
}

function makeEl(tag) {
    const noop = () => { };
    return {
        tagName: (tag || 'div').toUpperCase(),
        style: makeStyle(),
        dataset: {},
        children: [],
        childNodes: [],
        classList: {
            _s: new Set(),
            add(...c) { c.forEach(x => this._s.add(x)); },
            remove(...c) { c.forEach(x => this._s.delete(x)); },
            contains(c) { return this._s.has(c); },
            toggle(c) { this._s.has(c) ? this._s.delete(c) : this._s.add(c); }
        },
        className: '',
        innerHTML: '',
        textContent: '',
        innerText: '',
        value: '',
        disabled: false,
        width: 100,
        height: 100,
        naturalWidth: 0,
        complete: false,
        appendChild(c) { this.children.push(c); return c; },
        removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); return c; },
        insertBefore(c) { this.children.push(c); return c; },
        remove: noop,
        setAttribute: noop,
        removeAttribute: noop,
        getAttribute: () => null,
        hasAttribute: () => false,
        addEventListener: noop,
        removeEventListener: noop,
        dispatchEvent: () => true,
        querySelector: () => null,
        querySelectorAll: () => [],
        closest: () => null,
        getBoundingClientRect: () => ({ left: 0, top: 0, right: 100, bottom: 100, width: 100, height: 100, x: 0, y: 0 }),
        getContext: () => ({
            setTransform: noop, clearRect: noop, drawImage: noop, fillRect: noop,
            beginPath: noop, arc: noop, fill: noop, stroke: noop, save: noop, restore: noop,
            translate: noop, scale: noop, rotate: noop, closePath: noop, moveTo: noop,
            lineTo: noop, fillText: noop, createLinearGradient: () => ({ addColorStop: noop }),
            measureText: () => ({ width: 10 }), putImageData: noop, getImageData: () => ({ data: [] })
        }),
        focus: noop, blur: noop, click: noop, play: noop, pause: noop, load: noop,
        animate: () => ({ cancel: noop, finished: Promise.resolve() })
    };
}

const byId = new Map();
const document = {
    readyState: 'complete',
    body: makeEl('body'),
    head: makeEl('head'),
    documentElement: makeEl('html'),
    createElement: makeEl,
    createElementNS: (ns, tag) => makeEl(tag),
    createTextNode: (t) => ({ textContent: t }),
    getElementById: (id) => {
        if (!byId.has(id)) byId.set(id, makeEl('div'));
        return byId.get(id);
    },
    querySelector: () => null,
    querySelectorAll: () => [],
    getElementsByClassName: () => [],
    getElementsByTagName: () => [],
    addEventListener: () => { },
    removeEventListener: () => { },
    dispatchEvent: () => true,
    execCommand: () => true,
    cookie: ''
};

function fakeStorage() {
    const m = new Map();
    return {
        getItem: k => (m.has(k) ? m.get(k) : null),
        setItem: (k, v) => m.set(k, String(v)),
        removeItem: k => m.delete(k),
        clear: () => m.clear(),
        key: i => Array.from(m.keys())[i] || null,
        get length() { return m.size; }
    };
}

const win = {
    document,
    innerWidth: 1280,
    innerHeight: 800,
    devicePixelRatio: 1,
    location: { href: 'http://localhost/', search: '', hash: '', pathname: '/', reload() { } },
    navigator: { userAgent: 'node', language: 'es-ES', languages: ['es-ES'], vibrate: () => true, onLine: true },
    localStorage: fakeStorage(),
    sessionStorage: fakeStorage(),
    performance: { now: () => Date.now() },
    addEventListener: () => { },
    removeEventListener: () => { },
    dispatchEvent: () => true,
    matchMedia: () => ({ matches: false, addEventListener: () => { }, addListener: () => { }, removeEventListener: () => { } }),
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => { },
    setTimeout: () => 0,
    clearTimeout: () => { },
    setInterval: () => 0,
    clearInterval: () => { },
    alert: () => { }, confirm: () => false, prompt: () => null,
    fetch: () => Promise.reject(new Error('fetch no disponible en el smoke test')),
    Audio: function () { return makeEl('audio'); },
    Image: function () { return makeEl('img'); },
    speechSynthesis: { speak: () => { }, cancel: () => { } },
    SpeechSynthesisUtterance: function () { },
    scrollTo: () => { },
    open: () => null,
    getSelection: () => ({ removeAllRanges() { }, addRange() { } }),
    crypto: { getRandomValues: (a) => a },
    url: 'http://localhost/'
};

class FakeObserver {
    observe() { }
    unobserve() { }
    disconnect() { }
    takeRecords() { return []; }
}

win.MutationObserver = FakeObserver;
win.IntersectionObserver = FakeObserver;
win.ResizeObserver = FakeObserver;
win.Event = function (t) { this.type = t; };
win.CustomEvent = function (t, o) { this.type = t; this.detail = (o || {}).detail; };
win.Element = function () { };
win.HTMLElement = function () { };
win.Node = function () { };
win.structuredClone = (o) => JSON.parse(JSON.stringify(o));
win.URL = URL;
win.URLSearchParams = URLSearchParams;
win.TextEncoder = TextEncoder;
win.TextDecoder = TextDecoder;
win.AbortController = AbortController;
win.Blob = function () { };
win.FileReader = function () { this.readAsDataURL = () => { }; this.addEventListener = () => { }; };
win.XMLHttpRequest = function () { this.open = () => { }; this.send = () => { }; this.addEventListener = () => { }; };
win.WebSocket = function () { this.addEventListener = () => { }; this.send = () => { }; this.close = () => { }; };
win.AudioContext = function () {
    return {
        createOscillator: () => ({ connect() { }, start() { }, stop() { }, frequency: { value: 0 } }),
        createGain: () => ({ connect() { }, gain: { value: 0, setValueAtTime() { }, exponentialRampToValueAtTime() { } } }),
        destination: {}, currentTime: 0, close() { }
    };
};

win.window = win;
win.self = win;
win.globalThis = win;
win.top = win;
win.parent = win;

const ctx = vm.createContext(win);
ctx.console = console;
ctx.Math = Math;
ctx.Date = Date;
ctx.JSON = JSON;
ctx.Promise = Promise;

let erroresConsola = 0;
const origError = console.error;
console.error = (...a) => { erroresConsola++; origError.apply(console, ['[console.error]', ...a]); };

// Silenciar el ruido normal de arranque
const origLog = console.log;
console.log = () => { };

let ok = true;
try {
    vm.runInContext(fs.readFileSync(BUNDLE, 'utf8'), ctx, { filename: 'bundle.js', timeout: 20000 });
} catch (e) {
    ok = false;
    console.log = origLog;
    console.log('❌ El bundle lanzó una excepción al cargar:');
    console.log(e && e.stack ? e.stack.split('\n').slice(0, 10).join('\n') : e);
}
console.log = origLog;
console.error = origError;

const esperadas = ['combatir', 'aplicarSinergias', 'aplicarSinergiasEnemigo', 'getShopOdds',
    'comprarDesdeTiendaIndependiente', 'renderizar', 'calcularFearAuraBonus', 'canjearTramoNuevaVerde'];
const faltan = esperadas.filter(n => typeof ctx[n] !== 'function');

// El forzado del botón DATOS (main.js) debe haberse aplicado al arrancar
const btnDatos = byId.get('btnPostCombate');
const botonOk = !!btnDatos && btnDatos.style.display === 'flex' && btnDatos.style.zIndex === '99999';

if (ok && faltan.length === 0 && botonOk) {
    console.log(`✅ bundle.js carga correctamente (${esperadas.length} funciones clave presentes, ${erroresConsola} console.error)`);
    process.exit(0);
}

if (!botonOk) console.log('❌ El botón #btnPostCombate no recibió los estilos forzados al arrancar');
if (faltan.length) console.log('❌ Funciones globales ausentes:', faltan.join(', '));
process.exit(1);
