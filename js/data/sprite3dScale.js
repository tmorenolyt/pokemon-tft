// ============================================================
// MODELOS 3D DE LA TIENDA · NORMALIZACIÓN VISUAL
// ------------------------------------------------------------
// Los modelos 3D (<spriteId>.webp, 512×512) tienen márgenes transparentes
// distintos. Para que todos se vean de un tamaño y una altura visual
// uniformes en las cartas de compra, se precalcula el recorte visible
// (alfa > 16) de cada modelo:
//   · s  → escala uniforme para que el recorte visible llene ~92 % de la
//          caja, con una compensación suave (máx. +12 %) para los modelos
//          con poca masa visual (alas abiertas, extremidades finas), de
//          modo que no parezcan más pequeños que el resto.
//   · dx → desplazamiento horizontal para centrar el recorte visible.
//   · dy → desplazamiento vertical para apoyar todos los modelos en
//          una misma línea de base (margen transparente inferior).
// Todos los valores son proporciones de la caja cuadrada del sprite.
// ============================================================

const SPRITE_3D_TRANSFORM = {
    "1": { s: 1.205, dx: -0.001, dy: 0.019 },
    "2": { s: 1.071, dx: 0, dy: 0.017 },
    "3": { s: 1.066, dx: 0.002, dy: 0.017 },
    "4": { s: 1.202, dx: 0.009, dy: 0.019 },
    "5": { s: 1.147, dx: 0.004, dy: 0.018 },
    "6": { s: 1.003, dx: 0, dy: 0.018 },
    "7": { s: 1.199, dx: -0.002, dy: 0.019 },
    "8": { s: 1.092, dx: 0.001, dy: 0.017 },
    "9": { s: 1.073, dx: -0.005, dy: 0.017 },
    "24": { s: 1.066, dx: -0.001, dy: 0.017 },
    "24a": { s: 1.359, dx: 0.106, dy: 0.241 },
    "25": { s: 1.189, dx: 0.001, dy: 0.135 },
    "36": { s: 1.076, dx: 0, dy: 0.017 },
    "66": { s: 1.139, dx: 0, dy: 0.018 },
    "67": { s: 1.091, dx: 0, dy: 0.017 },
    "68": { s: 1.144, dx: -0.001, dy: 0.018 },
    "93": { s: 1.03, dx: -0.002, dy: 0.076 },
    "94": { s: 1.139, dx: 0.001, dy: 0.078 },
    "122": { s: 1.142, dx: -0.002, dy: 0.018 },
    "130": { s: 1.032, dx: 0.001, dy: 0.018 },
    "131": { s: 1.149, dx: 0.001, dy: 0.018 },
    "133": { s: 1.202, dx: 0, dy: 0.019 },
    "134": { s: 1.137, dx: -0.003, dy: 0.018 },
    "135": { s: 1.122, dx: -0.003, dy: 0.018 },
    "136": { s: 1.105, dx: 0, dy: 0.017 },
    "143": { s: 1.068, dx: -0.001, dy: 0.017 },
    "145": { s: 1.034, dx: 0, dy: 0.133 },
    "149": { s: 1.024, dx: -0.002, dy: 0.016 },
    "150": { s: 1.147, dx: -0.003, dy: 0.018 },
    "183": { s: 1.189, dx: 0, dy: 0.019 },
    "184": { s: 1.147, dx: 0, dy: 0.018 },
    "196": { s: 1.144, dx: -0.001, dy: 0.018 },
    "197": { s: 1.142, dx: 0, dy: 0.018 },
    "220": { s: 1.066, dx: -0.002, dy: 0.017 },
    "221": { s: 1.068, dx: 0, dy: 0.017 },
    "248": { s: 1.144, dx: 0, dy: 0.018 },
    "250": { s: 1.028, dx: -0.002, dy: 0.018 },
    "280": { s: 1.199, dx: 0, dy: 0.019 },
    "281": { s: 1.147, dx: -0.001, dy: 0.018 },
    "282": { s: 1.134, dx: 0.001, dy: 0.018 },
    "359": { s: 1.147, dx: 0, dy: 0.018 },
    "448": { s: 1.144, dx: -0.001, dy: 0.018 },
    "470": { s: 1.147, dx: 0, dy: 0.018 },
    "471": { s: 1.152, dx: 0, dy: 0.018 },
    "473": { s: 0.957, dx: 0, dy: 0.015 },
    "557": { s: 1.377, dx: 0, dy: 0.022 },
    "558": { s: 1.063, dx: -0.001, dy: 0.017 },
    "570": { s: 1.189, dx: 0.001, dy: 0.019 },
    "571": { s: 1.152, dx: 0, dy: 0.018 },
    "613": { s: 1.208, dx: 0, dy: 0.019 },
    "614": { s: 1.147, dx: -0.001, dy: 0.018 },
    "653": { s: 1.253, dx: 0.01, dy: 0.02 },
    "654": { s: 1.149, dx: -0.01, dy: 0.018 },
    "655": { s: 1.171, dx: -0.001, dy: 0.018 },
    "700": { s: 1.144, dx: 0, dy: 0.018 },
    "708": { s: 1.199, dx: 0, dy: 0.138 },
    "709": { s: 1.149, dx: -0.001, dy: 0.018 },
    "720": { s: 1.193, dx: -0.001, dy: 0.135 },
    "722": { s: 1.202, dx: 0, dy: 0.019 },
    "723": { s: 1.108, dx: 0, dy: 0.017 },
    "724": { s: 1.146, dx: 0, dy: 0.018 },
    "807": { s: 1.131, dx: -0.007, dy: 0.137 },
    "813": { s: 1.202, dx: 0, dy: 0.141 },
    "814": { s: 1.147, dx: -0.001, dy: 0.018 },
    "815": { s: 1.142, dx: -0.001, dy: 0.018 },
    "816": { s: 1.202, dx: -0.007, dy: 0.019 },
    "817": { s: 1.202, dx: -0.001, dy: 0.019 },
    "818": { s: 1.03, dx: 0.002, dy: 0.016 },
    "829": { s: 1.205, dx: -0.001, dy: 0.019 },
    "830": { s: 1.189, dx: 0, dy: 0.135 },
    "845": { s: 1.144, dx: 0, dy: 0.018 },
    "891": { s: 1.208, dx: 0, dy: 0.019 },
    "892": { s: 1.018, dx: 0.002, dy: 0.016 },
    "937": { s: 1.034, dx: 0, dy: 0.016 },
    "958": { s: 0.954, dx: 0, dy: 0.088 },
    "959": { s: 0.965, dx: 0, dy: 0.066 },
    "1008": { s: 0.992, dx: 0.001, dy: 0 },
    "10103": { s: 1.208, dx: -0.004, dy: 0.019 },
    "10104": { s: 1.041, dx: -0.001, dy: 0.016 }
};

function getSprite3DTransform(spriteId, nombre) {
    let id = spriteId;
    if (nombre === 'Vulpix') id = 10103;
    else if (nombre === 'Ninetales') id = 10104;
    return SPRITE_3D_TRANSFORM[String(id)] || { s: 1, dx: 0, dy: 0 };
}

window.getSprite3DTransform = getSprite3DTransform;
