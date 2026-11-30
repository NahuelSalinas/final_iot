import { rect, type PersonaSpec } from '../art';
import type { Reacciones, VentanillaGuion } from '../guion';
import type { Cinco, Escenario } from './tipos';

// Soporte CasaViva, la historia de IoT: la casa inteligente dejó afuera a su dueño.
// Rubén (el sabio): técnico de nivel 2, harto de los clientes; revive con un energizante.
// Hogarín (el pasante): el asistente de voz de la empresa, que transcribe como un mal speech-to-text.

// --- historia y finales ------------------------------------------------------

const HISTORIA: string[] = [
  'Sábado, 10:35.\nSaliste en pantuflas a sacar la basura y la puerta se trabó sola. Tu cerradura inteligente dice "Actualizando, no me apagues". Hace una hora que dice eso.',
  'Servicio Técnico Oficial CasaViva.\nAtiende Rubén, técnico de nivel 2, que hoy ya reinició 40 routers. Lo asiste Hogarín, el asistente de voz de la empresa, que entiende lo que quiere.',
  'A las 13:00 cierran hasta el lunes.\nVos no podés hablar: Hogarín tiene tu voz registrada como "ruido de fondo".\nPero tenés un celular en la mano, y Rubén tiene sueño.',
];

const FINALES: Escenario['finales'] = {
  bueno: {
    titulo: 'Puerta abierta',
    texto:
      'La cerradura publica "abierta" y la puerta hace clic.\nRubén te escribe: "Te dejé mi número. Si se vuelve a trabar, no llames al 0800: llamame a mí".\nEntrás a tu casa. La heladera te aplaude.',
    color: '#b9e0a5',
  },
  justo: {
    titulo: 'Puerta con delay',
    texto: 'La puerta abre con la latencia de un satélite.\n"Ya está. Califique mi atención con una estrella o ninguna", dice Rubén.\nEstás adentro. Las pantuflas no sobrevivieron.',
    color: '#e0a030',
  },
  persiana: {
    titulo: 'Ticket cerrado',
    texto: 'Rubén marca tu reclamo como "resuelto", apaga el monitor y se va.\nHogarín te ofrece reproducir sonidos de lluvia.\nEsta noche dormís en el felpudo.',
    color: '#c2452d',
  },
  cierre: {
    titulo: 'Offline hasta el lunes',
    texto: 'Son las 13:00. El local baja la cortina, que también es inteligente y te deja afuera.\nYa van dos puertas en un día.',
    color: '#c2452d',
  },
};

// --- pasos: la parte pública ----------------------------------------------------

const CASOS: Escenario['casos'] = [
  {
    titulo: 'La IP perdida',
    pedido: 'Que Hogarín anote la dirección IP de tu cerradura.',
    apertura: 'Hola, soy Hogarín. Entendí que el cliente quiere pedir una pizza. Ah, no: no le abre la puerta.',
    animoInicial: 75,
    claridadInicial: 30,
    pistas: ['Preguntale la DIRECCIÓN IP de la cerradura.', 'La dirección completa, con todos los puntos.', 'DIRECCIÓN IP. Los cuatro números.'],
    dif: { decay: 0.4, errorProb: 1, papelitos: 3, cebadas: 3 },
    consejo: 'Hogarín no entiende nada: lanzale un papelito. Después compará dígito por dígito.',
  },
  {
    titulo: 'Puerto MQTT',
    pedido: 'Que Hogarín anote el puerto del broker MQTT.',
    apertura: 'Rubén, ya tengo la IP. Ahora falta el puerto. Reproduciendo: sonidos del puerto de Mar del Plata.',
    animoInicial: 70,
    claridadInicial: 30,
    pistas: ['Preguntá el PUERTO del broker MQTT.', 'El número de puerto, no un barco.'],
    dif: { decay: 0.5, errorProb: 0.6, papelitos: 2, cebadas: 3 },
    consejo: 'Cuidá las latas: solo tenés 3 por paso.',
  },
  {
    titulo: 'El topic correcto',
    pedido: 'Que Hogarín anote el topic MQTT que abre la cerradura.',
    apertura: 'Rubén, el cliente quiere publicar algo. Entendí "una historia en Instagram". Corregime si me equivoco.',
    animoInicial: 65,
    claridadInicial: 25,
    pistas: ['Preguntá el TOPIC de la cerradura.', 'El topic entero, con sus barras.', 'TOPIC MQTT. Donde se publica la orden de abrir.'],
    dif: { decay: 0.6, errorProb: 0.7, papelitos: 3, cebadas: 3 },
    consejo: 'En un topic cada barra cuenta. Leé la planilla despacio antes de aplicar.',
  },
  {
    titulo: 'PIN de instalador',
    pedido: 'Que Hogarín anote el PIN de instalador de la cerradura.',
    apertura: 'Rubén, falta una clave numérica. Probé "1234" con todos los clientes. Funcionó con la mayoría.',
    animoInicial: 60,
    claridadInicial: 25,
    pistas: ['Preguntá el PIN de instalador.', 'Los cuatro dígitos del PIN, en orden.', 'PIN. Cuatro números. Nada de 1234.'],
    dif: { decay: 0.7, errorProb: 0.75, papelitos: 3, cebadas: 3 },
    consejo: 'Se hace tarde: mirá el reloj de la pared. A las 13:00 cierran.',
  },
  {
    titulo: 'Firmware nuevo',
    pedido: 'Que Hogarín anote la versión de firmware que destraba la puerta.',
    apertura: 'Rubén, último paso. Hay que instalar algo. Entendí "un aire acondicionado". Probablemente no sea eso.',
    animoInicial: 60,
    claridadInicial: 25,
    pistas: ['Preguntá qué FIRMWARE hay que instalar.', 'La versión de firmware completa.', 'FIRMWARE. La versión que destraba la puerta.'],
    dif: { decay: 0.8, errorProb: 0.8, papelitos: 3, cebadas: 3 },
    consejo: 'Rubén solo cuenta lo importante a quien le cae bien. Tratalo con cuidado.',
  },
];

