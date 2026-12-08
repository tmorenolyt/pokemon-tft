// ============================================================
// SOCIAL-STORE · presencia y solicitudes de amistad
// ------------------------------------------------------------
// Compartido por servidor.js (estático) y servidor-online.js.
// Sustituye a ntfy para PC + móvil en la misma red/host, sin
// cuotas diarias. Si el servidor no está disponible, el cliente
// usa ntfy como respaldo.
// ============================================================
'use strict';

const PRESENCIA_MS = 2 * 60 * 1000;
const RETENCION_MS = 48 * 60 * 60 * 1000;

const estado = {
    presencia: new Map(),   // nickLower -> { nick, avatar, enPartida, ts }
    solicitudes: [],        // { id, de, para, ts }
    respuestas: [],         // { id, de, para, ok, ts }
    mensajes: []            // { id, de, para, texto, ts }
};

function json(res, obj, status) {
    res.writeHead(status || 200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
    });
    res.end(JSON.stringify(obj));
}

function leerCuerpo(req, limite) {
    return new Promise(function (resolve) {
        let body = '';
        let size = 0;
        req.on('data', function (chunk) {
            size += chunk.length;
            if (size > (limite || 32 * 1024)) { resolve({}); req.destroy(); return; }
            body += chunk;
        });
        req.on('end', function () {
            try { resolve(body ? JSON.parse(body) : {}); } catch (e) { resolve({}); }
        });
        req.on('error', function () { resolve({}); });
    });
}

function limpiar() {
    const ahora = Date.now();
    for (const [k, p] of estado.presencia) {
        if (!p.ts || (ahora - p.ts) > PRESENCIA_MS) estado.presencia.delete(k);
    }
    estado.solicitudes = estado.solicitudes.filter(function (s) { return s && (ahora - (s.ts || 0)) < RETENCION_MS; });
    estado.respuestas = estado.respuestas.filter(function (r) { return r && (ahora - (r.ts || 0)) < RETENCION_MS; });
    estado.mensajes = estado.mensajes.filter(function (m) { return m && (ahora - (m.ts || 0)) < RETENCION_MS; }).slice(-200);
}

function jugadores() {
    limpiar();
    return Array.from(estado.presencia.values()).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
}

