import { rect, type PersonaSpec } from '../art';
import type { Reacciones, VentanillaGuion } from '../guion';
import type { Cinco, Escenario } from './tipos';

// Veterinaria La Pulga, la historia para chicos: adoptar a Fideo, un perro del refugio.
// Rufina (la sabia): veterinaria cansada, con 14 gatos; se alegra cuando Michi come.
// Lalo (el pasante): voluntario de 15 años que anota con dibujitos.
// Reglas de lenguaje: frases de 12 palabras como máximo, sin ironía difícil, y nadie pierde feo.

// --- historia y finales ------------------------------------------------------

const HISTORIA: string[] = [
  'Sábado, 10:45.\nEn el refugio hay un perrito que te mira. Se llama Fideo. Querés llevarlo a vivir con vos.',
  'Para adoptarlo hay que completar su libreta sanitaria.\nLa veterinaria La Pulga cierra a las 13:00.',
  'La doctora Rufina sabe todo, pero está cansada. Tiene 14 gatos. Lalo la ayuda y anota con dibujitos.\nVos tenés un celular. ¡A ayudar!',
];

const FINALES: Escenario['finales'] = {
  bueno: {
    titulo: 'Fideo en casa',
    texto: 'La doctora Rufina firma la libreta.\n"Cuidalo mucho. Se nota que lo querés".\nFideo mueve la cola. ¡Ya es parte de tu familia!',
    color: '#b9e0a5',
  },
  justo: {
    titulo: '¡Lo lograste!',
    texto: '¡La libreta está completa!\nFideo sale con vos, saltando de alegría.\nRufina te saluda desde la puerta.',
    color: '#e0a030',
  },
  persiana: {
    titulo: 'Hora de la siesta',
    texto: 'La doctora se durmió abrazada a un gato.\nFideo te espera en el refugio, contento.\n¡El lunes lo intentan de nuevo!',
    color: '#e0a030',
  },
  cierre: {
    titulo: 'Hasta el lunes',
    texto: 'La veterinaria ya cerró por hoy.\nFideo te da un lengüetazo.\nEl lunes vuelven y terminan la libreta.',
    color: '#e0a030',
  },
};

// --- hojas: la parte pública --------------------------------------------------

const CASOS: Escenario['casos'] = [
  {
    titulo: 'La vacuna',
    pedido: 'Que Lalo anote la vacuna que lleva Fideo.',
    apertura: '¡Hola, doctora! Venimos por Fideo. Hay que pinchar algo. ¿O pintar?',
    animoInicial: 80,
    claridadInicial: 35,
    pistas: ['Preguntá qué VACUNA lleva Fideo.', 'El nombre de la vacuna, completo.', 'VACUNA. Su nombre y su letra.'],
    dif: { decay: 0.3, errorProb: 1, papelitos: 3, cebadas: 3 },
    consejo: 'Lalo está perdido: mandale un papelito. Después mirá bien la libreta.',
  },
  {
    titulo: 'El peso',
    pedido: 'Que Lalo anote cuánto pesa Fideo.',
    apertura: 'Doctora, Fideo se subió a la balanza. ¡Y no se queda quieto!',
    animoInicial: 75,
    claridadInicial: 35,
    pistas: ['Preguntá el PESO de Fideo.', 'El peso en kilos. Mirá la coma.'],
    dif: { decay: 0.35, errorProb: 0.6, papelitos: 2, cebadas: 3 },
    consejo: 'Cuidá las croquetas: hay 3 porciones en cada hoja.',
  },
  {
    titulo: 'La comida',
    pedido: 'Que Lalo anote qué alimento come Fideo.',
    apertura: 'Doctora, a Fideo le suena la panza. ¿Le doy mi sándwich?',
    animoInicial: 70,
    claridadInicial: 30,
    pistas: ['Preguntá qué ALIMENTO come Fideo.', 'El alimento y también el talle.', 'ALIMENTO. Para quién es y qué talle.'],
    dif: { decay: 0.4, errorProb: 0.6, papelitos: 3, cebadas: 3 },
    consejo: 'Cada papelito cansa un poquito a Rufina. Usalos bien.',
  },
  {
    titulo: 'El control',
    pedido: 'Que Lalo anote el día y la hora del control.',
    apertura: 'Doctora, Fideo tiene que volver. Dibujé un calendario con huesitos.',
    animoInicial: 70,
    claridadInicial: 30,
    pistas: ['Preguntá cuándo es el CONTROL.', 'El día y la hora del control.', 'CONTROL. Qué día y a qué hora.'],
    dif: { decay: 0.45, errorProb: 0.65, papelitos: 3, cebadas: 3 },
    consejo: 'Mirá el reloj de la pared. Cierran a las 13:00.',
  },
  {
    titulo: 'El chip',
    pedido: 'Que Lalo anote el número de chip de Fideo.',
    apertura: '¡Última hoja, doctora! Fideo tiene un secreto bajo el pelo.',
    animoInicial: 70,
    claridadInicial: 30,
    pistas: ['Preguntá el número de CHIP.', 'Los cuatro números del chip.', 'CHIP. Cuatro números, en orden.'],
    dif: { decay: 0.5, errorProb: 0.7, papelitos: 3, cebadas: 3 },
    consejo: '¡Falta poquito! Cuidá mucho a la doctora Rufina.',
  },
];

