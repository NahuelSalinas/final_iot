# Mesa de Entradas

> Un juego de ventanilla donde el celular es tu mano. Ganás el trámite manipulando una conversación que no es tuya.

Proyecto final de la materia **Internet de las Cosas (IoT)**.

| Integrantes |
|---|
| Balbi, Arturo |
| Dávalos, Nicolás |
| Meza, Gabriel |
| Salinas, Nahuel |

---

## 1. Qué es

Juego web de un solo jugador, inspirado en *Papers, Please*. La PC muestra una oficina en pixel art y el **celular del jugador, vinculado con un QR y sin instalar nada, es el control por movimiento**: se inclina para servir, se golpea para sellar y se sacude para rechazar.

En el mostrador conversan dos personajes: el **sabio** tiene el dato que necesitás y el **pasante** tiene que pedírselo y anotarlo en la planilla. El jugador no habla. **Influye** en la charla con gestos y decide si lo anotado está bien (sella) o mal (rechaza). El pasante se equivoca a propósito: esa es la mecánica central.

Hay **tres historias** con la misma mecánica, **voces** para cada personaje, un **modo chicos** para quienes todavía no leen bien, y menús que se manejan con el celular.

### Qué cambió para la entrega final

| Sugerencia / problema | Qué hicimos |
|---|---|
| Diversas historias y temáticas | Las historias son intercambiables. Además de *El kiosco de Nelly* hay **Soporte CasaViva** (temática IoT: MQTT, IP, puertos) y **Veterinaria La Pulga** (para chicos). Se eligen en Ajustes. |
| Voces para que jueguen los más chicos | Cada personaje recita sus líneas con la voz del navegador, y un narrador lee la planilla. Con el **modo chicos**, también la historia, la capacitación, los consejos y el final. |
| Mejorar los menús | El juego abre en una **pantalla de título viva** (oficina animada, QR, código de sala, top 5). Al conectar el celular se pasa a un **menú** que se recorre inclinando y se elige sellando. Hay ajustes, pausa y fin de partida con "otra vez" o "menú". |
| El LLM alucinaba y perdía el hilo | Los diálogos pasaron a ser **escritos**: un motor elige cada frase según el estado del juego. El LLM queda como opción (`?llm=1`). Ver sección 6. |
| El celular se podía desconectar sin aviso | **Latido** de 1 s entre celular y PC: el juego se pausa solo en ~3 s y el celular vuelve a entrar a la misma sala. |

---

## 2. Cómo se juega

### Flujo

1. Abrís el juego en la PC. La **pantalla de título** queda viva mientras nadie juega.
2. Escaneás el QR con el celular (misma red WiFi), tocás **Conectar** y aceptás los permisos de movimiento.
3. **Menú:** JUGAR · CÓMO SE JUEGA · AJUSTES · RANKING. Inclinar mueve, sellar elige, rechazar vuelve.
4. La primera vez: **historia** (3 tarjetas) y **capacitación**, que no avanza hasta que hacés cada gesto.
5. **Cinco ventanillas.** El pasante le pregunta al sabio. Cuando el sabio dice el dato (la línea queda marcada con ★), el pasante lo anota y aparece la **planilla**.
6. **Vos decidís:** si coincide con lo que dijo el sabio, sellás; si no, rechazás.
7. Al terminar: iniciales con el celular (estilo arcade), tabla de posiciones y **SELLAR otra vez · RECHAZAR menú**.

### Acciones

| Acción | Gesto | Botón del celular | Tecla | Efecto |
|---|---|---|---|---|
| **Servir** (mate, energizante o croquetas) | Inclinar entre 15° y 35° durante 1 s | SERVIR MATE (o el de la historia) | M | +12 paciencia, el sabio más blando 25 s, +relación. Pasarte de 35° lo derrama: −5 paciencia, −relación y se pierde la carga. |
| **Papelito** | Empujón hacia adelante | PAPELITO | F | Pista para el pasante: +25 de atención. Cuesta 3 de paciencia. |
| **Sellar** | Golpe seco hacia abajo | SELLAR ✓ | T / Espacio / Enter | Aprueba la planilla. Si el dato es correcto pasás de ventanilla; si no, −15 paciencia y −relación. |
| **Rechazar** | Sacudir de lado a lado | RECHAZAR ✗ | R | Bien hecho si estaba mal anotada (+relación, el pasante reintenta). Si estaba bien: −10 paciencia y −relación. |
| **Pausa** | — | PAUSA | P / Esc | Pausa la partida: no corren el reloj, la paciencia ni los turnos. |

Cada gesto confirmado se ve en la PC y en el celular (destello de pantalla, y vibración en Android). Sin celular se juega entero con teclado: en el título se entra con **Enter** y **← / →** inclinan. **V** prende o apaga las voces y **S** los efectos de sonido.

