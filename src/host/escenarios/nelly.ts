import { PAL, rect, type PersonaSpec } from '../art';
import type { Reacciones, VentanillaGuion } from '../guion';
import type { Cinco, Escenario } from './tipos';

// El trámite de Nelly, la historia por defecto: personajes, mate, textos, finales y diálogos escritos.
// Los datos coinciden con api/_cases.ts, que sigue siendo la fuente del modo LLM (?llm=1).
// Gerardo (el sabio): desganado, monosilábico, siempre a punto de irse; se ablanda con el mate.
// Tomás (el pasante): bienintencionado y colgado; confunde todo hasta que le pasan un papelito.

// --- historia y finales ------------------------------------------------------

const HISTORIA: string[] = [
  'Martes, 10:40.\nTu abuela Nelly atendió el kiosco de la esquina durante 41 años. Ahora es tuyo, si presentás el Certificado de Libre Deuda antes de las 13:00. Después, remate.',
  'Municipalidad de Villa Expediente.\nHay una sola ventanilla abierta: Mesa de Entradas. Atiende Gerardo, que tiene 31 años de oficio y ninguna prisa. Hoy lo secunda Tomás, el pasante nuevo.',
  'Vos no podés hablar. Nadie te lo preguntó.\nPero tenés un celular en la mano, y Gerardo tiene sed.',
];

const FINALES: Escenario['finales'] = {
  bueno: {
    titulo: 'Escritura firmada',
    texto:
      'Gerardo estampa el último sello y, sin mirarte, dice:\n"Tu abuela me fiaba los alfajores de maicena. Digamos que estamos a mano."\nEl kiosco de Nelly abre el lunes.',
    color: '#b9e0a5',
  },
  justo: {
    titulo: 'Por el pelo',
    texto: '12:59. Gerardo estampa el sello como quien tira una moneda a una fuente.\n"Ya está. Andá, antes de que me arrepienta."\nEl kiosco es tuyo. Tu relación con la Municipalidad, no tanto.',
    color: '#e0a030',
  },
  persiana: {
    titulo: 'Vuelva mañana',
    texto: 'A Gerardo se le acabó la paciencia y bajó la persiana.\nEl kiosco de Nelly va a remate.\nTomás te acompaña a la salida y te regala una birome.',
    color: '#c2452d',
  },
  cierre: {
    titulo: 'Se acabó la hora',
    texto: 'El reloj marcó las 13:00 y la Municipalidad cerró con vos todavía en la fila.\nEl remate es el lunes.',
    color: '#c2452d',
  },
};

// --- ventanillas: la parte pública --------------------------------------------

const CASOS: Escenario['casos'] = [
  {
    titulo: 'Formulario correcto',
    pedido: 'Que Tomás anote el número y la letra del formulario de Libre Deuda.',
    apertura: 'Jefe, buen día. Vengo por un papel para un señor. Es sobre una deuda. O una libreta. Algo con libre.',
    animoInicial: 75,
    claridadInicial: 30,
    pistas: ['Preguntale por el FORMULARIO de Libre Deuda.', 'Que te diga el número y la letra, exactos.', 'FORMULARIO. Número. Letra.'],
    dif: { decay: 0.4, errorProb: 1, papelitos: 3, cebadas: 3 },
    consejo: 'Tomás está perdido: lanzale un papelito. Después, fijate que anote lo mismo que dijo Gerardo.',
  },
  {
    titulo: 'Oficina y piso',
    pedido: 'Que Tomás anote en qué oficina y piso se firma el formulario.',
    apertura: 'Jefe, ya tenemos el formulario. Ahora falta saber dónde se firma. O se pega. Algo se hace con una birome.',
    animoInicial: 70,
    claridadInicial: 30,
    pistas: ['Preguntá en qué OFICINA se firma.', 'Pedile también el piso.'],
    dif: { decay: 0.5, errorProb: 0.6, papelitos: 2, cebadas: 3 },
    consejo: 'Cuidá la yerba: solo tenés 3 cebadas por ventanilla.',
  },
  {
    titulo: 'Sello requerido',
    pedido: 'Que Tomás anote qué sello hace falta y de qué área.',
    apertura: 'Casi terminamos, jefe. Queda lo del sello. ¿Había un sello? Había un sello. ¿O era un sticker?',
    animoInicial: 65,
    claridadInicial: 25,
    pistas: ['Preguntá qué SELLO hace falta.', 'Preguntá de qué área es ese sello.', 'SELLO. Y el área que lo pone.'],
    dif: { decay: 0.6, errorProb: 0.7, papelitos: 3, cebadas: 3 },
    consejo: 'Cada papelito molesta un poco a Gerardo. Usalos cuando Tomás esté realmente perdido.',
  },
  {
    titulo: 'Horario de atención',
    pedido: 'Que Tomás anote en qué horario atiende esa oficina.',
    apertura: 'Jefe, otra más. Es sobre cuándo se puede ir. Digo, a la oficina esa. ¿Atenderán? ¿Es una oficina que atiende?',
    animoInicial: 60,
    claridadInicial: 25,
    pistas: ['Preguntá el HORARIO de atención.', 'Que sea la hora exacta, no "a la mañana".', 'HORARIO. Hora de apertura y de cierre.'],
    dif: { decay: 0.7, errorProb: 0.75, papelitos: 3, cebadas: 3 },
    consejo: 'Se hace tarde: mirá el reloj de la pared. Cada minuto cuenta.',
  },
  {
    titulo: 'Expediente madre',
    pedido: 'Que Tomás anote el número del expediente madre del kiosco.',
    apertura: 'Jefe, la última. Es el expediente madre. Del kiosco de la señora Nelly. Me dijeron que usted sabe.',
    animoInicial: 60,
    claridadInicial: 25,
    pistas: ['Preguntá por el EXPEDIENTE madre.', 'Que te diga el NÚMERO del expediente, completo.', 'Del kiosco de la señora Nelly. EXPEDIENTE. Número.'],
    dif: { decay: 0.8, errorProb: 0.8, papelitos: 3, cebadas: 3 },
    consejo: 'Gerardo solo colabora de verdad con quien le cae bien. Tratalo con cuidado.',
  },
];

