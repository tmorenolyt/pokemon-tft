// ============================================================
// TESTS DEL SERVIDOR ONLINE (rutas de sala)
// Arranca servidor-online.js en un puerto de prueba y habla con
// su API real mediante fetch.
// ============================================================
const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const PORT = 8131;
const BASE = `http://127.0.0.1:${PORT}`;

let servidor = null;

function dormir(ms) { return new Promise(r => setTimeout(r, ms)); }

async function arrancarServidor() {
    if (servidor) return;
    servidor = spawn(process.execPath, ['servidor-online.js'], {
        cwd: ROOT,
        env: Object.assign({}, process.env, { PORT: String(PORT), ACCESS_KEY: '' }),
        stdio: 'ignore'
    });

    const limite = Date.now() + 45000;
    while (Date.now() < limite) {
        try {
            const r = await fetch(BASE + '/api/version');
            if (r.ok) return;
        } catch (e) { }
        await dormir(400);
    }
    throw new Error('El servidor de prueba no arrancó');
}

function pararServidor() {
    if (!servidor) return;
    try { servidor.kill(); } catch (e) { }
    servidor = null;
}

async function post(ruta, cuerpo) {
    const r = await fetch(BASE + ruta, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cuerpo || {})
    });
    let json = null;
    try { json = await r.json(); } catch (e) { }
    return { status: r.status, json };
}

async function state(room) {
    const r = await fetch(BASE + '/api/state?room=' + encodeURIComponent(room));
    return r.json();
}

test('API del servidor online: sala, listos, inicio, tablero y salida', async (t) => {
    await arrancarServidor();
    t.after(pararServidor);

    const room = 'test-' + Date.now();
    const p1 = 'p1-' + Date.now();
    const p2 = 'p2-' + Date.now();
    const p3 = 'p3-' + Date.now();

    // Versión
    const ver = await fetch(BASE + '/api/version').then(r => r.json());
    assert.ok(ver.ok);
    assert.ok(ver.version);

    // Entra el primero → es el anfitrión
    let r = await post('/api/join', { room, pid: p1, name: 'Uno', avatar: 'rojo' });
    assert.equal(r.status, 200);
    let s = await state(room);
    assert.equal(s.host, p1);
    assert.equal(Object.keys(s.players).length, 1);

    // Entra el segundo
    r = await post('/api/join', { room, pid: p2, name: 'Dos', avatar: 'azul' });
    assert.equal(r.status, 200);
    s = await state(room);
    assert.equal(Object.keys(s.players).length, 2);
    assert.equal(s.allReady, false);

    // Tercero rechazado (sala de 2)
    r = await post('/api/join', { room, pid: p3, name: 'Tres' });
    assert.equal(r.status, 409);
    assert.match(String(r.json.error || ''), /llena/i);

    // Marcar listos con equipos
    await post('/api/ready', { room, pid: p1, team: [1, null, null], bench: [], baul: [] });
    await post('/api/ready', { room, pid: p2, team: [null, 2, null], bench: [], baul: [] });
    s = await state(room);
    assert.equal(s.allReady, true);
    assert.equal(s.players.find(x => x.pid === p1).ready, true);
    assert.deepEqual(s.players.find(x => x.pid === p1).board, [1, null, null]);

    // Solo el anfitrión puede empezar
    r = await post('/api/start', { room, pid: p2 });
    assert.equal(r.status, 403);
    r = await post('/api/start', { room, pid: p1 });
    assert.equal(r.status, 200);

    s = await state(room);
    assert.equal(s.started, true);
    assert.equal(s.phase, 'prep');
    assert.ok(s.prepUntil > Date.now());

    // Actualizar tablero
    r = await post('/api/board', { room, pid: p2, board: [9, 8], bench: [7] });
    assert.equal(r.status, 200);
    s = await state(room);
    const j2 = s.players.find(x => x.pid === p2);
    assert.deepEqual(j2.board, [9, 8]);
    assert.deepEqual(j2.bench, [7]);

    // Salir el segundo
    r = await post('/api/leave', { room, pid: p2 });
    assert.equal(r.status, 200);
    s = await state(room);
    assert.equal(Object.keys(s.players).length, 1);
    assert.ok(!s.players.some(x => x.pid === p2));

    // Reset de la sala
    r = await post('/api/reset', { room, pid: p1 });
    assert.equal(r.status, 200);
    s = await state(room);
    assert.equal(s.round, 1);
    assert.equal(s.started, false);
});

test('API: rechaza peticiones sin pid o de salas inexistentes', async (t) => {
    await arrancarServidor();
    t.after(pararServidor);

    const room = 'test-bad-' + Date.now();

    let r = await post('/api/join', { room, name: 'SinPid' });
    assert.equal(r.status, 400);

    r = await post('/api/ready', { room, pid: 'fantasma' });
    assert.equal(r.status, 400);

    r = await post('/api/start', { room, pid: 'fantasma' });
    assert.equal(r.status, 400);

    const s = await state(room);
    assert.equal(Object.keys(s.players).length, 0);
});