// --- diálogos escritos --------------------------------------------------------

const VENTANILLAS: Cinco<VentanillaGuion> = [
  // 1 · Dirección IP
  {
    dato: 'IP 192.168.0.47',
    aceptar: ['192.168.0.47'],
    signos: '.',
    errores: ['IP 192.168.0.74', 'IP 192.168.1.47', 'IP 192.186.0.47', 'IP 192.168.047', 'IP 192.168.0.41', 'IP 129.168.0.47'],
    animoMinimo: 30,
    clave: 'direccion',
    tomasVago: [
      'Rubén, el cliente pregunta dónde vive su puerta. ¿Le paso el código postal?',
      'Entendí que perdió "la pipa". ¿Tenemos una pipa en depósito?',
      'Rubén, ¿la cerradura tiene domicilio? ¿Le llegan cartas?',
      'El cliente quiere un "ping". Voy a buscar una paleta de ping-pong.',
      'Buscando "IP" en la web. Resultado: una cerveza muy amarga.',
      'Rubén, ¿esto era por los números o por las pantuflas?',
      'No entendí la consulta. ¿Pruebo apagar y prender al cliente?',
    ],
    tomasPreciso: [
      'Rubén, ¿cuál es la dirección IP de la cerradura?',
      'Rubén, dictame la dirección IP, número por número.',
      'Consulta concreta: ¿qué dirección IP tiene la puerta del cliente?',
      '¿Me pasás la dirección IP de la cerradura? Con los puntos.',
      'Rubén, necesito la dirección IP local del equipo trabado.',
      '¿En qué dirección IP está la cerradura, Rubén?',
    ],
    tomasPapelito: [
      'Detecté un papelito: "{papelito}" Rubén, ¿qué dirección IP es?',
      'Leyendo: "{papelito}" ¿Cuál es la dirección IP, Rubén?',
      '"{papelito}" Comando entendido. Rubén, ¿la dirección IP?',
      'El cliente envió un adjunto de papel: "{papelito}" ¿Dirección IP, Rubén?',
      'Texto escaneado: "{papelito}" Rubén, dictame la dirección.',
      'Nueva notificación: "{papelito}" Rubén, ¿qué dirección tiene la cerradura?',
    ],
    tomasAnota: [
      'Anotado. Confianza del reconocimiento: 51 por ciento.',
      'Guardado en la nube. En alguna nube.',
      'Listo, transcripto. Sonó clarísimo, casi.',
      'Anoté. Si está mal, fue culpa del ruido ambiente.',
      'Dato cargado. Cliente, revise antes de aplicar.',
      'Transcripción completa. Mi micrófono hizo lo que pudo.',
    ],
    gerardoNo: {
      alta: [
        '¿Qué cosa querés? Acá todo tiene un numerito.',
        'Mm. ¿Probaste preguntar en castellano?',
        'Una pipa no tenemos. Preguntá por datos de red.',
        'Domicilio no, pero algo parecido sí. Pensalo.',
        'Esa consulta es de nivel 1. Y yo soy nivel 2.',
        'Si no me decís qué dato, te abro un ticket y listo.',
      ],
      media: [
        'Concretá, que tengo 80 tickets abiertos.',
        'No. Así no se hace soporte.',
        'Hogarín, o preguntás bien o te desenchufo.',
        'Ping sin respuesta. Reformulá.',
        '¿Qué número querés, máquina? Hablá claro.',
        'Cada pregunta así me baja un punto de batería.',
      ],
      baja: ['Timeout.', 'No.', 'Error 403.', 'Me voy a almorzar.', 'Desconectando.', 'Mandá un mail.'],
    },
    gerardoSi: [
      'IP 192.168.0.47. Está fija, yo mismo la configuré.',
      'La cerradura está en la IP 192.168.0.47. Anotá.',
      'IP 192.168.0.47. Ni se te ocurra ponerle DHCP.',
      'IP 192.168.0.47. La última cifra es cuarenta y siete.',
      'Es la IP 192.168.0.47. Con tres puntos, no dos.',
      'IP 192.168.0.47. Listo, volvé a tu parlante.',
    ],
  },

  // 2 · Puerto MQTT
  {
    dato: 'puerto 1883',
    aceptar: ['1883'],
    errores: ['puerto 1833', 'puerto 8883', 'puerto 1838', 'puerto 1888', 'puerto 183', 'puerto 1983'],
    animoMinimo: 40,
    clave: 'puerto',
    tomasVago: [
      'Rubén, ¿el broker es el que vende acciones?',
      'Entendí "huerto". ¿La cerradura tiene tomates?',
      '¿Por dónde entran los mensajes? ¿Hay que dejar la ventana abierta?',
      'Rubén, ¿MQTT se pronuncia o se estornuda?',
      'El cliente quiere conectarse. ¿Le presto un alargue?',
      'Buscando "broker cerca de mí". Encontré una inmobiliaria.',
      '¿El mensaje viaja en barco, Rubén? Pregunto por el broker.',
    ],
    tomasPreciso: [
      'Rubén, ¿qué puerto usa el broker MQTT?',
      '¿En qué puerto escucha el broker, Rubén?',
      'Consulta concreta: ¿número de puerto para MQTT?',
      'Rubén, dictame el puerto del broker, dígito por dígito.',
      '¿Cuál es el puerto que hay que configurar en la cerradura?',
      'Rubén, necesito el puerto MQTT. Solo el número.',
    ],
    tomasPapelito: [
      'Papel detectado: "{papelito}" Rubén, ¿cuál es el puerto?',
      'Leyendo en voz alta: "{papelito}" ¿Qué puerto usa el broker?',
      '"{papelito}" Entendido. Rubén, ¿el número de puerto?',
      'El cliente me tiró esto: "{papelito}" ¿Puerto, Rubén?',
      'Mensaje retenido: "{papelito}" Rubén, dictame el puerto.',
      'Nuevo payload en papel: "{papelito}" ¿A qué puerto va?',
    ],
    tomasAnota: [
      'Anotado. Escuché números, así que puse números.',
      'Cargado. Redondeé un poco por las dudas.',
      'Listo, guardado con calidad de servicio cero.',
      'Transcripto. Ojalá haya llegado el mensaje entero.',
      'Anoté. Cliente, mis oídos son de plástico: revise.',
      'Dato en la planilla. Estoy orgulloso de mí.',
    ],
    gerardoNo: {
      alta: [
        'Broker, no corredor de bolsa. ¿Qué querés saber?',
        'Tomates no. Preguntame por un número de red.',
        'La ventana dejala cerrada. Preguntá por la conexión.',
        'MQTT no muerde. Decime qué dato falta.',
        'Alargues vendemos en la otra cuadra.',
        'Mm. Preguntá algo que figure en el manual.',
      ],
      media: [
        'Concretá, que se me enfría el soldador.',
        '¿Entrar por dónde? Usá la palabra técnica.',
        'Otra así y te pongo en espera con musiquita.',
        'Eso no compila. Probá de nuevo.',
        'Hogarín, te cargaron el diccionario equivocado.',
        'Me estás saturando el ancho de banda mental.',
      ],
      baja: ['Conexión rechazada.', 'No.', 'Hasta luego.', 'Estoy en mi descanso.', 'Se cayó mi paciencia.', 'Abrí otro ticket.'],
    },
    gerardoSi: [
      'Puerto 1883. El de toda la vida.',
      'MQTT sin cifrar: puerto 1883. No me juzgues.',
      'Puerto 1883. Si ponés otro, no conecta.',
      'Va por el puerto 1883. Anotalo y no lo toques.',
      'Puerto 1883. Mil ochocientos ochenta y tres.',
      'El broker escucha en el puerto 1883. Siguiente.',
    ],
  },

  // 3 · Topic MQTT
  {
    dato: 'topic casa/cerradura/set',
    aceptar: ['casa/cerradura/set'],
    signos: '/',
    errores: [
      'topic casa/cerraduraset',
      'topic casacerradura/set',
      'topic casa/cerradura/get',
      'topic casa/cerradora/set',
      'topic caza/cerradura/set',
      'topic casa/set/cerradura',
    ],
    animoMinimo: 45,
    clave: 'topic',
    tomasVago: [
      'Rubén, ¿de qué tema quiere hablar la puerta?',
      'Entendí "tapioca". ¿La cerradura quiere postre?',
      '¿Le mando un audio a la cerradura? ¿O un sticker?',
      'Rubén, ¿a qué grupo de chat hay que escribirle?',
      'Publicando "abrite, sésamo" en todas las redes.',
      '¿La puerta se suscribe a algo? ¿Paga cuota mensual?',
      'Rubén, grité "abrir" muy fuerte. No pasó nada.',
    ],
    tomasPreciso: [
      'Rubén, ¿cuál es el topic para abrir la cerradura?',
      '¿En qué topic hay que publicar la orden, Rubén?',
      'Consulta concreta: ¿topic MQTT de la cerradura, con barras?',
      'Rubén, dictame el topic completo, barra por barra.',
      '¿A qué topic está suscripta la puerta del cliente?',
      'Rubén, necesito el topic que escucha la cerradura.',
    ],
    tomasPapelito: [
      'Papel con texto: "{papelito}" Rubén, ¿qué topic es?',
      'Leyendo: "{papelito}" ¿Cuál es el topic, Rubén?',
      '"{papelito}" Recibido. Rubén, ¿el topic completo?',
      'Me publicaron esto en la mano: "{papelito}" ¿Qué topic?',
      'Escaneo terminado: "{papelito}" Rubén, dictame el topic.',
      'Mensaje del cliente: "{papelito}" ¿En qué topic se publica?',
    ],
    tomasAnota: [
      'Anotado. Las barras las puse a ojo.',
      'Publicado en la planilla, con retain activado.',
      'Listo. Autocorrector apagado, creo.',
      'Cargado. Escuché "barra" varias veces y obedecí.',
      'Anoté. Cliente, cuente las barras conmigo.',
      'Transcripto. Suena a dirección de algo importante.',
    ],
    gerardoNo: {
      alta: [
        'La puerta no charla. Recibe mensajes. Preguntá bien.',
        'Postre no come. Es MQTT, nivel 2.',
        'Stickers no entiende. Preguntá dónde se publica.',
        'Grupo de chat no tiene. Tiene otra cosa.',
        'Gritarle a la puerta no está en el protocolo.',
        'Cuota no paga. Suscripta está. ¿A qué? Preguntá.',
      ],
      media: [
        'Usá la palabra exacta o seguimos hasta el lunes.',
        'Eso es ruido en el canal. Filtrá.',
        'Hogarín, tu modelo de lenguaje es de juguete.',
        'No. Pregunta mal formada.',
        'Me pedís magia. Pedime un dato.',
        'Cada vuelta tuya me cuesta una neurona.',
      ],
      baja: ['Sin suscriptores.', 'No.', 'Basta.', 'Apago todo.', 'Hablá con un bot. Ah, sos vos.', 'Fin del ticket.'],
    },
    gerardoSi: [
      'Topic casa/cerradura/set. Todo en minúscula.',
      'Se publica en el topic casa/cerradura/set. Dos barras.',
      'Topic casa/cerradura/set. Ni una barra más ni menos.',
      'Anotá: topic casa/cerradura/set. Casa, barra, cerradura, barra, set.',
      'Topic casa/cerradura/set. Termina en set, de configurar.',
      'La puerta escucha el topic casa/cerradura/set. Nada más.',
    ],
  },

  // 4 · PIN de instalador
  {
    dato: 'PIN 4815',
    aceptar: ['4815'],
    errores: ['PIN 4851', 'PIN 8415', 'PIN 4816', 'PIN 4185', 'PIN 481', 'PIN 4875'],
    animoMinimo: 50,
    clave: 'pin',
    tomasVago: [
      'Rubén, ¿la contraseña sigue siendo el nombre de tu perro?',
      '¿El cliente tiene que demostrar que no es un robot? Yo no pude.',
      'Entendí "pan". ¿La cerradura desayuna?',
      'Rubén, ¿hay que poner la huella? El cliente trae diez.',
      'Probando "admin, admin". Acceso denegado. Qué raro.',
      '¿Le mando un código por mail a la casa donde no puede entrar?',
      'Rubén, ¿cómo se llamaba la cosa secreta con numeritos?',
    ],
    tomasPreciso: [
      'Rubén, ¿cuál es el PIN de instalador?',
      '¿Me dictás el PIN de la cerradura, dígito por dígito?',
      'Consulta concreta: ¿PIN de instalador, cuatro números?',
      'Rubén, necesito el PIN para entrar a la configuración.',
      '¿Qué PIN tiene cargado la puerta del cliente?',
      'Rubén, el PIN de instalación, por favor. En orden.',
    ],
    tomasPapelito: [
      'Papelito confidencial: "{papelito}" Rubén, ¿cuál es el PIN?',
      'Leyendo: "{papelito}" ¿Me dictás el PIN, Rubén?',
      '"{papelito}" Procesado. Rubén, ¿qué PIN es?',
      'El cliente insiste por escrito: "{papelito}" ¿PIN, Rubén?',
      'Texto reconocido: "{papelito}" Rubén, necesito el PIN.',
      'Alerta de papel: "{papelito}" ¿Cuál es el PIN de instalador?',
    ],
    tomasAnota: [
      'Anotado. Prometo no decirlo en voz muy alta.',
      'Guardado sin cifrar, como pide la tradición.',
      'Listo. Escuché cuatro cosas parecidas a números.',
      'Cargado. Cliente, tape la pantalla y revise.',
      'Transcripto. Olvidando todo en tres, dos, uno.',
      'Anoté. El orden de los dígitos es una sugerencia.',
    ],
    gerardoNo: {
      alta: [
        'Mi perro no tiene nada que ver. Sé específico.',
        'No es un captcha. Preguntame por la clave correcta.',
        'La puerta no come. Preguntá por los números.',
        'Huella no usa. Usa otra cosa.',
        'Mm. "Admin" no va. ¿Qué te falta saber?',
        'Cosas secretas hay varias. Nombrá la que querés.',
      ],
      media: [
        'La seguridad es seria. Preguntá en serio.',
        'No adivino. Y vos tampoco deberías.',
        'Con esa pregunta no te autentico.',
        'Hogarín, tres intentos fallidos y te bloqueo.',
        'Pedilo por su nombre o no sale.',
        'Estoy más cerca de la siesta que de contestarte.',
      ],
      baja: ['Acceso denegado.', 'No.', 'Bloqueado.', 'Chau.', 'Probá el lunes.', 'Ni con orden judicial.'],
    },
    gerardoSi: [
      'PIN 4815. No lo pegues en la heladera.',
      'El de instalador: PIN 4815. Silencio.',
      'PIN 4815. Cuarenta y ocho, quince.',
      'PIN 4815. Si lo decís fuerte, lo cambio.',
      'Anotá: PIN 4815. Y después comete el papel.',
      'PIN 4815. Cuatro, ocho, uno, cinco.',
    ],
  },

  // 5 · Firmware (giro narrativo)
  {
    dato: 'firmware v2.3.1',
    aceptar: ['2.3.1'],
    signos: '.',
    errores: ['firmware v2.1.3', 'firmware v3.2.1', 'firmware v2.3.7', 'firmware v2.31', 'firmware v2.8.1', 'firmware v1.3.2'],
    animoMinimo: 55,
    requiereRelacion: true,
    clave: 'firmware',
    tomasVago: [
      'Rubén, ¿le instalamos la versión de prueba por 30 días?',
      'Entendí "firme aquí". ¿Dónde firma el cliente?',
      '¿Esto se arregla con una actualización o con una patada?',
      'Rubén, la puerta dice "actualizando" desde las nueve y media. ¿Aplaudimos?',
      'Descargando internet completo. Falta un poquito.',
      '¿El cerebrito de la cerradura necesita vacaciones, Rubén?',
      'Rubén, ¿qué le ponemos adentro para que obedezca?',
    ],
    tomasPreciso: [
      'Rubén, ¿qué firmware hay que instalar?',
      '¿Cuál es la versión de firmware que destraba la puerta?',
      'Consulta concreta: ¿versión de firmware, completa?',
      'Rubén, dictame el firmware correcto, número por número.',
      '¿Qué firmware estable le cargamos a la cerradura?',
      'Rubén, el firmware que abre la puerta. ¿Qué versión?',
    ],
    tomasPapelito: [
      'Papelito urgente: "{papelito}" Rubén, ¿qué firmware es?',
      'Leyendo: "{papelito}" ¿Cuál es el firmware, Rubén?',
      '"{papelito}" Entendido. Rubén, ¿versión de firmware?',
      'El cliente adjuntó esto: "{papelito}" ¿Qué firmware instalamos?',
      'Reconocimiento exitoso: "{papelito}" Rubén, dictame el firmware.',
      'Último aviso de papel: "{papelito}" ¿Qué firmware va?',
    ],
    tomasAnota: [
      'Anotado. No desenchufe nada, por favor.',
      'Cargado en la planilla. Barra de progreso imaginaria al 99.',
      'Listo. Transcribí con todo mi procesador.',
      'Guardado. Este es el último, no quiero fallar.',
      'Anoté. Cliente, mire bien los puntitos.',
      'Versión registrada. Eso creo que dijo.',
    ],
    gerardoNo: {
      alta: [
        'Versión de prueba no. Nombrá lo que querés actualizar.',
        'Se firma después. Preguntá por el software de adentro.',
        'Patada no. Actualización sí. ¿Cuál? Preguntá bien.',
        'Aplaudir no sirve. Ya lo intenté.',
        'Vacaciones necesito yo. Sé más preciso.',
        'Mm. Lo de adentro tiene nombre. Usalo.',
      ],
      media: [
        'Eso no. Lo que va grabado en el chip.',
        'Dale, que cierro y la puerta sigue igual.',
        'Hogarín, preguntá como la gente.',
        'No voy a flashear nada a ciegas.',
        'Con respeto y con precisión, por favor.',
        'Me estás gastando la última vida del sábado.',
      ],
      baja: ['No.', 'Desinstalado.', 'Me fui.', 'Reiniciando mi humor.', 'Sin soporte.', 'Basta, aparato.'],
    },
    // Versión fría (relación < 50): el dato sale, la historia no.
    gerardoSi: [
      'Firmware v2.3.1. Y no preguntes quién lo escribió.',
      'Firmware v2.3.1. Instalalo y desaparecé.',
      'Es el firmware v2.3.1. No hay más charla.',
      'Firmware v2.3.1. Alguien se esmeró; vos no lo valorás.',
      'Firmware v2.3.1. Tomá y cerrá el ticket.',
      'Firmware v2.3.1. Hasta acá llega mi amabilidad.',
    ],
    // Relación ≥ 50: el parche que Rubén escribió por su viejo.
    giro: {
      lineas: [
        'Esa versión… Pará. ¿Vos estás en pantuflas? ¿Te dejó afuera tu propia puerta?',
        'A mi viejo le pasó lo mismo. Julio, tres grados, en pantuflas, esperando un técnico que nunca fue. Esa noche escribí el parche yo.',
        'Firmware v2.3.1. Le puse apertura de emergencia. Instalalo, y la próxima salí con medias.',
      ],
      tomas: [
        // después de "¿Vos estás en pantuflas?"
        [
          'Confirmo pantuflas, Rubén. Modelo con forma de oso.',
          'El cliente asiente, Rubén. También tirita.',
          'Sensor de temperatura: pies fríos. ¿Por qué preguntás?',
          'Sí, afuera desde la basura de la mañana.',
          'Rubén, es la primera vez que preguntás algo personal.',
          'El cliente levanta un pie. Se ve la pantufla.',
        ],
        // después de la historia del viejo
        [
          'Rubén, detecto humedad en tus sensores oculares.',
          'Eso no estaba en el manual, Rubén.',
          'Buscando "cómo abrazar a un técnico". Sin resultados.',
          'No sabía, Rubén. Bajo la musiquita de espera.',
          'Procesando emoción. Esta vez no la transcribo mal.',
          '¿Tu viejo está bien ahora? ¿Le instalaste el parche?',
        ],
      ],
    },
  },
];