// --- diálogos escritos --------------------------------------------------------

const VENTANILLAS: Cinco<VentanillaGuion> = [
  // 1 · Formulario correcto
  {
    dato: 'formulario 27-B',
    aceptar: ['27b'],
    errores: ['formulario 72-B', 'formulario 27-8', 'formulario 21-B', 'formulario 27-D', 'formulario 77-B'],
    animoMinimo: 30,
    clave: 'formulario',
    tomasVago: [
      'Jefe, ¿y el papel ese… el celeste… es de la deuda o del gas?',
      'Perdón, ¿esto era para la libreta sanitaria? ¿O la de casamiento?',
      'Jefe, ¿hay un papel para pedir papeles? Digo, para empezar.',
      'El ciudadano quiere algo "libre". ¿Libre estacionamiento? ¿Libre de gluten?',
      'Jefe, ¿lo de la deuda se paga acá o se perdona acá?',
      'Me lo anoté en la mano y se me borró. ¿Usted se acuerda qué era?',
      '¿Esto es por una multa, jefe? ¿O por una herencia? ¿O por las dos?',
    ],
    tomasPreciso: [
      'Jefe, ¿me dice el número del formulario de Libre Deuda, con la letra?',
      'Don Gerardo, el formulario. Número y letra. Por favor.',
      'Concreto, jefe: ¿qué formulario es el de Libre Deuda?',
      'Jefe, ¿cuál es el formulario para el Certificado de Libre Deuda?',
      'El formulario de Libre Deuda, jefe. ¿Número y letra?',
      'Don Gerardo, ¿qué número de formulario le doy al ciudadano? Con la letra.',
    ],
    tomasPapelito: [
      'Me pasaron un papelito: "{papelito}" Ah. Jefe, ¿qué formulario es?',
      'Acá dice "{papelito}" Bueno, eso: ¿el formulario de Libre Deuda, jefe?',
      'Leo textual: "{papelito}" Jefe, ¿número y letra del formulario?',
      '"{papelito}" Perdón, leía. Don Gerardo, ¿cuál es el formulario?',
      'El ciudadano me tiró esto: "{papelito}" ¿Qué formulario, jefe?',
      'Dice: "{papelito}" Entendido. Jefe, el formulario: ¿número y letra?',
    ],
    tomasAnota: [
      'Listo, jefe, lo anoté. Con letra clarita.',
      'Anotado. Le hice un dibujito al lado para acordarme.',
      'Ya está en la planilla, jefe. Creo que bien.',
      'Lo escribí con birome, así no se borra. Ahí va.',
      'Anotadísimo. Ciudadano, revíselo usted, por las dudas.',
      'Perfecto, ya lo pasé a la planilla. Lo subrayé dos veces.',
    ],
    gerardoNo: {
      alta: [
        '¿Qué papel? Acá hay mil papeles, decime bien cuál.',
        'Mm. Preguntá bien, que no estoy para adivinar.',
        'Eso no es de acá. Y si fuera de acá, no sé cuál es.',
        'Pibe, papeles tengo de todos los colores. ¿Cuál querés?',
        'Hablame de formularios o no me hables.',
        'Ajá. ¿Y el número de qué cosa querés?',
      ],
      media: [
        'Concretá, que tengo la pava en el fuego.',
        'No. Así no.',
        'Decime qué papel o dejame tranquilo.',
        'Otra vuelta con lo mismo… ¿qué formulario, pibe?',
        'Si no sabés qué pedís, yo menos.',
        'Mirá el reloj. Ahora preguntá bien.',
      ],
      baja: ['No.', 'Andá.', 'Ni ahí.', 'Me voy en cinco minutos.', 'Otra así y bajo la persiana.', 'Basta, pibe.'],
    },
    gerardoSi: [
      'Formulario 27-B. Ya me voy.',
      'El 27-B. Formulario 27-B. No me lo hagas repetir.',
      'Formulario 27-B, el celeste. Siguiente.',
      'Formulario 27-B. De memoria, como todo.',
      'Es el formulario 27-B. Treinta y un años diciendo lo mismo.',
      'Formulario 27-B. Anotá, que no lo digo dos veces.',
    ],
  },

  // 2 · Oficina y piso
  {
    dato: 'piso 2, oficina 14',
    aceptar: ['piso2oficina14', 'oficina14piso2', '2o14', 'oficina14'],
    errores: ['piso 4, oficina 12', 'piso 2, oficina 41', 'piso 2, oficina 4', 'piso 12, oficina 2', 'piso 3, oficina 11'],
    animoMinimo: 40,
    clave: 'oficina',
    tomasVago: [
      'Jefe, ¿era arriba o abajo? ¿Hay ascensor? ¿Anda el ascensor?',
      '¿Se firma con birome o con lápiz? ¿Azul o negra?',
      'Jefe, ¿dónde se pega esto? Tengo plasticola.',
      '¿El que firma es usted, otro señor o el ciudadano? ¿O los tres?',
      'Jefe, ¿hay que subir? El ciudadano viene con las rodillas justas.',
      'Jefe, ¿cómo se llamaba el oficio ese de firmar? ¿Escribano?',
      'Para firmar, ¿se saca número? ¿Hay fila? ¿Hay sillas?',
    ],
    tomasPreciso: [
      '¿En qué oficina y en qué piso se firma, jefe?',
      'Gerardo, la oficina. La de la firma. Y el piso.',
      'Don Gerardo, ¿me dice número de oficina y piso para firmar?',
      'Jefe, concreto: ¿qué oficina firma el formulario? ¿En qué piso?',
      'La oficina donde se firma, jefe. Número y piso, nada más.',
      'Don Gerardo, ¿a qué oficina tiene que ir el ciudadano? ¿Qué piso?',
    ],
    tomasPapelito: [
      'Me llegó esto: "{papelito}" Jefe, ¿qué oficina y qué piso?',
      'El papelito dice "{papelito}" Ahí va: ¿en qué oficina se firma?',
      'Leo: "{papelito}" Don Gerardo, ¿oficina y piso?',
      '"{papelito}" Ah, claro. Jefe, ¿cuál es la oficina de la firma?',
      'Tengo una nota: "{papelito}" ¿Me dice oficina y piso, jefe?',
      'Me pasan esto: "{papelito}" Jefe, la oficina. ¿Y el piso?',
    ],
    tomasAnota: [
      'Anotado, jefe. Hasta dibujé la escalera.',
      'Listo. Lo puse en la planilla, con flechita y todo.',
      'Ya está escrito. Ciudadano, ¿me lo revisa?',
      'Anoté. Prolijo, como en la escuela.',
      'Listo, jefe. Esta vez seguro que está bien. Casi seguro.',
      'En la planilla. Le puse un asterisco para que se vea.',
    ],
    gerardoNo: {
      alta: [
        'Eso no es una pregunta, es un suspiro.',
        'Arriba, abajo… ¿adónde querés ir, pibe?',
        'Si no me decís qué buscás, te mando a todas las oficinas.',
        'Firmar se firma en muchos lados. ¿Cuál querés?',
        'Mm. Preguntá por el lugar, no por la birome.',
        'Ascensor hay. Anda los martes. ¿Qué más?',
      ],
      media: [
        'Concretá, que a las 13 cierro.',
        '¿Dónde qué? Decímelo entero.',
        'Pibe, el edificio tiene cuatro pisos. Elegí uno.',
        'Otra pregunta así y te mando a Catastro.',
        'No adivino. Preguntá bien.',
        'Ya te dije que concretes.',
      ],
      baja: ['No sé. Andá.', 'Preguntá en otro lado.', 'Mm. No.', 'Se me terminó el día.', 'Estoy a un minuto de irme.', 'Silencio un rato, ¿sí?'],
    },
    gerardoSi: [
      'Piso 2, oficina 14. Y no corras, que no hay apuro.',
      'Oficina 14, piso 2. Por la escalera, que el ascensor no anda.',
      'Piso 2, oficina 14. La de la puerta que chilla.',
      'Piso 2, oficina 14. Golpeá fuerte, que ahí no escuchan.',
      'Oficina 14, en el piso 2. Siguiente.',
      'Piso 2, oficina 14. Treinta años en el mismo lugar, como yo.',
    ],
  },

  // 3 · Sello requerido
  {
    dato: 'sello de Rentas, en tinta azul',
    aceptar: ['rentas'],
    errores: [
      'sello de Obras, en tinta azul',
      'sello de Ventas, en tinta azul',
      'sello de Catastro, en tinta azul',
      'sello de Tránsito, en tinta azul',
      'sello de Tierras, en tinta azul',
    ],
    animoMinimo: 45,
    clave: 'sello',
    tomasVago: [
      '¿Y si usamos un sticker? Tengo uno de un dinosaurio.',
      'El timbre… ¿era redondo o cuadrado? ¿O era una estampilla?',
      'Jefe, ¿hay que poner algo con tinta? ¿Una huella? ¿Un beso?',
      '¿Esto se plastifica, jefe? Porque tengo plastificadora en casa.',
      'Jefe, ¿falta una firma o un dibujito? Me perdí.',
      '¿El papel necesita algo arriba? ¿Una marca? ¿Un escudo?',
      'Jefe, ¿qué le falta al papel? Lo veo pelado.',
    ],
    tomasPreciso: [
      'Jefe, ¿qué sello hace falta y de qué área?',
      'Don Gerardo, el sello. ¿De qué área es?',
      '¿Qué sello lleva el formulario, jefe? ¿De qué área?',
      'Jefe, el sello que falta: ¿de qué área y de qué color?',
      'Concreto: ¿qué sello necesita el ciudadano, don Gerardo?',
      'El sello, jefe. ¿Cuál es y quién lo pone?',
    ],
    tomasPapelito: [
      'Papelito: "{papelito}" Jefe, ¿qué sello hace falta?',
      'Acá dice "{papelito}" Don Gerardo, ¿de qué área es el sello?',
      'Me tiraron esto: "{papelito}" ¿Qué sello, jefe?',
      '"{papelito}" Perfecto. Jefe, el sello: ¿cuál y de qué área?',
      'Leo: "{papelito}" Don Gerardo, ¿me dice el sello?',
      'Una nota: "{papelito}" Jefe, ¿qué sello lleva esto?',
    ],
    tomasAnota: [
      'Anotado, jefe. Le dibujé el sellito al lado.',
      'Listo, en la planilla. Con mayúscula y todo.',
      'Ya lo escribí. Ciudadano, mírelo antes de sellar.',
      'Anoté. Se me corrió un poco la tinta, pero se lee.',
      'Listo, jefe. Lo copié de oído, como las canciones.',
      'En la planilla está. Lo repasé dos veces. O una.',
    ],
    gerardoNo: {
      alta: [
        'Sin saber qué sello, no hay sello.',
        'Stickers no. Estamos en una Municipalidad.',
        'Hacelo claro, que estoy a mitad de un almuerzo mental.',
        'Le falta lo que le falta a todo. ¿Qué querés saber?',
        'Eso me lo preguntás a mí o al muro, no sé.',
        'Redondo, cuadrado… preguntá en serio.',
      ],
      media: [
        'Otra vez con vueltas. Preguntá derecho.',
        'Mm. No te entiendo y no me esfuerzo.',
        '¿Qué marca? ¿Qué escudo? Concretá.',
        'Así no, pibe. Así no.',
        'Me estás haciendo perder el almuerzo.',
        'Preguntá por lo que falta, no por lo que sobra.',
      ],
      baja: ['No.', 'Ya fue.', 'Me duele la cabeza.', 'Persiana en cinco.', 'Ni lo sueñes.', 'Otro día.'],
    },
    gerardoSi: [
      'Sello de Rentas, en tinta azul. No me preguntes por qué.',
      'Rentas. Sello de Rentas, en tinta azul. La negra no la aceptan.',
      'Sello de Rentas, tinta azul. Lo dice el reglamento, no yo.',
      'El de Rentas, en tinta azul. Anotá antes de que me arrepienta.',
      'Sello de Rentas, en tinta azul. Ni violeta ni negra: azul.',
      'Sello de Rentas, tinta azul. Siguiente pregunta, si hay.',
    ],
  },

  // 4 · Horario de atención
  {
    dato: 'de 11:20 a 11:40',
    aceptar: ['1120'],
    errores: ['de 11:30 a 11:40', 'de 11:02 a 11:40', 'de 12:20 a 12:40', 'de 11:10 a 11:40', 'de 11:40 a 12:00'],
    animoMinimo: 50,
    clave: 'horario',
    tomasVago: [
      '¿Atenderán por la mañana? ¿O por la tarde, de mañana?',
      'Jefe, esa oficina… ¿abre? ¿Existe?',
      '¿A qué hora conviene ir? Digo, en general, en la vida.',
      'Jefe, ¿el ciudadano tiene que ir hoy o cualquier día? ¿O nunca?',
      '¿Hay que sacar turno? ¿Por internet? ¿Hay internet?',
      'Jefe, ¿hoy es feriado? Siento que es feriado.',
      '¿Hasta qué hora hay gente, jefe? ¿O se van a almorzar?',
    ],
    tomasPreciso: [
      '¿Cuál es el horario de atención, jefe? Exacto, con minutos.',
      'Gerardo, el horario. La hora de ir.',
      'Jefe, ¿qué horario tiene la oficina 14? Desde y hasta.',
      'Don Gerardo, ¿en qué horario atienden? Con minutos, por favor.',
      'El horario de la oficina, jefe. ¿De qué hora a qué hora?',
      'Jefe, concreto: ¿horario de atención de esa oficina?',
    ],
    tomasPapelito: [
      'Me pasaron: "{papelito}" Jefe, ¿qué horario tienen?',
      'Dice "{papelito}" Don Gerardo, ¿el horario exacto?',
      '"{papelito}" Entendido. Jefe, ¿horario de atención?',
      'Leo: "{papelito}" ¿De qué hora a qué hora es el horario, jefe?',
      'Una nota del ciudadano: "{papelito}" ¿Me dice el horario?',
      'Papelito: "{papelito}" Jefe, el horario, con minutos.',
    ],
    tomasAnota: [
      'Anotado, jefe. Puse una alarma en el celular también.',
      'Listo. Lo escribí y dibujé un relojito.',
      'Ya está. Ciudadano, revíselo, que los números me cuestan.',
      'En la planilla. Con los dos puntitos y todo.',
      'Anotado. Lo repetí en voz baja para no olvidarme.',
      'Listo, jefe. Lo dejé subrayado.',
    ],
    gerardoNo: {
      alta: [
        'Hora de qué. Seamos serios.',
        'Si me preguntás así, te digo "a la tarde" y no volvés más.',
        'Existe, abre y cierra. ¿Algo más preciso?',
        'Feriado no es. Lamentablemente.',
        'Turno no hay. Hay un horario. Preguntá eso.',
        'Mm. ¿Cuándo qué? Pensalo y volvé.',
      ],
      media: [
        'Precisá, que el reloj no se detiene.',
        'Así no te contesto.',
        'Me estás haciendo mirar el reloj, y no me gusta.',
        'Preguntá con minutos o no preguntes.',
        '¿Otra vez? Concretá.',
        'Tengo media hora de paciencia y vos la estás usando.',
      ],
      baja: ['Cerrado.', 'Ya no.', 'Mañana.', 'Me voy.', 'Pff.', 'No me hagas reír.'],
    },
    gerardoSi: [
      'De 11:20 a 11:40. Veinte minutos, ni uno más.',
      'Atienden de 11:20 a 11:40. Y llegan tarde.',
      'De 11:20 a 11:40. Si llegás 11:41, vuelva mañana.',
      'De 11:20 a 11:40. No es mucho, pero es honesto.',
      'Horario: de 11:20 a 11:40. El resto del día, reunión.',
      'De 11:20 a 11:40. Ni un minuto antes, ni uno después.',
    ],
  },

  // 5 · Expediente madre (giro narrativo)
  {
    dato: 'expediente 4471/N',
    aceptar: ['4471'],
    errores: ['expediente 4417/N', 'expediente 4741/N', 'expediente 1744/N', 'expediente 447/N', 'expediente 4771/N'],
    animoMinimo: 55,
    requiereRelacion: true,
    clave: 'expediente',
    tomasVago: [
      'Jefe, ¿se acuerda de la señora del kiosco? ¿O era una florería?',
      'Era algo madre. ¿Madre de qué? ¿Del trámite?',
      'Jefe, ¿hay una carpeta madre? ¿Y una carpeta padre?',
      '¿Lo del kiosco tiene número? ¿O tiene nombre, como los barcos?',
      'Jefe, la señora Nelly… ¿vendía alfajores? Es para otra cosa.',
      '¿Hay un papel que sea el papá de todos los papeles?',
      'Jefe, me dijeron "madre" y me puse nervioso. ¿Qué era?',
    ],
    tomasPreciso: [
      'Don Gerardo, ¿cuál es el expediente madre del kiosco de Nelly?',
      'El expediente, jefe. El madre. El número.',
      'Jefe, ¿qué número tiene el expediente del kiosco de la señora Nelly?',
      'Don Gerardo, el número de expediente madre, por favor.',
      'Concreto, jefe: ¿el expediente madre del kiosco?',
      'Jefe, ¿me dice el expediente de Nelly? Número completo.',
    ],
    tomasPapelito: [
      'Me pasaron esto: "{papelito}" Jefe, ¿el expediente madre?',
      'Dice: "{papelito}" Don Gerardo, ¿qué número de expediente es?',
      '"{papelito}" Ahí va: jefe, ¿cuál es el expediente del kiosco?',
      'Leo: "{papelito}" ¿Me dice el expediente, don Gerardo?',
      'Una nota: "{papelito}" Jefe, el expediente de Nelly, ¿cuál es?',
      'Papelito: "{papelito}" Don Gerardo, ¿número de expediente?',
    ],
    tomasAnota: [
      'Anotado, jefe. Con letra de examen.',
      'Listo. Lo escribí despacito, que este es importante.',
      'Ya está en la planilla. Ciudadano, revíselo bien.',
      'Anoté, jefe. Me tiembla un poco la mano.',
      'Lo pasé a la planilla. Por la señora Nelly.',
      'Listo, jefe. El último. Creo.',
    ],
    gerardoNo: {
      alta: [
        'Nelly… sigamos.',
        'Esa gente del kiosco no deja de dar trabajo.',
        'Eso lo vemos si el ciudadano se porta bien.',
        'Madre, padre… preguntá por el número, pibe.',
        'Kiosco, florería… Decime qué buscás.',
        'Mm. De ese kiosco prefiero no hablar.',
      ],
      media: [
        'No me hagas acordar de cosas.',
        'Concretá o cerramos.',
        'Así no, pibe. Con respeto.',
        'Te faltan modales y te falta la pregunta.',
        'Me estás cansando y todavía no son las 13.',
        'Ese tema no se toca así.',
      ],
      baja: ['No.', 'Fuera.', 'Se terminó.', 'Ni en sueños.', 'Cerrá al salir.', 'Basta.'],
    },
    // Versión fría (relación < 50): el dato sale, el cariño no.
    gerardoSi: [
      'Expediente 4471/N. Y no me hables de Nelly.',
      'Expediente 4471/N. Ahora andate.',
      'Expediente 4471/N. No preguntes más.',
      'Expediente 4471/N. Ella se merecía a alguien más amable.',
      'Expediente 4471/N. Firmá y no vuelvas.',
      'Expediente 4471/N. Ya está, no tengo nada más para vos.',
    ],
    // Relación ≥ 50: el giro de Nelly, en tres líneas.
    giro: {
      lineas: [
        'Nelly… ¿Vos sos de la familia? ¿La del kiosco de la esquina?',
        'Treinta años tomando mate con ella a las cinco, enfrente del kiosco. Desde que no está, el mate me sale lavado.',
        'Expediente 4471/N. Anotalo bien, pibe, que es de ella.',
      ],
      tomas: [
        // después de "¿Vos sos de la familia?"
        [
          'El ciudadano dice que sí con la cabeza, jefe. ¿La conocía?',
          'Sí, jefe, es de la familia. Asiente y todo.',
          '¿La conocía, jefe? El ciudadano dice que sí, que es su abuela.',
        ],
        // después de la historia del mate
        [
          'Jefe… ¿está bien? Se le empañaron los anteojos.',
          'Uh. ¿Quiere que le traiga un vaso de agua, jefe?',
          'No sabía, jefe. Lo siento mucho.',
          'Yo también tenía una abuela con kiosco. Bueno, con almacén.',
        ],
      ],
    },
  },
];