// --- diálogos escritos --------------------------------------------------------

const VENTANILLAS: Cinco<VentanillaGuion> = [
  // 1 · Vacuna
  {
    dato: 'vacuna Quíntuple B',
    aceptar: ['Quíntuple B'],
    errores: ['vacuna Quíntuple D', 'vacuna Cuádruple B', 'vacuna Triple B', 'vacuna Quíntuple P', 'vacuna Séxtuple B', 'vacuna Quíntuple V'],
    animoMinimo: 25,
    clave: 'vacuna',
    tomasVago: [
      'Doctora, ¿hay que pinchar a Fideo o a mí?',
      '¿Fideo necesita algo contra las pulgas? ¿O contra los gatos?',
      'Dibujé una jeringa gigante. ¿Está bien así?',
      'Doctora, ¿cómo era eso que se pone con aguja?',
      '¿Es un remedio con gusto a frutilla?',
      'Fideo se escondió bajo la mesa. ¿Qué le toca?',
      'Doctora, ¿le damos una curita de colores?',
    ],
    tomasPreciso: [
      'Doctora, ¿qué vacuna le falta a Fideo?',
      '¿Cómo se llama la vacuna de Fideo?',
      'Doctora, dígame el nombre de la vacuna.',
      '¿Qué vacuna anoto en la libreta?',
      'Doctora, ¿cuál es la vacuna? Con la letra.',
      '¿Me repite qué vacuna lleva Fideo, doctora?',
    ],
    tomasPapelito: [
      '¡Un papelito! "{papelito}" Doctora, ¿qué vacuna es?',
      'Acá dice: "{papelito}" ¿Cuál es la vacuna, doctora?',
      '"{papelito}" ¡Entendí! ¿Qué vacuna lleva Fideo?',
      'Me mandaron esto: "{papelito}" Doctora, ¿la vacuna?',
      'Leo despacito: "{papelito}" ¿Cómo se llama la vacuna?',
      'Mensaje secreto: "{papelito}" Doctora, ¿qué vacuna anoto?',
    ],
    tomasAnota: [
      '¡Listo! Dibujé una jeringa al lado.',
      'Anotado. Le puse una carita feliz.',
      'Ya está en la libreta. ¿La revisás?',
      'Escrito con marcador verde. ¡Mirá!',
      'Anoté. Fideo puso la pata de sello.',
      'Listo. Hice un perrito valiente al costado.',
    ],
    gerardoNo: {
      alta: [
        'Preguntame bien, corazón. ¿Qué necesita Fideo?',
        'Hay muchos remedios. ¿Cuál querés saber?',
        'Frutilla no tiene. Pensá otra pregunta.',
        'Primero decime el nombre de lo que buscás.',
        'Las curitas son para vos, Lalo.',
        'Casi, casi. Preguntá con más detalle.',
      ],
      media: [
        'No te entendí. Estoy un poco cansada.',
        'Despacio, Lalo. ¿Qué querés saber?',
        'Mi gato Pompón también se confundió. Probá otra.',
        'Hacé una pregunta clarita, por favor.',
        'Uf. Decime qué va en la libreta.',
        'Necesito una pregunta más precisa.',
      ],
      baja: ['Tengo sueño.', 'Ay, no entiendo.', 'Mis ojos se cierran.', 'Un ratito, por favor.', 'Estoy muy cansada.', 'Miau… digo, ¿qué?'],
    },
    gerardoSi: [
      'Fideo lleva la vacuna Quíntuple B.',
      'Anotá: vacuna Quíntuple B. Con B de beso.',
      'Es la vacuna Quíntuple B. ¡Ni duele!',
      'Vacuna Quíntuple B. Lo protege de cinco cosas.',
      'Le toca la vacuna Quíntuple B, corazón.',
      'Vacuna Quíntuple B. Con B de ballena.',
    ],
  },

  // 2 · Peso
  {
    dato: 'peso 8,4 kg',
    aceptar: ['8,4'],
    signos: ',',
    errores: ['peso 4,8 kg', 'peso 84 kg', 'peso 8,9 kg', 'peso 3,4 kg', 'peso 8,1 kg', 'peso 6,4 kg'],
    animoMinimo: 30,
    clave: 'peso',
    tomasVago: [
      '¿Fideo está grande o chiquito, doctora?',
      'Lo levanté a upa. ¡Qué fuerza hice!',
      '¿Anoto que es del tamaño de una sandía?',
      'Doctora, la balanza hace numeritos raros.',
      '¿Cuántas salchichas mide Fideo de largo?',
      'Dibujé a Fideo muy gordito. ¿Está bien?',
      '¿Entra en mi mochila, doctora?',
    ],
    tomasPreciso: [
      'Doctora, ¿cuál es el peso de Fideo?',
      '¿Qué peso marca la balanza, doctora?',
      'Doctora, dígame el peso en kilos.',
      '¿Qué peso anoto en la libreta?',
      '¿Me dice el peso exacto, con coma?',
      'Doctora, ¿cuánto es el peso de Fideo?',
    ],
    tomasPapelito: [
      '¡Papelito! "{papelito}" Doctora, ¿cuál es el peso?',
      'Dice: "{papelito}" ¿Qué peso tiene Fideo?',
      '"{papelito}" ¡Claro! Doctora, ¿y el peso?',
      'Me pasaron esto: "{papelito}" ¿El peso, doctora?',
      'Leo: "{papelito}" Doctora, ¿qué peso marca?',
      'Una notita: "{papelito}" ¿Cuál es el peso exacto?',
    ],
    tomasAnota: [
      '¡Anotado! Dibujé una balanza.',
      'Listo. Le hice una pesa de gimnasio.',
      'Ya lo escribí. ¿Miramos la coma?',
      'Anoté los numeritos. ¡Revisalos!',
      'Está en la libreta, con muchos colores.',
      'Listo. Dibujé a Fideo haciendo equilibrio.',
    ],
    gerardoNo: {
      alta: [
        'Grande, chico… Preguntame por un número.',
        'Sandía no es una medida, Lalo.',
        'Mirá la balanza y preguntame bien.',
        'En salchichas no se mide, corazón.',
        'A upa está lindo. ¿Qué dato querés?',
        'Falta poco. Preguntá cuántos kilos marca.',
      ],
      media: [
        'No te sigo. Preguntá más clarito.',
        'Estoy cansadita. Una pregunta simple, por favor.',
        'Pensá bien qué querés saber.',
        'La mochila no importa. Otra pregunta.',
        'Ay, Lalo. Decime qué buscás.',
        'Así no me sale responder.',
      ],
      baja: ['Qué sueño.', 'Mmm, no sé.', 'Necesito descansar.', 'Se me cierran los ojos.', 'Otro ratito.', 'Zzz… ¿Qué dijiste?'],
    },
    gerardoSi: [
      'La balanza dice: peso 8,4 kg.',
      'Anotá: peso 8,4 kg. ¡Está perfecto!',
      'Mirá la balanza: peso 8,4 kg.',
      'Peso 8,4 kg. Ocho coma cuatro.',
      'Sano y fuerte: peso 8,4 kg.',
      'Peso 8,4 kg. No te olvides la coma.',
    ],
  },

  // 3 · Alimento
  {
    dato: 'alimento cachorro talla M',
    aceptar: ['cachorro talla M'],
    errores: [
      'alimento cachorro talla L',
      'alimento cachorro talla S',
      'alimento adulto talla M',
      'alimento gato talla M',
      'alimento cachorro talla N',
      'alimento abuelo talla M',
    ],
    animoMinimo: 35,
    clave: 'alimento',
    tomasVago: [
      '¿Fideo puede comer pizza los domingos?',
      'Doctora, ¿come fideos? Digo, por el nombre.',
      '¿Le gusta la ensalada a un perro?',
      'Dibujé un plato enorme. ¿Qué le pongo?',
      'Doctora, ¿comparto mis galletitas con él?',
      '¿Los perros toman licuado de banana?',
      'Fideo mira mi sándwich. ¿Qué hago?',
    ],
    tomasPreciso: [
      'Doctora, ¿qué alimento come Fideo?',
      '¿Cuál es el alimento ideal para Fideo?',
      'Doctora, ¿qué alimento anoto? Con el talle.',
      '¿Qué bolsa de alimento compramos, doctora?',
      'Doctora, dígame el alimento de Fideo.',
      '¿Me dice qué alimento le toca ahora?',
    ],
    tomasPapelito: [
      '¡Llegó un papelito! "{papelito}" ¿Qué alimento es?',
      'Acá dice: "{papelito}" Doctora, ¿cuál es el alimento?',
      '"{papelito}" ¡Ya sé! ¿Qué alimento come?',
      'Me escribieron: "{papelito}" Doctora, ¿el alimento?',
      'Leo fuerte: "{papelito}" ¿Qué alimento anoto?',
      'Una pista: "{papelito}" Doctora, ¿qué alimento le doy?',
    ],
    tomasAnota: [
      '¡Listo! Dibujé un plato lleno.',
      'Anotado. Hice una bolsa con un hueso.',
      'Ya está escrito. ¿Lo leemos juntos?',
      'Anoté. Me dio un poco de hambre.',
      'Listo, con letra bien grande.',
      'En la libreta quedó. ¡Mirala bien!',
    ],
    gerardoNo: {
      alta: [
        'Pizza no, Lalo. Preguntame por su comida.',
        'El sándwich es tuyo. Pensá mejor la pregunta.',
        'Los fideos no son para Fideo.',
        'Galletitas no. ¿Querés saber qué bolsa comprar?',
        'Esa es graciosa. Ahora preguntá en serio.',
        'Casi. Preguntame bien por la comida de perro.',
      ],
      media: [
        'Me confundí. Preguntá más despacio.',
        'Estoy cansada. Hacela bien cortita.',
        'Eso no va en la libreta, corazón.',
        'No entiendo qué querés anotar.',
        'Probá otra vez, con otra palabra.',
        'Mi gata Luna bosteza. Yo también.',
      ],
      baja: ['Ay, qué cansancio.', 'No puedo pensar.', 'Quiero mi almohada.', 'Un minutito.', 'Me duermo parada.', 'Después, después.'],
    },
    gerardoSi: [
      'Fideo come alimento cachorro talla M.',
      'Anotá: alimento cachorro talla M.',
      'Le toca alimento cachorro talla M. ¡Rico!',
      'Alimento cachorro talla M. Eme de mamá.',
      'Para él, alimento cachorro talla M.',
      'Alimento cachorro talla M, dos veces por día.',
    ],
  },

  // 4 · Control
  {
    dato: 'control jueves 17:30',
    aceptar: ['jueves 17:30'],
    errores: ['control jueves 17:00', 'control martes 17:30', 'control viernes 17:30', 'control jueves 7:30', 'control jueves 17:50', 'control jueves 13:30'],
    animoMinimo: 40,
    clave: 'control',
    tomasVago: [
      'Doctora, ¿volvemos algún día o nunca?',
      '¿Venimos cuando Fideo ladre tres veces?',
      'Dibujé un reloj. Le faltan las agujas.',
      'Doctora, ¿puede ser el día de mi cumple?',
      '¿Atiende de noche, con linterna?',
      '¿Anoto "prontito" en el calendario?',
      'Doctora, ¿hay que volver con pijama?',
    ],
    tomasPreciso: [
      'Doctora, ¿cuándo es el control de Fideo?',
      '¿Qué día y hora es el control?',
      'Doctora, dígame cuándo toca el control.',
      '¿A qué hora anoto el control?',
      'Doctora, ¿qué día volvemos para el control?',
      '¿Me dice la fecha del control, doctora?',
    ],
    tomasPapelito: [
      '¡Papelito nuevo! "{papelito}" ¿Cuándo es el control?',
      'Dice: "{papelito}" Doctora, ¿qué día es el control?',
      '"{papelito}" ¡Buenísimo! ¿Cuándo toca el control?',
      'Me dieron esto: "{papelito}" ¿El control, doctora?',
      'Leo: "{papelito}" Doctora, ¿a qué hora es el control?',
      'Una ayudita: "{papelito}" ¿Qué día es el control?',
    ],
    tomasAnota: [
      '¡Listo! Dibujé un reloj sonriente.',
      'Anotado en el calendario, con una estrella.',
      'Ya está. ¿Miramos el día y la hora?',
      'Escrito. Le puse un hueso de recordatorio.',
      'Anoté. Prometo no olvidarme.',
      'Listo. Quedó rodeado con un círculo rojo.',
    ],
    gerardoNo: {
      alta: [
        'Algún día es poco. Preguntá mejor.',
        'Ladrando no se agenda, Lalo.',
        'Pijama no hace falta. ¿Qué querés saber?',
        'De noche duermo con mis gatos.',
        '"Prontito" no sirve. Pedime día y hora.',
        'Falta un detalle. ¿Para qué querés volver?',
      ],
      media: [
        'Ay, no entendí. Preguntá otra vez.',
        'Más clarito, que estoy cansada.',
        'Decime qué querés anotar, por favor.',
        'Los cumples me encantan. Pero preguntá bien.',
        'Mmm. Esa pregunta no me ayuda.',
        'Pensá qué falta en el calendario.',
      ],
      baja: ['Qué bostezo.', 'Ya casi duermo.', 'No me sale.', 'Pará un poquito.', 'Mis gatos me llaman.', 'Estoy rendida.'],
    },
    gerardoSi: [
      'Anotá: control jueves 17:30.',
      'El próximo: control jueves 17:30. ¡No faltes!',
      'Control jueves 17:30. A la tardecita.',
      'Te espero: control jueves 17:30.',
      'Control jueves 17:30. Traé la libreta.',
      'Control jueves 17:30. Cinco y media de tarde.',
    ],
  },

  // 5 · Chip (giro: cómo Rufina encontró a Fideo)
  {
    dato: 'chip 9183',
    aceptar: ['9183'],
    errores: ['chip 9138', 'chip 9813', 'chip 9188', 'chip 6183', 'chip 918', 'chip 1983'],
    animoMinimo: 45,
    clave: 'chip',
    tomasVago: [
      'Doctora, ¿Fideo tiene un número secreto?',
      '¿Es un robot, doctora? ¡Qué emoción!',
      '¿Le anoto mi número de la camiseta?',
      'Algo hace "bip" en su cuello. ¿Qué es?',
      'Doctora, ¿tiene documento como las personas?',
      '¿Cómo lo encontramos si juega a las escondidas?',
      'Dibujé a Fideo con antena. ¿Va así?',
    ],
    tomasPreciso: [
      'Doctora, ¿cuál es el número de chip?',
      '¿Qué número tiene el chip de Fideo?',
      'Doctora, dígame los números del chip.',
      '¿Qué chip anoto en la última hoja?',
      'Doctora, ¿me lee el chip de Fideo?',
      '¿Cuál es el chip, doctora? Número por número.',
    ],
    tomasPapelito: [
      '¡Último papelito! "{papelito}" ¿Cuál es el chip?',
      'Acá dice: "{papelito}" Doctora, ¿qué chip tiene?',
      '"{papelito}" ¡Sí! ¿El número de chip, doctora?',
      'Me llegó esto: "{papelito}" ¿Qué chip anoto?',
      'Leo: "{papelito}" Doctora, ¿cuál es su chip?',
      'Mensajito: "{papelito}" ¿Me dice el chip, doctora?',
    ],
    tomasAnota: [
      '¡Listo! Dibujé un corazón al lado.',
      'Anotado. ¡Era la última hoja!',
      'Ya está. Revisalo, número por número.',
      'Escrito con mi mejor letra.',
      'Anoté. Fideo me lamió el lápiz.',
      'Listo. Le hice una medalla de campeón.',
    ],
    gerardoNo: {
      alta: [
        'Robot no es. Preguntá por su número.',
        'Secreto no es. Pero preguntame bien.',
        'La camiseta no, Lalo. Pensá otra vez.',
        'Ese "bip" tiene nombre. Usalo.',
        'Algo así como un documento. ¿Cómo se llama?',
        'Antenas no tiene. Preguntá qué lleva adentro.',
      ],
      media: [
        'No entendí bien. Probá de nuevo.',
        'Una pregunta clarita y terminamos.',
        'Estoy cansada, pero te escucho.',
        'Mmm. Eso no me ayuda mucho.',
        'Decime la palabra justa, corazón.',
        'Falta poco. Preguntá con calma.',
      ],
      baja: ['Casi me duermo.', 'Ay, mi espalda.', 'No puedo más.', 'Un descansito.', 'Mañana pienso mejor.', 'Se me fue la idea.'],
    },
    gerardoSi: [
      'Acá está su número: chip 9183.',
      'Anotá: chip 9183. ¡Muy importante!',
      'Fideo tiene el chip 9183.',
      'Chip 9183. Nueve, uno, ocho, tres.',
      'El lector marca chip 9183.',
      'Chip 9183. Así nunca se pierde.',
    ],
    // Sin `requiereRelacion`: a los chicos el cuento les llega siempre.
    giro: {
      lineas: [
        '¿El chip de Fideo? Ay… Yo me acuerdo de ese día.',
        'Lo encontré bajo la lluvia, chiquitito. Durmió abrazado con mis 14 gatos.',
        'Chip 9183. Cuidalo mucho. Ahora tiene familia: vos.',
      ],
      tomas: [
        // después de "me acuerdo de ese día"
        [
          '¿Qué pasó ese día, doctora? ¡Cuente!',
          'Fideo para las orejas. Quiere escuchar.',
          '¡Un cuento! Me siento en el piso.',
          '¿Usted lo conocía de antes, doctora?',
          'Dejo el lápiz. Quiero saber todo.',
          'Nosotros escuchamos, doctora. Siga.',
        ],
        // después de la lluvia y los gatos
        [
          'Qué lindo, doctora. Me emocioné un poquito.',
          '¡Pobrecito! Menos mal que usted pasó.',
          'Dibujé a Fideo dormido entre gatos.',
          'Usted es una heroína, doctora.',
          'Fideo le está lamiendo la mano. ¡Mire!',
          'Ahora entiendo por qué la quiere tanto.',
        ],
      ],
    },
  },
];

