# Guion de la demo · Mesa de Entradas

Para seguir en voz alta durante la presentación. Los pasos van en orden; cada uno tiene qué hacer y qué decir. Antes de la presentación, hacer el **ensayo obligatorio** de más abajo.

**Preparación (10 min antes):**

- PC conectada a la red del aula, con Edge abierto en `/`. Si hay parlante, probarlo ahora.
- Celular cargado, con WiFi de la misma red y `controller.html` lista en otra pestaña (o la app de cámara a mano para el QR).
- Pantalla grande o proyector: `/ranking.html` abierto en otra pestaña para mostrar el top al final.
- Tener a mano este documento y el plan B.

---

## Reparto del grupo

La presentación se divide en cuatro partes de unos 3 o 4 minutos (≈13 min en total, con tiempo para preguntas). Cada parte tiene sus pasos de la demo y su defensa. Cada integrante lleva también un ensayo del "Ensayo previo".

**Parte 1 · Idea y problema** (≈3 min)

- Qué es Mesa de Entradas: juego de ventanilla inspirado en *Papers, Please*, donde el jugador influye en una conversación que no controla.
- La premisa del kiosco de Nelly y por qué el celular es la "mano" del jugador.
- Pasos 1 y 2 de la demo: título vivo y QR sin instalar nada.
- Frase de cierre: "El celular es un dispositivo IoT que transmite sensores en tiempo real, y la PC lo usa como control."

**Parte 2 · Control y conexión (IoT)** (≈4 min)

- Pasos 3, 4, 5 y 8 de la demo: calibración, menú con gestos, un gesto de cada tipo, corte de WiFi y reconexión.
- Qué defender: WebRTC con canal no ordenado a 60 Hz, el latido de 1 s, la pausa a los 3 s y la vuelta automática a la misma sala a los 5 s.
- Aclarar que la latencia de menos de 50 ms es un objetivo de diseño; la medición real se muestra con los números del ensayo.
- Ensayo a cargo: celular físico y cortes de WiFi.

**Parte 3 · Diseño de juego** (≈4 min)

- Pasos 6 y 7 de la demo: Tomás anota mal a propósito y las voces por personaje.
- Qué defender con MDA: mecánicas (gestos, recursos finitos, reloj), dinámicas (paciencia contra atención, verificar antes de sellar) y estéticas (humor, desafío).
- Onboarding (la capacitación enseña haciendo), curva de dificultad (tabla de cinco ventanillas) y accesibilidad (modo chicos, voces, íconos además del color).
- Por qué diálogos escritos y no un LLM: alucinaba, perdía el hilo y dependía de internet. El LLM queda como opción con `?llm=1`.
- Ensayo a cargo: voces en Edge con parlante.

**Parte 4 · Telemetría y cierre** (≈3 min)

- Pasos 9 y 10 de la demo: iniciales, `/ranking.html` y el aviso de Telegram.
- Recorrido de los datos: `POST /api/score`, el puntaje lo calcula el servidor, se guarda en Neon, y Make manda el aviso a Telegram si entra al top 10.
- Requisito de red: qué parte del juego sigue sin internet (el juego en sí) y qué no (ranking, aviso y reconexión).
- Cierre con las conclusiones y las preguntas.
- Ensayo a cargo: partida completa contra Neon y aviso de Telegram.

Los nombres de cada parte se asignan dentro del grupo; el reparto de arriba es una propuesta.

---

## Checklist de 10 pasos

