'use strict';

const fs = require('node:fs');
const path = require('node:path');
const readline = require('node:readline');

const CARPETAS = {
  instaladores: '01_Instaladores',
  parches: '02_Parches',
  instrucciones: '03_Instrucciones',
  seguridad: '04_Copias_de_seguridad'
};
const ESENCIALES = [
  'index.html', 'online.html', 'package.json', 'package-lock.json',
  'manifest.webmanifest', 'sw.js', 'servidor.js', 'servidor-online.js',
  'motor-cpu-online.js', 'social-store.js', 'playwright.config.js',
  'render.yaml', 'LEEME.txt', 'INSTRUCCIONES-ONLINE.md'
];

function categoria(n) {
  if (/^(ACTUALIZAR|INSTALAR)_[\w.-]+\.(cmd|bat|js)$/i.test(n)) return CARPETAS.instaladores;
  if (/^(CAMBIOS?|DESDE)_[\w.-]+\.patch$/i.test(n)) return CARPETAS.parches;
  if (/^LEEME_[\w.-]+\.txt$/i.test(n)) return CARPETAS.instrucciones;
  if (/^(?:index(?:\.html)?\.antes[-_][\w.-]+(?:\.bak)?|menuIslas\.js\.antes[-_][\w.-]+|redisenosMenu\.js\.antes[-_][\w.-]+)$/i.test(n)) {
    return CARPETAS.seguridad;
  }
  return null;
}

function validarProyecto(root) {
  for (const n of ['index.html', 'package.json']) {
    if (!fs.existsSync(path.join(root,n)) || !fs.statSync(path.join(root,n)).isFile())
      throw new Error('No encuentro '+n+'. Extrae el ZIP en la carpeta principal del juego.');
  }
  for (const n of ['assets','css','js']) {
    if (!fs.existsSync(path.join(root,n)) || !fs.statSync(path.join(root,n)).isDirectory())
      throw new Error('No encuentro la carpeta '+n+'. No se hara ningun cambio.');
  }
}

function existe(p) {
  try { fs.lstatSync(p); return true; }
  catch(e) { if(e.code==='ENOENT') return false; throw e; }
}

function esArchivo(p) {
  try { return fs.lstatSync(p).isFile(); }
  catch(e) { if(e.code==='ENOENT') return false; throw e; }
}

function preguntar(texto) {
  return new Promise(resolve => {
    const rl = readline.createInterface({input:process.stdin,output:process.stdout});
    let answer = false;
    rl.question(texto, s => {answer=true;rl.close();resolve(/^(s|si|sí)$/i.test(s.trim()));});
    rl.on('close',()=>{if(!answer) resolve(false);});
  });
}

