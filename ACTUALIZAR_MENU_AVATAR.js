'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const root=__dirname,marker='/* Avatar organización V5 — alineación de iconos */';
const cssPatch=`
${marker}
#menuPrincipal #vistaPerfil .perfil-avatar-view .perfil-side-btn[data-aspecto-cat],
.perfil-avatar-view .perfil-side-btn[data-aspecto-cat]{
    display:flex;
    align-items:center;
    justify-content:flex-start;
    gap:12px;
    text-align:left;
    font-size:clamp(.83rem,.9vw,1.04rem);
}
#menuPrincipal #vistaPerfil .perfil-avatar-view .perfil-side-btn[data-aspecto-cat] .avatar-category-icon,
.perfil-avatar-view .perfil-side-btn[data-aspecto-cat] .avatar-category-icon{
    display:inline-flex;
    align-items:center;
    justify-content:center;
    flex:0 0 24px;
    width:24px;
    font-size:1.13em;
    text-align:center;
}
#menuPrincipal #vistaPerfil .perfil-avatar-view .perfil-side-btn[data-aspecto-cat] > span:last-child,
.perfil-avatar-view .perfil-side-btn[data-aspecto-cat] > span:last-child{
    margin:0;
    text-align:left;
    flex:0 1 auto;
}
#menuPrincipal #vistaPerfil .perfil-avatar-view .perfil-side-btn[data-aspecto-cat].activa .avatar-category-icon{
    color:inherit;
}
@media (max-width:1100px),(max-height:700px){
    #menuPrincipal #vistaPerfil .perfil-avatar-view .perfil-side-btn[data-aspecto-cat],
    .perfil-avatar-view .perfil-side-btn[data-aspecto-cat]{
        gap:7px;
        font-size:.72rem;
    }
    #menuPrincipal #vistaPerfil .perfil-avatar-view .perfil-side-btn[data-aspecto-cat] .avatar-category-icon,
    .perfil-avatar-view .perfil-side-btn[data-aspecto-cat] .avatar-category-icon{
        flex-basis:19px;
        width:19px;
    }
}
`;
const rels=['css/perfil.css','index.html','js/bundle.js','js/bundle.js.gz','js/bundle.js.br','css/bundle.css','css/bundle.css.gz','css/bundle.css.br'];
const originals=new Map();let changed=false;
try{
 for(const f of ['css/perfil.css','index.html','tools/build-bundle.js'])if(!fs.existsSync(path.join(root,f)))throw Error('Extrae el ZIP en la carpeta principal del juego.');
 const css=fs.readFileSync(path.join(root,rels[0]),'utf8');
 if(!css.includes('/* Avatar organización V5 */'))throw Error('Instala primero la organización del avatar V5.');
 if(css.includes(marker)){console.log('La corrección ya está instalada.');process.exit(0);}
 for(const n of rels){const f=path.join(root,n);originals.set(n,fs.existsSync(f)?fs.readFileSync(f):null);}
 for(const [n,b] of originals){if(b===null)continue;const dst=path.join(root,'_revision','avatar-menu-alineacion',n);fs.mkdirSync(path.dirname(dst),{recursive:true});if(!fs.existsSync(dst))fs.writeFileSync(dst,b);}
 changed=true;fs.writeFileSync(path.join(root,rels[0]),css+'\n'+cssPatch);
 const build=cp.spawnSync(process.execPath,[path.join(root,'tools/build-bundle.js')],{cwd:root,stdio:'inherit'});
 if(build.error||build.status!==0)throw Error('Falló la recompilación.');
 console.log('Menú del avatar corregido. Abre el juego y pulsa Ctrl+F5.');
}catch(e){if(changed)for(const [n,b] of originals){const f=path.join(root,n);if(b===null){if(fs.existsSync(f))fs.unlinkSync(f);}else fs.writeFileSync(f,b);}console.error(e.message);process.exitCode=1;}
