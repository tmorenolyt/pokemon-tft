// ============================================================
// CAPTURA CENTRAL DE ERRORES
// Archivo: js/ui/errores.js
// ------------------------------------------------------------
// - Registra errores no capturados y promesas rechazadas.
// - Expone window.safeCall(etiqueta, fn) para sustituir poco a
//   poco los `catch (e) { }` vacíos por algo que deje rastro.
// - Los últimos errores quedan en window.erroresRecientes().
// ============================================================
(function () {
    const MAX = 60;
    const lista = [];
    let ultimoAviso = 0;

    function registrar(tipo, mensaje, detalle) {
        const item = {
            tipo: tipo,
            mensaje: String(mensaje || '').slice(0, 500),
            detalle: detalle ? String(detalle).slice(0, 500) : '',
            fecha: Date.now()
        };
        lista.push(item);
        if (lista.length > MAX) lista.shift();

        // Evita inundar la consola si un error se repite en bucle
        const ahora = Date.now();
        if (ahora - ultimoAviso < 400) return;
        ultimoAviso = ahora;
        try {
            console.warn('🛡️ [error]', item.tipo, item.mensaje, item.detalle || '');
        } catch (e) { }
    }

    window.addEventListener('error', function (e) {
        registrar('error', e && e.message, e && (e.filename + ':' + e.lineno));
    });

    window.addEventListener('unhandledrejection', function (e) {
        const r = e && e.reason;
        registrar('promesa', r && r.message ? r.message : r, '');
    });

    // Sustituto seguro de try/catch vacío:
    //   window.safeCall('fusiones:algo', function () { ... });
    window.safeCall = function (etiqueta, fn) {
        try {
            return fn();
        } catch (e) {
            registrar('safe:' + (etiqueta || '?'), e && e.message ? e.message : e, '');
            return undefined;
        }
    };

    window.erroresRecientes = function () { return lista.slice(); };
    window.limpiarErrores = function () { lista.length = 0; };
})();