1. **Título vivo, sin nadie jugando.** Mostrar la oficina animada y el reloj andando. Decir: *"Esto es lo que ve el que llega al lugar antes de jugar. La PC espera un celular."*
2. **QR sin instalar nada.** Señalar el QR y el código de sala. Escanear con el celular y abrir la página. Decir: *"No hay app. Es una página web: el celular es el control."*
3. **Calibrar.** Tocar CONECTAR en el celular, aceptar permisos de movimiento y dejarlo quieto un segundo. Decir: *"El celular se calibra solo: lo que está quieto es el cero."*
4. **Menú con gestos.** Inclinar para elegir entre JUGAR, CÓMO SE JUEGA, AJUSTES y RANKING; sellar para entrar. Decir: *"Todo el menú se maneja con el celular. Si falla, hay teclado."*
5. **Un gesto de cada tipo.** En la capacitación: inclinar para servir el mate (15° a 35°), empujar para el papelito, sellar y sacudir para rechazar. Decir: *"Cada gesto tiene una respuesta inmediata en la pantalla y en el celular."*
6. **Tomás anota mal a propósito.** En la primera ventanilla, dejar que Tomás anote mal y sellar: mostrar la penalidad. Decir: *"El pasante se equivoca. La decisión es tuya: sellar o rechazar, no es un trámite."*
7. **Voces.** Dejar que hable el sabio y el pasante. Mostrar la tecla V para apagarlas y volver a prenderlas. Decir: *"Los chicos que no leen bien también juegan. Las voces son del navegador, sin internet."*
8. **Cortar el WiFi y retomar.** Apagar el WiFi del celular (o cerrar la pestaña del control) y mostrar que la PC pausa y avisa. Volver a conectar y mostrar que el juego sigue donde estaba. Decir: *"Si el celular se corta, el juego no se pierde: se pausa y se retoma. La reconexión usa internet."*
9. **Iniciales y ranking.** Llegar al final (o forzarlo en el ensayo), cargar tres iniciales con el celular y mostrar la fila en `/ranking.html`. Decir: *"El puntaje lo calcula el servidor, no el navegador. La partida queda guardada en Neon."*
10. **Aviso de Telegram vía Make.** Si la partida entra al top 10, llega el aviso por Telegram. Mostrar el mensaje. Decir: *"Un webhook de Make manda el aviso. La PC no corre nada de eso."*

---

## Plan B

**Si falla el celular** (no conecta, se corta, no da permisos):

- En el título, **Enter** entra al menú sin celular. Se juega con teclado: ←/→ inclinan, **M** sirve el mate, **F** papelito, **T** o Espacio sella, **R** rechaza, **P** o Esc pausa.
- Decir: *"Sin celular, el juego se sigue jugando con teclado. El control es el celular, pero la mecánica no depende de él."*

**Si falla internet** (no hay red para Neon, PeerJS o Telegram):

- El juego **sigue andando sin red**: los diálogos son escritos, no hay LLM, y las voces son del navegador. Lo que se pierde es el ranking (no se guarda), el aviso de Telegram y la reconexión del celular.
- Si se cae la red a mitad de partida y el celular no vuelve, **jugar con teclado** hasta el final.
- Decir: *"El núcleo del juego no depende de internet. Lo que sí necesita red es el ranking y el aviso."*

**Si todo falla:** mostrar el video de respaldo (si lo hay) y `docs/DEMO.md` como guion de la defensa.

---

## Riesgos y cómo prevenirlos

| Riesgo | Qué hacer |
|---|---|
| El aula no tiene parlante o el volumen es bajo | Llevar parlante propio y probar el audio **antes** de empezar. |
| Las voces argentinas no aparecen | Usar **Edge**: trae voces es-AR gratis. En otro navegador caen a es-MX o es-ES, que también funcionan. |
| Se corta la red del aula | Probar en la red de la demo. Tener un hotspot del celular como respaldo para la PC o el celular. |
| El celular se queda sin batería | Cargarlo y desactivar el ahorro de energía. Llevar cargador. |
| Se cae el WiFi a mitad de partida | Plan B de reconexión y teclado. Recordar que la reconexión necesita internet. |
| El QR no se escanea (luz, distancia) | Mostrar el código de sala y escribirlo como alternativa en la página del celular. |
| El ranking o Telegram no responden | Tener preparada una captura de la fila y del aviso. |

---

## Ensayo previo (obligatorio)

Estas cosas **ningún sprint pudo probarlas**. Hay que hacerlas antes de la presentación y anotar el resultado.

- [ ] **Escuchar las voces en Edge con parlante.** Ver si Gerardo (grave) y Tomás (agudo) se distinguen, si el narrador tapa a los personajes, y si el ritmo de lectura se siente bien. Ajustar `readTime` en `conversation.ts` si hace falta.
- [ ] **Jugar con un celular físico.** iOS y Android si se puede. Probar: escaneo del QR, permisos de sensores, calibración, golpe para sellar, sacudida para rechazar, inclinación para el mate, el destello de confirmación (en iOS no vibra) y los botones de respaldo.
- [ ] **Cortar el WiFi del celular** y después el de la PC. Ver cuánto tarda en pausar la PC (debería ser unos 3 s) y si el celular vuelve solo a la misma sala. Anotar el tiempo real.
- [ ] **Jugar una partida completa contra Neon** y verificar que llegue el aviso de Telegram vía Make. Revisar que la fila aparezca en `/ranking.html`.
- [ ] **Medir cuánto dura una partida real** (cronometrar el reloj de la oficina de 11:00 a 13:00 en tiempo real, con voces). Hoy solo se midió con el reloj forzado.
- [ ] **Mirar el HUD a 1280×720.** Confirmar que el título del tramo no se superpone con los rótulos de ATENCIÓN y PACIENCIA (en 800×486 sí se superponían).

