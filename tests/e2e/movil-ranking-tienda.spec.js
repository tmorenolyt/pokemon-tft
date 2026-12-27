const {test,expect}=require('@playwright/test');

test.use({viewport:{width:844,height:350},hasTouch:true,isMobile:true});
test('móvil sin pantalla completa: banco, tablero, tienda y oro',async({page,context})=>{
    test.setTimeout(90000);
    await page.addInitScript(()=>{
        // Reproduce el navegador que no entra en pantalla completa (iOS o permiso denegado).
        Object.defineProperty(Element.prototype, 'requestFullscreen', { configurable: true, value: () => Promise.reject(new Error('Fullscreen no disponible')) });
        Object.defineProperty(Element.prototype, 'webkitRequestFullscreen', { configurable: true, value: undefined });
        localStorage.setItem('tutorial1jVisto','1');
        localStorage.setItem('pktft_perfil_v1',JSON.stringify({nombre:'Tester',avatar:'rojo',titulo:'Entrenador',mapa:'auto'}));
    });
    await page.goto('/');
    await page.locator('#miNav').waitFor({state:'visible',timeout:30000});
    await page.click('#miBtnJugar');
    await page.click('#jmRapida');
    await page.click('#prIniciar');
    const banco = '#banquilloGrid .bank-cell';
    const tableroSel = '#playerBoard .board-cell';
    await page.locator(banco+'.has-unit').first().waitFor({state:'visible'});
    expect(await page.evaluate(()=>!!document.fullscreenElement)).toBe(false);

    const cdp=await context.newCDPSession(page);
    const arrastrar=async (desde,hasta)=>{
        const a=await desde.boundingBox(),b=await hasta.boundingBox();
        expect(a).toBeTruthy();expect(b).toBeTruthy();
        const x=a.x+a.width/2,y=a.y+a.height/2,X=b.x+b.width/2,Y=b.y+b.height/2;
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
        for(let i=1;i<=10;i++) await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(X-x)*i/10,y:y+(Y-y)*i/10}]});
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await expect(page.locator('.drag-ghost')).toHaveCount(0,{timeout:2000});
    };
    const destinoBanco=await page.locator(banco+':not(.has-unit)').first().getAttribute('data-indice');
    await arrastrar(page.locator(banco+'.has-unit').first(),page.locator(banco+':not(.has-unit)').first());
    await expect(page.locator(banco+'[data-indice="'+destinoBanco+'"]')).toHaveClass(/has-unit/);
    await arrastrar(page.locator(banco+'.has-unit').first(),page.locator(tableroSel+':not(.has-unit)').first());
    await expect(page.locator(tableroSel+'.has-unit')).toHaveCount(1);

    const sinCambios=await page.evaluate(async()=>{
        fase=ronda=4;oro=30;generarTienda(true);renderizar();actualizarVisibilidadBotonTienda();
        const sel='#playerBoard .board-cell,#enemigoBoard .board-cell,#banquilloGrid .bank-cell';
        const prev=[...document.querySelectorAll(sel)];
        const estado=()=>JSON.stringify([tablero,enemyBoard,banquillo].map(a=>a.map(u=>u&&[u.pokemon.nombre,u.nivel,u.hp,u.objetos])));
        const antes=estado();
        await abrirTienda(false);cerrarTienda();
        return antes===estado()&&prev.every((el,i)=>document.querySelectorAll(sel)[i]===el);
    });
    expect(sinCambios).toBe(true);
    await page.evaluate(()=>window.animarMonedaTienda(6,24));
    expect(await page.locator('.moneda-cae-tienda').count()).toBeGreaterThan(1);
    await expect(page.locator('#tiendaOroBtn')).toHaveText('30',{timeout:3000});
    await page.evaluate(()=>window.abrirBaulPanel(true));
    await expect(page.locator('.chest-count')).toBeVisible();
    await expect(page.locator('.chest-close')).toBeVisible();
});
