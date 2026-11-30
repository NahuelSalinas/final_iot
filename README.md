# Mesa de Entradas

> Un juego de ventanilla donde el celular es tu mano. Ganás el trámite manipulando una conversación que no es tuya.

Proyecto final de la materia **Internet de las Cosas (IoT)**.

## Integrantes

| Nombre |
|---|
| Balbi, Arturo |
| Dávalos, Nicolás |
| Meza, Gabriel |
| Salinas, Nahuel |

---

## 1. Idea en una línea

Juego web de un solo jugador, inspirado en *Papers, Please*, donde la PC muestra la oficina y el **celular del jugador, vinculado con un QR y sin instalar nada, funciona como control por movimiento** (giroscopio y acelerómetro, al estilo Wii). Dos personajes conversan en el mostrador: uno tiene el dato que necesitás y el otro tiene que pedirlo. El jugador no controla la charla; la **influye**.

## 2. Historia

### Premisa (historia por defecto: *El kiosco de Nelly*)

Heredaste el **kiosco de tu abuela Nelly**, en el barrio desde hace 40 años. Para escriturarlo a tu nombre necesitás el **Certificado de Libre Deuda**, y el plazo vence **mañana a las 13:00**. Si no llega a tiempo, el local pasa a remate municipal.

Vas a la Municipalidad de *Villa Expediente*. Hay una sola ventanilla abierta, la **Mesa de Entradas**, y nadie te va a explicar nada.

### Personajes (Nelly)

| Personaje | Rol | Personalidad |
|---|---|---|
| **Gerardo**, el Funcionario | Tiene todos los datos del trámite | Desganado, monosilábico, siempre "a punto de irse". Se ablanda con el mate y las buenas formas. Detesta las preguntas vagas. |
| **Tomás**, el Pasante | Debe pedirle los datos a Gerardo en tu nombre | Bien intencionado pero colgado. Confunde formularios, repite preguntas, se distrae. Es quien termina escribiendo en la planilla. |
| **Vos** | Ciudadano en la fila | Mudo. Solo actuás con gestos del celular. |

### Historias disponibles

Las historias son intercambiables: cada una trae sus personajes, textos, arte y finales, y se elige en **Menú → Ajustes → HISTORIA** (o con `?escenario=<id>`). La mecánica es la misma en las tres.

| Id | Historia | Sabio y pasante | Recurso | Para quién |
|---|---|---|---|---|
| `nelly` | **El kiosco de Nelly** | Gerardo y Tomás | Mate | Historia principal, con el giro de la ventanilla 5 |
| `casaviva` | **Soporte CasaViva** | Rubén (técnico nivel 2) y Hogarín (asistente de voz que transcribe mal) | Energizante | Temática IoT: tu casa inteligente te dejó afuera |
| `veterinaria` | **Veterinaria La Pulga** | Dra. Rufina y Lalo (voluntario de 15 años) | Croquetas para Michi | Pensada para chicos: frases simples y finales amables |

### Ranking, base de datos y avisos

Al terminar una partida se anotan 3 iniciales inclinando el celular (sello confirma, rechazo borra), al estilo arcade. El juego manda las **estadísticas** de la partida a `POST /api/score`; el **servidor calcula el puntaje** (`src/shared/score.ts`), la guarda en **Neon (Postgres)** y devuelve el top 10. `GET /api/ranking` alimenta la página `/ranking.html`, pensada para proyectar en la demo.

Si la partida entra al top 10, el servidor llama a un **webhook de Make** que envía un aviso por **Telegram** (no se corre nada en la PC). Sin `DATABASE_URL` el juego funciona igual, solo sin ranking.

Puesta en marcha (una sola vez):