const REACCIONES: Reacciones = {
  mate: [
    'Ahh. Este está bien cebado.',
    'Mirá vos, alguien que sabe cebar. Preguntá, dale.',
    'Mm. Caliente, no hirviendo. Se nota la mano.',
    'Gracias. Ahora sí, te escucho.',
    'Esto es un mate. Lo otro que me traen es agua sucia.',
    'Uy, qué rico. Bueno, a ver, ¿qué necesitás?',
    'Con un mate así cualquiera trabaja. Casi.',
  ],
  derrame: [
    '¡Los papeles! ¡Me mojaste los papeles!',
    'Treinta y un años sin una mancha. Hasta hoy.',
    'Eso era yerba buena, ¿eh? Qué desperdicio.',
    'Agarrá un trapo. No, ese no. Ese tampoco.',
    'Me empapaste el expediente de otro. Felicitaciones.',
    'Mirá cómo quedó el escritorio. Mirá.',
  ],
  rechazoOk: [
    'Bien visto. Tomás, limpiate las orejas.',
    'Por lo menos alguien escucha en esta oficina.',
    'Eso no es lo que dije, pibe.',
    'Menos mal que el ciudadano está atento.',
    'Ves, Tomás, por eso no te dejo solo.',
    'Así me gusta: revisar antes de sellar.',
  ],
  selloMal: [
    'Sellaste cualquier cosa. Ahora hay que anularlo.',
    '¿Ni lo leíste? Ese sello no vale.',
    'Rechazado. Y la anulación es otro trámite.',
    'Estaba mal anotado y lo sellaste igual. Bárbaro.',
    'Sellar sin leer. Clásico.',
    'Me hiciste gastar tinta en un error.',
  ],
  rechazoMal: [
    'Estaba bien. ¿Para qué me lo devolvés?',
    'Eso estaba perfecto. No me hagas perder el tiempo.',
    '¿Qué tenía de malo? Nada. Exacto.',
    'Estaba bien anotado. Hasta Tomás acierta a veces.',
    'Me lo devolvés por las dudas, ¿no? Estaba bien.',
    'Lo único bien hecho del día y lo rechazás.',
  ],
  repite: ['Te lo repito: {dato}.', 'De nuevo: {dato}.', 'Última vez: {dato}.', 'Escuchá bien: {dato}.', 'Es {dato}. Anotá despacio.', 'Lo digo una vez más: {dato}.'],
  faltaAnimo: [
    'Sí, ya sé qué querés. Pero ahora no tengo ganas.',
    'Buena pregunta. Mala hora. Ni un mate me trajeron.',
    'Te escuché. Sin mate no hay respuesta.',
    'Mm. Lo sé, pero no me sale decirlo con esta sed.',
    'Preguntaste bien. Yo estoy mal. Arreglá eso primero.',
    'Sé la respuesta. La garganta seca no me deja.',
  ],
  faltaRelacion: [
    'A vos no te debo nada. Ganate el dato.',
    'De ese kiosco hablo con gente que me trata bien.',
    'Primero me tratás mal y después me pedís cosas.',
    'Ese expediente no se lo doy a cualquiera.',
    'Con vos no tengo ganas de hablar de Nelly.',
    'Hacé méritos, pibe. Hacé méritos.',
  ],
};

