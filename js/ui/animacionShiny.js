// ============================================================
// SHINY EN LA TIENDA · revelación cinematográfica original
// 0 ms: fondo translúcido y carta; 350 ms: sonido (MP3 existente).
// 1000 ms: revelación + estrellas suaves desde el centro del sprite.
// 1450 ms: grito; 2180 ms: vuelo a su hueco real; 2800 ms: limpieza.
// No modifica los datos de la tienda, ni el contador ni las compras.
// ============================================================

let _sesionShinyTienda = null;

function _shinyPartidaVigente(s) {
    return (window._generacionTransicionPartida || 0) === s.generacion &&
        (typeof fase === 'undefined' || fase === s.fase) &&
        (typeof combatiendo === 'undefined' || !combatiendo) &&
        (typeof vidaJugador === 'undefined' || vidaJugador > 0) &&
        !window._bannerFinPartidaEnCurso && !window._finPartidaMostrada &&
        !window._pantallaFinalAbierta && !window._torneoTerminado;
}

function _shinyCartaDestino(s) {
    if (!_shinyPartidaVigente(s) ||
        document.body.classList.contains('anticipo-combate') ||
        (typeof tiendaAbierta !== 'undefined' && !tiendaAbierta) ||
        (typeof modoTiendaObjetos !== 'undefined' && modoTiendaObjetos) ||
        typeof tienda === 'undefined' || !Array.isArray(tienda) ||
        tienda[s.indice] !== s.pokemon) return null;
    const overlay = document.getElementById('tiendaOverlay');
    if (!overlay || !overlay.classList.contains('visible')) return null;
    const card = document.querySelector('#tiendaGridTienda .shop-card.shiny-card[data-index="' +
        s.indice + '"]:not(.shop-card-saliendo):not(.shop-card-vuelo):not(.shop-card-empty)');
    if (!card || card.dataset.pokemon !== s.pokemon.nombre) return null;
    const r = card.getBoundingClientRect();
    return r.width > 0 && r.height > 0 ? card : null;
}

function _shinyPausarMusica(s) {
    // El gestor actual vive en main/audio.js, no en audioGestor.js.
    // Conservar la posición de la pista si sigue siendo la misma.
    const pista = typeof fondoPreparacionAudio !== 'undefined' ? fondoPreparacionAudio : null;
    const tiempo = pista ? pista.currentTime : 0;
    try {
        if (typeof pausarMusicaPreparacion === 'function') {
            pausarMusicaPreparacion();
        } else if (typeof pausarFondoPreparacion === 'function') {
            pausarFondoPreparacion();
            if (pista && pista === fondoPreparacionAudio && Number.isFinite(tiempo)) {
                try { pista.currentTime = tiempo; } catch (e) { }
            }
        }
        s.tokenAudio = typeof _generacionMusicaPreparacion !== 'undefined' ? _generacionMusicaPreparacion : null;
    } catch (e) { console.warn('Shiny: no se pudo pausar la música', e); }
}

function _shinyReanudarMusica(s) {
    if (!_shinyPartidaVigente(s)) return;
    // Otro cambio de pista (combate, menú, etc.) es dueño del audio ahora.
    if (s.tokenAudio !== null && typeof _generacionMusicaPreparacion !== 'undefined' &&
        s.tokenAudio !== _generacionMusicaPreparacion) return;
    try {
        if (typeof reanudarMusicaPreparacion === 'function') reanudarMusicaPreparacion();
        else if (typeof reanudarFondoPreparacion === 'function') reanudarFondoPreparacion();
    } catch (e) { console.warn('Shiny: no se pudo reanudar la música', e); }
}

function _finalizarShinyTienda(s, reanudar, completado) {
    if (_sesionShinyTienda !== s) return;
    _sesionShinyTienda = null;
    s.timers.forEach(clearTimeout);
    clearInterval(s.vigilancia);
    if (s.overlay && s.overlay.parentNode) s.overlay.remove();
    // Una cancelación no debe dejar sonando el efecto encima del combate.
    if (!completado && typeof detenerSonidoShinyAparece === 'function') {
        try { detenerSonidoShinyAparece(); } catch (e) { }
    }
    if (reanudar) _shinyReanudarMusica(s);
    s.resolver(!!completado);
}

function cancelarAnimacionShinyTienda(reanudar = true) {
    if (_sesionShinyTienda) _finalizarShinyTienda(_sesionShinyTienda, reanudar, false);
}