1. Crear un proyecto en Neon y correr `db/schema.sql` en su SQL Editor.
2. Poner `DATABASE_URL` en `.env.local` (y como variable de entorno en Vercel).
3. En Make: escenario con módulo **Webhooks → Custom webhook** y un módulo **Telegram Bot → Send a Text Message or a Reply**. Poner la URL del webhook en `MAKE_WEBHOOK_URL`. El payload trae `iniciales`, `puntaje`, `posicion`, `final`, `tramos`, `segundos`, `esRecord` (un *router* puede mandar un mensaje distinto si `esRecord` es true) y `escenario` (el id de la historia).

Puntaje: 1000 por ventanilla, +10 por punto de relación, +150 por rechazo acertado, +2 por segundo sobrante al ganar, bonus por final (Escritura firmada +2000, Por el pelo +500), y resta por sellos mal (−100), rechazos de más (−75), mates derramados (−50) y papelitos (−30).

### Estructura: 5 ventanillas = 5 "tramos" del trámite

Cada tramo es un caso corto (2 a 4 minutos) con un **dato secreto distinto** que el sabio conoce y el pasante debe anotar. En Nelly:

1. **Formulario correcto** (el número y la letra).
2. **Oficina y piso** donde se firma.
3. **Sello requerido** y de qué área.
4. **Horario de atención** de esa oficina (casi siempre es "una ventana de 20 minutos").
5. **Expediente madre**: el dato final, que solo se obtiene si la relación con Gerardo es buena.

### Giro narrativo

En el tramo 5 de Nelly se revela que Gerardo **tomaba mate con tu abuela Nelly** todas las tardes frente al kiosco, y que su desgano es en parte porque la extraña. Si lo tratás bien durante los tramos anteriores (mate bien servido, no interrumpirlo de más), él mismo te da el dato y un favor extra. Si lo irritaste, hay que ganárselo de otra forma.

### Finales (Nelly)

| Final | Condición |
|---|---|
| **Escritura firmada** | Las 5 ventanillas superadas y relación con Gerardo ≥ 50 al terminar. Revela que le fiaba alfajores a Nelly. |
| **Por el pelo** | Las 5 ventanillas superadas pero con relación < 50 al terminar. Sello a las 12:59 y sin cariño. |
| **Vuelva mañana** | La paciencia de Gerardo llega a 0 en cualquier ventanilla. |
| **Se acabó la hora** | El reloj marca las 13:00. |

Las otras dos historias tienen cuatro finales propios con la misma lógica. El tono es **humor cotidiano rioplatense** (mate, "vuelva mañana", "falta un sello"), con exageración leve. Veterinaria es amable a propósito: nadie "pierde" de forma triste.

---

## 3. Cómo se juega

### Flujo

1. Abrís el juego en la PC. La **pantalla de título** queda viva (oficina de fondo, reloj, QR con el código de sala y el top 5) mientras nadie juega.
2. Escaneás el QR con el celular (misma red WiFi), tocás **Conectar** y aceptás los permisos de movimiento. Al conectar, la PC pasa al **menú**: **JUGAR · CÓMO SE JUEGA · AJUSTES · RANKING**. Se recorre inclinando el celular (sellar elige, rechazar vuelve) o con teclado.
3. **Historia** (3 tarjetas) y **capacitación**: solo en el primer JUGAR de la sesión. El juego te enseña cada gesto y no avanza hasta que lo hacés. Si un gesto no sale, hay un botón en el celular y una tecla en la PC.
4. Cinco ventanillas. En cada una, el pasante le pregunta cosas al sabio. Cuando el sabio dice el dato (la línea queda marcada con ★), el pasante lo anota en la **planilla**.
5. **Vos decidís**: si lo anotado coincide con lo que dijo el sabio, **sellás**; si no, **rechazás**. El pasante se equivoca a propósito algunas veces, y esa es la mecánica central.
6. Al terminar: iniciales, tabla de posiciones y **SELLAR otra vez · RECHAZAR menú**.

### Acciones

