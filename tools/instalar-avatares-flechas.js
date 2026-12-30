// Actualización incremental sobre la instalación de los dos avatares base.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const MARK='AVATARES_FLECHAS_V2';
function reemplaza(s,a,b,desc){if(s.split(a).length!==2)throw new Error('No se reconoce '+desc+'. Instala primero la actualización de los avatares default.');return s.replace(a,()=>b);}
function preparar(dir=root){
 const read=rel=>fs.readFileSync(path.join(dir,rel),'utf8').replace(/\r\n/g,'\n');
 const plan=new Map();let menu=read('js/ui/menu.js'),perfil=read('js/ui/perfilPanel.js');
 if(!menu.includes('DEFAULTS_AVATARES_V1')||!perfil.includes('DEFAULTS_AVATARES_V1'))throw new Error('Instala primero Actualizacion_Avatares_Default_Aventureros.zip.');
 if(!menu.includes(MARK)){
  // Desactivar únicamente las animaciones de los dos protagonistas. No borrar archivos.
  for(const [id,anim] of [['aventurero','victoria'],['aventurera','derrota']]){
   const re=new RegExp('(\\{\\s*"id": "'+id+'"[^\\n]*?"animaciones": )\\["'+anim+'"\\]');
   if(!re.test(menu))throw new Error('No se reconoce el registro del avatar '+id);
   menu=menu.replace(re,'$1[]');
  }
  menu=reemplaza(menu,"    const sufijo = avatar && (avatar.animaciones || []).includes(animacion) ? '-' + animacion : '';",`    // ${MARK}: los dos nuevos avatares usan su ilustración frontal, sin victoria/derrota por ahora.
    if (clave === 'aventurero' || clave === 'aventurera') return 'assets/avatars/entrenador-' + clave + '.webp?v=default-2';
    const sufijo = avatar && (avatar.animaciones || []).includes(animacion) ? '-' + animacion : '';`,'la ruta de los sprites');
 }
 plan.set('js/ui/menu.js',menu);
 if(!perfil.includes(MARK)){
  perfil=reemplaza(perfil,"        if (e.target.closest('[data-perfil-repetir-avatar]')) {",`        // ${MARK}: rotación de la vista como en el creador de entrenador.
        const giro = e.target.closest('[data-perfil-girar-avatar]');
        if (giro) {
            const delta = Number(giro.getAttribute('data-perfil-girar-avatar'));
            if (delta !== 1 && delta !== -1) return;
            const vistas = ['reposo','izquierda','posterior','derecha'];
            animacionAvatar = vistas[(Math.max(0, vistas.indexOf(animacionAvatar)) + delta + 4) % 4];
            refrescarPreview();
            const nuevoBoton = $('perfilPreview')?.querySelector('[data-perfil-girar-avatar="' + delta + '"]');
            if (nuevoBoton) nuevoBoton.focus({preventScroll:true});
            return;
        }
        if (e.target.closest('[data-perfil-repetir-avatar]')) {`,'los controles de vista');
  // Mantener la antigua interfaz de animaciones para los avatares archivados.
  perfil=reemplaza(perfil,'    function renderTrainerPreview() {',`    function renderTrainerPreview() {
        const av = avatares().find(a => a.id === avatarActual());
        if (!av) return '';
        if (!['aventurero','aventurera'].includes(av.id)) return renderTrainerPreviewAnterior();
        const vistas = [['reposo','frontal','Vista frontal'],['izquierda','izquierda','Perfil izquierdo'],['posterior','posterior','Vista posterior'],['derecha','derecha','Perfil derecho']];
        const vista = vistas.find(v => v[0] === animacionAvatar) || vistas[0];
        const url = 'assets/avatars/defaults-nuevos/' + av.id + '-' + vista[1] + '.webp';
        const enUso = (snapshotGuardado ? JSON.parse(snapshotGuardado).avatar : datos.avatar) === av.id;
        return \`<div class="perfil-trainer-preview perfil-trainer-rotacion">
            <div class="perfil-trainer-stage perfil-trainer-ilustracion">
                <span class="perfil-trainer-platform" aria-hidden="true"></span>
                <img id="perfilTrainerSprite" src="\${esc(url)}" alt="\${esc(av.nombre)} · \${vista[2]}" draggable="false">
            </div>
            <span class="perfil-trainer-status \${enUso ? 'en-uso' : ''}">\${enUso ? 'En uso' : 'Seleccionado'}</span>
            <h3>\${esc(av.nombre)}</h3>
            <div class="perfil-trainer-giro" role="group" aria-label="Girar entrenador">
                <button type="button" data-perfil-girar-avatar="-1" aria-label="Girar a la izquierda">‹</button>
                <span aria-live="polite">\${vista[2]}</span>
                <button type="button" data-perfil-girar-avatar="1" aria-label="Girar a la derecha">›</button>
            </div>
        </div>\`;
    }

    function renderTrainerPreviewAnterior() {`,'la vista previa del entrenador');
  // Si alguien activa el selector anterior programáticamente, los nuevos avatares no ofrecen animación.
  perfil=reemplaza(perfil,"            const valor = e.target.value;\n            animacionAvatar = ['reposo','pixel','izquierda','derecha','posterior'].includes(valor)","            if (av && ['aventurero','aventurera'].includes(av.id)) return;\n            const valor = e.target.value;\n            animacionAvatar = ['reposo','pixel','izquierda','derecha','posterior'].includes(valor)",'el selector anterior');
 }
 plan.set('js/ui/perfilPanel.js',perfil);
 let css=read('css/perfil.css');if(!css.includes(MARK))css+=`\n/* ${MARK} — flechas de rotación discretas, sin desplegable de animaciones. */
.perfil-trainer-giro{display:flex;align-items:center;justify-content:center;flex:0 0 auto;gap:12px;width:100%;padding:5px 0;color:#d4e5f7;font-size:clamp(.7rem,1vw,.94rem);font-weight:700}
.perfil-trainer-giro span{min-width:0;flex:0 1 124px;text-align:center}
.perfil-trainer-giro button{display:grid;place-items:center;flex:0 0 auto;width:36px;height:36px;border-radius:8px;border:1px solid #6c8daa;background:#152c43;color:#ffdf91;font-size:24px;line-height:1;cursor:pointer}
.perfil-trainer-giro button:hover{background:#34516a;border-color:#e6c77e}.perfil-trainer-giro button:focus-visible{outline:2px solid #ffdf91;outline-offset:2px}
@media(max-height:650px){.perfil-trainer-giro{gap:7px;padding:2px 0}.perfil-trainer-giro button{width:28px;height:28px;font-size:20px}}
@media(orientation:portrait) and (max-width:600px){.perfil-trainer-giro{gap:4px;font-size:.68rem}.perfil-trainer-giro button{width:26px;height:26px;font-size:18px}}
`;plan.set('css/perfil.css',css);
 let spritesCss=read('css/entrenador-sprite.css');if(!spritesCss.includes(MARK))spritesCss+=`\n/* ${MARK}: ilustraciones originales, no aplicar interpolación pixel art a los dos base. */
img[src*="/entrenador-aventurero.webp"],img[src*="/entrenador-aventurera.webp"]{image-rendering:auto!important}
`;plan.set('css/entrenador-sprite.css',spritesCss);
 const tpath='tests/perfil-avatares.test.js';if(fs.existsSync(path.join(dir,tpath))){let t=read(tpath);if(!t.includes('rotación con flechas')){
   t=t.replace("assert.match(c.rutaSpriteEntrenador('AVENTURERO','victoria'),/aventurero-victoria/);","assert.equal(c.rutaSpriteEntrenador('AVENTURERO','victoria'),c.rutaSpriteEntrenador('aventurero'));");
   const inicio=t.indexOf("test('diseño en cuatro vistas y animaciones existentes'");const fin=t.indexOf("test('el entrenador nuevo",inicio);
   if(inicio>=0&&fin>inicio)t=t.slice(0,inicio)+`test('rotación con flechas y sin animaciones para los avatares base',()=>{
    const {c,p}=iniciar();p.iniciar('aventurero');
    assert.match(p.preview(),/aventurero-frontal/);
    for(const v of ['izquierda','posterior','derecha','frontal']){p.click('[data-perfil-girar-avatar]','1');assert.ok(p.preview().includes('aventurero-'+v+'.webp'));}
    p.click('[data-perfil-girar-avatar]','-1');assert.match(p.preview(),/aventurero-derecha/);
    assert.doesNotMatch(p.preview(),/perfilTrainerAnimacion|Sprite de partida|Victoria|Derrota/);
    p.iniciar('aventurera');p.click('[data-perfil-girar-avatar]','1');assert.match(p.preview(),/aventurera-izquierda/);
    for(const id of ['aventurero','aventurera'])for(const anim of ['victoria','derrota'])assert.equal(c.rutaSpriteEntrenador(id,anim),c.rutaSpriteEntrenador(id));
});
`+t.slice(fin);else throw new Error('No se reconoce la prueba de avatares default.');
  }plan.set(tpath,t);}
 // Validar las cuatro vistas y los sprites anteriores antes de modificar el proyecto.
 const av=path.join(dir,'assets/avatars');for(const id of ['aventurero','aventurera']){for(const v of ['frontal','izquierda','posterior','derecha'])if(!fs.existsSync(path.join(av,'defaults-nuevos',id+'-'+v+'.webp')))throw new Error('Falta la vista de '+id+' '+v);if(!fs.existsSync(path.join(av,'entrenador-'+id+'.webp')))throw new Error('Falta el sprite anterior de '+id);}
 return plan;
}
function aplicar(dir=root){
 const plan=preparar(dir),av=path.join(dir,'assets/avatars'),res=path.join(av,'reserva-defaults','sprites');fs.mkdirSync(res,{recursive:true});
 for(const id of ['aventurero','aventurera']){
  const nombre='entrenador-'+id+'.webp',old=path.join(av,nombre),backup=path.join(res,nombre);
  if(!fs.existsSync(backup))fs.copyFileSync(old,backup);
  fs.copyFileSync(path.join(av,'defaults-nuevos',id+'-frontal.webp'),old);
 }
 for(const [rel,s] of plan)fs.writeFileSync(path.join(dir,rel),s);
 console.log('Nuevos sprites de partida y flechas de rotación instalados. Las animaciones base están desactivadas; los archivos anteriores siguen guardados.');
}
if(require.main===module){try{aplicar();}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={preparar,aplicar};