### En pantalla

- **Panel superior:** paciencia del sabio, atención del pasante, cargas y papelitos que quedan, y el **reloj** (11:00 a 13:00; 13 minutos reales).
- **Diálogo:** las últimas líneas, con colores por personaje y el objetivo de la ventanilla arriba.
- **Barra de consejo:** qué conviene hacer ahora.
- **Planilla:** lo que anotó el pasante, con las dos opciones.

---

## 3. Historias

Cada historia trae sus personajes, textos, arte, recurso y finales. Se elige en **Ajustes → HISTORIA** (o con `?escenario=<id>`).

| Id | Historia | Sabio y pasante | Recurso | Tono |
|---|---|---|---|---|
| `nelly` | **El kiosco de Nelly** | Gerardo (funcionario) y Tomás (pasante) | Mate | Humor rioplatense de oficina pública. Historia principal. |
| `casaviva` | **Soporte CasaViva** | Rubén (técnico nivel 2) y Hogarín (asistente de voz que transcribe mal) | Energizante | Tu casa inteligente te dejó afuera. Los datos son una IP, el puerto 1883, un topic MQTT, un PIN y un firmware: un dígito mal rompe todo. |
| `veterinaria` | **Veterinaria La Pulga** | Rufina (veterinaria) y Lalo (voluntario de 15 años) | Croquetas para Michi | Para chicos: frases de 12 palabras o menos, más fácil y con finales amables. |

### El kiosco de Nelly

Heredaste el **kiosco de tu abuela Nelly**. Para escriturarlo necesitás el **Certificado de Libre Deuda** antes de las 13:00, o el local va a remate. En la Municipalidad de *Villa Expediente* hay una sola ventanilla abierta.

- **Gerardo** tiene todos los datos. Desganado, monosilábico, siempre "a punto de irse". Se ablanda con el mate y detesta las preguntas vagas.
- **Tomás** tiene que pedírselos. Bien intencionado pero colgado: confunde formularios y se distrae.
- **Las 5 ventanillas:** formulario correcto, oficina y piso, sello requerido, horario de atención y expediente madre.
- **Giro:** en la última ventanilla se revela que Gerardo tomaba mate con Nelly todas las tardes. Si lo trataste bien, te da el dato y un favor extra.

| Final | Condición |
|---|---|
| **Escritura firmada** | 5 ventanillas y relación con el sabio ≥ 50. |
| **Por el pelo** | 5 ventanillas pero relación < 50. |
| **Vuelva mañana** | La paciencia del sabio llega a 0. |
| **Se acabó la hora** | El reloj marca las 13:00. |

Las otras dos historias tienen cuatro finales propios con la misma lógica.

### Agregar una historia

Copiar `src/host/escenarios/nelly.ts`, cambiar el contenido y sumarlo a `ESCENARIOS` en `escenarios/index.ts`. `npm run build` avisa si falta un campo. Las reglas de contenido (5 ventanillas, palabras clave, mínimo de frases) están en las notas del Sprint 4 de `docs/SPRINTS-PRESENTACION.md`.

---

## 4. Accesibilidad: voces y modo chicos

**Voces.** Son las del navegador (Web Speech API), sin servicios externos. Cada rol tiene su perfil: sabio grave y lento, pasante agudo y rápido, narrador neutro. El texto y la boca del personaje siguen a la voz, y el turno siguiente espera a que termine. **Para la demo, usar Edge**, que trae voces argentinas gratis. Sin voces en español el juego sigue igual, con todo el texto en pantalla. El celular nunca habla.

**Modo chicos** (Ajustes → MODO CHICOS, o `?chicos=1`):

- Texto ×1,3 en el diálogo, la barra de consejo y la planilla, con íconos grandes 🟢 ✔ SELLAR y 🔴 ✘ RECHAZAR.
- Textos fijos del juego en versión simple.
- El narrador lee la historia, la capacitación, los consejos y el final. Las voces quedan siempre prendidas.
- La paciencia baja más despacio (×0,6), hay +2 cargas y +1 papelito por ventanilla, y las penalidades valen la mitad.

---

## 5. Dificultad y puntaje

| Ventanilla (Nelly) | Desgaste de paciencia | Prob. de que el pasante anote mal | Papelitos | Cargas |
|---|---|---|---|---|
| 1 | 0,4 /s | 100 % (para enseñar) | 3 | 3 |
| 2 | 0,5 /s | 60 % | 2 | 3 |
| 3 | 0,6 /s | 70 % | 3 | 3 |
| 4 | 0,7 /s | 75 % | 3 | 3 |
| 5 | 0,8 /s | 80 % | 3 | 3 |

El sabio exige más ánimo para hablar en cada ventanilla, y en la última de Nelly solo colabora si la relación es buena (≥ 50). Mientras se lee una línea, la paciencia baja a la mitad, para no castigar al que lee. Veterinaria es más fácil a propósito.