| Acción | Gesto | Botón del celular | Tecla | Efecto |
|---|---|---|---|---|
| **Servir recurso** (mate, energizante o croquetas) | Inclinar entre 15° y 35° durante 1 s | SERVIR MATE (o el de la historia) | M | +12 paciencia, el sabio más blando 25 s, +relación. Gasta una cebada. Pasarte de 35° lo derrama (−5 paciencia, −relación, se pierde la cebada). |
| **Papelito** | Empujón hacia adelante | PAPELITO | F | Pista para el pasante: +25 de atención. Cuesta 3 de paciencia. Cantidad limitada por ventanilla. |
| **Sellar** | Golpe seco hacia abajo | SELLAR | T / Espacio / Enter | Aprueba la planilla. Si el dato es correcto, pasás de ventanilla; si no, −15 paciencia y −relación. |
| **Rechazar** | Sacudir de lado a lado | RECHAZAR | R | Devuelve la planilla. Bien hecho si estaba mal anotada (+relación, el pasante reintenta). Si estaba bien: −10 paciencia y −relación. |
| **Pausa** | (no hay gesto) | PAUSA | P / Esc | Pausa o sigue la partida. Ver abajo. |

### Modo chicos

**Ajustes → MODO CHICOS** (o `?chicos=1` para una visita). Pensado para los chicos que todavía no leen bien:

- Texto ×1,3 en el diálogo, la barra de consejo y la planilla. En la planilla, íconos grandes **🟢 ✔ SELLAR** y **🔴 ✘ RECHAZAR** además del color.
- La paciencia baja más despacio (×0,6), +2 cebadas y +1 papelito por ventanilla, y las penalidades valen la mitad.
- Las voces quedan prendidas (V y el ajuste no las apagan), y el narrador lee la historia, la capacitación y la barra de consejo.
- Veterinaria tiene frases de 12 palabras o menos.

### Pausa y celular desconectado

- **Pausa:** P o Esc en la PC, o el botón **PAUSA** del celular. Opciones SEGUIR / MENÚ. Mientras está en pausa no corren el reloj, la paciencia, los turnos ni los avisos, y la voz se corta (la línea cortada se repite al seguir).
- **Latido:** el celular manda un ping cada 1 s y la PC contesta. Si la PC no oye al celular (ni sensores ni ping) por 3 s, pausa sola. Si el celular no oye a la PC por 5 s, vuelve a entrar solo a la misma sala, sin recargar.
- **Corte en la partida:** aparece "CELULAR DESCONECTADO" con el código y el QR para volver a entrar, o SEGUIR CON TECLADO / MENÚ. Al volver, cuenta 3 s, recalibra y sigue.
- **Importante:** la reconexión necesita **internet**, porque la señalización de PeerJS está en la nube. La red local sola no alcanza para volver a entrar.

### Ritmo de lectura

El texto se escribe en pantalla a unos 34 caracteres por segundo y, al terminar, la conversación espera una pausa proporcional al largo de la línea (mínimo 2 s) antes de que hable el otro. Con voz, el turno siguiente espera a que termine la voz y la pausa de lectura. Mientras se lee, la paciencia baja a la mitad de velocidad, para no castigar al jugador por leer.

### Voces

Las voces son las del navegador (Web Speech API), sin servicios externos. Cada personaje tiene su perfil (sabio grave y lento, pasante agudo y rápido, narrador neutro). **Para la demo, usar Edge**: trae voces argentinas gratis. Sin voces en español el juego sigue igual, sin leer en voz alta. El celular nunca habla.

### Qué se ve en pantalla

- **Panel superior:** paciencia del sabio, atención del pasante, cebadas y papelitos que quedan, y el **reloj**: arranca 11:00 y la Municipalidad cierra a las 13:00.
- **Cuadro de diálogo:** las últimas líneas de la charla, con colores por personaje y el **objetivo** de la ventanilla arriba. Nada desaparece de golpe.
- **Barra de consejo:** una línea que dice qué conviene hacer ahora.
- **Planilla:** cuando el pasante anota algo aparece una tarjeta al centro con lo anotado y las dos opciones.
- **Celular:** muestra la misma instrucción en grande, confirma cada gesto con un destello de pantalla (y vibra donde el sistema lo permite, en Android) y tiene los botones de respaldo.

