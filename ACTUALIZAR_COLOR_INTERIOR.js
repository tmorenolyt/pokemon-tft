const fs=require('fs'),path=require('path'),vm=require('vm'),cp=require('child_process');
const root=path.resolve(process.argv[2]||__dirname);
const rel='js/ui/avatarRopaV2.js',panel='js/ui/perfilPanel.js';
function replace(s,a,b){if(s.split(a).length!==2)throw Error('Versión no reconocida: '+a.slice(0,100));return s.replace(a,b)}
function patchAvatar(s){
 if(s.includes('COLOR_INTERIOR_V1'))return s;
 if(!s.includes('ROPA_SUPERIOR_6_V1'))throw Error('Instala primero el ZIP de las 6 prendas nuevas.');
 s=replace(s,'function applyClothes(sex,base,clothes,color){',`// COLOR_INTERIOR_V1
 const interiorDisponible=clothes=>[4,5,7,9].includes(clothes);
 const interiorZones=[[215,279],[465,520],[824,880]];
 const colorInterior=(look)=>Number.isInteger(look?.innerColor)&&look.innerColor>=0&&look.innerColor<clothingColors.length?look.innerColor:look?.clothes===7?2:0;
 // Recolor the existing undershirt only, not the skin or the outer garment.
 function tintInteriorBase(sex,g,color,w,h){
  if(color===0)return;
  const d=g.getImageData(0,0,w,h),a=d.data,neutral=layers[sex?6:0].getContext('2d').getImageData(0,0,w,h).data;
  const mask=garmentLayers[sex][0].getContext('2d').getImageData(0,0,w,h).data,t=rgb(clothingColors[color][1]);
  for(let y=247;y<432;y++)for(let x=120;x<1235;x++){
   const j=(y*w+x)*4;if(!interiorZones.some(([l,r])=>x>=l&&x<=r)||!a[j+3]||mask[j+3]<35)continue;
   const r=neutral[j],gr=neutral[j+1],b=neutral[j+2],lum=(r+gr+b)/3,chroma=Math.max(r,gr,b)-Math.min(r,gr,b);
   const blend=(1-smooth(8,28,chroma))*smooth(22,65,lum)*mask[j+3]/255;
   if(blend<=0)continue;
   for(let k=0;k<3;k++)a[j+k]=a[j+k]*(1-blend)+Math.min(255,t[k]*lum/145)*blend;
  }g.putImageData(d,0,0);
 }
 function applyClothes(sex,base,clothes,color,inside=null){`);
 s=replace(s,'if(clothes===7){g.drawImage(applyClothes(sex,base,0,2),0,0);}',`if(clothes===7){const inner=applyClothes(sex,base,0,colorInterior({clothes,innerColor:inside}));g.save();g.beginPath();for(const [l,r] of interiorZones)g.rect(l,239,r-l+1,211);g.clip();g.drawImage(inner,0,0);g.restore();}
  else if(interiorDisponible(clothes))tintInteriorBase(sex,g,colorInterior({clothes,innerColor:inside}),c.width,c.height);`);
 s=replace(s,'const d=g.getImageData(0,0,c.width,c.height),a=d.data,w=c.width;\n  for(const [[l,t,r,b]] of shoulderPaths)','const d=g.getImageData(0,0,c.width,c.height),a=d.data,w=c.width;\n  const src=(clothes===5||clothes===7)?layers[sex?6:0].getContext("2d").getImageData(0,0,c.width,c.height).data:a;\n  for(const [[l,t,r,b]] of shoulderPaths)');
 s=replace(s,'Math.max(a[j],a[j+1],a[j+2])-Math.min(a[j],a[j+1],a[j+2])<35)a[j+3]=0;','Math.max(src[j],src[j+1],src[j+2])-Math.min(src[j],src[j+1],src[j+2])<35)a[j+3]=0;');
 s=replace(s,'clothColor:clothingColors.map(p=>p[0])};','clothColor:clothingColors.map(p=>p[0]),innerColor:clothingColors.map(p=>p[0])};');
 s=replace(s,'clothes:0,clothColor:0};','clothes:0,clothColor:0,innerColor:null};');
 s=replace(s,'look.clothes,look.clothColor),h=','look.clothes,look.clothColor,look.innerColor),h=');
 s=replace(s,"['style','hair','eyes','skin','clothes','clothColor'].includes(k)","['style','hair','eyes','skin','clothes','clothColor','innerColor'].includes(k)");
 s=replace(s,"['hair','clothColor'].includes(k)","['hair','clothColor','innerColor'].includes(k)");
 s=replace(s,'renderImage,rutaLocal,pendiente,thumbnail,esCapa:','renderImage,rutaLocal,pendiente,thumbnail,interiorDisponible,colorInterior,esCapa:');
 s=replace(s,'clothColor:clothingColors.map(p=>p[1])}}','clothColor:clothingColors.map(p=>p[1]),innerColor:clothingColors.map(p=>p[1])}}');
 return s;
}
function patchPanel(s){
 if(s.includes('COLOR_INTERIOR_UI_V1'))return s;
 s=replace(s,"const k=categoriaAspecto==='style'?'hair':categoriaAspecto==='clothes'&&subcategoriaAvatar===0?'clothColor':null,i=Number(sw.dataset.avatarColor);",`// COLOR_INTERIOR_UI_V1
            const look=editor.normalizar(draft.aspecto)[draft.avatar];
            const k=categoriaAspecto==='style'?'hair':categoriaAspecto==='clothes'&&subcategoriaAvatar===0?(sw.dataset.avatarColorKey==='innerColor'?(editor.interiorDisponible?.(look.clothes)?'innerColor':null):'clothColor'):null,i=Number(sw.dataset.avatarColor);`);
 s=replace(s,'l.clothes=0;l.clothColor=0;','l.clothes=0;l.clothColor=0;l.innerColor=null;');
 const start=s.indexOf("            if(colorKey){\n                palette='<div class=\"avatar-palette\">");
 const end=s.indexOf('\n            }',start);
 if(start<0||end<0)throw Error('No se encontró la paleta fija.');
 s=s.slice(0,start)+`            if(colorKey){
                const swatches=(key,title,selected)=>'<div class="avatar-palette"><h3>'+esc(title)+'</h3><div class="avatar-swatches">'+editor.opciones(id,key).map((n,i)=>'<button type="button" class="avatar-swatch" data-avatar-color="'+i+'" data-avatar-color-key="'+key+'" aria-pressed="'+(selected===i)+'" aria-label="'+esc(title+': '+n)+'" title="'+esc(n)+'" style="--swatch:'+esc(editor.palette[key][i])+'"></button>').join('')+'</div></div>';
                palette=swatches(colorKey,'Color',look[colorKey]||0);
                if(k==='clothes'&&editor.interiorDisponible?.(look.clothes))palette+=swatches('innerColor','Color interior',editor.colorInterior(look));
`+s.slice(end);
 return s;
}
const snapshots=new Map();let writing=false;
try{
 const avatar=fs.readFileSync(path.join(root,rel),'utf8'),p=fs.readFileSync(path.join(root,panel),'utf8'),index=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const a=patchAvatar(avatar.replace(/\r\n/g,'\n')),b=patchPanel(p.replace(/\r\n/g,'\n'));
 new vm.Script(a);new vm.Script(b);
 const build=path.join(root,'tools/build-bundle.js');if(!fs.existsSync(build))throw Error('No se encontró tools/build-bundle.js.');
 if(a===avatar&&b===p&&index.includes('avatarRopaV2.js?v=12-color-interior-v1')){console.log('La actualización ya está instalada.');process.exit(0);}
 const backup=path.join(root,'_revision','color-interior-'+Date.now());
 for(const name of [rel,panel,'index.html','js/bundle.js','js/bundle.js.gz','js/bundle.js.br','css/bundle.css','css/bundle.css.gz','css/bundle.css.br']){
  const file=path.join(root,name),data=fs.existsSync(file)?fs.readFileSync(file):null;snapshots.set(name,data);
  if(data!==null){const dest=path.join(backup,name);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,data);}
 }
 writing=true;fs.writeFileSync(path.join(root,rel),a);fs.writeFileSync(path.join(root,panel),b);
 fs.writeFileSync(path.join(root,'index.html'),index.replace(/avatarRopaV2\.js(?:\?[^"'\s>]*)?/,'avatarRopaV2.js?v=12-color-interior-v1'));
 const result=cp.spawnSync(process.execPath,[build],{cwd:root,stdio:'inherit'});
 if(result.error||result.status!==0)throw Error('No se pudo regenerar el juego.');
 new vm.Script(fs.readFileSync(path.join(root,'js/bundle.js'),'utf8'));
 console.log('Color interior instalado. Copia de seguridad: '+backup);
}catch(e){if(writing)for(const [n,d]of snapshots){const f=path.join(root,n);if(d===null)fs.rmSync(f,{force:true});else fs.writeFileSync(f,d)}console.error(e.message);process.exitCode=1;}