function fechaCarpeta(){
  const d=new Date(), pad=n=>String(n).padStart(2,'0');
  return [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')+
    '_'+[pad(d.getHours()),pad(d.getMinutes()),pad(d.getSeconds())].join('');
}

function candidatos(root) {
  const fuentes = ESENCIALES
    .filter(n => /\.(html|js|json|yaml|webmanifest)$/i.test(n))
    .filter(n => esArchivo(path.join(root,n)))
    .map(n => fs.readFileSync(path.join(root,n),'utf8').toLowerCase());
  return fs.readdirSync(root,{withFileTypes:true})
    .filter(d=>d.isFile() && categoria(d.name))
    .filter(d=>!ESENCIALES.some(n=>n.toLowerCase()===d.name.toLowerCase()))
    // Si un archivo aparece citado en un archivo principal, conservarlo por precaucion.
    .filter(d=>!fuentes.some(t=>t.includes(d.name.toLowerCase())))
    .map(d=>({name:d.name,category:categoria(d.name)}))
    .sort((a,b)=>a.category.localeCompare(b.category)||a.name.localeCompare(b.name));
}

function guardarRegistro(dest,root,files){
  const manifest={version:1,project:root,created:new Date().toISOString(),files};
  fs.writeFileSync(path.join(dest,'REGISTRO.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
  fs.copyFileSync(__filename,path.join(dest,'RESTAURAR_ARCHIVOS.js'),fs.constants.COPYFILE_EXCL);
  fs.writeFileSync(path.join(dest,'RESTAURAR_ARCHIVOS.cmd'),
    '@echo off\r\ncd /d "%~dp0"\r\nnode RESTAURAR_ARCHIVOS.js --restaurar\r\npause\r\n',{flag:'wx'});
  fs.writeFileSync(path.join(dest,'LEEME_RESTAURACION.txt'),
    'Aqui se conservan los archivos de actualizacion. No se elimino ninguno.\r\n'+
    'Ejecuta RESTAURAR_ARCHIVOS.cmd si deseas devolverlos a la carpeta original.\r\n'+
    'Si existe un archivo con el mismo nombre en el juego, se conserva el actual y no se sobrescribe.\r\n',{flag:'wx'});
}

async function organizar(){
  const root=fs.realpathSync(__dirname);
  validarProyecto(root);
  const files=candidatos(root);
  const parent=path.dirname(root);
  if(parent===root)throw new Error('No se puede utilizar la raiz de una unidad como carpeta de proyecto.');
  const backupBase=path.join(parent,path.basename(root)+'-respaldo');
  console.log('\nORGANIZAR CARPETA DEL JUEGO - SIN BORRAR ARCHIVOS\n');
  console.log('Carpeta del juego: '+root);
  console.log('Respaldo previsto: '+backupBase+'\n');
  if(!files.length){console.log('No se encontraron instaladores, parches ni copias para archivar.');return;}
  for(const category of Object.values(CARPETAS)){
    const group=files.filter(f=>f.category===category);
    if(!group.length)continue;
    console.log(category+' ('+group.length+'):');
    group.forEach(f=>console.log('  '+f.name));
  }
  console.log('\nTotal: '+files.length+' archivos. Ninguna carpeta interna sera modificada.');
  if(process.argv.includes('--vista-previa')){console.log('Solo vista previa. No se ha movido nada.');return;}
  if(!await preguntar('Mover estos archivos al respaldo? [S/N]: ')){
    console.log('Cancelado. No se ha movido nada.');return;
  }
  if(existe(backupBase)){
    const st=fs.lstatSync(backupBase);
    if(!st.isDirectory()||st.isSymbolicLink())throw new Error('La ubicacion de respaldo ya existe y no es una carpeta normal.');
  }else fs.mkdirSync(backupBase);
  const dest=fs.mkdtempSync(path.join(backupBase,fechaCarpeta()+'_'));
  for(const category of Object.values(CARPETAS)) fs.mkdirSync(path.join(dest,category));
  // Antes de mover el primer archivo, guardar la lista completa y el restaurador.
  guardarRegistro(dest,root,files);
  let movidos=0;const fallos=[];
  for(const f of files){
    const from=path.join(root,f.name),to=path.join(dest,f.category,f.name);
    try{
      if(!esArchivo(from)||existe(to))throw new Error('Archivo ausente, cambiado o destino ya existente');
      fs.renameSync(from,to);
      movidos++;
    }catch(e){fallos.push(f.name+': '+e.message);console.warn('No movido: '+f.name);}
  }
  fs.writeFileSync(path.join(dest,'RESULTADO.txt'),
    'Movidos: '+movidos+' de '+files.length+'\r\n'+(fallos.length?'\r\nNo movidos:\r\n'+fallos.join('\r\n'):'Todos los archivos previstos se movieron.')+'\r\n');
  console.log('\nMovidos: '+movidos+' de '+files.length+'.');
  console.log('Respaldo: '+dest);
  console.log('Para deshacerlo, abre RESTAURAR_ARCHIVOS.cmd dentro del respaldo.');
  if(fallos.length){console.log('No se movieron '+fallos.length+' archivos. Revisa RESULTADO.txt.');process.exitCode=1;}
}

async function restaurar(){
  const dest=fs.realpathSync(__dirname);
  const m=JSON.parse(fs.readFileSync(path.join(dest,'REGISTRO.json'),'utf8'));
  if(m.version!==1||typeof m.project!=='string'||!path.isAbsolute(m.project)||!Array.isArray(m.files))
    throw new Error('Registro de respaldo no valido.');
  const root=fs.realpathSync(m.project);validarProyecto(root);
  // Solo aceptar los nombres y categorias que este organizador hubiera archivado.
  const seen=new Set(), ready=[];
  for(const f of m.files){
    if(!f||typeof f.name!=='string'||path.basename(f.name)!==f.name||
       !categoria(f.name)||categoria(f.name)!==f.category||seen.has(f.name.toLowerCase()))
      throw new Error('Registro de respaldo contiene una entrada no valida.');
    seen.add(f.name.toLowerCase());
    const from=path.join(dest,f.category,f.name),to=path.join(root,f.name);
    if(!esArchivo(from))continue;
    if(existe(to)){console.log('Se conserva el archivo existente: '+f.name);continue;}
    ready.push({from,to,name:f.name});
  }
  console.log('\nRestaurar '+ready.length+' archivos en '+root);
  if(!ready.length){console.log('No hay archivos pendientes de restaurar.');return;}
  ready.forEach(f=>console.log('  '+f.name));
  if(!await preguntar('Devolver estos archivos al juego? [S/N]: ')){console.log('Cancelado.');return;}
  let ok=0,errors=0;
  for(const f of ready){
    try{
      if(!esArchivo(f.from)||existe(f.to))throw new Error('Archivo cambiado o destino ya existente');
      fs.renameSync(f.from,f.to);ok++;
    }catch(e){console.warn('No restaurado: '+f.name+' - '+e.message);errors++;}
  }
  console.log('Restaurados: '+ok+'. Los archivos no restaurados permanecen en el respaldo.');
  if(errors)process.exitCode=1;
}
(async()=>{
  if(process.argv.includes('--restaurar'))await restaurar();else await organizar();
})().catch(e=>{console.error('\nERROR: '+e.message);process.exitCode=1;});
