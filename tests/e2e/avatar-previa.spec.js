const { test, expect } = require('@playwright/test');

// Evita que vuelva a colapsar la vista previa al heredar align-self:start
// de la ficha antigua de Perfil. Comprueba también el tamaño visible de
// la imagen con object-fit, no solo el rectángulo del elemento img.
for (const [width, height, minSprite] of [[1920,1080,350],[1280,720,210],[844,390,90]]) {
    test(`vista previa de avatar amplia y proporcionada · ${width} × ${height}`, async ({ page }) => {
        await page.setViewportSize({width,height});
        await page.addInitScript(() => {
            localStorage.setItem('tutorial1jVisto','1');
            localStorage.setItem('pktft_perfil_v1', JSON.stringify({
                nombre:'Tester', avatar:'cientifico', sexo:'hombre',
                titulo:'Entrenador', frase:'Hola', victoria:'Bien jugado', derrota:'Casi',
                insignias:[], emote:'😀', efecto:'ninguno', mapa:'auto', colorBorde:'#4dd4f7'
            }));
        });
        await page.goto('/');
        await expect(page.locator('#miNav')).toBeVisible({timeout:15000});
        await page.click('#miBtnMiAvatar');
        const sprite=page.locator('#perfilTrainerSprite');
        await expect(sprite).toBeVisible();
        await expect(sprite).toHaveAttribute('src', /entrenador-cientifico\.webp/);
        await expect.poll(()=>sprite.evaluate(img=>img.complete && img.naturalHeight>0)).toBe(true);
        const sizes=await sprite.evaluate(img=>{
            const b=img.getBoundingClientRect();
            const p=img.closest('.perfil-preview').getBoundingClientRect();
            const s=img.closest('.perfil-trainer-stage').getBoundingClientRect();
            const a=img.closest('.perfil-body').querySelector('.perfil-main').getBoundingClientRect();
            const ratio=img.naturalWidth/img.naturalHeight;
            return { sprite:Math.min(b.height,b.width/ratio), panel:p.height, main:a.height,
                ajustado:b.top>=s.top-1 && b.bottom<=s.bottom+1 && b.left>=s.left-1 && b.right<=s.right+1,
                sinDesbordar:p.bottom<=window.innerHeight+1 };
        });
        expect(sizes.sprite).toBeGreaterThan(minSprite);
        expect(sizes.panel).toBeGreaterThanOrEqual(sizes.main-2);
        expect(sizes.ajustado).toBe(true);
        expect(sizes.sinDesbordar).toBe(true);
        await expect(page.locator('.perfil-aplicar-card')).toBeVisible();
    });
}
