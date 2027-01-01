'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),cp=require('node:child_process');
const root=__dirname, payload=path.join(root,'avatar-organizacion');
const marker='// Avatar organización V5';
function replace(s,a,b){if(s.split(a).length!==2)throw Error('Perfil incompatible: '+a.slice(0,100));return s.replace(a,b)}
function region(s,start,end,body){const a=s.indexOf(start),b=s.indexOf(end,a+start.length);if(a<0||b<0)throw Error('Perfil incompatible: '+start);return s.slice(0,a)+body+s.slice(b)}
function patchPanel(s,fragment){
 s=s.replace(/\r\n/g,'\n');if(s.includes(marker))return s;
 s=replace(s,"let categoriaAspecto = 'style', vistaAspecto = 'cuerpo', referenciaAspecto = null;","let categoriaAspecto = 'style', vistaAspecto = 'cuerpo', referenciaAspecto = null, subcategoriaAvatar=0;");
 s=replace(s,"categoriaAspecto = 'style'; vistaAspecto = 'cuerpo'; referenciaAspecto = null;","categoriaAspecto = 'style'; vistaAspecto = 'cuerpo'; referenciaAspecto = null; subcategoriaAvatar=0;");
 s=replace(s,"categoriaAspecto = id; referenciaAspecto = null;","categoriaAspecto = id; referenciaAspecto = null; subcategoriaAvatar=0;\n            const catalogo=$('perfilMain')?.querySelector('.avatar-catalog');if(catalogo)catalogo.scrollTop=0;");
 s=replace(s,"vistaAspecto = ['eyes','expression'].includes(id) ? 'rostro' : 'cuerpo';","vistaAspecto = 'cuerpo';");
 s=replace(s,"        const opcion = e.target.closest('[data-aspecto-opcion]');",`        const sub=e.target.closest('[data-avatar-subtab]');
        if(sub&&draft&&editor&&['clothes','accessories'].includes(categoriaAspecto)){
            const i=Number(sub.dataset.avatarSubtab),max=categoriaAspecto==='clothes'?3:8;
            if(Number.isInteger(i)&&i>=0&&i<max){subcategoriaAvatar=i;const c=$('perfilMain')?.querySelector('.avatar-catalog');if(c)c.scrollTop=0;render();}
            return;
        }
        const sw=e.target.closest('[data-avatar-color]');
        if(sw&&draft&&editor){
            const k=categoriaAspecto==='style'?'hair':categoriaAspecto==='clothes'&&subcategoriaAvatar===0?'clothColor':null,i=Number(sw.dataset.avatarColor);
            if(k&&editor.disponible(draft.avatar,k,i)){
                draft.aspecto=editor.normalizar(draft.aspecto);const l=draft.aspecto[draft.avatar];l[k]=i;if(!l.style)l.style=1;draft.aspecto.versionCapas=1;render();
            }return;
        }
        const opcion = e.target.closest('[data-aspecto-opcion]');`);
 s=replace(s,"const i = Number(opcion.dataset.aspectoOpcion), k = categoriaAspecto;","const i = Number(opcion.dataset.aspectoOpcion), k = categoriaAspecto;\n            if(avatarCategoriaPendiente()||k==='base')return;");
 s=region(s,"        if (e.target.closest('[data-aspecto-restablecer]') && draft && editor) {","        const filtro = e.target.closest",`        if (e.target.closest('[data-aspecto-restablecer]') && draft && editor) {
            if(categoriaAspecto==='base'||avatarCategoriaPendiente())return;
            draft.aspecto=editor.normalizar(draft.aspecto);const l=draft.aspecto[draft.avatar],k=categoriaAspecto;
            if(k==='style'){l.style=1;l.hair=0;}else if(k==='clothes'){l.clothes=0;l.clothColor=0;}else if(k==='eyes'||k==='skin'){l[k]=0;}else return;
            if(!l.style)l.style=1;draft.aspecto.versionCapas=1;referenciaAspecto=null;render();return;
        }
`);
 // preserve saved customizations for both models.
 s=replace(s,"draft.avatar = id;\n                referenciaAspecto = null; vistaAspecto = 'cuerpo';","draft.avatar = id;\n                if(tabActiva==='avatares'&&editor){draft.aspecto=editor.normalizar(draft.aspecto);if(draft.aspecto[id]&&!draft.aspecto[id].style)draft.aspecto[id].style=1;draft.aspecto.versionCapas=1;}\n                referenciaAspecto = null; vistaAspecto = 'cuerpo';");
 s=replace(s,"editor.cats.map(([id,n]) =>","editor.cats.map(([id,n,ico]) =>");
 s=replace(s,"<span>${esc(n)}</span>${editor.categoriaDisponible(id)?'':'<small>🔒</small>'}","<span class=\"avatar-category-icon\" aria-hidden=\"true\">${esc(ico||'')}</span><span>${esc(nombreCategoriaAvatar(id,n))}</span>");
 s=replace(s,"const scroll = tabActiva === 'avatares' && main.querySelector('.perfil-trainer-grid,.aspecto-grid') ? main.scrollTop : 0;","const scroll = tabActiva==='avatares' ? (main.querySelector('.avatar-catalog')?.scrollTop||0) : 0;");
 s=replace(s,"if (tabActiva === 'avatares') main.scrollTop = scroll;","if(tabActiva==='avatares'){const catalogo=main.querySelector('.avatar-catalog');if(catalogo)catalogo.scrollTop=scroll;}");
 s=region(s,"    function renderAvatares() {","    function renderEntrenadoresBase() {",fragment+'\n');
 s=replace(s,"const rostro = !!editor && vistaAspecto === 'rostro';","const rostro = false;");
 // remove the two view buttons, status badge and name in the modern avatar preview only.
 s=s.replace(/^\s*\$\{editor \? '<div class="aspecto-vistas"[^\n]*\n/m,'\n');
 s=s.replace("            <span class=\"perfil-trainer-status ${enUso ? 'en-uso' : ''}\">${enUso ? 'En uso' : 'Seleccionado'}</span>\n            <h3>${esc(av.nombre)}</h3>","");
 s=replace(s,"editor.renderImage(id,look,dir,vistaAspecto==='rostro')","editor.renderImage(id,look,dir,false)");
 // V1 already enables modular look on non-style selection. Do the same for pre-V1 panel.
 if(!s.includes("if(k!=='style'&&draft.aspecto[draft.avatar].style===0)"))s=replace(s,"draft.aspecto[draft.avatar][k] = i;","draft.aspecto[draft.avatar][k] = i;\n                if(k!=='style'&&draft.aspecto[draft.avatar].style===0)draft.aspecto[draft.avatar].style=1;");
 return s;
}
function patchIndex(s){
 const tag='<script defer src="js/ui/avatarRopaV2.js?v=5"></script>';
 if(s.includes(tag))return s;
 const old=/<script defer src="js\/ui\/avatarRopaV1\.js[^"]*"\s*><\/script>/;
 if(old.test(s))return s.replace(old,tag);
 const anchor=/<script defer src="js\/ui\/avatarAspecto\.js[^"]*"\s*><\/script>/;
 if(!anchor.test(s))throw Error('Falta el editor de avatar por capas.');
 return s.replace(anchor,m=>m+'\n    '+tag);
}
function install(root){
 const file=rel=>path.join(root,rel),read=rel=>fs.readFileSync(file(rel),'utf8');
 const changed=['js/ui/perfilPanel.js','css/perfil.css','index.html','js/ui/avatarRopaV2.js'];
 const backupFiles=[...changed,'js/bundle.js','js/bundle.js.br','js/bundle.js.gz','css/bundle.css','css/bundle.css.br','css/bundle.css.gz'];
 const originals=new Map();let modified=false;
 try{
  for(const name of ['js/ui/perfilPanel.js','css/perfil.css','index.html','tools/build-bundle.js'])if(!fs.existsSync(file(name)))throw Error('Extrae todo el ZIP junto a index.html.');
  const js=patchPanel(read(changed[0]),fs.readFileSync(path.join(payload,'panel.js.txt'),'utf8'));
  const css=read(changed[1]),nextCss=css.includes('/* Avatar organización V5 */')?css:css+'\n'+fs.readFileSync(path.join(payload,'styles.css'),'utf8');
  const html=patchIndex(read(changed[2])),addon=fs.readFileSync(path.join(payload,'avatarRopaV2.js'),'utf8');
  new vm.Script(js);new vm.Script(addon);
  for(const n of backupFiles)originals.set(n,fs.existsSync(file(n))?fs.readFileSync(file(n)):null);
  const backup=file('_revision/avatar-organizacion-v5');fs.mkdirSync(backup,{recursive:true});
  for(const [n,buf] of originals){if(buf===null)continue;const dest=path.join(backup,n);fs.mkdirSync(path.dirname(dest),{recursive:true});if(!fs.existsSync(dest))fs.writeFileSync(dest,buf);}
  modified=true;[js,nextCss,html,addon].forEach((value,i)=>fs.writeFileSync(file(changed[i]),value));
  const result=cp.spawnSync(process.execPath,[file('tools/build-bundle.js')],{cwd:root,stdio:'inherit'});
  if(result.error||result.status!==0)throw Error('No se pudo recompilar.');
  if(!read('index.html').includes('js/ui/avatarRopaV2.js'))throw Error('No se pudo activar el editor.');
  console.log('Mi avatar: organización instalada. Abre el juego y pulsa Ctrl+F5.');
 }catch(e){if(modified)for(const [n,buf] of originals){if(buf===null){if(fs.existsSync(file(n)))fs.unlinkSync(file(n));}else fs.writeFileSync(file(n),buf);}throw e;}
}
if(require.main===module){try{install(root)}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={patchPanel,patchIndex,install};