// El render de tienda puede sustituir el DOM pero no su oferta. Volvemos a
// localizar la carta por índice + identidad; nunca volamos hacia otra oferta.
function validarAnimacionShinyTienda(reanudar = true) {
    const s = _sesionShinyTienda;
    if (!s) return false;
    if (!_shinyCartaDestino(s)) {
        _finalizarShinyTienda(s, reanudar, false);
        return false;
    }
    return true;
}

function _elementoShiny(clase, padre, texto) {
    const el = document.createElement('div');
    el.className = clase;
    if (texto !== undefined) el.textContent = texto;
    padre.appendChild(el);
    return el;
}

function _estrellasShiny(s, spriteWrap) {
    const r = spriteWrap.getBoundingClientRect();
    const cardRect = s.carta.getBoundingClientRect();
    const escala = Math.max(.60, Math.min(1.7, cardRect.width / 192));
    const centroX = r.left + r.width / 2;
    const centroY = r.top + r.height / 2;
    const host = _elementoShiny('shiny-star-field', s.overlay);
    host.style.left = centroX + 'px';
    host.style.top = centroY + 'px';
    host.setAttribute('aria-hidden', 'true');
    const crear = (i, n, grande) => {
        const a = i * 2 * Math.PI / n - Math.PI / 2 + Math.sin(i * 2.71) * .13;
        const l = (grande ? 122 + (i * 17 % 58) : 76 + (i * 23 % 80)) * escala;
        // Adaptar la distancia a los bordes de la pantalla en móvil.
        const margenX = Math.max(12, Math.min(centroX, window.innerWidth - centroX) - 18);
        const margenY = Math.max(12, Math.min(centroY, window.innerHeight - centroY) - 18);
        const dx = Math.max(-margenX, Math.min(margenX, Math.cos(a) * l));
        const dy = Math.max(-margenY, Math.min(margenY, Math.sin(a) * l * .84));
        const tam = (grande ? 26 + (i * 7 % 10) : 9 + (i * 5 % 9)) * escala;
        const estrella = _elementoShiny('shiny-burst-star' + (grande ? ' shiny-burst-large' : ''), host);
        estrella.style.setProperty('--dx', dx + 'px');
        estrella.style.setProperty('--dy', dy + 'px');
        estrella.style.setProperty('--star-size', tam + 'px');
        estrella.style.setProperty('--rot', (Math.sin(i * 3.11) * 24) + 'deg');
        estrella.style.setProperty('--delay', ((i * 17 % (grande ? 85 : 160))) + 'ms');
        estrella.style.setProperty('--dur', grande ? '980ms' : '840ms');
        _elementoShiny('shiny-burst-shape', estrella);
    };
    for (let i = 0; i < 9; i++) crear(i, 9, true);
    for (let i = 0; i < 17; i++) crear(i, 17, false);
    return host;
}

function _shinyResaltarLlegada(s) {
    const destino = _shinyCartaDestino(s);
    if (!destino) return;
    // La estrella identificativa ya existe en la carta; este destello solo
    // aparece al llegar. No sustituye sus estrellas de nivel/fusión.
    const badge = destino.querySelector('.shop-shiny-marker');
    if (badge) {
        badge.classList.remove('shop-shiny-arrived');
        void badge.offsetWidth;
        badge.classList.add('shop-shiny-arrived');
    }
}