async function handle(req, res, url) {
    if (!url.pathname || url.pathname.indexOf('/api/social') !== 0) return false;
    limpiar();
    const ruta = url.pathname;

    if (ruta === '/api/social/presence' && req.method === 'POST') {
        const b = await leerCuerpo(req);
        const nick = String(b.nick || '').trim().slice(0, 16);
        if (!nick) { json(res, { ok: false, error: 'nick' }, 400); return true; }
        estado.presencia.set(nick.toLowerCase(), {
            nick: nick,
            avatar: String(b.avatar || '').slice(0, 24),
            nivel: (typeof b.nivel === 'number' && b.nivel > 0) ? b.nivel : null,
            xpPct: (typeof b.xpPct === 'number') ? b.xpPct : null,
            xpEn: (typeof b.xpEn === 'number') ? b.xpEn : null,
            xpNec: (typeof b.xpNec === 'number') ? b.xpNec : null,
            victorias: (typeof b.victorias === 'number') ? b.victorias : null,
            partidas: (typeof b.partidas === 'number') ? b.partidas : null,
            ratio: (typeof b.ratio === 'number') ? b.ratio : null,
            titulo: String(b.titulo || '').slice(0, 24),
            frase: String(b.frase || '').slice(0, 60),
            insignias: Array.isArray(b.insignias)
                ? b.insignias.map(function (x) { return String(x || '').slice(0, 24); }).filter(Boolean).slice(0, 4)
                : [],
            emote: String(b.emote || '').slice(0, 8),
            enPartida: b.enPartida === true,
            ts: Date.now()
        });
        json(res, { ok: true, players: jugadores() });
        return true;
    }

    if (ruta === '/api/social/players' && req.method === 'GET') {
        json(res, { ok: true, players: jugadores() });
        return true;
    }

    if (ruta === '/api/social/request' && req.method === 'POST') {
        const b = await leerCuerpo(req);
        const de = String(b.de || '').trim().slice(0, 16);
        const para = String(b.para || '').trim().slice(0, 16);
        if (!de || !para) { json(res, { ok: false, error: 'de/para' }, 400); return true; }
        const id = String(b.id || ('s' + Date.now() + '-' + Math.random().toString(36).slice(2, 6)));
        if (!estado.solicitudes.some(function (s) { return s.id === id; })) {
            estado.solicitudes.push({ id: id, de: de, para: para, ts: Number(b.ts) || Date.now() });
        }
        json(res, { ok: true, id: id });
        return true;
    }

    if (ruta === '/api/social/response' && req.method === 'POST') {
        const b = await leerCuerpo(req);
        const id = String(b.id || '');
        if (!id) { json(res, { ok: false, error: 'id' }, 400); return true; }
        estado.respuestas.push({
            id: id,
            de: String(b.de || '').trim().slice(0, 16),
            para: String(b.para || '').trim().slice(0, 16),
            ok: b.ok === true,
            ts: Date.now()
        });
        json(res, { ok: true });
        return true;
    }

    if (ruta === '/api/social/message' && req.method === 'POST') {
        const b = await leerCuerpo(req);
        const de = String(b.de || '').trim().slice(0, 16);
        const para = String(b.para || '').trim().slice(0, 16);
        const texto = String(b.texto || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 160);
        if (!de || !para || !texto) { json(res, { ok: false, error: 'de/para/texto' }, 400); return true; }
        const id = String(b.id || ('m' + Date.now() + '-' + Math.random().toString(36).slice(2, 6)));
        if (!estado.mensajes.some(function (m) { return m.id === id; })) {
            estado.mensajes.push({
                id: id, de: de, para: para, texto: texto,
                avatar: String(b.avatar || '').slice(0, 24),
                ts: Number(b.ts) || Date.now()
            });
        }
        json(res, { ok: true, id: id });
        return true;
    }

    if (ruta === '/api/social/events' && req.method === 'GET') {
        const pid = String(url.searchParams.get('pid') || '').trim().toLowerCase();
        const ev = [];
        jugadores().forEach(function (p) {
            ev.push({
                tipo: 'presencia', nick: p.nick, avatar: p.avatar, nivel: p.nivel,
                xpPct: p.xpPct, xpEn: p.xpEn, xpNec: p.xpNec,
                victorias: p.victorias, partidas: p.partidas, ratio: p.ratio,
                titulo: p.titulo, frase: p.frase, insignias: p.insignias, emote: p.emote,
                enPartida: p.enPartida, ts: p.ts
            });
        });
        if (pid) {
            estado.solicitudes.forEach(function (s) {
                if (String(s.para || '').toLowerCase() === pid) ev.push({ tipo: 'solicitud', id: s.id, de: s.de, para: s.para, ts: s.ts });
            });
            estado.respuestas.forEach(function (r) {
                if (String(r.para || '').toLowerCase() === pid) ev.push({ tipo: 'respuesta', id: r.id, de: r.de, para: r.para, ok: r.ok, ts: r.ts });
            });
            estado.mensajes.forEach(function (m) {
                if (String(m.para || '').toLowerCase() === pid || String(m.de || '').toLowerCase() === pid) {
                    ev.push({ tipo: 'mensaje', id: m.id, de: m.de, para: m.para, texto: m.texto, avatar: m.avatar, ts: m.ts });
                }
            });
        }
        json(res, { ok: true, players: jugadores(), events: ev });
        return true;
    }

    json(res, { ok: false, error: 'ruta social desconocida' }, 404);
    return true;
}

module.exports = { handle: handle };
