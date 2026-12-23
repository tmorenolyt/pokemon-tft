// ============================================================
// FICHA DE ENTRENADOR (perfil, nivel, stats, insignias y frase)
// ------------------------------------------------------------
// Componente compartido por Partida Rápida y Crear Sala.
// ============================================================
(function () {
    'use strict';

    const DEF_PERFIL = {
        nombre: 'Entrenador',
        avatar: 'rojo',
        sexo: 'hombre',
        titulo: 'Entrenador',
        frase: '¡Vamos a jugar!',
        insignias: [],
        emote: '😀',
        efecto: 'ninguno',
        colorBorde: '#4dd4f7'
    };

    function esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function t(es, en) {
        try { if (typeof window.tJuego === 'function') return window.tJuego(es, en); } catch (e) { }
        return es;
    }

    function perfilDatos() {
        let d = null;
        try {
            if (window.PerfilUsuario && typeof PerfilUsuario.datos === 'function') d = PerfilUsuario.datos();
        } catch (e) { d = null; }
        if (!d) {
            try { d = JSON.parse(localStorage.getItem('pktft_perfil_v1') || 'null'); } catch (e) { d = null; }
        }
        d = (d && typeof d === 'object') ? d : {};

        const nombreRaw = d.nombre || window.nombreJugador || DEF_PERFIL.nombre;
        const nombre = String(nombreRaw).trim().slice(0, 16) || DEF_PERFIL.nombre;
        const avatar = (d.avatar || window.avatarJugador || DEF_PERFIL.avatar);
        const color = /^#[0-9a-fA-F]{6}$/.test(String(d.colorBorde || '')) ? d.colorBorde : DEF_PERFIL.colorBorde;

        return {
            nombre: nombre,
            avatar: avatar,
            sexo: (d.sexo === 'mujer') ? 'mujer' : 'hombre',
            titulo: d.titulo || DEF_PERFIL.titulo,
            frase: d.frase || DEF_PERFIL.frase,
            insignias: Array.isArray(d.insignias) ? d.insignias : [],
            emote: d.emote || DEF_PERFIL.emote,
            efecto: d.efecto || DEF_PERFIL.efecto,
            colorBorde: color
        };
    }

    function avatarUrl(id) {
        const base = String(id || 'rojo').replace(/[^a-z0-9_-]/gi, '') || 'rojo';
        return 'assets/avatars/jugador/' + base + '.webp';
    }

    function insigniasDe(perfil) {
        const lista = [];
        for (let i = 0; i < perfil.insignias.length && lista.length < 4; i++) {
            const id = perfil.insignias[i];
            let l = null;
            try {
                if (window.Logros && typeof Logros.getLogro === 'function') l = Logros.getLogro(id);
            } catch (e) { l = null; }
            let ok = true;
            try {
                if (window.Logros && typeof Logros.desbloqueado === 'function') ok = !!Logros.desbloqueado(id);
            } catch (e) { ok = true; }
            if (l && ok) lista.push(l);
        }
        return lista;
    }

    // Pinta la cápsula de perfil (nombre + avatar) indicada por ids.
    function pintarCapsula(p, idNombre, idAvatar) {
        if (!p) return;
        const nm = idNombre ? document.getElementById(idNombre) : null;
        if (nm) nm.textContent = p.nombre;
        const slot = idAvatar ? document.getElementById(idAvatar) : null;
        if (!slot) return;
        slot.innerHTML = '';
        const img = document.createElement('img');
        img.src = avatarUrl(p.avatar);
        img.alt = p.nombre;
        img.style.width = '100%';
        img.style.height = '100%';
        img.style.objectFit = 'cover';
        img.style.borderRadius = '50%';
        img.onerror = function () { this.style.display = 'none'; slot.textContent = '🧢'; };
        slot.appendChild(img);
    }

    // Rellena la ficha dentro de `cont` y ajusta el color del marco del panel.
    // Devuelve los datos del perfil usados.
    function render(cont, panel) {
        if (!cont) return perfilDatos();
        const p = perfilDatos();
        if (panel) panel.style.setProperty('--perfil-marco', p.colorBorde);

        let info = { nivel: 1, enNivel: 0, necesario: 100, pct: 0 };
        try {
            if (window.Logros && typeof Logros.xpInfo === 'function') info = Logros.xpInfo() || info;
        } catch (e) { }

        let st = { total: 0, victorias: 0, pctVictorias: 0 };
        try {
            if (window.HistorialPartidas && typeof HistorialPartidas.stats === 'function') st = HistorialPartidas.stats() || st;
        } catch (e) { }

        const insignias = insigniasDe(p);
        let medallas = '';
        for (let i = 0; i < 4; i++) {
            const l = insignias[i];
            medallas += l
                ? '<div class="pr-medalla" title="' + esc(l.nombre) + '">' + (l.icono || '🏆') + '</div>'
                : '<div class="pr-medalla vacia" title="' + esc(t('Insignia vacía', 'Empty badge')) + '"></div>';
        }

        const nivel = Math.max(1, parseInt(info.nivel, 10) || 1);
        const pct = Math.max(0, Math.min(100, Number(info.pct) || 0));
        const enNivel = Math.round(Number(info.enNivel) || 0);
        const necesario = Math.round(Number(info.necesario) || 100);
        const victorias = Number(st.victorias) || 0;
        const partidas = Number(st.total) || 0;
        const ratio = (st.pctVictorias != null ? st.pctVictorias : 0);
        const efectoCls = (p.efecto && p.efecto !== 'ninguno') ? ' efecto-' + String(p.efecto).replace(/[^a-z]/gi, '') : '';
        const fallback = avatarUrl('rojo');

        cont.setAttribute('role', 'button');
        cont.setAttribute('tabindex', '0');
        cont.title = t('Ver mi ficha de entrenador', 'View my trainer card');
        cont.innerHTML = '' +
            '<div class="pr-ficha-nivel">Lv. ' + nivel + '</div>' +
            '<div class="pr-ficha-emote" title="Emote">' + esc(p.emote) + '</div>' +
            '<div class="pr-ficha-retrato' + efectoCls + '">' +
                '<img src="' + avatarUrl(p.avatar) + '" alt="' + esc(p.nombre) + '" onerror="this.onerror=null;this.src=\'' + fallback + '\'">' +
            '</div>' +
            '<div class="pr-ficha-nombre">' + esc(p.nombre) + '</div>' +
            '<div class="pr-ficha-xp"><span style="width:' + pct.toFixed(1) + '%"></span></div>' +
            '<div class="pr-ficha-exp">' + enNivel + ' / ' + necesario + ' EXP</div>' +
            '<div class="pr-ficha-titulo">👑 ' + esc(p.titulo) + '</div>' +
            '<div class="pr-ficha-stats">' +
                '<div><b>' + victorias + '</b><span>' + esc(t('Victorias', 'Wins')) + '</span></div>' +
                '<div><b>' + partidas + '</b><span>' + esc(t('Partidas', 'Matches')) + '</span></div>' +
                '<div><b>' + esc(ratio) + '%</b><span>' + esc(t('Ratio', 'Win rate')) + '</span></div>' +
            '</div>' +
            '<div class="pr-ficha-insignias">' + medallas + '</div>' +
            '<div class="pr-ficha-frase">' + esc(p.frase) + '</div>';
        return p;
    }

    window.FichaEntrenador = {
        perfilDatos: perfilDatos,
        avatarUrl: avatarUrl,
        insigniasDe: insigniasDe,
        pintarCapsula: pintarCapsula,
        render: render
    };
})();