### Dificultad creciente de verdad

| Ventanilla | Decaimiento de paciencia | Prob. de que el pasante anote mal | Papelitos | Cebadas |
|---|---|---|---|---|
| 1 · Formulario | 0,4 /s | 100 % (se usa para enseñar) | 3 | 3 |
| 2 · Oficina y piso | 0,5 /s | 60 % | 2 | 3 |
| 3 · Sello | 0,6 /s | 70 % | 3 | 3 |
| 4 · Horario | 0,7 /s | 75 % | 3 | 3 |
| 5 · Expediente madre | 0,8 /s | 80 % | 3 | 3 |

Además, el sabio exige más ánimo para hablar en cada ventanilla, y en la última **solo colabora de verdad si la relación con él es buena** (≥ 50). El reloj es global: 13 minutos reales (780 s) equivalen a las 2 horas de la oficina. Veterinaria es más fácil a propósito (menos desgaste, menos errores).

### Teclado y parámetros

**Teclas en la PC:**

| Tecla | Qué hace |
|---|---|
| T / Espacio / Enter | Sellar (y elegir en menús y pausa) |
| R | Rechazar (y volver en menús) |
| F | Papelito |
| M | Servir el recurso |
| ← / → | Inclinar sin celular; mover en menús y pausa |
| P / Esc | Pausa (en la historia, Esc vuelve al menú) |
| V | Voces sí / no |
| S | Efectos de sonido sí / no |

**Parámetros de URL** (se pueden combinar; los que dicen "esta visita" no se guardan):

| Parámetro | Efecto |
|---|---|
| `?llm=1` | Diálogos con el LLM (Groq, vía `/api/dialogue`) en vez del guion escrito. Solo vale para Nelly. Si `/api` no responde, vuelve al guion y avisa. |
| `?voz=0` | Sin voces (esta visita). |
| `?sonido=0` | Sin efectos de sonido (esta visita). |
| `?escenario=nelly` / `casaviva` / `veterinaria` | Elige la historia (esta visita). Un id desconocido se ignora. |
| `?chicos=1` | Activa el modo chicos (esta visita). |
| `?skip` | Saltea la historia y la capacitación de la primera partida. |
| `?debug` | En la PC, la consola muestra las voces elegidas y los eventos de voz. En el celular (`controller.html?debug`), muestra la inclinación en pantalla. |

Los ajustes que se cambian en el menú (voces, sonido, historia, modo chicos) se guardan en el navegador.

---

## 4. Diálogos: escritos por defecto, LLM opcional

### Por qué no un LLM como modo principal

Al principio los personajes hablaban con un LLM (Groq). Funcionaba, pero **alucinaba** (inventaba datos y formularios), **perdía el hilo** entre turnos, y dependía de internet y del WiFi del aula. Para una demo en vivo eso es un riesgo inaceptable. Por eso el modo principal son **diálogos escritos**: el motor (`src/host/guion.ts`) elige la frase según el estado del juego (paciencia, relación, si hubo mate reciente, qué anotó el pasante), con bolsas barajadas para no repetir una frase hasta agotarla.

El LLM queda como opción: con `?llm=1` las respuestas salen de `/api/dialogue`, con el dato validado por código y no por el modelo. Si el servicio cae, el juego vuelve al guion y avisa en pantalla.

### Qué decide el motor (no el texto)

- El dato secreto vive en el guion y en el estado del juego.
- El sabio "revela" solo si se cumplen condiciones del tramo (pregunta precisa, ánimo mínimo, mate reciente).
- El éxito se comprueba comparando lo que el pasante **escribe en la planilla** contra el dato real, con una comparación normalizada.
- Los efectos de los gestos sobre el ánimo se calculan localmente, sin pasar por ningún modelo.

### Modo LLM (opcional, `?llm=1`)