const REACCIONES: Reacciones = {
  mate: [
    '¡Michi come feliz! Gracias, corazón.',
    'Mirá qué contento está mi gato. ¡Preguntá!',
    'Ay, qué bien. Ya me siento mejor.',
    'Michi ronronea. Y yo me despierto.',
    '¡Qué buena ayuda! Te escucho.',
    'Gracias por cuidar a Michi. ¿Qué necesitás?',
    'Panza llena, gato feliz. ¡Y doctora feliz!',
  ],
  derrame: [
    '¡Uy! Croquetas por todo el piso.',
    'Cuidado, que Michi se come todo junto.',
    '¡Qué lío! Juntemos las croquetas.',
    'Ay, ahora vienen mis 14 gatos.',
    'Pisé una croqueta. ¡Crac!',
    'No pasa nada. Más despacito la próxima.',
  ],
  rechazoOk: [
    '¡Muy bien visto! Eso estaba mal.',
    'Qué buena vista tenés. ¡Gracias!',
    'Lalo, probemos otra vez. Vos podés.',
    '¡Bien ahí! Revisar es muy importante.',
    'Tenés razón. Yo dije otra cosa.',
    'Genial. La libreta tiene que estar perfecta.',
  ],
  selloMal: [
    'Uy, ese dato estaba mal. Lo arreglamos.',
    'Ojo, eso no fue lo que dije.',
    'Antes de sellar, leé con calma.',
    'Casi, casi. Vamos a corregirlo.',
    'No pasa nada. Miralo mejor ahora.',
    'Ese número bailó. Revisemos juntos.',
  ],
  rechazoMal: [
    'Ese dato estaba bien escrito.',
    'Mirá con calma: estaba correcto.',
    'Lalo lo anotó bien esta vez.',
    'Estaba perfecto. Lo escribimos de nuevo.',
    'No hacía falta borrarlo, corazón.',
    'Estaba bien. Confiá en tus ojos.',
  ],
  repite: ['Te lo repito: {dato}.', 'Escuchá otra vez: {dato}.', 'Despacito: {dato}.', 'De nuevo: {dato}.', 'Anotalo bien: {dato}.', 'Va otra vez: {dato}.'],
  faltaAnimo: [
    'Sé la respuesta. Primero, comida para Michi.',
    'Michi maúlla mucho. ¿Le das croquetas?',
    'Buena pregunta. Estoy muy cansada todavía.',
    'Mi gato tiene hambre. Ayudame, por favor.',
    'Con Michi contento, te contesto.',
    'Dale croquetas a Michi y seguimos.',
  ],
  faltaRelacion: [
    'Seamos amigos primero. Dale comida a Michi.',
    'Mostrame que sabés cuidar animales.',
    'Quiero conocerte un poquito más.',
    'Ayudame con Michi y te cuento.',
    'Con paciencia te lo digo, corazón.',
    'Un poquito más de mimos y listo.',
  ],
};

