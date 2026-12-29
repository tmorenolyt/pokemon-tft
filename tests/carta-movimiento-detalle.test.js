const {test} = require('node:test');
const assert = require('node:assert/strict');
const {mundo} = require('./helpers');

function entorno() {
    const clases = () => {
        const s = new Set();
        return {add:k=>s.add(k), remove:k=>s.delete(k), contains:k=>s.has(k),
            toggle:(k,v)=>v?s.add(k):s.delete(k)};
    };
    const caja = {classList:clases()};
    const panel = {style:{}, classList:clases(), innerHTML:'', querySelector:()=>null};
    const detalle = {style:{}, innerHTML:'', closest:()=>caja};
    const ventana = {style:{}, innerHTML:'', classList:clases()};
    const objeto = {style:{}, innerHTML:''};
    const boton = {dataset:{hab:'movimiento'}, classList:clases(), attrs:{},
        setAttribute(k,v){this.attrs[k]=v}};
    const equipo = {classList:clases(),attrs:{},setAttribute(k,v){this.attrs[k]=v}};
    const unidad = {pokemon:{nombre:'Charmander',tipos:['Fuego'],coste:1,clase:'Ofensivo'},
        nivel:2,movimientoActivo:'principal',movSecundarioDesbloqueado:true,tieneDiscoUlti:true};
    const c = mundo([
        'js/data/movimientosPokemon.js','js/data/movimientosInfo.js',
        'js/data/ultisPokemon.js','js/data/movimientoIcons.js','js/data/objetos.js','js/data/objetosRecomendados.js','js/main/carta.js'
    ],{
        CONFIG:{ICON_BASE_URL:'assets/icons/'}, tablero:[unidad],
        getEstrellasUrl:()=>'', getIconoTipo:()=>'',getIconoClase:()=>'',getColorTipo:()=>'#fff',
        playButtonSound:()=>{},
        document:{
            getElementById:id=>({cartaPanel:panel,cartaDetalleHabilidad:detalle,cartaMovsVentana:ventana,cartaMoverObjeto:objeto})[id],
            querySelector:sel=>sel.includes('carta-equipo-btn')?equipo:null, querySelectorAll:()=>[boton]
        }
    });
    c.abrirCarta('tablero',0);
    return {c,unidad,panel,detalle,ventana,objeto,boton,caja,equipo};
}


test('El icono grande abre exactamente la misma ventana con los dos movimientos',()=>{
    const {c,unidad,panel,detalle,ventana,boton,caja}=entorno();
    assert.match(panel.innerHTML,/<button[^>]+data-hab="movimiento"[^>]+onclick="verMovimientosCarta\(\)"/);
    c.verMovimientosCarta();
    assert.equal(detalle.style.display,'none');
    assert.equal(ventana.style.display,'flex');
    const movs=c.getMovimientosPokemon('Charmander');
    for (const mov of movs) {
        const nombre=c.limpiarNombreMovimiento(mov.nombre);
        assert.ok(ventana.innerHTML.includes(nombre));
        assert.ok(ventana.innerHTML.includes(c.getDescripcionMovimiento(nombre,mov.iconoKey).descripcion));
    }
    assert.equal(boton.attrs['aria-expanded'],'true');
    assert.ok(caja.classList.contains('abierto-detalle'));
    const html=ventana.innerHTML;
    c.verMovimientosCarta();
    assert.equal(ventana.style.display,'none');
    assert.equal(boton.attrs['aria-expanded'],'false');
    c.verMovimientosCarta();
    assert.equal(ventana.innerHTML,html);
    c.cerrarVentanaMovimientos();
    assert.equal(panel.style.display,'flex');
    assert.equal(unidad.movimientoActivo,'principal');
});

