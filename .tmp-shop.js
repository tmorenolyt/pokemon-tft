const { chromium } = require('@playwright/test');
(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 3 });
  await p.addInitScript(() => { localStorage.setItem('tutorial1jVisto','1'); localStorage.setItem('pktft_perfil_v1', JSON.stringify({nombre:'Tester',avatar:'rojo',titulo:'Entrenador',frase:'Hola',insignias:[],emote:'😀',efecto:'ninguno',mapa:'auto',colorBorde:'#4dd4f7'})); });
  await p.goto('http://127.0.0.1:8123/');
  await p.waitForSelector('#miNav',{state:'visible',timeout:20000});
  await p.waitForFunction(()=>!document.getElementById('pantallaCarga'),null,{timeout:20000});
  await p.click('#miBtnJugar'); await p.click('#jmRapida');
  await p.waitForSelector('#vistaSeleccion.activa'); await p.click('#btnJugar');
  await p.waitForSelector('#juegoContainer',{state:'visible',timeout:20000});
  await p.waitForTimeout(1200);
  await p.evaluate(()=>{ document.body.classList.remove('ronda-sin-tienda'); try{fase=2;oro=39;renderizar();actualizarVisibilidadBotonTienda();actualizarInfoJugador();}catch(e){} });
  await p.waitForTimeout(600);
  const box = await p.evaluate(()=>{ const b=document.getElementById('btnAbrirTiendaAccion').getBoundingClientRect(); return {x:Math.round(b.x-30),y:Math.round(b.y-30),width:Math.round(b.width+60),height:Math.round(b.height+60)}; });
  await p.screenshot({path:'.tmp-shop-nuevo.png', clip:box});
  console.log(await p.evaluate(()=>{ const b=document.getElementById('btnAbrirTiendaAccion'); const r=b.getBoundingClientRect(); const cs=getComputedStyle(b); return JSON.stringify({w:r.width,h:r.height,radius:cs.borderRadius}); }));
  await b.close();
})();