Cada turno devuelve el texto del personaje y un bloque de control (`[[animo:-5|revela:false]]`) que el motor lee para cambiar el estado. Modelo: **Groq** (`openai/gpt-oss-120b` por defecto; `GROQ_MODEL` para cambiarlo), desde una función serverless para no exponer la API key. Respuestas cortas (1 a 2 frases).

---

## 5. Arquitectura

```
┌──────────────┐   WebRTC DataChannel   ┌──────────────┐
│  Celular     │ ─────────────────────▶ │     PC       │
│  (control)   │   orientación @ 60 Hz  │   (juego)    │
└──────────────┘                        └──────┬───────┘
        ▲                                      │ HTTPS
        │ QR con código de sala                ▼
        │                              ┌──────────────┐
   señalización                        │ Funciones    │──▶ Neon (ranking)
   (PeerJS, en la nube)                │  (api/)      │──▶ Make ──▶ Telegram
                                       └──────────────┘
```

### Stack

| Capa | Tecnología |
|---|---|
| Juego (PC) | Vite + TypeScript + Phaser |
| Control (celular) | Página web liviana (`controller.html`), JS plano, `DeviceOrientationEvent` / `DeviceMotionEvent` |
| Conexión | **WebRTC DataChannel** (PeerJS para la señalización) |
| Diálogos | Guion escrito (motor propio); LLM opcional con Groq |
| Ranking | Neon (Postgres) vía funciones `api/` |
| Avisos | Make (webhook) → Telegram |
| Audio | Web Audio API (efectos sintetizados) y Web Speech API (voces del navegador) |

---

## 6. Prioridad: baja latencia

La latencia se trata como requisito de diseño. Se separan **dos tipos de interacción**, con presupuestos distintos. **Son objetivos de diseño:** las mediciones reales de cada tramo están en la sección de ensayos de `docs/DEMO.md`.

### Presupuesto

| Camino | Objetivo | Cómo se logra |
|---|---|---|
| Gesto → reacción visual | **< 50 ms** | Datos por WebRTC peer-to-peer, sin pasar por servidor. El efecto (derramar, sellar) se calcula **localmente** en la PC. |
| Orientación continua | 60 Hz | Canal **no ordenado** (`ordered: false`): un paquete perdido no frena a los siguientes, y en la PC se descarta lo que llega más viejo que lo ya visto. PeerJS no permite fijar `maxRetransmits`, así que los reintentos del canal siguen activos. |
| Gesto → confirmación en el celular | Inmediata | El celular destella la pantalla al llegar cada confirmación, sin depender de la vibración (iOS no vibra). |
| Corte de red | Pausa en ~3 s | Latido de 1 s entre celular y PC (ver "Pausa y celular desconectado"). |

### Tácticas

1. **Los gestos nunca esperan al diálogo.** El mate, el sello y el rechazo afectan al estado al instante; el texto llega después.
2. **Texto con máquina de escribir.** El texto aparece apenas está listo, sincronizado con la voz cuando hay voz.
3. **Latencia simulada de diálogo** de 300 a 750 ms, para que el personaje "piense" sin trabar la escena.
4. **Cuota de datos mínima.** El celular manda un paquete compacto de orientación, no objetos grandes.
5. **Conexión que se recupera sola.** Si el celular se corta, la PC pausa y el celular vuelve a entrar a la misma sala.

---

## 7. Requisitos y riesgos técnicos

| Riesgo | Mitigación |
|---|---|
| iOS exige HTTPS y un toque para dar permiso a los sensores | Botón "Conectar" explícito. Desarrollo con túnel HTTPS. Producción en Vercel. |
| El celular se bloquea y se cortan los sensores | Wake Lock API activa durante la partida. |
| El giroscopio deriva | Calibración al conectar y al volver de un corte, y botón "recentrar" en el celular. |
| La WiFi del lugar de la demo bloquea el P2P | Probar en la red de la demo **antes** de presentar. La reconexión necesita internet (PeerJS en la nube). |
| Un LLM que inventa datos | El modo principal es el guion escrito. El LLM es opcional y el dato se valida por código. |
| Sin voces en el navegador | El juego sigue sin voz, con todo el texto en pantalla. |
| Android y iOS se comportan distinto | Confirmación visual (destello) además de la vibración. Probar en al menos un dispositivo de cada sistema. |