**Requisito de red:** la **reconexión necesita internet**, porque PeerJS (la señalización) está en la nube. No alcanza con la red local: si la PC no tiene salida a internet, el celular no puede volver a entrar a la sala. Probar en la red real de la demo.

---

## Cómo defender el diseño

### Lado de diseño de videojuegos

**MDA (mecánicas, dinámicas, estética):**

- **Mecánicas:** gestos (inclinar para servir, empujar para el papelito, golpe para sellar, sacudida para rechazar), recursos finitos (cebadas y papelitos) y el reloj de la oficina.
- **Dinámicas:** equilibrar paciencia del sabio y atención del pasante; verificar antes de sellar. El jugador vive en la tensión entre apurar la charla y no perder la paciencia.
- **Estéticas:** humor cotidiano rioplatense, desafío creciente y la sensación de estar en una ventanilla real.

**Respuesta a cada gesto:** cada gesto tiene una reacción visible en la PC y una confirmación en el celular (destello y, donde existe, vibración). El jugador nunca se pregunta si el gesto llegó.

**Capacitación que enseña haciendo:** la capacitación no avanza hasta que se hace cada gesto. No hay texto que leer para aprender a jugar.

**Onboarding:** título → QR → calibración → menú → capacitación (solo la primera vez de la sesión). Se puede saltear con `?skip`.

**Curva de dificultad:** cada ventanilla es más exigente que la anterior (paciencia que baja más rápido, más errores del pasante, menos recursos). En la ventanilla 1 el pasante siempre anota mal, a propósito: es la forma de enseñar a rechazar. Decir que la curva se mide en el ensayo y que se ajusta con los números de la tabla del README.

**Accesibilidad:** voces para chicos que no leen (V y `?voz=0` para apagarlas), modo chicos (texto ×1,3, penalidades a la mitad, íconos ✔ y ✘ además del color), el sonido se apaga con S, y el teclado funciona en todos los menús.

### Lado IoT

**Latencia:** el objetivo de diseño es gesto → reacción visual en menos de 50 ms, con WebRTC peer-to-peer y sin pasar por servidor. Los datos de orientación van a 60 Hz por un canal no ordenado: un paquete perdido no frena a los siguientes. **Decir honestamente:** es un objetivo de diseño; la medición real se hace en el ensayo y se documenta con los números que salgan.

**Calibración:** el celular se calibra al conectar y al volver de un corte. Lo que está quieto es el cero. El botón de recentrar es el respaldo si el sensor deriva.

**Vibración y destello:** iOS no vibra desde el navegador, así que cada gesto confirmado destella la pantalla. Android además vibra. La confirmación no depende de un solo canal.

**Tolerancia a desconexión:** latido de 1 s entre celular y PC. Si la PC no oye al celular por 3 s, pausa. Si el celular no oye a la PC por 5 s, vuelve a entrar solo a la misma sala. La partida no se pierde.

**Telemetría:** cada partida manda sus estadísticas a `POST /api/score`. El servidor calcula el puntaje, lo guarda en **Neon (Postgres)** y, si entra al top 10, llama a un webhook de **Make** que manda un aviso por **Telegram**. La PC no corre nada de eso.

**Qué se puede medir y documentar:** latencia sensor → pantalla, frecuencia de muestreo efectiva, tiempo de pausa y de vuelta tras un corte, pérdida de paquetes del canal no ordenado. Anotar los valores que salgan en el ensayo.

---

## Preguntas frecuentes del profesor (respuestas cortas)

- **¿Por qué no un LLM?** Alucinaba y perdía el hilo, y dependía de internet. Los diálogos escritos son predecibles y se verifican. El LLM sigue como opción con `?llm=1`.
- **¿Las voces son de internet?** No. Son del navegador (Web Speech API). Por eso en Edge tienen acento argentino.
- **¿Funciona sin internet?** El juego sí. La reconexión del celular y el ranking no: necesitan internet.
- **¿El celular necesita instalar algo?** No. Es una página web.
- **¿Qué pasa si el celular se cae a mitad de partida?** La PC pausa sola y el celular vuelve a entrar a la misma sala.