// --- personajes y croquetas ---------------------------------------------------

const LALO: PersonaSpec = {
  skin: '#c98f65', skinShade: '#ad744c', hair: '#3b2618', shirt: '#4f9a4a', shirtDark: '#3d7a39',
  lanyard: true,
};
const RUFINA: PersonaSpec = {
  skin: '#e6b992', skinShade: '#cc9d76', hair: '#b9b3cc', shirt: '#e9eef2', shirtDark: '#bcc7d1',
  glasses: true, cardigan: true, melena: true,
};

function drawCroquetas(c: CanvasRenderingContext2D) {
  // montañita de croquetas
  rect(c, '#8a5226', 4, 13, 10, 4);
  rect(c, '#c07a3a', 6, 11, 3, 3);
  rect(c, '#a8672f', 10, 12, 3, 3);
  rect(c, '#d9985a', 7, 11, 1, 1);
  rect(c, '#c07a3a', 3, 14, 3, 3);
  rect(c, '#c07a3a', 8, 14, 3, 2);
  rect(c, '#d9985a', 11, 13, 1, 1);
  rect(c, '#c07a3a', 12, 15, 3, 2);
  // plato rojo con una huellita
  rect(c, '#e8644a', 1, 16, 16, 2);
  rect(c, '#c2452d', 2, 18, 14, 5);
  rect(c, '#9a3422', 3, 23, 12, 1);
  rect(c, '#f4e9c8', 8, 20, 3, 2);
  rect(c, '#f4e9c8', 7, 19, 1, 1);
  rect(c, '#f4e9c8', 9, 18, 1, 1);
  rect(c, '#f4e9c8', 11, 19, 1, 1);
}