const REACCIONES: Reacciones = {
  mate: [
    'Ahh. Esto tiene más voltaje que la fuente del router.',
    'Gracias. Me volvió la señal. Preguntá.',
    'Taurina nivel 2. Ahora sí compilo.',
    'Uh, está helada. Mirá vos, un cliente con criterio.',
    'Dale, que con esto aguanto hasta las 13.',
    'Reinicio completo. ¿Qué necesitabas?',
    'Con esto resuelvo tickets del año pasado.',
  ],
  derrame: [
    '¡El router! ¡Me mojaste el router!',
    'Ahora las lucecitas parpadean en un idioma nuevo.',
    'Eso no es resistente al agua. Nada acá lo es.',
    'Se cayó la WiFi del local. Felicitaciones.',
    'Traé arroz. Mucho arroz.',
    'El teclado quedó pegajoso hasta la próxima década.',
  ],
  rechazoOk: [
    'Bien visto. Hogarín, andá a calibrar ese micrófono.',
    'Menos mal. Si aplicábamos eso, abría la puerta del vecino.',
    'Eso no fue lo que dije. Buen ojo.',
    'Un cliente que lee antes de aceptar. Increíble.',
    'Correcto, estaba mal. Hogarín, qué papelón.',
    'Así se hace: verificar antes de aplicar.',
  ],
  selloMal: [
    'Aplicaste cualquier cosa. Ahora la heladera pide la clave.',
    '¿Ni lo miraste? Tengo que volver atrás la configuración.',
    'Config inválida. Se prendieron todas las luces.',
    'Aceptaste sin leer, como los términos y condiciones.',
    'Eso estaba mal transcripto y le diste para adelante.',
    'Acabás de prender el riego de un desconocido.',
  ],
  rechazoMal: [
    'Estaba bien. ¿Para qué lo descartás?',
    'Esa configuración andaba. No toques lo que anda.',
    'Estaba perfecto. Anotá la fecha, Hogarín acertó.',
    'Descartaste el dato bueno. Qué talento.',
    '¿Qué tenía de malo? Contá. Nada.',
    'Era correcto. Ahora lo cargamos otra vez.',
  ],
  repite: ['Te lo repito: {dato}.', 'De nuevo: {dato}.', 'Prestá atención: {dato}.', 'Reenvío el mensaje: {dato}.', 'Otra vez, despacio: {dato}.', 'Lo dicto de vuelta: {dato}.'],
  faltaAnimo: [
    'Sé la respuesta, pero me quedé sin batería.',
    'Buena pregunta. Sin energizante no la proceso.',
    'Te escuché. Mi cerebro está en modo ahorro.',
    'Preguntaste bien. Traé una lata y hablamos.',
    'El dato lo tengo. Las ganas, no.',
    'Estoy al 3 por ciento. Cargame con algo frío.',
  ],
  faltaRelacion: [
    'Ese dato es para clientes que me tratan bien.',
    'Después de cómo venimos, abrí un ticket.',
    'No me caés. Mi soporte premium está cerrado.',
    'Con vos no me sale ser amable. Remontala.',
    'Primero me hacés renegar y ahora querés lo último.',
    'Ganate la actualización, campeón.',
  ],
};

