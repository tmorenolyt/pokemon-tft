const {test} = require('node:test');
const assert = require('node:assert/strict');
const {mundo} = require('./helpers');

for (const nivel of [1,2,3]) {
    test('Cólera Titánica ' + nivel + '★: alcance real durante seis segundos y restauración', () => {
        let ahora = 0;
        const tareas = [];
        const c = mundo([
            'js/data/ultisPokemon.js',
            'js/ui/render.js',
            'js/systems/combate/navegacion.js',
            'js/systems/ultis-registro-3.js'
        ], {
            document: {getElementById:()=>null, createElement:()=>({style:{}}), head:{appendChild(){}}, body:{appendChild(){}}, addEventListener(){}},
            ULTIS_REGISTRO:{},
            getSpriteUrlOriginal(){},
            performance:{now:()=>ahora},
            setTimeout:(fn,delay)=>tareas.push({fn,at:ahora+delay}),
            vfxFamilias:{start:()=>true}
        });
        const a = {
            nivel, pokemon:{nombre:'Tyranitar',rangoAtaque:1},
            hp:100, bonusAttackSpeed:1, areaDamage:false,
            critGuaranteed:false, inmuneImpedimentos:false,
            _filaGlobal:2, _colGlobal:3, actualizarStats(){}
        };
        const cerca={_filaGlobal:2,_colGlobal:4};
        const dos={_filaGlobal:2,_colGlobal:5};
        const diagonal={_filaGlobal:3,_colGlobal:4};
        const lejos={_filaGlobal:2,_colGlobal:6};
        assert.equal(c.obtenerRangoAtaque(a),1);
        assert.equal(c.distanciaEnRango(a,dos,1),false);
        assert.equal(c.ULTIS_REGISTRO['colera-titanica'].ejecutar(a,cerca,{}),true);
        const r=nivel===3?2:1;
        const comprobar=()=>{
            assert.equal(c.obtenerRangoAtaque(a),r);
            assert.equal(c.esPokemonMelee(a),nivel!==3);
            assert.equal(c.distanciaEnRango(a,cerca,r),true);
            assert.equal(c.distanciaEnRango(a,diagonal,r),true);
            assert.equal(c.distanciaEnRango(a,dos,r),nivel===3);
            assert.equal(c.distanciaEnRango(a,lejos,r),false);
        };
        comprobar();
        assert.equal(a.areaDamage,true);
        assert.equal(a.critGuaranteed,true);
        assert.equal(a.bonusAttackSpeed,nivel===3?3.5:1.8);
        tareas.sort((a,b)=>a.at-b.at);
        const avanzar=ms=>{
            while(tareas.length&&tareas[0].at<=ms){
                const t=tareas.shift(); ahora=t.at; t.fn();
            }
            ahora=ms;
        };
        avanzar(5999);
        comprobar();
        avanzar(6000);
        assert.equal(c.obtenerRangoAtaque(a),1);
        assert.equal(c.esPokemonMelee(a),true);
        assert.equal(c.distanciaEnRango(a,dos,c.obtenerRangoAtaque(a)),false);
        assert.equal(a.areaDamage,false);
        assert.equal(a.critGuaranteed,false);
        assert.equal(a.bonusAttackSpeed,1);
        assert.equal(a._tyranitarBerserkActivo,false);
        assert.equal(c.ULTIS_POKEMON.Tyranitar.alcance,'1–2');
        assert.match(c.ULTIS_POKEMON.Tyranitar.descripcion,/2 casillas a 3★/);
    });
}
