const fs=require('fs'),path=require('path'),vm=require('vm'),cp=require('child_process');
const root=path.resolve(process.argv[2]||__dirname),rel='js/ui/avatarRopaV2.js',panel='js/ui/perfilPanel.js';
const files=[['f1c6ced1','37fc2035','356d0513','ef7bf0e7'],['927aff63','48fb3e4e','a611384a','c45b5d27']];
function rep(s,a,b){if(s.split(a).length!==2)throw Error('Versión no reconocida: '+a.slice(0,100));return s.replace(a,b)}
function patchAvatar(s){
 if(s.includes('ROPA_AVENTURA_V1'))return s;
 if(!s.includes('COLOR_INTERIOR_V1'))throw Error('Instala primero la actualización de color interior.');
 s=rep(s,"'Chaqueta bomber','Chaleco de aventura'];","'Chaqueta bomber','Chaleco de aventura','Chaqueta de aventurero','Sudadera abierta','Chaqueta universitaria','Chaleco con capucha'];");
 const re=/const garmentSources=(\[[^\r\n]*\]);/,m=s.match(re);if(!m)throw Error('No se encontraron las prendas originales.');
 const arrays=JSON.parse(m[1]);if(arrays.length!==2||arrays.some(a=>a.length!==10))throw Error('Número de prendas inicial inesperado.');
 files.forEach((list,sex)=>list.forEach(id=>{const b=fs.readFileSync(path.join(__dirname,'prendas_aventura','image_'+id+'.webp'));if(b.toString('ascii',8,12)!=='WEBP')throw Error('Imagen inválida');arrays[sex].push('data:image/webp;base64,'+b.toString('base64'));}));
 s=s.replace(re,'const garmentSources='+JSON.stringify(arrays)+';');
 s=rep(s,'function tintedGarment(sex,clothes,color){',`// ROPA_AVENTURA_V1
 const secundarioDisponible=clothes=>clothes===10||clothes===12;
 const colorSecundario=look=>Number.isInteger(look?.secondaryColor)&&look.secondaryColor>=0&&look.secondaryColor<clothingColors.length?look.secondaryColor:2;
 // Sleeve region boundaries are registered to the original 1344x756 sheet.
 const varsityPolys=[
 [[130,408],[136,385],[138,360],[148,336],[157,309],[165,294],[175,283],[185,290],[194,311],[194,334],[184,354],[177,367],[180,389],[174,416],[164,419],[151,411],[140,415]],
 [[288,284],[298,294],[304,318],[310,344],[324,374],[336,397],[338,410],[325,414],[310,422],[302,414],[296,394],[294,373],[289,352],[290,328]],
 [[524,300],[532,285],[550,283],[566,291],[576,311],[576,335],[581,363],[576,385],[569,404],[562,418],[549,415],[532,415],[531,397],[536,378],[534,361],[526,344],[523,326]],
 [[762,331],[768,304],[779,285],[795,282],[809,290],[818,308],[819,327],[815,345],[807,362],[807,377],[812,400],[810,417],[795,415],[782,418],[774,404],[768,384],[762,360]],
 [[997,413],[1005,392],[1010,370],[1021,341],[1033,312],[1040,294],[1047,284],[1052,307],[1054,332],[1055,351],[1047,372],[1038,391],[1036,411],[1027,421],[1011,419]],
 [[1177,284],[1190,299],[1199,326],[1208,350],[1216,376],[1226,399],[1229,413],[1214,421],[1200,420],[1191,410],[1190,391],[1183,373],[1173,353],[1170,335],[1175,307]]
 ];
 const hoodPolys=[
 [[163,240],[217,240],[232,263],[242,298],[229,289],[213,281],[193,275],[178,277],[165,281]],
 [[246,241],[285,241],[296,266],[287,281],[273,300],[263,297],[263,283],[254,268]],
 [[493,281],[507,258],[535,241],[597,241],[607,268],[606,291],[591,307],[575,303],[572,284],[551,278],[530,280],[514,286],[497,294]],
 [[740,241],[793,241],[824,255],[849,281],[852,297],[835,288],[814,280],[792,278],[769,289],[768,301],[753,301],[740,286]],
 [[1044,260],[1061,241],[1164,241],[1180,260],[1176,281],[1160,291],[1140,304],[1115,312],[1093,307],[1070,294],[1054,279]]
 ];
 function inPoly(x,y,poly){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
 function varsityRegion(x,y){return y>=280&&y<=422&&varsityPolys.some(poly=>inPoly(x,y,poly));}
 function hoodRegion(x,y){return y<=312&&hoodPolys.some(poly=>inPoly(x,y,poly));}
 function nearVarsity(x,y){return y<414&&[[-7,0],[7,0],[0,-5],[0,5],[-5,-4],[5,-4],[-5,4],[5,4]].some(([dx,dy])=>varsityRegion(x+dx,y+dy));}
 function nearLight(a,w,h,x,y){for(let dy=-6;dy<=6;dy+=2)for(let dx=-6;dx<=6;dx+=2){if(dx*dx+dy*dy>42)continue;const xx=x+dx,yy=y+dy;if(xx<0||xx>=w||yy<0||yy>=h)continue;const p=(yy*w+xx)*4;if(a[p+3]>140&&(a[p]+a[p+1]+a[p+2])/3>182)return true;}return false;}
 function tintedBicolor(sex,clothes,color,second){
  const c=garmentLayers[sex][clothes],sc=colorSecundario({secondaryColor:second});if(!color&&sc===2)return c;
  const key='bi:'+sex+':'+clothes+':'+color+':'+sc;if(garmentCache.has(key))return garmentCache.get(key);
  const out=document.createElement('canvas');out.width=c.width;out.height=c.height;const g=out.getContext('2d');g.drawImage(c,0,0);
  const d=g.getImageData(0,0,out.width,out.height),a=d.data,w=c.width,t=rgb(clothingColors[color][1]),u=rgb(clothingColors[sc][1]),raw=new Uint8ClampedArray(a);
  for(let j=0;j<a.length;j+=4){if(!a[j+3])continue;const lum=(a[j]+a[j+1]+a[j+2])/3,x=(j/4)%w,y=Math.floor(j/4/w);
   let mix=clothes===10?(hoodRegion(x,y)?smooth(78,116,lum):nearLight(raw,w,c.height,x,y)?smooth(118,145,lum):smooth(155,182,lum)):(varsityRegion(x,y)?smooth(70,110,lum):nearVarsity(x,y)?smooth(130,152,lum):0);
   // On the varsity, leave neutral trim and metal buttons unchanged.
   if(clothes===12&&!mix&&lum>167)continue;
   const blend=smooth(22,65,lum);
   for(let k=0;k<3;k++){
    const main=color?a[j+k]*(1-blend)+Math.min(255,t[k]*lum/137)*blend:a[j+k];
    const secondary=sc===2?a[j+k]:a[j+k]*(1-blend)+Math.min(255,u[k]*lum/205)*blend;
    a[j+k]=main*(1-mix)+secondary*mix;
   }
  }g.putImageData(d,0,0);garmentCache.set(key,out);if(garmentCache.size>12)garmentCache.delete(garmentCache.keys().next().value);return out;
 }
 function tintedGarment(sex,clothes,color,second=null){
 if(secundarioDisponible(clothes))return tintedBicolor(sex,clothes,color,second);`);
 s=rep(s,'[4,5,7,9].includes(clothes)','[4,5,7,9,10,11,12,13].includes(clothes)');
 s=rep(s,'function applyClothes(sex,base,clothes,color,inside=null){','function applyClothes(sex,base,clothes,color,inside=null,second=null){');
 s=rep(s,'const garment=tintedGarment(sex,clothes,color),gm=','const garment=tintedGarment(sex,clothes,color,second),gm=');
 s=rep(s,'if(clothes===7){const inner=','if(clothes===7||clothes>=10){const inner=');
 s=rep(s,'if(clothes===1||clothes===4||clothes===9){removeTankSleeves','if(clothes===1||clothes===4||clothes===9||clothes===10||clothes===13){removeTankSleeves');
 s=rep(s,'(clothes===5||clothes===7)?layers','(clothes===5||clothes===7||clothes===11||clothes===12)?layers');
 s=rep(s,'(clothes===1||clothes===9)?tankForegroundGarment','(clothes===1||clothes===9||clothes===13)?tankForegroundGarment');
 s=rep(s,'innerColor:clothingColors.map(p=>p[0])};','innerColor:clothingColors.map(p=>p[0]),secondaryColor:clothingColors.map(p=>p[0])};');
 s=rep(s,'clothColor:0,innerColor:null};','clothColor:0,innerColor:null,secondaryColor:null};');
 s=rep(s,'look.clothColor,look.innerColor),h=','look.clothColor,look.innerColor,look.secondaryColor),h=');
 s=rep(s,"'clothColor','innerColor'].includes(k),categoriaDisponible","'clothColor','innerColor','secondaryColor'].includes(k),categoriaDisponible");
 s=rep(s,"['hair','clothColor','innerColor'].includes(k)","['hair','clothColor','innerColor','secondaryColor'].includes(k)");
 s=rep(s,'thumbnail,interiorDisponible,colorInterior,esCapa:','thumbnail,interiorDisponible,colorInterior,secundarioDisponible,colorSecundario,esCapa:');
 s=rep(s,'innerColor:clothingColors.map(p=>p[1])}}','innerColor:clothingColors.map(p=>p[1]),secondaryColor:clothingColors.map(p=>p[1])}}');
 return s;
}
function patchPanel(s){
 if(s.includes('ROPA_AVENTURA_UI_V1'))return s;
 s=rep(s,"sw.dataset.avatarColorKey==='innerColor'?(editor.interiorDisponible?.(look.clothes)?'innerColor':null):'clothColor'","sw.dataset.avatarColorKey==='innerColor'?(editor.interiorDisponible?.(look.clothes)?'innerColor':null):sw.dataset.avatarColorKey==='secondaryColor'?(editor.secundarioDisponible?.(look.clothes)?'secondaryColor':null):'clothColor'");
 s=rep(s,'l.clothColor=0;l.innerColor=null;','l.clothColor=0;l.innerColor=null;l.secondaryColor=null;');
 s=rep(s,"                if(k==='clothes'&&editor.interiorDisponible?.(look.clothes))palette+=", "                // ROPA_AVENTURA_UI_V1\n                if(k==='clothes'&&editor.secundarioDisponible?.(look.clothes))palette+=swatches('secondaryColor','Color secundario',editor.colorSecundario(look));\n                if(k==='clothes'&&editor.interiorDisponible?.(look.clothes))palette+=");
 return s;
}
const snapshots=new Map();let writing=false;
try{
 const avatar=fs.readFileSync(path.join(root,rel),'utf8'),p=fs.readFileSync(path.join(root,panel),'utf8'),index=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const a=patchAvatar(avatar.replace(/\r\n/g,'\n')),b=patchPanel(p.replace(/\r\n/g,'\n'));new vm.Script(a);new vm.Script(b);
 const build=path.join(root,'tools/build-bundle.js');if(!fs.existsSync(build))throw Error('No se encontró tools/build-bundle.js.');
 if(a===avatar&&b===p&&index.includes('avatarRopaV2.js?v=13-ropa-aventura-v1')){console.log('La actualización ya está instalada.');process.exit(0);}
 const backup=path.join(root,'_revision','ropa-aventura-'+Date.now());
 for(const name of [rel,panel,'index.html','js/bundle.js','js/bundle.js.gz','js/bundle.js.br','css/bundle.css','css/bundle.css.gz','css/bundle.css.br']){
  const file=path.join(root,name),data=fs.existsSync(file)?fs.readFileSync(file):null;snapshots.set(name,data);
  if(data!==null){const dest=path.join(backup,name);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,data);}
 }
 writing=true;fs.writeFileSync(path.join(root,rel),a);fs.writeFileSync(path.join(root,panel),b);
 fs.writeFileSync(path.join(root,'index.html'),index.replace(/avatarRopaV2\.js(?:\?[^"'\s>]*)?/,'avatarRopaV2.js?v=13-ropa-aventura-v1'));
 const result=cp.spawnSync(process.execPath,[build],{cwd:root,stdio:'inherit'});if(result.error||result.status!==0)throw Error('No se pudo regenerar el juego.');
 new vm.Script(fs.readFileSync(path.join(root,'js/bundle.js'),'utf8'));console.log('Instalación correcta. Copia de seguridad: '+backup);
}catch(e){if(writing)for(const [n,d]of snapshots){const f=path.join(root,n);if(d===null)fs.rmSync(f,{force:true});else fs.writeFileSync(f,d)}console.error(e.message);process.exitCode=1;}