**Puntaje** (lo calcula el servidor): 1000 por ventanilla, +10 por punto de relación, +150 por rechazo acertado, +2 por segundo sobrante al ganar, bonus por final (Escritura firmada +2000, Por el pelo +500). Resta por sello mal (−100), rechazo de más (−75), derrame (−50) y papelito (−30).

---

## 6. Diálogos: escritos por defecto, LLM opcional

Al principio los personajes hablaban con un LLM (Groq). Funcionaba, pero **alucinaba** (inventaba datos y formularios), **perdía el hilo** entre turnos y dependía de internet. Para una demo en vivo era un riesgo, y además impedía tener voces y partidas comparables en el ranking.

Ahora el modo principal son **diálogos escritos**. El motor (`src/host/guion.ts`) elige cada frase según el estado del juego:

- El pasante pregunta preciso si tiene atención o recibió un papelito, y divaga si no.
- El sabio suelta el dato solo si la pregunta nombra el tema y su paciencia alcanza. Si no, se niega, cada vez más cortante según baje la paciencia.
- Hay reacciones al mate servido o derramado, al papelito y a cada decisión del jugador.
- Las frases salen de bolsas barajadas: no se repiten hasta agotarse.
- Las consecuencias de cada gesto las decide el código, nunca el texto.

Con `?llm=1` (solo Nelly) las respuestas vuelven a salir del LLM vía `/api/dialogue`, con el dato validado por código. Si el servicio cae, el juego vuelve al guion y avisa.

---

## 7. El lado IoT

### Arquitectura

```
┌──────────────┐   WebRTC DataChannel   ┌──────────────┐
│  Celular     │ ─────────────────────▶ │     PC       │
│  (sensores)  │   orientación @ 60 Hz  │   (juego)    │
│              │ ◀───── latido 1 s ───▶ │              │
└──────────────┘                        └──────┬───────┘
        ▲                                      │ HTTPS
        │ QR con código de sala                ▼
   señalización                        ┌──────────────┐
   (PeerJS, en la nube)                │ Funciones    │──▶ Neon (ranking)
                                       │  (api/)      │──▶ Make ──▶ Telegram
                                       └──────────────┘
```

| Capa | Tecnología |
|---|---|
| Juego (PC) | Vite + TypeScript + Phaser, pixel art y sonido generados en código |
| Control (celular) | `controller.html`, `DeviceOrientationEvent` / `DeviceMotionEvent`, Wake Lock |
| Conexión | WebRTC DataChannel peer-to-peer, señalización con PeerJS |
| Diálogos | Guion escrito (motor propio); LLM opcional con Groq |
| Voces | Web Speech API |
| Ranking y avisos | Neon (Postgres) vía funciones de Vercel; Make (webhook) → Telegram |

### Qué se resolvió

- **Latencia:** el gesto se procesa en la PC sin pasar por ningún servidor; objetivo < 50 ms del gesto a la reacción. La orientación viaja a 60 Hz por un canal **no ordenado**, y la PC descarta los paquetes más viejos que los ya vistos.
- **Calibración:** al conectar, al volver de un corte y con el botón "Recentrar" del celular, para compensar la deriva del giroscopio.
- **Respuesta al jugador:** cada gesto confirmado hace destellar la pantalla del celular (iOS no vibra) y vibra en Android.
- **Tolerancia a desconexión:** el celular manda un ping por segundo. Si la PC no lo oye en 3 s, pausa y muestra el QR de la misma sala; si el celular no oye a la PC en 5 s, vuelve a entrar solo. Al volver, cuenta 3 s, recalibra y sigue. La reconexión necesita **internet** (la señalización está en la nube).
- **Telemetría:** al terminar, el juego manda las estadísticas a `POST /api/score`, el servidor calcula el puntaje y la guarda en Neon. `GET /api/ranking` alimenta el top del título y `/ranking.html`. Si la partida entra al top 10, Make avisa por Telegram.

### Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| iOS exige HTTPS y un toque para dar permiso a los sensores | Botón "Conectar" explícito; producción en Vercel con HTTPS. |
| El celular se bloquea y se cortan los sensores | Wake Lock durante la partida. |
| La WiFi del aula bloquea el P2P o se corta | Latido, pausa y reconexión; probar en la red del aula antes de presentar; plan B con teclado. |
| No hay voces en el navegador | El juego sigue con todo el texto en pantalla. |
| Android y iOS se comportan distinto | Destello visual además de la vibración. |

---

## 8. Desarrollo

```bash
npm install
cp .env.example .env.local
```