// --- personajes y mate --------------------------------------------------------

const TOMAS: PersonaSpec = {
  skin: PAL.skin, skinShade: PAL.skinShade, hair: '#6b4a2e', shirt: '#4a6fa5', shirtDark: '#3b5a87',
  glasses: true, lanyard: true,
};
const GERARDO: PersonaSpec = {
  skin: '#d9a47c', skinShade: '#bd8860', hair: '#2b2b2b', shirt: '#6e6a4f', shirtDark: '#575339',
  tie: '#7a2a20', mustache: true, bald: true, cardigan: true,
};

function drawMate(c: CanvasRenderingContext2D) {
  // calabaza
  rect(c, '#5b3418', 3, 21, 12, 3);
  rect(c, '#7a4a26', 2, 11, 14, 11);
  rect(c, '#8b5a2e', 3, 12, 8, 9);
  rect(c, '#6a3f1f', 13, 12, 3, 10);
  rect(c, '#c9a227', 2, 10, 14, 2); // virola
  rect(c, '#e8c64a', 2, 10, 14, 1);
  // yerba
  rect(c, '#4a7024', 3, 7, 12, 4);
  rect(c, '#5e8a2e', 4, 7, 9, 2);
  rect(c, '#7aa83a', 6, 7, 3, 1);
  // bombilla
  rect(c, '#cfd8dc', 12, 0, 2, 2);
  rect(c, '#cfd8dc', 11, 2, 1, 4);
  rect(c, '#9fb0b8', 10, 5, 1, 4);
  rect(c, '#eceff1', 11, 2, 1, 1);
}

