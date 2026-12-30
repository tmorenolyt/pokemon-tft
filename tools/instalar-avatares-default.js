// Mantener avatares de reserva en el catálogo, activar solo los dos base.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const cambios = [
  [
    "js/ui/menu.js",
    "let avatarJugador = \"rojo\";",
    "let avatarJugador = \"aventurero\";"
  ],
  [
    "js/ui/menu.js",
    "let avatarJugador2 = \"azul\";",
    "let avatarJugador2 = \"aventurera\";"
  ],
  [
    "js/ui/menu.js",
    "// Un único catálogo para el perfil, la sala, el tablero y los resultados.",
    "// DEFAULTS_AVATARES_V1: el catálogo íntegro se conserva para rivales e historial.\nconst AVATARES_SOLO_BASE = true;\nfunction avataresSeleccionables() {\n    return AVATARES_SOLO_BASE ? AVATARES_JUGADOR.filter(a => a.id === 'aventurero' || a.id === 'aventurera') : AVATARES_JUGADOR;\n}\nfunction normalizarAvatarSeleccionable(id, sexo) {\n    if (avataresSeleccionables().some(a => a.id === id)) return id;\n    const anterior = AVATARES_JUGADOR.find(a => a.id === id);\n    return (anterior?.sexo || sexo) === 'mujer' ? 'aventurera' : 'aventurero';\n}\nwindow.avataresSeleccionables = avataresSeleccionables;\nwindow.normalizarAvatarSeleccionable = normalizarAvatarSeleccionable;\n\n// Un único catálogo para el perfil, la sala, el tablero y los resultados."
  ],
  [
    "js/ui/menu.js",
    "for (let avatar of AVATARES_JUGADOR) {",
    "for (let avatar of avataresSeleccionables()) {"
  ],
  [
    "js/ui/menu.js",
    "const av = AVATARES_JUGADOR.find(a => a.id === avatarJugador) || AVATARES_JUGADOR.find(a => a.id === 'rojo');",
    "const av = AVATARES_JUGADOR.find(a => a.id === avatarJugador) || AVATARES_JUGADOR.find(a => a.id === 'aventurero');"
  ],
  [
    "js/ui/menu.js",
    "        if (avatarGuardado && AVATARES_JUGADOR.some(a => a.id === avatarGuardado)) avatarJugador = avatarGuardado;\n        const avatarGuardado2 = localStorage.getItem('avatarJugador2');\n        if (avatarGuardado2 && AVATARES_JUGADOR.some(a => a.id === avatarGuardado2)) avatarJugador2 = avatarGuardado2;",
    "        const perfilGuardado = window.PerfilUsuario?.datos?.();\n        if (avatarGuardado || localStorage.getItem('pktft_perfil_v1')) {\n            avatarJugador = normalizarAvatarSeleccionable((localStorage.getItem('pktft_perfil_v1') && perfilGuardado?.avatar) || avatarGuardado, perfilGuardado?.sexo);\n            if (avatarGuardado && avatarGuardado !== avatarJugador && !localStorage.getItem('pktft_avatar_j1_reserva_v1')) localStorage.setItem('pktft_avatar_j1_reserva_v1', avatarGuardado);\n            localStorage.setItem('avatarJugador', avatarJugador);\n        }\n        const avatarGuardado2 = localStorage.getItem('avatarJugador2');\n        if (avatarGuardado2) {\n            avatarJugador2 = normalizarAvatarSeleccionable(avatarGuardado2, 'mujer');\n            if (avatarGuardado2 !== avatarJugador2 && !localStorage.getItem('pktft_avatar_j2_reserva_v1')) localStorage.setItem('pktft_avatar_j2_reserva_v1', avatarGuardado2);\n            localStorage.setItem('avatarJugador2', avatarJugador2);\n        }"
  ],
  [
    "js/ui/menu.js",
    "const av = AVATARES_JUGADOR.find(a => a.id === opts.avatar);",
    "const av = avataresSeleccionables().find(a => a.id === opts.avatar);"
  ],
  [
    "js/ui/perfilPanel.js",
    "        avatar: 'rojo',",
    "        avatar: 'aventurero',"
  ],
  [
    "js/ui/perfilPanel.js",
    "            if (!Array.isArray(base.insignias)) base.insignias = [];\n            return base;",
    "            if (!Array.isArray(base.insignias)) base.insignias = [];\n            // DEFAULTS_AVATARES_V1: migrar solo el avatar; conservar el ID previo.\n            if (typeof window.normalizarAvatarSeleccionable === 'function') {\n                const nuevo = window.normalizarAvatarSeleccionable(base.avatar, base.sexo);\n                if (nuevo !== base.avatar) {\n                    const previo = base.avatar;\n                    base.avatar = nuevo; base.sexo = nuevo === 'aventurera' ? 'mujer' : 'hombre';\n                    if (!localStorage.getItem('pktft_avatar_perfil_reserva_v1')) localStorage.setItem('pktft_avatar_perfil_reserva_v1', previo);\n                    // No perder propiedades de otras actualizaciones ni el progreso.\n                    localStorage.setItem(CLAVE, JSON.stringify(Object.assign({}, data, {avatar:base.avatar,sexo:base.sexo})));\n                    const seleccionado = localStorage.getItem('avatarJugador');\n                    if (seleccionado && seleccionado !== nuevo && !localStorage.getItem('pktft_avatar_j1_reserva_v1')) localStorage.setItem('pktft_avatar_j1_reserva_v1', seleccionado);\n                    localStorage.setItem('avatarJugador', nuevo);\n                }\n            }\n            return base;"
  ],
  [
    "js/ui/perfilPanel.js",
    "try { return Array.isArray(window.AVATARES_JUGADOR) ? window.AVATARES_JUGADOR : []; }",
    "try { return typeof window.avataresSeleccionables === 'function' ? window.avataresSeleccionables() : (Array.isArray(window.AVATARES_JUGADOR) ? window.AVATARES_JUGADOR : []); }"
  ],
  [
    "js/ui/perfilPanel.js",
    "(draft && draft.avatar) || 'rojo'",
    "(draft && draft.avatar) || DEFECTOS.avatar"
  ],
  [
    "js/ui/perfilPanel.js",
    "(avatarValido(window.avatarJugador) ? window.avatarJugador : 'rojo')",
    "(avatarValido(window.avatarJugador) ? window.avatarJugador : DEFECTOS.avatar)"
  ],
  [
    "js/ui/perfilPanel.js",
    "            animacionAvatar = valor === 'reposo' || (av && (av.animaciones || []).includes(valor)) ? valor : 'reposo';",
    "            animacionAvatar = ['reposo','pixel','izquierda','derecha','posterior'].includes(valor) || (av && (av.animaciones || []).includes(valor)) ? valor : 'reposo';"
  ],
  [
    "js/ui/perfilPanel.js",
    "        if (animacionAvatar !== 'reposo' && !animaciones.includes(animacionAvatar)) animacionAvatar = 'reposo';\n        const url = (typeof window.rutaSpriteEntrenador === 'function' && window.rutaSpriteEntrenador(av.id, animacionAvatar))\n            || 'assets/avatars/personajes/' + av.id + 'full.webp';\n        const opciones = [['reposo', 'Reposo'], ['victoria', 'Victoria'], ['derrota', 'Derrota']].map(([id,n]) =>\n            `<option value=\"${id}\" ${animacionAvatar === id ? 'selected' : ''} ${id !== 'reposo' && !animaciones.includes(id) ? 'disabled' : ''}>${n}${id !== 'reposo' && !animaciones.includes(id) ? ' (no disponible)' : ''}</option>`).join('');",
    "        const esBase = ['aventurero','aventurera'].includes(av.id);\n        const vistas = esBase ? [['reposo','Vista frontal'],['izquierda','Perfil izquierdo'],['derecha','Perfil derecho'],['posterior','Vista posterior'],['pixel','Sprite de partida']] : [['reposo','Reposo']];\n        const esVista = vistas.some(([id]) => id === animacionAvatar);\n        if (!esVista && !animaciones.includes(animacionAvatar)) animacionAvatar = 'reposo';\n        const ilustracion = esBase && ['reposo','izquierda','derecha','posterior'].includes(animacionAvatar);\n        const url = ilustracion ? 'assets/avatars/defaults-nuevos/' + av.id + '-' + (animacionAvatar === 'reposo' ? 'frontal' : animacionAvatar) + '.webp'\n            : (typeof window.rutaSpriteEntrenador === 'function' && window.rutaSpriteEntrenador(av.id, animacionAvatar === 'pixel' ? 'reposo' : animacionAvatar)) || 'assets/avatars/personajes/' + av.id + 'full.webp';\n        const opciones = [...vistas, ['victoria','Victoria'], ['derrota','Derrota']].map(([id,n]) => {\n            const noDisponible = ['victoria','derrota'].includes(id) && !animaciones.includes(id);\n            return `<option value=\"${id}\" ${animacionAvatar === id ? 'selected' : ''} ${noDisponible ? 'disabled' : ''}>${n}${noDisponible ? ' (no disponible)' : ''}</option>`;\n        }).join('');"
  ],
  [
    "js/ui/perfilPanel.js",
    "<div class=\"perfil-trainer-stage\">\n                <span class=\"perfil-trainer-platform\"",
    "<div class=\"perfil-trainer-stage ${ilustracion ? 'perfil-trainer-ilustracion' : ''}\">\n                <span class=\"perfil-trainer-platform\""
  ],
  [
    "js/ui/perfilPanel.js",
    "${animacionAvatar === \"reposo\" && av.reposoAnimado === false ? \"disabled\" : \"\"}",
    "${ilustracion || ([\"reposo\",\"pixel\"].includes(animacionAvatar) && av.reposoAnimado === false) ? \"disabled\" : \"\"}"
  ],
  [
    "js/ui/perfilPanel.js",
    "class=\"perfil-trainer-anim-label\">Animación</label>",
    "class=\"perfil-trainer-anim-label\">Vista</label>"
  ],
  [
    "js/ui/perfilPanel.js",
    "<div class=\"perfil-trainer-grid\">${cards",
    "<div class=\"perfil-trainer-grid ${avatares().length <= 2 ? 'perfil-trainer-grid-base' : ''}\">${cards"
  ]
];
const cssExtra = `
/* DEFAULTS_AVATARES_V1 */
.perfil-trainer-grid.perfil-trainer-grid-base{grid-template-columns:repeat(2,minmax(0,1fr));max-width:620px;margin-inline:auto;gap:clamp(10px,2vw,24px)}
.perfil-trainer-grid-base .perfil-trainer-card{height:clamp(170px,35vh,360px)}
.perfil-trainer-grid-base .perfil-trainer-card img,.perfil-trainer-ilustracion img{image-rendering:auto}
@media (max-height:650px){.perfil-trainer-grid-base .perfil-trainer-card{height:clamp(85px,31vh,200px)}}
@media (orientation:portrait) and (max-width:600px){.perfil-trainer-grid-base .perfil-trainer-card{height:clamp(130px,28vh,245px);max-height:none}}
`;
function preparar(dir=root){
 const plan=new Map();
 for(const [rel,antes,despues] of cambios){
  const abs=path.join(dir,rel);let s=plan.has(rel)?plan.get(rel):fs.readFileSync(abs,'utf8').replace(/\r\n/g,'\n');
  if(s.includes(despues)){plan.set(rel,s);continue;}
  if(s.split(antes).length!==2)throw new Error('No se reconoce una sección de '+rel+'. No se ha modificado el proyecto.');
  plan.set(rel,s.replace(antes,()=>despues));
 }
 const css=fs.readFileSync(path.join(dir,'css/perfil.css'),'utf8');plan.set('css/perfil.css',css.includes('/* DEFAULTS_AVATARES_V1 */')?css:css+cssExtra);
 // Las pruebas del catálogo se conservan; actualizar las expectativas de los dos seleccionables.
 const rel='tests/perfil-avatares.test.js';if(fs.existsSync(path.join(dir,rel))){let t=fs.readFileSync(path.join(dir,rel),'utf8');
  if(!t.includes('solo dos seleccionables')){
   const start=t.indexOf("test('filtrar, seleccionar y cancelar");const end=t.indexOf("test('el entrenador nuevo",start);
   if(start>=0&&end>start)t=t.slice(0,start)+`test('solo dos seleccionables: el resto permanece en el catálogo', () => {
    const {c,store,p}=iniciar(); p.iniciar('aventurero');
    const cards=s=>Array.from(s.matchAll(/data-perfil-avatar="/g)).length;
    assert.equal(cards(p.listado()),2);assert.equal(c.AVATARES_JUGADOR.length,44);
    p.click('[data-perfil-filtro-avatar]','mujer');assert.equal(cards(p.listado()),1);
    p.click('[data-perfil-avatar]','cientifica');assert.equal(p.state().avatar,'aventurero');
    p.click('[data-perfil-avatar]','aventurera');assert.equal(p.state().sexo,'mujer');assert.match(p.preview(),/aventurera-frontal/);
    p.click('[data-perfil-cancelar-avatar]');assert.equal(p.state().avatar,'aventurero');
    p.click('[data-perfil-avatar]','aventurera');p.guardar();assert.equal(JSON.parse(store.get('pktft_perfil_v1')).avatar,'aventurera');
});
test('diseño en cuatro vistas y animaciones existentes',()=>{
    const {p}=iniciar();p.iniciar('aventurero');
    for(const v of ['izquierda','derecha','posterior']){p.anim(v);assert.ok(p.preview().includes('aventurero-'+v+'.webp'));}
    p.anim('pixel');assert.ok(p.preview().includes('entrenador-aventurero.webp'));
    p.anim('victoria');assert.ok(p.preview().includes('entrenador-aventurero-victoria.webp'));
    p.iniciar('aventurera');p.anim('derrota');assert.ok(p.preview().includes('entrenador-aventurera-derrota.webp'));
});
`+t.slice(end);}
  plan.set(rel,t);
 }
 const e2e='tests/e2e/avatar-previa.spec.js';if(fs.existsSync(path.join(dir,e2e))){const t=fs.readFileSync(path.join(dir,e2e),'utf8').replace("avatar:'cientifico'","avatar:'aventurero'").replace('entrenador-cientifico\\.webp','aventurero-frontal\\.webp');plan.set(e2e,t);}
 // Validar todos los recursos antes de tocar los originales.
 for(const id of ['aventurero','aventurera'])for(const v of ['frontal','izquierda','derecha','posterior','retrato'])if(!fs.existsSync(path.join(dir,'assets/avatars/defaults-nuevos',id+'-'+v+'.webp')))throw new Error('Falta el recurso '+id+'-'+v+'.webp');
 return plan;
}
function aplicar(dir=root){
 const plan=preparar(dir);
 // Copias de seguridad no destructivas de los dos retratos/full originales.
 const av=path.join(dir,'assets/avatars'),res=path.join(av,'reserva-defaults');fs.mkdirSync(res,{recursive:true});
 for(const id of ['aventurero','aventurera'])for(const [dest,src] of [['jugador/'+id+'.webp',id+'-retrato.webp'],['personajes/'+id+'full.webp',id+'-frontal.webp']]){
  const old=path.join(av,dest),backup=path.join(res,dest),nuevo=path.join(av,'defaults-nuevos',src);
  if(!fs.existsSync(old))throw new Error('Falta '+dest);
  fs.mkdirSync(path.dirname(backup),{recursive:true});if(!fs.existsSync(backup))fs.copyFileSync(old,backup);
  fs.copyFileSync(nuevo,old);
 }
 for(const [rel,s] of plan)fs.writeFileSync(path.join(dir,rel),s);
 console.log('Dos avatares base activos. Los otros entrenadores y los sprites de combate se conservan.');
}
if(require.main===module){try{aplicar();}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={preparar,aplicar};