// --- personajes y energizante -------------------------------------------------

const HOGARIN: PersonaSpec = {
  skin: '#bcd6e4', skinShade: '#93b4c8', hair: '#35d6c8', shirt: '#e07a30', shirtDark: '#b85f20',
  lanyard: true,
};
const RUBEN: PersonaSpec = {
  skin: '#d49a72', skinShade: '#b67f58', hair: '#8f8f96', shirt: '#2f7d6d', shirtDark: '#235f52',
  glasses: true, lanyard: true,
};

function drawLata(c: CanvasRenderingContext2D) {
  // tapa y anilla
  rect(c, '#9fb0b8', 5, 5, 8, 2);
  rect(c, '#eceff1', 7, 4, 4, 1);
  // cuerpo
  rect(c, '#cfd8dc', 4, 7, 10, 1);
  rect(c, '#1f2438', 4, 8, 10, 15);
  rect(c, '#34406a', 5, 8, 3, 15);
  rect(c, '#12162a', 12, 8, 2, 15);
  rect(c, '#cfd8dc', 4, 23, 10, 1);
  // rayo
  rect(c, '#7dff5a', 9, 10, 3, 2);
  rect(c, '#7dff5a', 8, 12, 3, 2);
  rect(c, '#7dff5a', 7, 14, 5, 2);
  rect(c, '#7dff5a', 8, 16, 3, 2);
  rect(c, '#7dff5a', 7, 18, 2, 2);
}

