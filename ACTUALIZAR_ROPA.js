const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(process.argv[2]||process.cwd()),file=path.join(root,'js/ui/avatarRopaV2.js'),index=path.join(root,'index.html');
const files=[['9ca953a7','4783c231','f8b0abfe','f010121e','ee8e6c8d','b4790405'],['90d19e5a','22fe4d68','6ceef680','294cc9e0','4152ce06','6f9eba06']];
function replace(s,a,b){if(s.split(a).length!==2)throw Error('Versión no reconocida: '+a.slice(0,100));return s.replace(a,b)}
function patch(s){
 if(s.includes('ROPA_SUPERIOR_6_V1'))return s;
 s=replace(s,"const clothingNames=['Camiseta básica','Camiseta sin mangas','Sudadera','Chaqueta deportiva'];","// ROPA_SUPERIOR_6_V1\nconst clothingNames=['Camiseta básica','Camiseta sin mangas','Sudadera','Chaqueta deportiva','Camisa de manga corta','Camisa de manga larga','Jersey','Chaqueta vaquera','Chaqueta bomber','Chaleco de aventura'];");
 s=replace(s,'function prepareGarment(im){','function prepareGarment(im,extended=false){');
 s=replace(s,'[[125,355],[469,602],[741,878],[986,1239]].some','(extended?[[110,365],[455,620],[730,890],[980,1245]]:[[125,355],[469,602],[741,878],[986,1239]]).some');
 s=replace(s,'y<239||y>450','y<(extended?235:239)||y>(extended?465:450)');
 s=replace(s,'garmentLayers=gs.map(a=>a.map(prepareGarment))','garmentLayers=gs.map(a=>a.map((im,i)=>prepareGarment(im,i>=4)))');
 s=replace(s,'if(clothes===1){removeTankSleeves(sex,base,g,gm);','if(clothes===7){g.drawImage(applyClothes(sex,base,0,2),0,0);}\n  if(clothes===1||clothes===4||clothes===9){removeTankSleeves(sex,base,g,gm);');
 s=replace(s,'clothes===1?tankForegroundGarment(sex,garment):garment','(clothes===1||clothes===9)?tankForegroundGarment(sex,garment):garment');
 const re=/const garmentSources=(\[[^\r\n]*\]);/;
 const m=s.match(re);if(!m)throw Error('No se encontró el conjunto de prendas.');
 const arrays=JSON.parse(m[1]);if(arrays.length!==2||arrays.some(a=>a.length!==4))throw Error('Número de prendas inicial inesperado.');
 files.forEach((list,sex)=>list.forEach(id=>{const b=fs.readFileSync(path.join(__dirname,'prendas','image_'+id+'.webp'));if(b.toString('ascii',8,12)!=='WEBP')throw Error('Archivo inválido '+id);arrays[sex].push('data:image/webp;base64,'+b.toString('base64'));}));
 return s.replace(re,'const garmentSources='+JSON.stringify(arrays)+';');
}
try{
 const original=fs.readFileSync(file,'utf8'),html=fs.readFileSync(index,'utf8'),next=patch(original);
 new vm.Script(next);
 if(!/avatarRopaV2\.js(?:\?[^"'\s>]*)?/.test(html))throw Error('No se encontró el script en index.html.');
 const nextIndex=html.replace(/avatarRopaV2\.js(?:\?[^"'\s>]*)?/,'avatarRopaV2.js?v=11-ropa-superior-6-v1');
 if(original===next&&nextIndex===html){console.log('La actualización ya está instalada.');process.exit(0);}
 const backup=path.join(root,'_revision','ropa-superior-6-'+Date.now());fs.mkdirSync(backup,{recursive:true});fs.writeFileSync(path.join(backup,'avatarRopaV2.js'),original);fs.writeFileSync(path.join(backup,'index.html'),html);
 try{fs.writeFileSync(file,next);fs.writeFileSync(index,nextIndex);}catch(e){fs.writeFileSync(file,original);fs.writeFileSync(index,html);throw e;}
 console.log('Instalación correcta: 6 prendas nuevas para ambos avatares. Copia de seguridad: '+backup);
}catch(e){console.error(e.message);process.exit(1);}