| Comando | Para qué |
|---|---|
| `npm run dev` | HTTPS (certificado autofirmado) en `https://<IP-de-tu-PC>:5173`. El que hay que usar con un celular real. Sirve también las funciones de `api/`. |
| `npm run dev:http` | Sin HTTPS, en el puerto 5174, para probar en el navegador de la PC. |
| `npm run build` | Typecheck y build de producción. |

Variables de entorno (en `.env.local` y en Vercel): `DATABASE_URL` (ranking), `MAKE_WEBHOOK_URL` y `MAKE_WEBHOOK_KEY` (avisos), `GROQ_API_KEY` (solo para `?llm=1`). Sin ninguna, el juego funciona igual, sin ranking ni LLM.

**Ranking, una sola vez:** crear un proyecto en Neon y correr `db/schema.sql`; en Make, un escenario **Webhooks → Custom webhook** seguido de **Telegram Bot → Send a Text Message or a Reply**. El payload trae `iniciales`, `puntaje`, `posicion`, `final`, `tramos`, `segundos`, `esRecord` y `escenario`.

### Parámetros de URL

| Parámetro | Efecto |
|---|---|
| `?escenario=nelly` / `casaviva` / `veterinaria` | Elige la historia (esta visita). |
| `?chicos=1` | Modo chicos (esta visita). |
| `?voz=0` / `?sonido=0` | Sin voces / sin efectos (esta visita). |
| `?skip` | Saltea la historia y la capacitación de la primera partida. |
| `?llm=1` | Diálogos con el LLM en vez del guion (solo Nelly). |
| `?debug` | En la PC, voces elegidas y eventos de voz en la consola. En el celular (`controller.html?debug`), la inclinación en pantalla. |

Los ajustes del menú (voces, sonido, historia, modo chicos) se guardan en el navegador.

### Estructura

```
index.html, controller.html     entradas de la PC y del celular
ranking.html                    ranking público (para proyectar)
src/controller/main.ts          celular: sensores, permisos, Wake Lock, envío, destello y latido
src/shared/protocol.ts          mensajes, constantes de red y latido
src/shared/score.ts             estadísticas y fórmula del puntaje
src/shared/dialogue.ts          cliente del LLM (solo con ?llm=1)
src/host/main.ts                arranque de la PC, teclas V/S, parámetros de URL
src/host/net.ts                 receptor WebRTC (PeerJS), latido y descarte de paquetes viejos
src/host/input.ts, gestures.ts  entrada, calibración y detección de gestos
src/host/title.ts, qr.ts        pantalla de título y QR de la sala
src/host/menu.ts, navegacion.ts menú, ajustes, ranking, cómo se juega; navegación por inclinación y teclado
src/host/ajustes.ts             ajustes del jugador y localStorage
src/host/oficina.ts             decorado animado de título y menús
src/host/intro.ts               historia y capacitación interactiva
src/host/scene.ts               la ventanilla: HUD, diálogo, planilla, finales
src/host/pausa.ts               pausa y celular desconectado
src/host/conversation.ts        partida: turnos, recursos, dificultad, reloj
src/host/guion.ts               motor de diálogos escritos
src/host/textos.ts              textos fijos (normal y modo chicos)
src/host/escenarios/            historias: tipos.ts, index.ts, nelly.ts, casaviva.ts, veterinaria.ts
src/host/voz.ts                 voces por personaje
src/host/puntaje.ts             iniciales y tabla de fin de partida
src/host/reloj.ts, phone.ts     reloj de la oficina; vista del celular en pantalla
src/host/art.ts, audio.ts       pixel art y sonido generados en código
src/host/boot.ts, ui.ts         carga y piezas de interfaz
api/score.ts, api/ranking.ts    guardar partida (Neon + aviso a Make) y top
api/_db.ts                      conexión a Neon
api/dialogue.ts, api/check.ts   modo LLM: diálogo y validación
api/_cases.ts, api/_prompts.ts  modo LLM: casos y prompts (solo Nelly)
api/_llm.ts, api/_guard.ts      modo LLM: cliente de Groq y límite de ritmo
db/schema.sql                   esquema de la base
docs/DEMO.md                    guion y reparto de la presentación, ensayos previos
docs/SPRINTS-PRESENTACION.md    plan de sprints de la entrega final y notas de cada uno
docs/PLAN-MEJORAS.md            revisión crítica previa a los sprints (histórico)
```

---

## 9. Estado

**Verificado:** typecheck y build; partidas con teclado en el navegador de la PC en las tres historias; reconexión del celular con `controller.html` real en otra pestaña (WebRTC por PeerJS).

**Falta ensayar** (ver "Ensayo previo" en `docs/DEMO.md`): escuchar las voces en Edge con parlante; jugar con un celular físico (iOS y Android); cortar el WiFi de verdad del celular y de la PC; una partida completa contra Neon con aviso de Telegram; la duración real de una partida; el HUD a 1280×720.