function animarShinyTienda(pokemon, indice) {
    if (!pokemon || !pokemon.nombre || !pokemon.shiny) return Promise.resolve(false);
    if (!Number.isInteger(indice)) indice = typeof tienda !== 'undefined' && Array.isArray(tienda) ? tienda.indexOf(pokemon) : -1;
    const anterior = _sesionShinyTienda;
    if (anterior && anterior.pokemon === pokemon && anterior.indice === indice && _shinyCartaDestino(anterior)) return anterior.promesa;

    const s = {
        pokemon, indice, generacion: window._generacionTransicionPartida || 0,
        fase: typeof fase === 'undefined' ? null : fase,
        tokenAudio: null, timers: [], vigilancia: null, overlay: null, carta: null
    };
    if (!_shinyCartaDestino(s)) {
        if (!anterior) _shinyReanudarMusica(s);
        return Promise.resolve(false);
    }
    if (anterior) _finalizarShinyTienda(anterior, false, false);
    s.promesa = new Promise(resolve => { s.resolver = resolve; });
    _sesionShinyTienda = s;

    const despues = (ms, fn) => {
        s.timers.push(setTimeout(() => {
            if (_sesionShinyTienda !== s) return;
            if (!_shinyCartaDestino(s)) { _finalizarShinyTienda(s, true, false); return; }
            try { fn(); }
            catch (e) {
                console.warn('Shiny: error en la animación', e);
                _finalizarShinyTienda(s, true, false);
            }
        }, ms));
    };

    try {
        _shinyPausarMusica(s);
        const reducir = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        const overlay = document.createElement('div');
        overlay.id = 'shinyOverlay';
        overlay.className = 'shiny-cinema' + (reducir ? ' shiny-reduced' : '');
        overlay.setAttribute('aria-hidden', 'true');
        document.body.appendChild(overlay);
        s.overlay = overlay;
        const fondo = _elementoShiny('shiny-cinema-dim', overlay);
        const carta = _elementoShiny('shiny-cinema-card', overlay);
        s.carta = carta;
        const ornamento = _elementoShiny('shiny-cinema-ornament', carta);
        _elementoShiny('shiny-cinema-diamond', ornamento);
        _elementoShiny('shiny-cinema-title', carta, '¡SHINY!');
        _elementoShiny('shiny-cinema-question', carta, '?');
        const spriteWrap = _elementoShiny('shiny-cinema-sprite', carta);
        const sprite = document.createElement('img');
        const spriteId = pokemon.spriteId || pokemon.id;
        sprite.alt = pokemon.nombre;
        sprite.draggable = false;
        sprite.className = 'shiny-cinema-creature';
        const candidatos = [];
        try {
            if (typeof getSpriteUrl === 'function') candidatos.push(getSpriteUrl(spriteId, pokemon.nombre, true));
        } catch (e) { }
        try {
            if (typeof getSpriteUrlEstatico === 'function') candidatos.push(getSpriteUrlEstatico(spriteId, pokemon.nombre, true));
        } catch (e) { }
        const imgTienda = _shinyCartaDestino(s).querySelector('.shop-sprite');
        if (imgTienda && imgTienda.src) candidatos.push(imgTienda.src);
        const urls = [...new Set(candidatos.filter(Boolean))];
        let siguiente = 0;
        sprite.onerror = () => {
            if (siguiente < urls.length) sprite.src = urls[siguiente++];
            else sprite.style.visibility = 'hidden';
        };
        spriteWrap.appendChild(sprite);
        if (urls.length) sprite.src = urls[siguiente++];
        else sprite.style.visibility = 'hidden';
        _elementoShiny('shiny-cinema-name', carta, pokemon.nombre);

        // Cada sesión comprueba la identidad de la oferta y la fase, incluso
        // si se cierra la tienda o se vuelve al menú sin pasar por otro render.
        s.vigilancia = setInterval(() => {
            if (_sesionShinyTienda === s && !_shinyCartaDestino(s)) _finalizarShinyTienda(s, true, false);
        }, 80);

        // El MP3 trae ~350 ms de silencio inicial; su pico llega ~700 ms
        // después de play(), justo al estallar las estrellas (1050 ms).
        despues(350, () => {
            if (typeof playSonidoShinyAparece !== 'function') return;
            const ajuste = typeof window._volumenEfectosActual === 'number' ? window._volumenEfectosActual / .5 : 1;
            const volumen = Math.max(0, Math.min(1, .65 * ajuste));
            if (volumen > 0) playSonidoShinyAparece(volumen);
        });

        despues(1000, () => {
            carta.classList.add('shiny-cinema-revealed');
            if (!reducir) _estrellasShiny(s, spriteWrap);
        });
        despues(1450, () => {
            if (typeof playPokemonCry === 'function' && spriteId) playPokemonCry(spriteId);
        });
        despues(reducir ? 1840 : 2180, () => {
            // Soltar animation-fill-mode antes de fundir: si no, los
            // keyframes conservarían opacity:1 hasta eliminar el overlay.
            fondo.style.animation = 'none';
            fondo.style.opacity = '0';
            const destino = _shinyCartaDestino(s);
            if (!destino) return;
            if (!reducir) {
                const de = carta.getBoundingClientRect();
                const a = destino.getBoundingClientRect();
                const dx = a.left + a.width / 2 - (de.left + de.width / 2);
                const dy = a.top + a.height / 2 - (de.top + de.height / 2);
                const escala = Math.max(.05, Math.min(1, a.width / de.width, a.height / de.height));
                carta.classList.add('shiny-cinema-flight');
                carta.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' +
                    dy + 'px)) scale(' + escala + ')';
            } else carta.style.opacity = '0';
        });
        despues(reducir ? 2020 : 2660, () => {
            _shinyResaltarLlegada(s);
            carta.style.opacity = '0';
        });
        despues(reducir ? 2150 : 2800, () => _finalizarShinyTienda(s, true, true));
    } catch (e) {
        console.warn('Shiny: no se pudo montar la animación', e);
        _finalizarShinyTienda(s, true, false);
    }
    return s.promesa;
}

