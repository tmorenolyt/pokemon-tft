// Instalación incremental: conserva cambios locales y no sobrescribe el menú completo.
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const marker='// CREADOR_ENTRENADOR_V1';
function insertar(s,needle,replacement,label){
 if(s.split(needle).length!==2)throw new Error('No se reconoce '+label+'. No se han aplicado cambios.');
 return s.replace(needle,replacement);
}
function preparar(dir){
 const read=p=>fs.readFileSync(path.join(dir,p),'utf8').replace(/\r\n/g,'\n');
 const out={};
 let welcome=read('js/ui/bienvenida.js');
 if(!welcome.includes(marker)){
  welcome=insertar(welcome,'    function mostrar() {',`    function mostrar() {
        ${marker}
        if (window.CreadorEntrenador) {
            if (mostrando || !debeMostrar()) return;
            mostrando = true;
            window.CreadorEntrenador.abrir(function (tutorial) {
                terminar(false);
                if (tutorial) {
                    const btn = document.getElementById('jmVerTutorial');
                    if (btn) btn.click();
                }
            });
            return;
        }`,'bienvenida');
  welcome=insertar(welcome,'    function terminar(abrirPerfil) {','    function terminar(abrirPerfil) {\n        if (window.CreadorEntrenador) window.CreadorEntrenador.cerrar();','cierre de bienvenida');
 }
 // Compatibilidad con el instalador anterior de carga opcional, incluida su restauración.
 if(!welcome.includes('Pantalla de carga opcional: sin esperas si está desactivada.')){
  const needle='        // Se espera a que termine la carga real (o 5 s como máximo),';
  welcome=insertar(welcome,needle,`        // Pantalla de carga opcional: sin esperas si está desactivada.
        const pantalla = document.getElementById('pantallaCarga');
        if (!pantalla || pantalla.hidden) {
            if (pantalla && pantalla.parentNode) pantalla.remove();
            if (hayIntro) mostrar();
            return;
        }
${needle}`,'inicio de bienvenida');
 }
 out['js/ui/bienvenida.js']=welcome;
 let perfil=read('js/ui/perfilPanel.js');
 if(!perfil.includes(marker)){
  perfil=insertar(perfil,'    window.PerfilUsuario = {',`    ${marker}
    function crearInicial(opciones, companero) {
        if (localStorage.getItem(CLAVE)) return false;
        const avatar = opciones.avatar;
        const nombre = String(opciones.nombre || '').trim().slice(0, LIMITES.nombre);
        if (!nombre || !['aventurero', 'aventurera'].includes(avatar) || !avatarValido(avatar)) return false;
        if (![1, 4, 7, 25, 133].includes(Number(companero))) return false;
        const nuevo = Object.assign({}, DEFECTOS, {
            nombre, avatar, sexo: avatar === 'aventurera' ? 'mujer' : 'hombre',
            colorBorde: colorValido(opciones.colorBorde) ? opciones.colorBorde : DEFECTOS.colorBorde,
            frase: String(opciones.frase || '').trim().slice(0, LIMITES.frase) || DEFECTOS.frase
        });
        const clavePet = 'menuIslasAcompanante';
        const anterior = localStorage.getItem(clavePet);
        try {
            localStorage.setItem(clavePet, String(companero));
            localStorage.setItem(CLAVE, JSON.stringify(nuevo));
        } catch (e) {
            try { if (anterior === null) localStorage.removeItem(clavePet); else localStorage.setItem(clavePet, anterior); } catch (_) {}
            throw e;
        }
        datos = nuevo;
        // La ficha ya está guardada: aplicar al menú y al juego en esta misma sesión.
        try { window.aplicarPerfilJugador(nuevo); } catch (e) { console.warn('Perfil guardado; actualización de portada pendiente:', e); }
        try { window.actualizarAvisoAvatarPerfil(); } catch (_) {}
        return true;
    }

    window.PerfilUsuario = {
        crearInicial: crearInicial,`,'API de perfil');
 }
 out['js/ui/perfilPanel.js']=perfil;
 let islas=read('js/ui/menuIslas.js');
 if(!islas.includes('4:[\'Charmander\'')){
  islas=insertar(islas,"1:['Bulbasaur',5.5,4,1]","1:['Bulbasaur',5.5,4,1],4:['Charmander',6.5,4,1],7:['Squirtle',5.9,4,1]",'acompañantes iniciales');
 }
 out['js/ui/menuIslas.js']=islas;
 let manifest=JSON.parse(read('tools/bundle-manifest.json'));
 if(!manifest.js.includes('js/ui/creadorEntrenador.js')){
  const i=manifest.js.indexOf('js/ui/bienvenida.js');if(i<0)throw new Error('No se reconoce el manifiesto.');
  manifest.js.splice(i,0,'js/ui/creadorEntrenador.js');
 }
 out['tools/bundle-manifest.json']=JSON.stringify(manifest,null,2)+'\n';
 // Mantener desactivada la carga inicial, tal como se pidió en la actualización anterior.
 let html=read('index.html');
 if(html.includes('<div id="pantallaCarga">'))html=html.replace('<div id="pantallaCarga">','<div id="pantallaCarga" hidden style="display:none!important">');
 html=html.replace(/(js\/ui\/menuIslas\.js\?v=)[^"]+/,'$1creador-1');
 out['index.html']=html;
 // Actualizar las pruebas que usaban el antiguo diálogo de Oak.
 const testPath='tests/e2e/menu.spec.js';
 if(fs.existsSync(path.join(dir,testPath))){
  let test=read(testPath);
  if(!test.includes('async function completarBienvenida(')){
   const start=test.indexOf("test('primer arranque:");
   const end=test.indexOf("test('panel de usuario:",start);
   if(start<0||end<0)throw new Error('No se reconoce la prueba antigua de bienvenida.');
   test=test.slice(0,start)+`async function completarBienvenida(page) {
    const overlay = page.locator('#creadorEntrenador');
    await expect(overlay).toBeVisible({ timeout: 10000 });
    await overlay.locator('#start').click();
    await overlay.locator('#trainerName').fill('Entrenador de prueba');
    await overlay.locator('.avatar').first().click();
    await overlay.locator('#next').click();
    await overlay.locator('#viewFace').click();
    await expect(overlay.locator('#appearanceFace')).toBeVisible();
    await overlay.locator('#viewBody').click();
    await overlay.locator('#nextAppearance').click();
    await overlay.locator('.companion[data-id="4"]').click();
    await overlay.locator('#nextCompanion').click();
    await overlay.locator('#menu').click();
    await expect(overlay).toBeHidden();
}

test('primer arranque: crea ficha de entrenador y guarda acompañante', async ({page}) => {
    await page.goto('/');
    await completarBienvenida(page);
    await expect(page.locator('#miNav')).toBeVisible();
    await expect(page.locator('#miIslasMascota')).toHaveValue('4');
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('pktft_perfil_v1')).avatar)).toBe('aventurero');
    await page.reload();
    await expect(page.locator('#miNav')).toBeVisible();
    await expect(page.locator('#creadorEntrenador')).toHaveCount(0);
    await expect(page.locator('#miIslasMascota')).toHaveValue('4');
});

`+test.slice(end);
   test=test.replace(/    (?:\/\/ Saltar bienvenida si aparece\n    )?const overlay = page\.locator\('\.bienvenida-overlay'\);[\s\S]*?await expect\(overlay\)\.toBeHidden\(\{ timeout: 6000 \}\);/g,'    await completarBienvenida(page);');
   test=test.replace('// Perfil nuevo (sin guardar): APLICAR está activo para poder crearlo','// El asistente ya guardó el perfil: APLICAR está desactivado sin cambios.').replace('await expect(aplicar).toBeEnabled();\n\n    // Cambiar el nombre','await expect(aplicar).toBeDisabled();\n\n    // Cambiar el nombre');
  }
  out[testPath]=test;
 }
 return out;
}
function aplicar(dir=root){
 const plan=preparar(dir);
 for(const [rel,data] of Object.entries(plan)){
  const file=path.join(dir,rel);
  if(fs.readFileSync(file,'utf8')!==data)fs.writeFileSync(file,data);
 }
 console.log('Creador de entrenador instalado. Compila el proyecto para aplicar los cambios.');
}
if(require.main===module){try{aplicar();}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={preparar,aplicar};