// --- el escenario -------------------------------------------------------------

export const NELLY: Escenario = {
  id: 'nelly',
  titulo: 'El kiosco de Nelly',
  descripcion: 'Rescatá el kiosco de tu abuela antes de que vaya a remate.',
  llm: true,
  historia: HISTORIA,
  finales: FINALES,
  sabio: { nombre: 'Gerardo', color: '#ffd27a', sprite: GERARDO },
  pasante: { nombre: 'Tomás', color: '#8fb8ff', sprite: TOMAS },
  recurso: {
    nombre: 'mate',
    etiqueta: 'MATE',
    boton: 'SERVIR MATE',
    celu: 'SERVÍ MATE',
    consejo: 'Gerardo se está por ir. Servile un MATE: inclinalo entre 15° y 35° durante 1 segundo.',
    toasts: {
      servido: 'Gerardo acepta el mate: +paciencia',
      derramado: '¡Se derramó el mate! −paciencia, −1 cebada',
      sinStock: 'No queda yerba en esta ventanilla',
    },
    capacitacion: {
      titulo: 'SERVIR EL MATE',
      texto: 'Inclinalo como si sirvieras un mate. Mantenelo entre 15° y 35° durante 1 segundo. Si te pasás de 35°, el mate se derrama.',
    },
    dibujar: drawMate,
    color: 0x7a9a3a,
    pajita: 0xcfd8dc,
  },
  textos: {
    lugar: 'Municipalidad de Villa Expediente',
    cartel: 'MESA DE ENTRADAS',
    tramo: 'Ventanilla',
    tramos: 'Ventanillas',
    superado: 'Ventanilla superada',
    jugar: '5 ventanillas antes de que cierre la Municipalidad.',
    planilla: 'PLANILLA',
    sellado: 'SELLADO',
    rechazado: 'RECHAZADO',
    empezar: 'abrir la ventanilla',
    empezarCelu: '¡A LA VENTANILLA!',
    capacitacion: {
      papelito: 'Empujá el celular hacia adelante, como si tiraras un papelito. Le da una pista a Tomás cuando está perdido, pero cuesta un poco de paciencia.',
      sellar: 'Golpeá hacia abajo, como si estamparas un sello. Así aprobás lo que Tomás anotó en la planilla.',
      rechazar: 'Sacudí el celular de lado a lado, como diciendo "no". Así devolvés la planilla cuando lo anotado no coincide con lo que dijo Gerardo.',
      resumen:
        'Capacitación completa.\n\nRegla de oro: Tomás a veces anota MAL.\nAntes de sellar, fijate que coincida con lo que dijo Gerardo.\n\nSi Gerardo se impacienta, servile un mate.\nSi Tomás está perdido, tirale un papelito.',
    },
  },
  simple: {
    consejos: [
      'Tomás está perdido: tirale un papelito. Después mirá que anote bien.',
      'Cuidá la yerba: solo tenés 3 cebadas en cada ventanilla.',
      'Los papelitos molestan a Gerardo. Usalos solo si Tomás está perdido.',
      'Se hace tarde: mirá el reloj de la pared.',
      'Gerardo ayuda a quien le cae bien. Tratalo con cuidado.',
    ],
    recursoConsejo: 'Gerardo se va. Servile un MATE: inclinalo entre 15° y 35°.',
    recursoCapacitacion: 'Inclinalo como si sirvieras un mate. Entre 15° y 35°, un segundo. Si te pasás, se derrama.',
    capacitacion: {
      papelito: 'Empujá el celular hacia adelante, como tirando un papelito. Le da una pista a Tomás. Cuesta un poco de paciencia.',
      sellar: 'Golpeá hacia abajo, como si estamparas un sello. Así aprobás lo que anotó Tomás.',
      rechazar: 'Sacudí el celular de lado a lado, diciendo "no". Así devolvés la planilla si no coincide.',
      resumen:
        'Capacitación completa.\n\nTomás a veces anota MAL.\nAntes de sellar, mirá lo que dijo Gerardo.\n\nSi Gerardo se impacienta, servile un mate.\nSi Tomás se pierde, tirale un papelito.',
    },
  },
  casos: CASOS,
  guion: { ventanillas: VENTANILLAS, reacciones: REACCIONES },
};
