// Laboratorio de movimientos: solo modo creativo. Usa las unidades y el motor de combate real.
(function () {
    'use strict';
    let sesion = null, visible = false, panel, boton, atacante = '', objetivo = '', firma = '', aviso = '';
    let manual = true, invulnerable = true, velocidad = 1;
    const activo = () => window.modoCreativo === true && !window._modoOnline && !window._modoSpectador;
    const $ = id => document.getElementById(id);
    const vivo = u => u && !u.muerto && u.hp > 0;
    function equipos() {
        if (sesion?.clones) return sesion.clones;
        const salida = [];
        for (const [lado, lista] of [['player', tablero], ['enemy', enemyBoard]]) {
            lista.forEach((u, i) => { if (vivo(u)) salida.push({ clave: lado + ':' + i, u, lado, i }); });
        }
        return salida;
    }
    function seleccion() {
        const lista = equipos().filter(x => vivo(x.u));
        const a = lista.find(x => x.clave === atacante) || lista.find(x => x.lado === 'player') || lista[0];
        const enemigos = a ? lista.filter(x => x.lado !== a.lado) : [];
        const b = enemigos.find(x => x.clave === objetivo) || enemigos[0];
        atacante = a?.clave || ''; objetivo = b?.clave || '';
        return { lista, a, b, enemigos };
    }
    function nombres(u) {
        const m = window.MOVIMIENTOS_POKEMON?.[u?.pokemon?.nombre] || [];
        const d = window.ULTIS_POKEMON?.[u?.pokemon?.nombre];
        return ['Ataque básico', m[0]?.nombre, m[1]?.nombre, d?.nombre];
    }
    function estado(msg) { aviso = msg; if ($('labMovEstado')) $('labMovEstado').textContent = msg; }
    function limpiarMarcas() {
        document.querySelectorAll('.lab-mov-atacante,.lab-mov-objetivo').forEach(el => {el.classList.remove('lab-mov-atacante','lab-mov-objetivo');el.querySelector('.lab-mov-anillo')?.remove();});
    }
    function celda(x) {
        if (!x) return null;
        if (sesion?.clones) return obtenerPosicionUnidadActual(x.u)?.elemento;
        return document.querySelector('.board-cell[data-tipo="' + (x.lado==='player'?'tablero':'enemigo') + '"][data-indice="' + x.i + '"]');
    }
    function refrescar() {
        if (!visible || !activo()) return;
        const s = seleccion(), ns = nombres(s.a?.u);
        const f = JSON.stringify([s.lista.map(x => [x.clave,x.u.pokemon.nombre,x.u.nivel]), atacante, objetivo, ns, !!sesion, !!sesion?.stop]);
        if (f !== firma) {
            firma = f;
            for (const [id, lista, clave] of [['labMovAtacante',s.lista,atacante], ['labMovObjetivo',s.enemigos,objetivo]]) {
                const el = $(id);
                el.replaceChildren();
                if (!lista.length) el.add(new Option('Sin unidad', ''));
                lista.forEach(x => el.add(new Option(x.u.pokemon.nombre + ' · ' + (x.lado === 'player' ? 'Aliado' : 'Rival') + ' · ' + x.u.nivel + '★',x.clave)));
                el.value = clave;
            }
            ns.forEach((n,i) => {
                const b = $('labMovAccion'+i);
                b.querySelector('small').textContent = n || 'No disponible';
                b.disabled = !n || !s.a || !s.b || !!sesion?.stop;
            });
            $('labMovReset').disabled = !sesion;
        }
        const ac=celda(s.a), ob=celda(s.b);
        document.querySelectorAll('.lab-mov-atacante,.lab-mov-objetivo').forEach(el=>{
            if(el!==ac) el.classList.remove('lab-mov-atacante');
            if(el!==ob) el.classList.remove('lab-mov-objetivo');
            if(el!==ac && el!==ob) el.querySelector('.lab-mov-anillo')?.remove();
        });
        for(const [el,clase] of [[ac,'lab-mov-atacante'],[ob,'lab-mov-objetivo']]) {
            if(!el) continue;el.classList.add(clase);
            if(!el.querySelector('.lab-mov-anillo')) {const aro=document.createElement('span');aro.className='lab-mov-anillo';aro.setAttribute('aria-hidden','true');el.append(aro);}
        }
    }
    function iniciar() {
        if (!$('dockLateral') || !activo()) return;
        if (!panel) {
            boton = document.createElement('button');
            boton.id = 'btnDockLaboratorio'; boton.className = 'dock-btn';
            boton.type = 'button'; boton.title = 'Laboratorio de movimientos'; boton.setAttribute('aria-label', boton.title);
            boton.textContent = '⚗'; boton.onclick = () => visible ? ocultar(true) : abrir();
            $('dockLateral').append(boton);
            panel = document.createElement('aside'); panel.id = 'labMovPanel'; panel.hidden = true;
            panel.innerHTML = `<header><div><strong>Laboratorio</strong><small>Pruebas de combate</small></div><button id="labMovCerrar" aria-label="Cerrar laboratorio" title="Volver a sinergias">×</button></header>
                <label for="labMovAtacante">Atacante</label><select id="labMovAtacante"></select>
                <label for="labMovObjetivo">Objetivo</label><select id="labMovObjetivo"></select>
                <div class="lab-mov-acciones">${['Básico','Principal','Secundario','Definitiva'].map((n,i)=>'<button id="labMovAccion'+i+'"><kbd>'+(i+1)+'</kbd><span>'+n+'<small></small></span></button>').join('')}</div>
                <label class="lab-mov-check"><input id="labMovManual" type="checkbox" checked> Control manual</label>
                <label class="lab-mov-check"><input id="labMovInv" type="checkbox" checked> Objetivo invulnerable</label>
                <label for="labMovVel">Velocidad de pruebas</label><select id="labMovVel"><option value=".5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select>
                <button id="labMovReset">Restablecer posiciones y vida</button><p id="labMovEstado" role="status">Coloca una unidad en cada equipo.</p>`;
            $('juegoContainer').append(panel);
            $('labMovCerrar').onclick = () => ocultar(true);
            $('labMovAtacante').onchange = e => { atacante=e.target.value; objetivo=''; refrescar(); };
            $('labMovObjetivo').onchange = e => { objetivo=e.target.value; refrescar(); };
            $('labMovManual').onchange = e => { manual=e.target.checked; if (!manual && !sesion) arrancar(); };
            $('labMovInv').onchange = e => invulnerable=e.target.checked;
            $('labMovVel').onchange = e => velocidad=Number(e.target.value);
            $('labMovReset').onclick = () => parar('Restableciendo…');
            for(let i=0;i<4;i++) $('labMovAccion'+i).onclick=()=>ordenar(i);
            document.addEventListener('keydown', e => {
                if (!visible || !activo() || e.repeat || e.ctrlKey || e.altKey || e.metaKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.target.isContentEditable || $('creativePanel')?.style.display === 'flex') return;
                if (/^[1-4]$/.test(e.key)) { e.preventDefault(); ordenar(Number(e.key)-1); }
            });
            // En una sesión manual se permite recolocar clones, no las cartas originales.
            let arrastre;
            document.addEventListener('pointerdown', e => {
                if (!visible || !sesion?.clones || !manual || sesion.pending || sesion.stop || e.button !== 0) return;
                const c = e.target.closest('.board-cell');
                if (!c) return;
                const x = sesion.clones.find(x => vivo(x.u) && celda(x) === c);
                if (x) { arrastre={x, id:e.pointerId, px:e.clientX,py:e.clientY}; e.stopPropagation(); }
            }, true);
            document.addEventListener('pointerup', e => {
                const d=arrastre; arrastre=null;
                if (!d || d.id!==e.pointerId || !sesion?.clones || sesion.stop || Math.hypot(e.clientX-d.px,e.clientY-d.py)<8) return;
                const c=document.elementFromPoint(e.clientX,e.clientY)?.closest('.board-cell');
                if (!c) return;
                const i=Number(c.dataset.indice), lado=c.dataset.tipo==='tablero'?'player':c.dataset.tipo==='enemigo'?'enemy':'';
                if (!Number.isInteger(i) || !['player','enemy'].includes(lado)) return;
                const p=coordsDesdeIndice(i,lado);
                if (sesion.clones.some(x=>x!==d.x && vivo(x.u) && x.u._filaGlobal===p._filaGlobal && x.u._colGlobal===p._colGlobal)) return;
                if (movSetPosicionGlobal(d.x.u,p._filaGlobal,p._colGlobal)) { renderizarCombate(); refrescar(); }
                e.stopPropagation();
            },true);
            document.addEventListener('pointercancel',()=>arrastre=null);
        }
        boton.hidden = false; firma='';
    }
    function abrir() {
        if (!activo()) return;
        iniciar();
        window.cerrarPanelSinergias?.(); window.cerrarBaulPanel?.(); window.cerrarPanelDatosCombate?.();
        visible=true; panel.hidden=false; boton.classList.add('activo');
        document.body.classList.add('lab-mov-abierto'); firma=''; refrescar();
        estado(aviso || 'Selecciona atacante y objetivo.');
    }
    function ocultar(restaurar=false) {
        if(!visible) return;
        visible=false; if(panel) panel.hidden=true; boton?.classList.remove('activo');
        document.body.classList.remove('lab-mov-abierto'); limpiarMarcas();
        if(restaurar && activo()) window.abrirPanelSinergias?.(null,false,'player');
    }
    function arrancar() {
        if (!activo() || sesion || combatiendo) return false;
        const {a,b} = seleccion();
        if (!a || !b) { estado('Coloca una unidad en cada equipo.'); return false; }
        sesion={ stop:false,pending:null,clones:null, timers:new Map(), generation:window._generacionTransicionPartida||0, originales:[...tablero,...enemyBoard].filter(Boolean).map(u=>[u,Object.fromEntries(Object.entries(u).map(([k,v])=>[k,Array.isArray(v)?v.slice():v]))]), boards:[tablero.slice(),enemyBoard.slice()] };
        document.body.classList.add('lab-mov-sesion');
        const s=sesion;
        Promise.resolve(combatir({laboratorio:s})).catch(err=>{console.error(err); estado('Error al iniciar la prueba.');}).finally(()=>finalizar(s));
        return true;
    }
    function ordenar(tipo) {
        if (!visible || !activo() || $('labMovAccion'+tipo)?.disabled) return;
        if (!sesion && !arrancar()) { estado('No se puede iniciar la prueba ahora.'); return; }
        if (!sesion || sesion.stop || sesion.pending) return;
        sesion.pending={tipo,atacante,objetivo};
        estado('Ejecutando '+(nombres(seleccion().a?.u)[tipo] || 'movimiento')+'…');
    }
    function conectar(s,js,rs,ji,ri) {
        if (s!==sesion) return;
        s.clones=[...js.map((u,i)=>({u,lado:'player',i:ji[i],clave:'player:'+ji[i]})),...rs.map((u,i)=>({u,lado:'enemy',i:ri[i],clave:'enemy:'+ri[i]}))];
        for (const x of s.clones) {
            const u=x.u; let hp=u.hp, muerto=u.muerto;
            const protegido=()=>invulnerable && x.lado!==seleccionLado(s);
            Object.defineProperty(u,'hp',{configurable:true,enumerable:true,get:()=>hp,set:v=>{hp=protegido()?Math.max(1,v):v;}});
            Object.defineProperty(u,'muerto',{configurable:true,enumerable:true,get:()=>muerto,set:v=>{muerto=protegido()?false:v;}});
        }
        firma=''; refrescar();
    }
    function seleccionLado(s) { return s.clones?.find(x=>x.clave===atacante)?.lado || 'player'; }
    function tomarOrden(s) {
        const o=s.pending; s.pending=null;
        if (!o) return null;
        const a=s.clones?.find(x=>x.clave===o.atacante && vivo(x.u));
        const b=s.clones?.find(x=>x.clave===o.objetivo && vivo(x.u));
        if(!a || !b || a.lado===b.lado) {estado('Selecciona dos unidades vivas.');return null;}
        const bloqueo=window.movEstadoBloqueo?.(a.u,o.tipo!==0);
        if(bloqueo) {estado('No puede actuar: '+bloqueo+'. Espera a que termine el estado.');return null;}
        if(a.u._dragoniteEnVuelo) {estado('Espera a que termine el Salto Sideral.');return null;}
        if(a.u._mewTeleportPending) {estado('Espera a que termine el teletransporte.');return null;}
        return {tipo:o.tipo,a:a.u,b:b.u,lado:a.lado};
    }
    function ejecutar(o,js,rs) {
        const bloqueo=window.movEstadoBloqueo?.(o.a,o.tipo!==0);
        if(bloqueo){estado('No puede actuar: '+bloqueo+'. Espera a que termine el estado.');return false;}
        const aliados=(o.lado==='player'?js:rs).filter(vivo), enemigos=(o.lado==='player'?rs:js).filter(vivo);
        let ok=false;
        if(o.tipo===1 || o.tipo===2) {
            ok=ejecutarMovimiento(o.a,o.b,o.tipo-1,enemigos,aliados);
            if(ok) o.a.energy=0;
        } else if(o.tipo===3) {
            const d=window.ULTIS_POKEMON?.[o.a.pokemon.nombre];
            const id=d?.id || d?.nombre?.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9\s]/g,'').trim().replace(/\s+/g,'-');
            const fn=window.ULTIS_REGISTRO?.[id];
            if(fn?.ejecutar) {
                orientarUnidadCombate(o.a,o.b);
                if(typeof aplicarFactorUlti==='function') aplicarFactorUlti(o.a,id,o.a.nivel);
                if(typeof playPokemonCry==='function') playPokemonCry(o.a.spriteIdAlternativo || o.a.pokemon.spriteId || o.a.pokemon.id);
                ok=fn.ejecutar(o.a,d.esDeInicio?null:o.b,{enemigos,aliados,esJugador:o.lado==='player'})!==false;
                if(ok) {o.a.ultiCarga=0;o.a.ultiLista=false;o.a._ultiDeInicioLanzada=true;}
            }
        }
        estado(ok?'Movimiento ejecutado.':'El movimiento no está disponible en este estado.');
    }
    function parar(msg) { if(sesion) {sesion.stop=true;sesion.pending=null;estado(msg||'Restableciendo…');} }
    function finalizar(s) {
        if(s!==sesion) return;
        for(const [id,tipo] of s.timers) (tipo==='i'?clearInterval:clearTimeout)(id);
        s.timers.clear();
        // Restaurar solo en la misma partida; no tocar una partida que acaba de abrirse.
        if (s.generation===(window._generacionTransicionPartida||0) && activo()) {
            for(const [u,props] of s.originales) { for(const k of Object.keys(u)) if(!(k in props)) delete u[k]; Object.assign(u,props); }
            if (s.boards[0].length===tablero.length) s.boards[0].forEach((u,i)=>tablero[i]=u);
            if (s.boards[1].length===enemyBoard.length) s.boards[1].forEach((u,i)=>enemyBoard[i]=u);
        }
        sesion=null; document.body.classList.remove('lab-mov-sesion'); firma='';
        estado('Prueba finalizada. Puedes repetirla.'); refrescar();
    }
    function temporizador(tipo,fn,ms,...args) {
        const s=sesion, crear=tipo==='i'?setInterval:setTimeout;
        if (!s || typeof fn!=='function') return crear(fn,ms,...args);
        let id=crear((...a)=>{if(tipo!=='i') s.timers.delete(id); if(sesion===s && !s.stop) fn(...a);},ms,...args);
        s.timers.set(id,tipo);return id;
    }
    function salir(){parar();ocultar();if(boton) boton.hidden=true;}
    window.CreativeMovLab={iniciar,abrir,ocultar,salir,refrescar,conectar,tomarOrden,ejecutar,finalizar,estado,
        get visible(){return visible;},get manual(){return manual;},get velocidad(){return velocidad;},
        sesionActiva:()=>!!sesion,
        valida:s=>activo() && s && s===sesion,
        timeout:(...a)=>temporizador('t',...a),interval:(...a)=>temporizador('i',...a)};
})();