// --- el escenario -------------------------------------------------------------

export const VETERINARIA: Escenario = {
  id: 'veterinaria',
  titulo: 'Veterinaria La Pulga',
  descripcion: 'Para chicos: completá la libreta y adoptá a Fideo.',
  historia: HISTORIA,
  finales: FINALES,
  sabio: {
    nombre: 'Rufina',
    color: '#f6a8cc',
    sprite: RUFINA,
    // voz de mujer mayor y tranquila, distinta de la del narrador
    voz: { prefer: [/Valentina.*Urugu/i, /Grandma/i, /Dalia|Elvira|Salom/i, /M[oó]nica/i, /Sabina|Helena|Paulina/i, /Elena.*Argentin/i], pitch: 0.95, rate: 0.88 },
  },
  pasante: { nombre: 'Lalo', color: '#9fe37a', sprite: LALO },
  recurso: {
    nombre: 'croquetas',
    etiqueta: 'CROQUETAS',
    boton: 'DAR CROQUETAS',
    celu: 'DALE CROQUETAS',
    consejo: 'Rufina está muy cansada. Dale CROQUETAS a Michi: inclinalo suave.',
    toasts: {
      servido: 'Michi come feliz: +paciencia',
      derramado: '¡Croquetas por el piso! −paciencia, −1 porción',
      sinStock: 'No quedan croquetas en esta hoja',
    },
    capacitacion: {
      titulo: 'DAR CROQUETAS',
      texto: 'Michi es el gato de la doctora. Inclinalo despacito, entre 15° y 35°. Esperá 1 segundo. Si te pasás, ¡se caen!',
    },
    dibujar: drawCroquetas,
    color: 0xc07a3a,
  },
  textos: {
    lugar: 'Veterinaria La Pulga',
    cartel: 'LA PULGA',
    tramo: 'Hoja',
    tramos: 'Hojas',
    superado: '¡Hoja completa!',
    jugar: 'Completá 5 hojas antes de que cierre la veterinaria.',
    planilla: 'LIBRETA',
    sellado: 'SELLADO',
    rechazado: 'A CORREGIR',
    empezar: 'entrar a la veterinaria',
    empezarCelu: '¡A VER A RUFINA!',
    capacitacion: {
      papelito: 'Empujá el celular hacia adelante, como tirando un papelito. Así ayudás a Lalo. Rufina se cansa un poquito.',
      sellar: 'Golpeá hacia abajo, como poniendo un sello. Así aprobás lo que anotó Lalo.',
      rechazar: 'Sacudí el celular de lado a lado, diciendo "no". Así Lalo lo anota de nuevo.',
      resumen:
        '¡Ya sabés jugar!\n\nLalo a veces se equivoca.\nAntes de sellar, compará con lo que dijo Rufina.\n\nSi Rufina se cansa, dale croquetas a Michi.\nSi Lalo se pierde, tirale un papelito.',
    },
  },
  simple: {
    consejos: [
      'Lalo está perdido: mandale un papelito. Después mirá bien la libreta.',
      'Cuidá las croquetas: hay 3 porciones en cada hoja.',
      'Cada papelito cansa un poquito a Rufina. Usalos bien.',
      'Mirá el reloj de la pared. Cierran a las 13:00.',
      '¡Falta poquito! Cuidá mucho a la doctora Rufina.',
    ],
    recursoConsejo: 'Rufina está muy cansada. Dale CROQUETAS a Michi: inclinalo suave.',
    recursoCapacitacion: 'Michi es el gato de la doctora. Inclinalo despacito, entre 15° y 35°. Esperá 1 segundo. Si te pasás, ¡se caen!',
    capacitacion: {
      papelito: 'Empujá el celular hacia adelante, como tirando un papelito. Así ayudás a Lalo. Rufina se cansa un poquito.',
      sellar: 'Golpeá hacia abajo, como poniendo un sello. Así aprobás lo que anotó Lalo.',
      rechazar: 'Sacudí el celular de lado a lado, diciendo "no". Así Lalo lo anota de nuevo.',
      resumen:
        '¡Ya sabés jugar!\n\nLalo a veces se equivoca.\nAntes de sellar, compará con lo que dijo Rufina.\n\nSi Rufina se cansa, dale croquetas a Michi.\nSi Lalo se pierde, tirale un papelito.',
    },
  },
  casos: CASOS,
  guion: { ventanillas: VENTANILLAS, reacciones: REACCIONES },
};
