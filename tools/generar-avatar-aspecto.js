// Genera datos de las ilustraciones para poder abrir el juego con file://
// sin problemas de CORS en canvas. Las láminas originales quedan en assets.
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),base=path.join(root,'assets/avatars/defaults-nuevos'),sheets=path.join(root,'assets/avatars/personalizacion');
const url=fp=>'data:image/webp;base64,'+fs.readFileSync(fp).toString('base64');
// Las láminas de peinados equipables ya vienen transparentes y normalizadas.
function urlLamina(fp){
 const b=fs.readFileSync(fp);
 const valid=b.length>30&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'&&b.toString('ascii',12,16)==='VP8X'&&(b[20]&0x10)!==0&&b.readUIntLE(24,3)+1===1672&&b.readUIntLE(27,3)+1===941;
 if(!valid)throw new Error('Lámina de peinado incompatible (se requiere WebP 1672×941 con alfa): '+fp);
 return 'data:image/webp;base64,'+b.toString('base64');
}
const data={base:{},portrait:{},sheets:{},stylesFull:{}};
const styles={m:{1:'despeinado',2:'clasico',3:'rizado'},f:{1:'coleta-alta',2:'dos-coletas',3:'melena-larga',4:'bob',5:'trenzas'}};
for(const [g,id] of [['m','aventurero'],['f','aventurera']]){
 data.base[g]=Object.fromEntries(['frontal','izquierda','posterior','derecha'].map(d=>[d,url(path.join(base,id+'-'+d+'.webp'))]));
 data.portrait[g]=url(path.join(base,id+'-retrato.webp'));
 data.sheets[g]=Object.fromEntries(['expression','style','skin','hair','eyes'].map(k=>[k,url(path.join(sheets,g+'-referencia-'+k+'.webp'))]));
 data.stylesFull[g]=Object.fromEntries(Object.entries(styles[g]).map(([i,n])=>[i,urlLamina(path.join(sheets,g+'-'+n+'.webp'))]));
}
fs.writeFileSync(path.join(root,'js/ui/avatarAspectoDatos.js'),'// Generado por tools/generar-avatar-aspecto.js; no editar a mano.\nwindow.AspectoAvatarDatos='+JSON.stringify(data)+';\n');
console.log('Datos visuales de los aventureros regenerados.');