// ============================================================
// ESTILO: formas vectoriales CSS con antialias, no sprites pixelados.
// Solo el sprite de la criatura conserva image-rendering: pixelated.
// ============================================================
(function _inyectarKeyframesShiny() {
    if (document.getElementById('shiny-keyframes')) return;
    const style = document.createElement('style');
    style.id = 'shiny-keyframes';
    style.textContent = `
        .shiny-cinema {
            position:fixed; inset:0; z-index:9999999; pointer-events:none;
            isolation:isolate; overflow:hidden; font-family:Inter,'Segoe UI',Arial,sans-serif;
        }
        .shiny-cinema *, .shiny-cinema *::before, .shiny-cinema *::after { box-sizing:border-box; pointer-events:none; }
        .shiny-cinema-dim {
            position:absolute; inset:0; background:rgba(6,10,26,.62);
            opacity:1; animation:shinyCinemaDim .23s ease-out backwards; transition:opacity .48s ease;
        }
        @keyframes shinyCinemaDim { from { opacity:0; } to { opacity:1; } }
        .shiny-cinema-card {
            position:absolute; left:50%; top:42%;
            width:min(clamp(190px,20vw,340px),72vw,58vh);
            aspect-ratio:192/236;
            transform:translate(-50%,-50%); opacity:1;
            border:2px solid #d5b674; border-radius:clamp(11px,1vw,22px);
            background:linear-gradient(155deg,#1e3049 0%,#111e32 63%,#0a1427 100%);
            box-shadow:0 12px 38px #050b18b5,0 0 25px #dcbf6e18,inset 0 0 14px #00000047;
            color:#fff1c8; text-align:center;
            animation:shinyCinemaPop .48s cubic-bezier(.16,1,.3,1) backwards;
            transition:transform .48s cubic-bezier(.32,.08,.2,1),opacity .14s ease;
        }
        .shiny-cinema-card::before {
            content:''; position:absolute; inset:5px; border:1px solid #d4b57865;
            border-radius:inherit;
        }
        @keyframes shinyCinemaPop {
            from { opacity:0; transform:translate(-50%,-50%) scale(.78); }
            to { opacity:1; transform:translate(-50%,-50%) scale(1); }
        }
        .shiny-cinema-ornament {
            position:absolute; top:6%; left:15%; width:70%; height:12%;
            display:flex; align-items:center; justify-content:center; gap:9%;
        }
        .shiny-cinema-ornament::before, .shiny-cinema-ornament::after {
            content:''; flex:1; height:1px;
            background:linear-gradient(90deg,transparent,#aa8c59);
        }
        .shiny-cinema-ornament::after { transform:scaleX(-1); }
        .shiny-cinema-diamond { width:5%; aspect-ratio:1; background:#f6dfa0; transform:rotate(45deg); box-shadow:0 0 8px #f4d79166; }
        .shiny-cinema-title,.shiny-cinema-question {
            position:absolute; top:14%; left:5%; right:5%; margin:0;
            font:bold clamp(18px,2.1vw,34px)/1.2 Georgia,'Times New Roman',serif;
            color:#f8e0a1; letter-spacing:.04em;
            transition:opacity .22s ease, transform .22s ease;
        }
        .shiny-cinema-title { opacity:0; transform:translateY(4px); text-shadow:0 0 12px #f4c66b35; }
        .shiny-cinema-question { opacity:1; color:#d5bb82; }
        .shiny-cinema-sprite {
            position:absolute; left:13%; right:13%; top:29%; bottom:15%;
            display:grid; place-items:center;
            border:1px solid #70829d45; border-radius:50%;
            background:radial-gradient(circle,#31435a24,transparent 70%);
        }
        .shiny-cinema-sprite::before {
            content:''; position:absolute; inset:6%; border-radius:50%; border:1px solid #677b9a20;
        }
        .shiny-cinema-creature {
            position:relative; width:94%; height:94%; object-fit:contain; image-rendering:pixelated;
            filter:brightness(0) drop-shadow(0 0 5px #f4ce788c);
            transform:scale(.94); transition:filter .22s ease, transform .26s ease;
        }
        .shiny-cinema-name {
            position:absolute; bottom:5%; left:6%; right:6%;
            overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
            font-size:clamp(15px,1.55vw,25px); font-weight:750;
            opacity:0; transform:translateY(4px); transition:opacity .22s ease,transform .22s ease;
        }
        .shiny-cinema-revealed .shiny-cinema-title, .shiny-cinema-revealed .shiny-cinema-name { opacity:1; transform:translateY(0); }
        .shiny-cinema-revealed .shiny-cinema-question { opacity:0; }
        .shiny-cinema-revealed .shiny-cinema-creature { filter:none; transform:scale(1); }
        .shiny-cinema-flight { animation:none; }
        .shiny-star-field { position:absolute; width:0; height:0; z-index:2; }
        .shiny-burst-star {
            position:absolute; width:var(--star-size); height:var(--star-size);
            left:calc(var(--star-size) / -2); top:calc(var(--star-size) / -2);
            opacity:0; filter:drop-shadow(0 0 5px #ffd47c73);
            animation:shinyBurstOut var(--dur) cubic-bezier(.19,.7,.25,1) var(--delay) both;
        }
        .shiny-burst-shape {
            width:100%; height:100%; background:linear-gradient(145deg,#fff9df,#ffe3a2 45%,#efbb52);
            clip-path:polygon(50% 0%,60% 39%,100% 50%,60% 61%,50% 100%,40% 61%,0% 50%,40% 39%);
        }
        .shiny-burst-large .shiny-burst-shape {
            clip-path:polygon(50% 0%,64% 34%,100% 38%,73% 62%,81% 100%,50% 80%,19% 100%,27% 62%,0% 38%,36% 34%);
        }
        @keyframes shinyBurstOut {
            0% { opacity:0; transform:translate(0,0) scale(.25) rotate(var(--rot)); }
            17% { opacity:1; transform:translate(calc(var(--dx) * .25),calc(var(--dy) * .25)) scale(.9) rotate(var(--rot)); }
            48% { opacity:1; transform:translate(calc(var(--dx) * .76),calc(var(--dy) * .76)) scale(1) rotate(calc(var(--rot) + 10deg)); }
            100% { opacity:0; transform:translate(var(--dx),var(--dy)) scale(.76) rotate(calc(var(--rot) + 22deg)); }
        }
        /* Persistente, sin competir con las estrellas de nivel ni sustituir
           el borde de rareza/fusión. No oculta la carta real ni su hitbox. */
        #tiendaOverlay #tiendaGridTienda .shop-card.shiny-card {
            outline:1.5px solid #dfbf7b !important; outline-offset:-2px !important;
        }
        #tiendaOverlay #tiendaGridTienda .shop-shiny-marker {
            display:block; position:absolute; z-index:4;
            top:42%; right:6%; width:clamp(11px,12%,19px); aspect-ratio:1;
            pointer-events:none; filter:drop-shadow(0 0 4px #f8d77e80);
            transform-origin:center;
        }
        .shop-shiny-marker::after {
            content:''; display:block; width:100%; height:100%;
            background:linear-gradient(135deg,#fff1bc,#e8ba59);
            clip-path:polygon(50% 0%,64% 34%,100% 38%,73% 62%,81% 100%,50% 80%,19% 100%,27% 62%,0% 38%,36% 34%);
        }
        .shop-shiny-arrived { animation:shinyShopArrived .55s ease-out 1; }
        @keyframes shinyShopArrived { 0% { transform:scale(.8); } 38% { transform:scale(1.65); filter:drop-shadow(0 0 11px #ffe2a6); } 100% { transform:scale(1); } }
        .shiny-reduced .shiny-cinema-card,.shiny-reduced .shiny-cinema-dim { animation:none; }
        .shiny-reduced .shiny-cinema-card,.shiny-reduced .shiny-cinema-title,.shiny-reduced .shiny-cinema-name,.shiny-reduced .shiny-cinema-creature { transition:none; }
        @media (prefers-reduced-motion:reduce) { .shop-shiny-arrived { animation:none; } }
    `;
    document.head.appendChild(style);
})();
window.animarShinyTienda = animarShinyTienda;
window.cancelarAnimacionShinyTienda = cancelarAnimacionShinyTienda;
window.validarAnimacionShinyTienda = validarAnimacionShinyTienda;
