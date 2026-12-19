// ============================================================
// DESCRIPCIONES DE LOS POKÉMON (para la Colección y la Pokédex)
// Archivo: js/data/descripcionesPokemon.js
// ============================================================

const DESCRIPCIONES_POKEMON = {
    // ---------- Coste 1 ----------
    "Charmander": "Una pequeña llama en la cola delata su estado de ánimo. Ataca sin miedo desde la primera línea y crece rápido si le dejas evolucionar.",
    "Pikachu": "Rápido y chispeante. Acumula electricidad en las mejillas y castiga desde la distancia con descargas certeras.",
    "Bulbasaur": "El bulbo de su lomo guarda energía. Aguanta en la retaguardia y castiga con esporas y latigazos de planta.",
    "Dwebble": "Se esconde bajo una roca que él mismo talla. Aguanta golpes como pocos y protege al equipo con su coraza.",
    "Machop": "Entrena levantando rocas desde que nace. Peleador incansable que aguanta la línea mientras sus aliados disparan.",
    "Zorua": "Maestro del disfraz. Se cuela entre las sombras y golpea cuando el rival menos lo espera.",
    "Cramorant": "Un pájaro algo despistado que escupe lo que pesca. Cuando acierta, el daño sorprende a cualquiera.",
    "Marill": "Pequeño pero con una cola llena de agua. Aguanta bien y ayuda a su equipo con su naturaleza juguetona.",
    "Phantump": "Un tronco con alma de niño perdido. Absorbe energía y sostiene a sus compañeros con raíces.",
    "Ralts": "Sensible a las emociones. Lanza ondas psíquicas desde la retaguardia y se vuelve letal al evolucionar.",
    "Swinub": "Su hocico detecta hasta lo que está bajo la nieve. Aguanta frío y golpes sin quejarse.",
    "Eevee": "Un compañero lleno de posibilidades. Versátil y equilibrado, su verdadero poder está en lo que llegue a ser.",

    // ---------- Coste 2 ----------
    "Squirtle": "Concha dura y chorros precisos. Protege a los suyos con escudos de agua y no se rinde fácilmente.",
    "Arbok": "Serpiente que hipnotiza con su mirada. Aguanta en primera línea y envenena a quien se acerque.",
    "Ceruledge": "Espadas de fuego espectral. Corta y quema a la vez, mezclando ataque físico y llamas.",
    "Cubchoo": "Un osezno resfriado que congela el aire al estornudar. Apoya al equipo con hielo y aguanta lo suyo.",
    "Fennekin": "Zorro de orejas ardientes. Se mueve con elegancia y abrasa con llamas que controla a la perfección.",
    "Leafeon": "Su cuerpo es pura hoja. Golpea con filos vegetales y se regenera con la luz del sol.",
    "Flareon": "Su pelaje arde como una llama viva. Se lanza al combate con embestidas ígneas que queman todo lo que toca.",
    "Vaporeon": "Hecho de agua pura. Soporta los golpes en primera línea, cura a sus aliados con olas de agua y arrastra a los rivales con chapuzones aguamarina.",
    "Lucario": "Detecta el aura de cada rival. Peleador noble que combina acero y puños rápidos.",
    "Mr. Mime": "Levanta muros invisibles. Tan buen actor como defensor, mantiene la línea con barreras de psique.",
    "Rowlet": "Búho redondo y sigiloso. Dispara hojas desde arriba y despega cuando la pelea se complica.",
    "Scorbunny": "No para quieto. Corre, salta y enciende las patas para golpear antes de que reacciones.",
    "Tinkatuff": "Forja su propio martillo. Pequeña y cabezota, golpea con más fuerza de la que aparenta.",
    "Vulpix": "Zorro de nieve con seis colas. Congela el ambiente y acosa desde la distancia.",
    "Zeraora": "Electricidad pura en forma de felino. Aparece y desaparece a velocidad de rayo.",
    "Umbreon": "Luna y sombra. Resistente y paciente, convierte cada golpe recibido en energía para su equipo.",

    // ---------- Coste 3 ----------
    "Gossifleur": "Una flor que flota con el viento. Esparce polen que cura y protege a sus compañeros.",
    "Absol": "Avisa de desastres con su cuerno. Ataca con la velocidad de un rayo negro.",
    "Espeon": "Psíquico y elegante. Lee la mente del rival y golpea donde más duele.",
    "Glaceon": "Congela el aire con su aliento. Ágil francotirador que ralentiza a quien roza.",
    "Jolteon": "Electricidad pura en cada pico de su pelaje. Golpea desde lejos con rayos en forma de estrella y descargas de plasma antes de que puedan reaccionar.",
    "Haunter": "Ríe desde las sombras. Su lengua gaseosa envenena y su mirada paraliza.",
    "Kubfu": "Un oso pequeño con un entrenamiento enorme. Pelea con técnica, no con fuerza bruta.",
    "Clefable": "Venida de la luna. Sus alas y su magia curan heridas y despejan el campo.",
    "Lapras": "Gentil gigante de los mares. Aguanta golpes y arropa a los suyos con bruma helada.",
    "Zapdos": "Pájaro de tormenta. Lanza rayos desde el cielo y huye antes de que lo alcancen.",
    "Sobble": "Tímido hasta que alguien le molesta. Dispara agua a presión con puntería increíble.",

    // ---------- Coste 4 ----------
    "Tyranitar": "Montaña andante. Lo destruye todo a su paso y arrastra a la arena con su furia.",
    "Dragonite": "Dragón bondadoso, pero devastador. Vuela sobre el campo y golpea desde cualquier ángulo.",
    "Gyarados": "La ira hecha pez. Su mordisco arrastra y su presencia acobarda al rival.",
    "Hoopa": "Juega con portales. Aparece donde quiere y descoloca todo el tablero.",
    "Snorlax": "Duerme y aun así aguanta. Un muro de grasa y sueño que no hay quien mueva.",
    "Sylveon": "Lazos de hada. Un aura suave desarma al rival y protege a quien tiene cerca.",

    // ---------- Coste 5 ----------
    "Ho-Oh": "El ave del arcoíris. Renace de sus cenizas y levanta el ánimo de todo el equipo.",
    "Mewtwo": "Creado para ser perfecto. Su psique aplasta y su presencia cambia el combate.",
    "Miraidon": "Motor del futuro. Corre por el campo lanzando electricidad y dragón a partes iguales.",

    // ---------- Evoluciones ----------
    "Ivysaur": "El bulbo ya florece. Sus lianas golpean a distancia y aguantan en primera fila.",
    "Venusaur": "La flor libera un aroma calmante que debilita al rival antes de la embestida.",
    "Charmeleon": "Su cola arde con más fuerza si la pelea se alarga. Atacante directo y orgulloso.",
    "Charizard": "Rey del cielo. Sus alas desatan un fuego que arrasa líneas enteras.",
    "Wartortle": "Cola peluda y caparazón duro. Apoya con agua y protege a los suyos.",
    "Blastoise": "Cañones a la espalda. Dispara chorros que empujan y escudos que aguantan.",
    "Machoke": "Músculo con cinturón. Peleador equilibrado que empuja la línea hacia delante.",
    "Machamp": "Cuatro brazos, mil llaves. Machaca sin piedad y aguanta lo que le echen.",
    "Azumarill": "Tan tierno como peligroso. Golpea con agua y hada sin bajar la guardia.",
    "Piloswine": "Se cubre de hielo con la edad. Muro lanudo que congela al que se arrima.",
    "Mamoswine": "Colmillos de glaciar. Carga y arrasa con la fuerza de una avalancha.",
    "Kirlia": "Baila con gracia. Su psique corta como un cuchillo si la dejan concentrarse.",
    "Gardevoir": "Guardián elegante. Puede abrir un agujero en el espacio para salvar a su entrenador.",
    "Crustle": "Su roca es su casa y su escudo. Aguanta sin moverse mientras el equipo ataca.",
    "Zoroark": "Ilusionista de sombras. Engaña al rival y ataca cuando baja la guardia.",
    "Trevenant": "Bosque con mala leche. Sus raíces absorben vida y atrapan a los incautos.",
    "Beartic": "Oso polar furioso. Congela el suelo y golpea con fuerza bruta.",
    "Braixen": "Vara ardiente y mirada lista. Combina fuego y trucos para descolocar.",
    "Delphox": "Oráculo de fuego. Mira el futuro y deja una estela de llamas psíquicas.",
    "Dartrix": "Búho presumido y silencioso. Sus plumas afiladas vuelan sin hacer ruido.",
    "Decidueye": "Arquero fantasma. Dispara flechas de pluma que atraviesan la línea enemiga.",
    "Raboot": "Zapatillas de fuego. Da patadas rápidas y encadenadas sin tocar el suelo.",
    "Cinderace": "Balón encendido. Su patada puede arder y cambiar el rumbo del combate.",
    "Eldegoss": "Algodón que flota. Su polvo suaviza los golpes y levanta el ánimo.",
    "Gengar": "Sombras y veneno. Su risa hiela la sangre y su lengua deja marca.",
    "Drizzile": "Un camaleón con muy mal humor. Dispara agua a distancia y despista con su lengua.",
    "Inteleon": "Francotirador elegante. Calcula el disparo perfecto desde cualquier distancia.",
    "Urshifu": "Maestro del puño fluido. Un golpe seco y el rival se tambalea.",
    "Ninetales": "Nueve colas de fuego helado. Su mirada causa un frío que paraliza.",
    "Tinkaton": "Martillo gigante, cuerpo diminuto. Lanza a los rivales por los aires con una sonrisa."
};

if (typeof window !== 'undefined') window.DESCRIPCIONES_POKEMON = DESCRIPCIONES_POKEMON;