test('El secundario activo se marca EN USO y la definitiva cierra la ventana',()=>{
    const {c,unidad,detalle,ventana,objeto,caja,boton}=entorno();
    unidad.movimientoActivo='secundario';
    c.abrirCarta('tablero',0);
    c.verMovimientosCarta();
    assert.equal(ventana.style.display,'flex');
    assert.match(ventana.innerHTML, /cmv-card activa/);
    const activo=ventana.innerHTML.split('cmv-card activa')[1];
    const nombre=c.limpiarNombreMovimiento(c.getMovimientosPokemon('Charmander')[1].nombre);
    assert.ok(activo.includes(nombre));
    assert.equal(unidad.movimientoActivo,'secundario');
    assert.equal(objeto.style.display,'none');
    c.verHabilidadCarta('ulti');
    assert.equal(ventana.style.display,'none');
    assert.equal(detalle.style.display,'flex');
    assert.equal(boton.attrs['aria-expanded'],'false');
    c.cerrarDetalleHabilidadCarta();
    assert.ok(!caja.classList.contains('abierto-detalle'));
});


test('El botón pequeño abre cuatro recomendaciones reales y consulta sus efectos sin equipar',()=>{
    const {c,unidad,panel,detalle,ventana,boton,equipo,caja}=entorno();
    unidad.objetos=['Restos'];
    c.abrirCarta('tablero',0);
    assert.match(panel.innerHTML,/class="carta-equipo-btn"[^>]+onclick="verRecomendacionesCarta\(\)"/);
    c.verRecomendacionesCarta();
    assert.equal(ventana.style.display,'flex');
    assert.equal(detalle.style.display,'none');
    assert.equal(equipo.attrs['aria-expanded'],'true');
    assert.equal(boton.attrs['aria-expanded'],'false');
    assert.ok(caja.classList.contains('abierto-detalle'));
    assert.equal((ventana.innerHTML.match(/class="cor-item/g)||[]).length,4);
    for(const n of c.getObjetosRecomendados(unidad.pokemon)){
        assert.ok(ventana.innerHTML.includes(n));
        assert.ok(ventana.innerHTML.includes(c.OBJETOS[n].emoji));
    }
    assert.match(ventana.innerHTML,/cor-equipado/);
    c.seleccionarObjetoRecomendadoCarta(2);
    assert.ok(ventana.innerHTML.includes(c.OBJETOS['Casco Dentado'].descripcion));
    assert.deepEqual(unidad.objetos,['Restos']);
    c.verRecomendacionesCarta();
    assert.equal(ventana.style.display,'none');
    assert.equal(equipo.attrs['aria-expanded'],'false');
    assert.equal(panel.style.display,'flex');
});

test('Alternar recomendaciones, movimientos y definitiva no deja paneles activos',()=>{
    const {c,ventana,detalle,equipo,boton,caja}=entorno();
    c.verRecomendacionesCarta();
    c.verMovimientosCarta();
    assert.match(ventana.innerHTML,/cmv-card/);
    assert.doesNotMatch(ventana.innerHTML,/cor-item/);
    assert.equal(equipo.attrs['aria-expanded'],'false');
    assert.equal(boton.attrs['aria-expanded'],'true');
    c.verRecomendacionesCarta();
    assert.match(ventana.innerHTML,/cor-item/);
    assert.equal(boton.attrs['aria-expanded'],'false');
    c.verHabilidadCarta('ulti');
    assert.equal(ventana.style.display,'none');
    assert.equal(detalle.style.display,'flex');
    assert.equal(equipo.attrs['aria-expanded'],'false');
    c.cerrarDetalleHabilidadCarta();
    assert.ok(!caja.classList.contains('abierto-detalle'));
});

test('Alias de Gafas Elección y Pokémon sin recomendaciones',()=>{
    const {c,unidad,ventana}=entorno();
    unidad.pokemon.nombre='Bulbasaur';
    c.abrirCarta('tablero',0);
    c.verRecomendacionesCarta();
    assert.equal(c.getRecomendacionesFicha(unidad.pokemon).length,4);
    assert.ok(ventana.innerHTML.includes('gafas-eleccion.webp'));
    unidad.pokemon.nombre='Zacian';
    c.abrirCarta('tablero',0);
    c.verRecomendacionesCarta();
    assert.match(ventana.innerHTML,/No hay objetos recomendados/);
    assert.doesNotMatch(ventana.innerHTML,/cor-item/);
});
