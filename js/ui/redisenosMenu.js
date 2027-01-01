/* Portada: la arena y el avatar proceden del perfil real. */
(function () {
    'use strict';
    function iniciar() {
        const vista = document.getElementById('vistaMenu');
        if (!vista) return;
        const avatar = document.getElementById('rdIslaAvatar');
        const mapaImg = document.getElementById('rdArenaImg');
        const mapaNombre = document.getElementById('rdArenaNombre');
        function actualizar() {
            if (!vista.classList.contains('activa')) return;
            try {
                const perfil = window.PerfilUsuario?.datos() || {};
                const id = (typeof avatarJugador !== 'undefined' && avatarJugador) || perfil.avatar || 'rojo';
                const src = window.rutaSpriteEntrenador?.(id);
                if (src && avatar.getAttribute('src') !== src) { avatar.hidden = false; avatar.src = src; }
                avatar.onerror = function () { avatar.hidden = true; };
                const mapaId = window.Logros?.mapaSeleccionado() || perfil.mapa || 'auto';
                const mapa = window.Logros?.MAPAS?.find(m => m.id === mapaId);
                mapaNombre.textContent = mapa?.nombre || 'Automática';
                const mapaSrc = mapa?.archivo ? 'assets/backgrounds/' + mapa.archivo : '';
                if (mapaSrc) {
                    if (mapaImg.getAttribute('src') !== mapaSrc) { mapaImg.hidden = false; mapaImg.src = mapaSrc; }
                } else { mapaImg.hidden = true; mapaImg.removeAttribute('src'); }
                mapaImg.onerror = function () { mapaImg.hidden = true; };
                /* PORTADA_F5_V1 */ // La portada de islas controla su propio fondo.
                vista.classList.toggle('rd-bosque', mapaId === 'planta');
            } catch (e) { console.warn('[Portada]', e); }
        }
        new MutationObserver(actualizar).observe(vista, {attributes:true, attributeFilter:['class']});
        const cap = document.getElementById('profileCapsuleBtn');
        if (cap) new MutationObserver(actualizar).observe(cap, {subtree:true, childList:true});
        window.addEventListener('focus', actualizar);
        actualizar();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
    else iniciar();
})();