---

## 8. Conexión con la materia (IoT)

- El **celular es un dispositivo IoT**: sensores de movimiento transmitiendo en tiempo real.
- Protocolos y transporte: **WebRTC DataChannel** con modos fiable y no fiable, señalización por PeerJS, latido entre los dos extremos y reconexión automática.
- Tema de la materia a evaluar: latencia, pérdida de paquetes y frecuencia de muestreo. Se pueden **medir y documentar** los tiempos reales del proyecto.
- Calibración y manejo de la deriva de sensores inerciales.
- Telemetría: cada partida se guarda en Neon y el aviso llega a Telegram vía Make.

---

## 9. Decisiones y cuestiones abiertas

### Decididas

| Tema | Decisión |
|---|---|
| Estilo visual | **Pixel art**, sprites chicos y paleta acotada para mantener cohesión. |
| Diálogos | **Escritos** como modo principal; LLM opcional con `?llm=1` (el LLM alucinaba y perdía el hilo). |
| Voces | Voces del navegador (Web Speech API), sin servicios externos. Se apagan con V o `?voz=0`. |
| Dificultad | **Creciente por ventanilla**, sin selector. |
| Idioma | **Español rioplatense fijo** (voseo, mate, modismos). |

### Abiertas

- Privacidad: qué datos viajan por la red y qué se guarda (hoy: las estadísticas de la partida y las iniciales, nada más).
- Medir la latencia y la duración real de una partida en el aula.

---

## 10. Cómo correrlo

```bash
npm install
cp .env.example .env.local   # completar GROQ_API_KEY (solo servidor; también se lee de .env)
```

| Comando | Para qué |
|---|---|
| `npm run dev` | Servidor con **HTTPS** (certificado autofirmado) en `https://<IP-de-tu-PC>:5173`. Es el que hay que usar con un celular real. La primera vez el celular pedirá aceptar el certificado. Sirve también las funciones de `api/` (LLM) sin necesidad de Vercel. |
| `npm run dev:http` | Mismo servidor sin HTTPS, en el puerto 5174, para probar en el navegador de la PC. |
| `npm run build` | Typecheck y build de producción. |

Para producción, las carpetas `api/` se despliegan tal cual como funciones serverless en Vercel. Variables de entorno: `GROQ_API_KEY` (solo para `?llm=1`), `DATABASE_URL`, `MAKE_WEBHOOK_URL` y `MAKE_WEBHOOK_KEY` (opcionales, ver `.env.example`).

**Para jugar:** abrir la PC en `/`, escanear el QR con el celular (misma red WiFi) y tocar **Conectar**. Sin celular, en el título se entra con **Enter** y se juega con el teclado (ver la tabla de teclas).

### Estructura

