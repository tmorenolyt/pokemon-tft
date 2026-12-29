const {test} = require('node:test');
const assert = require('node:assert/strict');
const {mundo} = require('./helpers');

function entorno() {
    const detalle = {style:{}, innerHTML:'', closest:()=>null};
    const ventana = {style:{}, innerHTML:''};
    const c = mundo([
        'js/data/movimientosPokemon.js',
        'js/data/movimientosSecundarios.js',
        'js/data/movimientosInfo.js',
        'js/data/movimientoIcons.js',
        'js/main/carta.js'
    ], {
        CONFIG:{ICON_BASE_URL:'assets/icons/'},
        document:{
            getElementById:id=>({cartaDetalleHabilidad:detalle,cartaMovsVentana:ventana})[id],
            querySelector:()=>null,
            querySelectorAll:()=>[]
        },
        cartaHabilidadVista:'movimiento',
        ventanaMovsAbierta:true,
        cartaUnidadActual:{pokemon:{nombre:'Ho-Oh'},nivel:2,movimientoActivo:'secundario'},
        movimientoSeleccionadoIndex:1,
        getIconoTipo:()=>''
    });
    return {c, detalle, ventana};
}

test('Ho-Oh: clave de movimiento, descripción e icono se mantienen',()=>{
    const {c}=entorno();
    const m=c.getMovimientosPokemon('Ho-Oh')[1];
    assert.equal(m.nombre,'Giro Fuego Ho-Oh');
    assert.equal(m.iconoKey,m.nombre);
    assert.equal(c.MOVIMIENTOS_SECUNDARIOS['Ho-Oh'].iconoKey,m.iconoKey);
    assert.equal(c.limpiarNombreMovimiento('🔥 Giro Fuego Ho-Oh'),m.nombre);
    assert.match(c.getDescripcionMovimiento(m.nombre,m.iconoKey).descripcion,/escudo/);
    assert.equal(c.getIconoMovimiento(m.iconoKey),'assets/icons/movimientos/giro-fuego2.webp');
});

test('Ho-Oh: detalle y ventana de movimientos muestran los datos correctos',()=>{
    const {c,detalle,ventana}=entorno();
    c.renderDetalleHabilidadCarta();
    c.renderVentanaMovimientos();
    for(const html of [detalle.innerHTML,ventana.innerHTML]){
        assert.match(html,/Giro Fuego Ho-Oh/);
        assert.match(html,/giro-fuego2\.webp/);
        assert.match(html,/gran escudo/);
        assert.doesNotMatch(html,/Sin descripción disponible\./);
    }
});

test('Giro Fuego normal conserva su icono y su propia descripción',()=>{
    const {c}=entorno();
    const m=c.getMovimientosPokemon('Fennekin')[0];
    assert.equal(m.nombre,'Giro Fuego');
    assert.equal(c.getIconoMovimiento(m.iconoKey||m.nombre),'assets/icons/movimientos/giro-fuego.webp');
    assert.notEqual(c.getDescripcionMovimiento(m.nombre,m.iconoKey),c.getDescripcionMovimiento('Giro Fuego Ho-Oh'));
});