// --- el escenario -------------------------------------------------------------

export const CASAVIVA: Escenario = {
  id: 'casaviva',
  titulo: 'Soporte CasaViva',
  descripcion: 'Tu casa inteligente te dejó afuera. Configurá la cerradura antes del cierre.',
  historia: HISTORIA,
  finales: FINALES,
  sabio: { nombre: 'Rubén', color: '#7fe0b0', sprite: RUBEN },
  pasante: { nombre: 'Hogarín', color: '#ffb066', sprite: HOGARIN },
  recurso: {
    nombre: 'energizante',
    etiqueta: 'LATA',
    boton: 'SERVIR LATA',
    celu: 'SERVÍ LA LATA',
    consejo: 'Rubén se está por ir. Servile ENERGIZANTE: inclinalo entre 15° y 35° durante 1 segundo.',
    toasts: {
      servido: 'Rubén toma energizante: +paciencia',
      derramado: '¡Mojaste el router! −paciencia, −1 lata',
      sinStock: 'No quedan latas en este paso',
    },
    capacitacion: {
      titulo: 'SERVIR ENERGIZANTE',
      texto: 'Inclinalo como si sirvieras una lata en un vaso. Mantenelo entre 15° y 35° durante 1 segundo. Si te pasás de 35°, mojás el router.',
    },
    dibujar: drawLata,
    color: 0x5ad13c,
  },
  textos: {
    lugar: 'Servicio Técnico Oficial CasaViva',
    cartel: 'SOPORTE CASAVIVA',
    tramo: 'Paso',
    tramos: 'Pasos',
    superado: 'Paso configurado',
    jugar: '5 pasos para abrir tu puerta antes de que cierre el servicio técnico.',
    planilla: 'CONFIG',
    sellado: 'APLICADA',
    rechazado: 'DESCARTADA',
    empezar: 'entrar al servicio técnico',
    empezarCelu: '¡AL MOSTRADOR!',
    capacitacion: {
      papelito: 'Empujá el celular hacia adelante, como si tiraras un papelito. Le da una pista a Hogarín cuando entiende cualquier cosa, pero cuesta un poco de paciencia.',
      sellar: 'Golpeá hacia abajo, como si dieras Enter con el puño. Así aplicás la configuración que Hogarín anotó.',
      rechazar: 'Sacudí el celular de lado a lado, como diciendo "no". Así descartás la configuración cuando no coincide con lo que dijo Rubén.',
      resumen:
        'Capacitación completa.\n\nRegla de oro: Hogarín transcribe MAL.\nAntes de aplicar, compará cada número y cada barra con lo que dijo Rubén.\n\nSi Rubén se impacienta, servile un energizante.\nSi Hogarín está perdido, tirale un papelito.',
    },
  },
  simple: {
    consejos: [
      'Hogarín se confunde: lanzale un papelito. Después compará los números.',
      'Cuidá las latas: tenés 3 por paso.',
      'Cada barra cuenta. Leé la planilla despacio antes de aplicar.',
      'Se hace tarde: mirá el reloj. A las 13:00 cierran.',
      'Rubén ayuda a quien le cae bien. Tratalo con cuidado.',
    ],
    recursoConsejo: 'Rubén se va. Servile una LATA: inclinalo entre 15° y 35°.',
    recursoCapacitacion: 'Inclinalo como si sirvieras una lata. Entre 15° y 35°, un segundo. Si te pasás, mojás el router.',
    capacitacion: {
      papelito: 'Empujá el celular hacia adelante, como si tiraras un papelito. Le da una pista a Hogarín. Cuesta un poco de paciencia.',
      sellar: 'Golpeá hacia abajo, como si dieras Enter con el puño. Así aplicás lo que anotó Hogarín.',
      rechazar: 'Sacudí el celular de lado a lado, diciendo "no". Así descartás la configuración.',
      resumen:
        'Capacitación completa.\n\nHogarín transcribe MAL.\nAntes de aplicar, compará cada número con lo que dijo Rubén.\n\nSi Rubén se impacienta, servile una lata.\nSi Hogarín se pierde, tirale un papelito.',
    },
  },
  casos: CASOS,
  guion: { ventanillas: VENTANILLAS, reacciones: REACCIONES },
};