```
index.html, controller.html     entradas de la PC y del celular
ranking.html                    página pública del ranking (para proyectar)
src/shared/protocol.ts          mensajes, constantes de red y latido
src/shared/score.ts             estadísticas y fórmula del puntaje
src/shared/dialogue.ts          cliente del LLM (solo con ?llm=1)
src/controller/main.ts          sensores, permisos, Wake Lock, envío, destello y latido del celular
src/host/main.ts                arranque de la PC, teclas V/S, parámetros de URL
src/host/net.ts                 receptor WebRTC (PeerJS), latido y descarte de paquetes viejos
src/host/input.ts, gestures.ts  entrada, calibración y detección de gestos
src/host/title.ts               pantalla de título (oficina viva, QR, top 5)
src/host/menu.ts                menú, ajustes, ranking y cómo se juega
src/host/navegacion.ts          navegación por inclinación y teclado en los menús
src/host/ajustes.ts             ajustes del jugador, modo chicos, historia y localStorage
src/host/oficina.ts             decorado animado de la oficina (título y menús)
src/host/intro.ts               historia y capacitación interactiva
src/host/scene.ts               la ventanilla: HUD, diálogo, planilla, finales
src/host/pausa.ts               overlay de pausa y de celular desconectado
src/host/conversation.ts        motor de la partida: turnos, recursos, dificultad, reloj
src/host/guion.ts               motor de diálogos escritos (modo principal)
src/host/textos.ts              textos fijos del motor (normal y modo chicos)
src/host/escenarios/            historias: tipos.ts, index.ts (registro), nelly.ts, casaviva.ts, veterinaria.ts
src/host/voz.ts                 voces del navegador por personaje
src/host/puntaje.ts             pantalla de iniciales y tabla de fin de partida
src/host/reloj.ts               el reloj de la oficina (11:00 a 13:00)
src/host/phone.ts               vista del celular en pantalla
src/host/qr.ts                  código QR de la sala
src/host/art.ts, audio.ts       arte pixel art y sonido generados en código
src/host/boot.ts, ui.ts         carga de la escena y piezas de interfaz
api/dialogue.ts, api/check.ts   funciones del LLM (solo con ?llm=1): diálogo y validación
api/_cases.ts, api/_prompts.ts  casos y prompts del modo LLM (solo Nelly)
api/_llm.ts, api/_guard.ts      cliente de Groq y límite de ritmo
api/score.ts, api/ranking.ts    guardar partida (Neon + aviso a Make) y top
api/_db.ts                      conexión a Neon
db/schema.sql                   esquema de la base
docs/DEMO.md                    guion de la demo y ensayos previos
docs/SPRINTS-PRESENTACION.md    plan de sprints y notas de cada uno
docs/PLAN-MEJORAS.md            plan de mejoras pendiente
```

### Estado

Hecho:
- Conexión por QR, sensores a 60 Hz por canal no ordenado, calibración y detección de gestos.
- **Título vivo** con QR, código de sala y top 5; **menú** con JUGAR, CÓMO SE JUEGA, AJUSTES y RANKING, manejable con gestos y con teclado.
- **Introducción y capacitación interactiva** (historia en 3 tarjetas, pasos que exigen hacer cada gesto), solo en el primer JUGAR de la sesión.
- **5 ventanillas jugables**, 4 finales, reloj global, relación con el sabio, en cada una de las tres historias.
- **Decisión real:** el pasante se equivoca a propósito y el jugador tiene que sellar o rechazar.
- **Diálogos escritos** como modo principal; LLM opcional con `?llm=1`.
- **Voces** por personaje (Web Speech API), con V y `?voz=0` para apagarlas. Sin voces, el juego sigue igual.
- **Historias intercambiables** (Nelly, CasaViva y Veterinaria La Pulga) desde Ajustes o `?escenario=`.
- **Modo chicos:** texto más grande, penalidades a la mitad, más recursos, voces prendidas y narración.
- **Pausa** con P, Esc o el botón PAUSA del celular, y **reconexión automática** si se corta el celular (latido de 1 s, la misma sala).
- **Celular:** confirmación con destello además de vibración, botones con íconos, sin datos de depuración salvo `?debug`.
- **Recursos finitos** (cebadas y papelitos), dificultad creciente y arte pixel art dibujado en código.

Verificado: typecheck y build; partidas con teclado en el navegador de la PC en las tres historias (Nelly completa; CasaViva y Veterinaria con los 5 tramos y los finales probados); reconexión del celular simulada con `controller.html` real en otra pestaña (WebRTC por PeerJS).

**No verificado:** nada se escuchó (las voces se probaron por eventos, no por parlante); Edge y Safari (solo se probó en Chromium de la Mac, que no trae voces es-AR); celular físico (iOS y Android: golpe, sacudida, escaneo del QR y destello); cortar el WiFi de verdad del celular y de la PC; una partida completa contra Neon con aviso real de Telegram vía Make; la duración real de una partida; el HUD a 1280×720 con la última versión.

Pendiente antes de la demo: el ensayo de `docs/DEMO.md`.
