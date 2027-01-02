const fs=require('fs'),path=require('path'),vm=require('vm'),cp=require('child_process');
const root=path.resolve(process.argv[2]||__dirname),rel='js/ui/avatarRopaV2.js',panel='js/ui/perfilPanel.js';
const files=[['473821ee','fa6c46a6','28a92047'],['b16cdff8','dff7b79d','3d0295bd']];
function rep(s,a,b){if(s.split(a).length!==2)throw Error('Versión no reconocida: '+a.slice(0,100));return s.replace(a,b)}
function patchAvatar(s){
 if(s.includes('PANTALONES_V1'))return s;
 if(!s.includes('ROPA_AVENTURA_V1'))throw Error('Instala primero la actualización de las 4 prendas de aventura.');
 const sources=files.map(a=>a.map(id=>{const b=fs.readFileSync(path.join(__dirname,'prendas_inferiores','image_'+id+'.webp'));if(b.toString('ascii',8,12)!=='WEBP')throw Error('Imagen inválida');return 'data:image/webp;base64,'+b.toString('base64')}));
 s=rep(s,'const legacy=window.AspectoAvatar;',`// PANTALONES_V1
 const pantsSources=${JSON.stringify(sources)};
 const pantsNames=['Pantalón corto básico','Vaqueros','Pantalón cargo','Pantalón deportivo'];
 let pantsLayers;
 const pantsCache=new Map();
 const pantsBounds=[[115,360],[450,620],[730,890],[980,1245]];
 function preparePants(im){
  const c=transparent(im),g=c.getContext('2d',{willReadFrequently:true}),w=c.width,h=c.height,d=g.getImageData(0,0,w,h),a=d.data;
  if(w!==1344||h!==756)throw Error('Prenda inferior con tamaño incorrecto');
  for(let p=0;p<w*h;p++){const x=p%w,y=Math.floor(p/w),j=p*4;if(y<385||y>651||a[j+3]<35||!pantsBounds.some(([l,r])=>x>=l&&x<=r))a[j+3]=0;}
  const seen=new Uint8Array(w*h),q=new Int32Array(w*h);
  for(let p=0;p<w*h;p++){if(seen[p]||!a[p*4+3])continue;let head=0,tail=1;q[0]=p;seen[p]=1;
   while(head<tail){const i=q[head++],x=i%w;for(const n of [x?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(n>=0&&n<w*h&&!seen[n]&&a[n*4+3]){seen[n]=1;q[tail++]=n;}}
   if(tail<140)for(let k=0;k<tail;k++)a[q[k]*4+3]=0;
  }
  g.putImageData(d,0,0);return c;
 }
 function tintPants(sex,pants,color){
  const src=pantsLayers[sex][pants-1];if(!color)return src;
  const key=sex+':'+pants+':'+color;if(pantsCache.has(key))return pantsCache.get(key);
  const c=document.createElement('canvas');c.width=src.width;c.height=src.height;const g=c.getContext('2d');g.drawImage(src,0,0);
  const d=g.getImageData(0,0,c.width,c.height),a=d.data,t=rgb(clothingColors[color][1]);
  for(let j=0;j<a.length;j+=4){if(!a[j+3])continue;const lum=(a[j]+a[j+1]+a[j+2])/3,blend=smooth(22,65,lum)*(pants===3?1-smooth(175,205,lum):1);for(let k=0;k<3;k++)a[j+k]=a[j+k]*(1-blend)+Math.min(255,t[k]*lum/137)*blend;}
  g.putImageData(d,0,0);pantsCache.set(key,c);if(pantsCache.size>12)pantsCache.delete(pantsCache.keys().next().value);return c;
 }
 function applyPants(sex,base,pants,color){
  if(!pants&&!color)return base;
  const c=document.createElement('canvas');c.width=base.width;c.height=base.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(base,0,0);
  const w=c.width,h=c.height,d=g.getImageData(0,0,w,h),a=d.data,orig=new Uint8ClampedArray(a),neutral=layers[sex?6:0].getContext('2d').getImageData(0,0,w,h).data;
  const warm=j=>neutral[j+3]>40&&neutral[j]-neutral[j+2]>22&&neutral[j]-neutral[j+1]>7;
  const nearHand=(x,y)=>{if(y>491)return false;const j=(y*w+x)*4;if(warm(j))return true;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)if(warm(j+(dy*w+dx)*4))return true;return false;};
  if(!pants){
   const t=rgb(clothingColors[color][1]);for(let y=430;y<546;y++)for(const [l,r] of pantsBounds)for(let x=l;x<=r;x++){const j=(y*w+x)*4;if(!a[j+3]||warm(j)||nearHand(x,y))continue;const lum=(a[j]+a[j+1]+a[j+2])/3,blend=smooth(22,65,lum)*(1-smooth(6,23,Math.max(neutral[j],neutral[j+1],neutral[j+2])-Math.min(neutral[j],neutral[j+1],neutral[j+2])));for(let k=0;k<3;k++)a[j+k]=a[j+k]*(1-blend)+Math.min(255,t[k]*lum/100)*blend;}
   g.putImageData(d,0,0);return c;
  }
  const garment=tintPants(sex,pants,color);
  // Remove original shorts and the bare legs hidden by the new garment.
  // Keep the hands and the exposed ankles/feet. The upper garment is drawn afterwards.
  const ends=pants===2?[602,607,607,608]:pants===1?[615,625,625,630]:[618,625,625,630];
  for(let i=0;i<4;i++){const [l,r]=pantsBounds[i];for(let y=432;y<ends[i];y++)for(let x=l;x<=r;x++){const j=(y*w+x)*4;if(a[j+3]&&!nearHand(x,y))a[j+3]=0;}}
  g.putImageData(d,0,0);g.drawImage(garment,0,0);
  const out=g.getImageData(0,0,w,h),b=out.data;
  for(let y=385;y<=491;y++)for(const [l,r] of pantsBounds)for(let x=l;x<=r;x++){const j=(y*w+x)*4;if(orig[j+3]&&nearHand(x,y))for(let k=0;k<4;k++)b[j+k]=orig[j+k];}
  g.putImageData(out,0,0);return c;
 }
 const legacy=window.AspectoAvatar;`);
 s=rep(s,'secondaryColor:clothingColors.map(p=>p[0])};','secondaryColor:clothingColors.map(p=>p[0]),pants:pantsNames,pantsColor:clothingColors.map(p=>p[0])};');
 s=rep(s,'clothColor:0,innerColor:null,secondaryColor:null};','clothColor:0,innerColor:null,secondaryColor:null,pants:0,pantsColor:0};');
 s=rep(s,'v.clothes,v.clothColor].some(Boolean)','v.clothes,v.clothColor,v.pants,v.pantsColor].some(Boolean)');
 s=rep(s,'Promise.all(garmentSources.map(a=>Promise.all(a.map(load))))]).then(([imgs,gs])','Promise.all(garmentSources.map(a=>Promise.all(a.map(load)))),Promise.all(pantsSources.map(a=>Promise.all(a.map(load))))]).then(([imgs,gs,ps])');
 s=rep(s,'garmentLayers=gs.map(a=>a.map((im,i)=>prepareGarment(im,i>=4)));','garmentLayers=gs.map(a=>a.map((im,i)=>prepareGarment(im,i>=4)));pantsLayers=ps.map(a=>a.map(preparePants));');
 s=rep(s,'clothed=applyClothes(sex,base,look.clothes','clothed=applyClothes(sex,applyPants(sex,base,look.pants,look.pantsColor),look.clothes');
 s=rep(s,"if(!['clothes','clothColor'].includes(cat))","if(!['clothes','clothColor','pants','pantsColor'].includes(cat))");
 s=rep(s,'g.drawImage(img,17,192,316,280,0,0,350,310);','if(cat===\'pants\'||cat===\'pantsColor\')g.drawImage(img,0,375,350,356,23,0,304,310);else g.drawImage(img,17,192,316,280,0,0,350,310);');
 s=rep(s,"'innerColor','secondaryColor'].includes(k),categoriaDisponible","'innerColor','secondaryColor','pants','pantsColor'].includes(k),categoriaDisponible");
 s=rep(s,"['hair','clothColor','innerColor','secondaryColor'].includes(k)","['hair','clothColor','innerColor','secondaryColor','pants','pantsColor'].includes(k)");
 s=rep(s,'secondaryColor:clothingColors.map(p=>p[1])}}','secondaryColor:clothingColors.map(p=>p[1]),pantsColor:clothingColors.map(p=>p[1])}}');
 return s;
}
function patchPanel(s){
 if(s.includes('PANTALONES_UI_V1'))return s;
 s=rep(s,'function avatarCategoriaPendiente() {','// PANTALONES_UI_V1\n    function avatarOpcionActiva(){return categoriaAspecto===\'clothes\'&&subcategoriaAvatar===1?\'pants\':categoriaAspecto;}\n    function avatarCategoriaPendiente() {');
 s=rep(s,"categoriaAspecto==='clothes' && subcategoriaAvatar!==0","categoriaAspecto==='clothes' && subcategoriaAvatar===2");
 s=rep(s,":'clothColor'):null,i=Number(sw.dataset.avatarColor);",":'clothColor'):categoriaAspecto==='clothes'&&subcategoriaAvatar===1?'pantsColor':null,i=Number(sw.dataset.avatarColor);");
 s=rep(s,'k = categoriaAspecto;','k = avatarOpcionActiva();');
 s=rep(s,'const l=draft.aspecto[draft.avatar],k=categoriaAspecto;','const l=draft.aspecto[draft.avatar],k=avatarOpcionActiva();');
 s=rep(s,"else if(k==='eyes'||k==='skin')","else if(k==='pants'){l.pants=0;l.pantsColor=0;}else if(k==='eyes'||k==='skin')");
 s=rep(s,'const id=draft.avatar, k=categoriaAspecto, look=','const id=draft.avatar, k=categoriaAspecto, optionKey=avatarOpcionActiva(), look=');
 s=rep(s,'const lista=editor.opciones(id,k),sel=look[k]||0;','const lista=editor.opciones(id,optionKey),sel=look[optionKey]||0;');
 s=rep(s,'indices.filter(i=>editor.disponible(id,k,i))','indices.filter(i=>editor.disponible(id,optionKey,i))');
 s=rep(s,"k==='clothes'?'clothColor':null;","k==='clothes'?(optionKey==='pants'?'pantsColor':'clothColor'):null;");
 s=rep(s,"if(k==='clothes'&&editor.secundarioDisponible","if(optionKey==='clothes'&&editor.secundarioDisponible");
 s=rep(s,"if(k==='clothes'&&editor.interiorDisponible","if(optionKey==='clothes'&&editor.interiorDisponible");
 s=rep(s,'[id],k=categoriaAspecto,i=Number(img.dataset.aspectoMini);','[id],k=avatarOpcionActiva(),i=Number(img.dataset.aspectoMini);');
 return s;
}
const snapshots=new Map();let writing=false;
try{
 const avatar=fs.readFileSync(path.join(root,rel),'utf8'),p=fs.readFileSync(path.join(root,panel),'utf8'),index=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const a=patchAvatar(avatar.replace(/\r\n/g,'\n')),b=patchPanel(p.replace(/\r\n/g,'\n'));new vm.Script(a);new vm.Script(b);
 const build=path.join(root,'tools/build-bundle.js');if(!fs.existsSync(build))throw Error('No se encontró tools/build-bundle.js.');
 if(a===avatar&&b===p&&index.includes('avatarRopaV2.js?v=14-pantalones-v1')){console.log('La actualización ya está instalada.');process.exit(0);}
 const backup=path.join(root,'_revision','pantalones-'+Date.now());
 for(const name of [rel,panel,'index.html','js/bundle.js','js/bundle.js.gz','js/bundle.js.br','css/bundle.css','css/bundle.css.gz','css/bundle.css.br']){
  const file=path.join(root,name),data=fs.existsSync(file)?fs.readFileSync(file):null;snapshots.set(name,data);
  if(data!==null){const dest=path.join(backup,name);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,data);}
 }
 writing=true;fs.writeFileSync(path.join(root,rel),a);fs.writeFileSync(path.join(root,panel),b);
 fs.writeFileSync(path.join(root,'index.html'),index.replace(/avatarRopaV2\.js(?:\?[^"'\s>]*)?/,'avatarRopaV2.js?v=14-pantalones-v1'));
 const result=cp.spawnSync(process.execPath,[build],{cwd:root,stdio:'inherit'});if(result.error||result.status!==0)throw Error('No se pudo regenerar el juego.');
 new vm.Script(fs.readFileSync(path.join(root,'js/bundle.js'),'utf8'));console.log('Instalación correcta. Copia de seguridad: '+backup);
}catch(e){if(writing)for(const [n,d]of snapshots){const f=path.join(root,n);if(d===null)fs.rmSync(f,{force:true});else fs.writeFileSync(f,d)}console.error(e.message);process.exitCode=1;}
