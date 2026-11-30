# Sprints para la presentación

Plan de trabajo para las mejoras que pidió el profesor (más historias, voces para que jueguen los chicos, mejores menús), más la decisión del equipo de **reemplazar el LLM por diálogos escritos**. Cada sprint se corre en una **sesión nueva** de Claude Code, en orden, con el modelo indicado.

Para arrancar un sprint, en una sesión nueva con el modelo indicado:

> Leé `docs/SPRINTS-PRESENTACION.md` y ejecutá el **Sprint N**. Seguí las reglas comunes.

## Resumen

| # | Sprint | Modelo | Prioridad | Depende de |
|---|---|---|---|---|
| 1 | Diálogos escritos como modo principal | **Sonnet** | Imprescindible | — |
| 2 | Voces de los personajes | **Sonnet** | Imprescindible | 1 |
| 3 | Pantalla de título y menús | **Sonnet** | Imprescindible | 2 |
| 4 | Historias intercambiables (objeto `Escenario`) | **Sonnet** | Imprescindible | 1, 3 |
| 5 | Historias nuevas: CasaViva y Veterinaria | **Sonnet** | Imprescindible | 4 |
| 6 | Modo chicos | **Haiku** | Deseable | 2, 3, 5 |
| 7 | Pausa y desconexión del celular | **Sonnet** | Deseable | 3 |
| 8 | Arreglos del celular | **Haiku** | Deseable | 3 |
| 9 | README y guion de la demo | **Haiku** | Imprescindible (al final) | todos |

Criterio de modelo: **Sonnet** para lo que cambia la arquitectura, integra varios módulos o exige buena escritura en rioplatense. **Haiku** para cambios acotados y bien especificados sobre algo que ya existe, y para documentación.

Si falta tiempo: correr 1 → 5 y después el 9. Los sprints 6, 7 y 8 se pueden saltear.

---

## Reglas comunes (todas las sesiones)

1. **Trabajar en `main`.** No crear ramas, worktrees ni PRs. Al terminar, un commit en `main` con mensaje en español, en el estilo del historial (ej. "Agrega voces a Gerardo y Tomás"). **No hacer push** salvo que el usuario lo pida.
2. **Agregar al commit solo los archivos tocados** (`git add <archivos>`). **Nunca** `git add -A` ni `git add .`: en la raíz hay `proyecto_final_bi/` y `proyecto_final_bi.zip`, que son de otra materia y no van.
3. Antes de commitear: `npm run build` (incluye typecheck) tiene que pasar.
4. Probar en el navegador con el servidor `dev-http` de `.claude/launch.json` (puerto 5174). Sin celular se juega con teclado: T/Espacio sellar, R rechazar, F papelito, M mate, flechas para inclinar. En desarrollo `window.__game` expone Phaser; para forzar un final: `__game.scene.getScene('desk').conv.finish('bueno')`.
5. Nunca imprimir ni commitear valores de `.env`.
6. Al empezar, leer `README.md` y el sprint correspondiente. Los números de línea citados acá son orientativos: pueden haberse movido por sprints anteriores.
7. Si algo del sprint no se pudo hacer o probar, decirlo en el resumen final y anotarlo al pie de este archivo en "Notas entre sprints".

---

## Sprint 1 · Diálogos escritos como modo principal (Sonnet)

**Por qué:** el LLM alucina, pierde el hilo y depende de Groq y del WiFi del aula. Ya existe un motor de diálogos escritos en `src/host/mock.ts`, con la misma interfaz que el LLM (`texto` + bloque de control `animo/revela/anota`), que elige la frase según el estado. Hay que hacerlo el modo principal y que quede rico.

**Tareas:**
1. Separar motor y contenido:
   - `src/host/guion.ts`: el motor (sale de `mock.ts`; borrar `mock.ts` y actualizar imports en `conversation.ts`).
   - `src/host/guiones/nelly.ts`: los datos del trámite actual, con tipos exportados. Pensarlo para que el Sprint 4 lo mueva a un `Escenario` sin rediseñar.
2. Guion por defecto: `usingMock` arranca en `true`. El LLM queda como opción con `?llm=1` (el código de `streamDialogue` y `/api/dialogue` no se borra).
3. Más contenido por ventanilla, **mínimo 6 frases por bolsa**, respetando las personalidades del README (Gerardo desganado y monosilábico; Tomás bienintencionado y colgado):
   - Tomás vago / Tomás preciso / Tomás lee el papelito (usa el texto de la pista) / Tomás anota.
   - Gerardo se niega, en **tres niveles según paciencia** (alta, media, baja: cada vez más cortante).
   - Gerardo revela el dato.
   - Reacciones: mate recién servido, mate derramado, rechazo acertado, sello mal puesto, rechazo de algo correcto. `conversation.ts` ya deja estas marcas en `history` como líneas de `ciudadano`, y `estado.mate` indica mate reciente.
4. **Sin repeticiones:** reemplazar `pick()` por bolsas barajadas por partida (no se repite una frase hasta agotar la bolsa).
5. **Ventanilla 5 (Nelly):** el giro en 2 o 3 líneas escalonadas antes del dato si la relación es ≥ 50, y una versión fría si es menor. Ver "Giro narrativo" en el README.
6. Ajustar la latencia simulada para que no parezca trabada (el typewriter de la escena ya da ritmo).

**Hecho cuando:** se juega una partida completa con teclado sin llamar a `/api/dialogue` (verificar en la pestaña de red), en una ventanilla normal no se repite ninguna frase, el giro de Nelly aparece con relación alta, y con `?llm=1` el LLM sigue andando.

---

## Sprint 2 · Voces de los personajes (Sonnet)

**Por qué:** que los chicos que todavía no leen bien puedan jugar.

**Decisión:** Web Speech API del navegador (gratis, sin latencia). Para la demo usar **Edge**, que trae gratis voces argentinas ("Microsoft Tomas Online (Natural) – Spanish (Argentina)" y "Elena"). En la Mac sin Edge no hay es-AR: caer en es-MX o es-ES (Grandpa, Reed, Eddy, Paulina, Mónica). El celular nunca habla.

**Tareas:**
1. Crear `src/host/voz.ts` (esqueleto abajo): `hablar(texto, rol, onPalabra?) → Promise<void>`, `cancelar()`, `setVoz(on)`, selección de voz preferente por personaje.
   - Gerardo: grave y lento (pitch ~0.8, rate ~0.9). Tomás: agudo y rápido (pitch ~1.25, rate ~1.1). Narrador: neutro.
2. Integración en `conversation.ts`: `leer()` recibe quién habla y espera **a la vez** la voz (`onend`) y un mínimo de lectura. El turno siguiente recién arranca cuando termina la voz. `cancelar()` en `start()` y `finish()`.
3. En `scene.ts`:
   - Typewriter sincronizado con `onboundary` cuando llega; si no llega, avance por caracteres como hoy.
   - Boca: abrir con cada palabra (boundary) o aletear mientras habla.
   - Silenciar los beeps de `sfx('hablar')` cuando la voz está activa.
4. **Narrador:** cuando aparece la planilla, leer "Tomás anotó …. ¿Sellás o rechazás?".
5. **Desbloqueo de audio:** hoy el juego arranca al conectar el celular sin ningún clic en la PC, y el navegador no deja sonar nada. Agregar en el lobby un botón **"🔊 Activar sonido y voces"** que llame a `unlockAudio()` y "despierte" `speechSynthesis` (el Sprint 3 lo mueve a la pantalla de título).
6. Toggles: tecla **V**, `?voz=0`, y conectar `setMuted` (`audio.ts`), que hoy nadie llama.
7. Con `?debug`, mostrar en consola qué voz eligió para cada personaje.

```ts
// Esqueleto orientativo de src/host/voz.ts
type Rol = 'gerardo' | 'tomas' | 'narrador';
type Perfil = { prefer: RegExp[]; pitch: number; rate: number };
const PERFIL: Record<Rol, Perfil> = {
  gerardo: { prefer: [/Tomas.*Argentin/i, /Grandpa/i, /Jorge|Diego/i], pitch: 0.8, rate: 0.9 },
  tomas: { prefer: [/Mateo.*Urugu/i, /Reed|Eddy/i, /Juan/i], pitch: 1.25, rate: 1.1 },
  narrador: { prefer: [/Elena.*Argentin/i, /Paulina|Mónica/i], pitch: 1, rate: 0.95 },
};
const synth = typeof speechSynthesis !== 'undefined' ? speechSynthesis : undefined;
let voces: SpeechSynthesisVoice[] = [];
const cargar = () => (voces = synth?.getVoices().filter((v) => /^es/i.test(v.lang)) ?? []);
cargar();
synth?.addEventListener('voiceschanged', cargar);

export let activa = !!synth;
export const setVoz = (on: boolean) => { activa = on && !!synth; if (!on) cancelar(); };

function elegir(p: Perfil) {
  for (const re of p.prefer) { const v = voces.find((x) => re.test(x.name)); if (v) return v; }
  return voces.find((v) => /es[-_]AR/i.test(v.lang)) ?? voces.find((v) => /es[-_](US|MX|419)/i.test(v.lang)) ?? voces[0];
}

export function hablar(texto: string, rol: Rol, onPalabra?: (i: number) => void): Promise<void> {
  if (!activa || !synth || !texto.trim()) return Promise.resolve();
  const p = PERFIL[rol];
  const u = new SpeechSynthesisUtterance(texto.replace(/[★…]/g, ' '));
  u.voice = elegir(p) ?? null; u.lang = u.voice?.lang ?? 'es-AR'; u.pitch = p.pitch; u.rate = p.rate;
  return new Promise((resolve) => {
    const fin = () => { clearTimeout(tope); clearInterval(ka); resolve(); };
    const tope = setTimeout(fin, 3000 + texto.length * 110); // por si onend nunca llega (Safari)
    const ka = setInterval(() => { if (!u.voice?.localService && synth.speaking) { synth.pause(); synth.resume(); } }, 10000); // Chrome corta voces de red a los ~15 s
    u.onboundary = (e) => onPalabra?.(e.charIndex);
    u.onend = fin; u.onerror = fin;
    if (synth.speaking || synth.pending) synth.cancel();
    synth.speak(u);
  });
}
export function cancelar() { synth?.cancel(); }
```

**Hecho cuando:** en Chrome o Edge, Gerardo y Tomás hablan con voces distinguibles, no se pisan, el texto acompaña la voz, la planilla se lee en voz alta, V y `?voz=0` la apagan, y sin voces disponibles el juego anda igual que antes.

---

## Sprint 3 · Pantalla de título y menús (Sonnet)

**Problemas de hoy:** el lobby es un formulario HTML (`index.html`) con fuente del navegador; conectar el celular arranca la partida directo (`main.ts`, `onStatus` → `startGame()`); el ranking no se ve antes de jugar; el fin de partida reinicia sin pasar por un menú (`puntaje.ts` → `conversation.ts`, `accion()` con `ended`).

**Tareas:**
1. **Phaser arranca al cargar la página** con una `TitleScene`:
   - De fondo la oficina (`bg`, `counter`, Gerardo y Tomás con animación leve, reloj andando).
   - Título "MESA DE ENTRADAS" en Press Start 2P y "Municipalidad de Villa Expediente".
   - QR y **código de sala en un turnero LED** ("TURNO · SALA K7Q2"), "ESCANEÁ PARA JUGAR" titilando.
   - Top 5 de `/api/ranking` rotando; si falla, no se muestra.
   - Clic o tecla en la PC desbloquea audio y voces (traer acá el botón del Sprint 2).
2. Al conectar el celular → **menú**, no la partida. Opciones: **JUGAR · CÓMO SE JUEGA · AJUSTES · RANKING**.
   - Ajustes: voces on/off, sonido on/off. Dejar el lugar preparado para **Historia** (Sprint 4) y **Modo chicos** (Sprint 6).
   - Guardar ajustes en `game.registry` y en `localStorage` (con try/catch).
3. **Navegación:** con el celular, inclinar izquierda/derecha mueve la selección (reusar la histéresis de `puntaje.ts`, entra a 25° y sale a 18°), **sellar elige** y **rechazar vuelve**; el celular muestra la opción en grande con `phone.say` (`◀ JUGAR ▶`). Con teclado: ←/→, Enter/T/Espacio, R/Esc. Se sigue pudiendo jugar sin celular (el botón actual "jugar sin celular" pasa a ser una opción o tecla en el título).
4. La capacitación solo se muestra la primera vez de la sesión (reusar `skipIntro`).
5. **Pantalla de fin:** el título del final aparece estampado como un sello; después de cargar iniciales, **SELLAR = otra vez · RECHAZAR = menú**. Simplificar el pie de `puntaje.ts`.
6. Mantener intacto el flujo de iniciales → `/api/score` → ranking → Make/Telegram.

**Hecho cuando:** sin nadie jugando, la pantalla de título se ve viva; conectar el celular lleva al menú; el menú se recorre con gestos y con teclado; se puede jugar, terminar, volver al menú y jugar de nuevo sin recargar; `npm run build` pasa.

---

## Sprint 4 · Historias intercambiables (Sonnet)

**Por qué:** el motor ya es genérico, pero la historia de Nelly está escrita a mano en varios lugares. Con el Sprint 1 ya no hace falta la mitad secreta de prompts.

**Tareas:**
1. Definir `interface Escenario` en `src/host/escenarios/tipos.ts` con todo lo que hoy está fijo:
   - `id`, `titulo`, `descripcion` (una línea para el menú), `historia` (tarjetas), `finales`.
   - Personajes: `sabio` y `pasante` con `nombre`, `color` y `spec` de sprite (`PersonaSpec` de `art.ts`, recoloreable). Los ids internos `'gerardo' | 'tomas'` quedan como **roles**; solo cambian los nombres visibles.
   - `recurso`: nombre ("mate"), textos de los toasts (servido, derramado) y etiqueta del HUD.
   - `casos` (lo de `CASOS_CLIENTE`: título, objetivo, apertura, pistas, dificultad) y el `guion` del Sprint 1 (con datos y variantes aceptadas).
   - Textos de la capacitación que nombran personajes o el mate.
2. Mover Nelly a `src/host/escenarios/nelly.ts` como escenario por defecto. Lugares a revisar: `casos.ts` (`HISTORIA`, `FINALES`, `CASOS_CLIENTE`), `scene.ts` (nombres, etiquetas "PACIENCIA DE GERARDO", "MATE"), toasts de `conversation.ts`, `intro.ts`, `art.ts` (`TOMAS`, `GERARDO`, `drawMate`).
3. Registro `ESCENARIOS` y selector en **Ajustes → Historia** del menú, más `?escenario=<id>`.
4. Con `?llm=1` y un escenario que no sea Nelly, usar el guion (el LLM solo conoce Nelly).
5. El ranking sigue global (sin migrar la base). Opcional: mandar el id del escenario en el payload de Make.

**Hecho cuando:** Nelly funciona idéntico que antes; agregar un escenario es crear un archivo y registrarlo; un escenario de prueba con otros nombres cambia todos los textos visibles; `npm run build` pasa.

---

## Sprint 5 · Historias nuevas: CasaViva y Veterinaria (Sonnet)

Escribir dos escenarios completos en el formato del Sprint 4, con el mismo nivel de contenido que Nelly (bolsas de 6+ frases, tres niveles de negativa, reacciones, giro en la ventanilla 5, 3 tarjetas de historia, 4 finales). Personajes originales; recolorear sprites desde `PersonaSpec`.

**A. Soporte "CasaViva" (temática IoT)**
- Premisa: tu casa inteligente te dejó afuera y la cerradura no abre. Vas al servicio técnico oficial antes de que cierre.
- Sabio: **Rubén**, técnico de nivel 2, harto de los clientes. Pasante: **Hogarín**, el asistente de voz de la empresa, que transcribe como un mal speech-to-text.
- 5 datos: IP `192.168.0.47`, puerto `1883`, topic MQTT `casa/cerradura/set`, PIN `4815`, firmware `v2.3.1`. Errores de Hogarín: un dígito cambiado, una barra de menos, etc.
- Recurso: un energizante (derramarlo moja el router). Sellar es "aplicar configuración".
- Giro ventanilla 5: algo personal de Rubén que conecte con el jugador.

**B. Veterinaria "La Pulga" (para chicos)**
- Premisa: querés adoptar a Fideo, un perro del refugio, antes de que cierre; falta la libreta sanitaria completa.
- Sabia: **Dra. Rufina**, cansada, con 14 gatos. Pasante: **Lalo**, voluntario de 15 años que anota con dibujitos.
- 5 datos: vacuna "Quíntuple B", peso 8,4 kg, alimento "cachorro talla M", control "jueves 17:30", chip 9183.
- Recurso: croquetas para Michi, el gato de la doctora (derramar = croquetas por el piso).
- **Lenguaje simple:** frases cortas (≤ 12 palabras), sin ironía difícil ni jerga. Finales amables: nadie "pierde" de forma triste.

**Hecho cuando:** los dos escenarios se eligen desde el menú, se juegan de punta a punta con teclado sin errores de consola, y todos los textos visibles (HUD, toasts, tutorial, finales) corresponden a cada historia.

---

## Sprint 6 · Modo chicos (Haiku)

Opción **Ajustes → Modo chicos** (registry + localStorage). Al activarla:
1. Texto ×1,3 en diálogo, barra de consejo y planilla (usar `fitText` de `ui.ts`).
2. Paciencia baja más lento (decay ×0,6), +2 cebadas y +1 papelito por ventanilla.
3. Penalidades a la mitad por sellar mal o rechazar de más.
4. En la planilla, íconos grandes **🟢 ✔ SELLAR** y **🔴 ✘ RECHAZAR** además del color.
5. Voces forzadas en on; el narrador también lee la barra de consejo cuando cambia.
6. En el menú, sugerir la historia Veterinaria (sin forzarla).

**Hecho cuando:** con modo chicos se ven los cambios 1–5, sin modo chicos el juego queda igual que antes, y `npm run build` pasa.

---

## Sprint 7 · Pausa y desconexión del celular (Sonnet)

1. **Pausa:** Esc o P en la PC, y un botón **PAUSA** en el celular (botón, no gesto). Overlay "PAUSA" con opciones seguir / menú (navegable como el menú del Sprint 3). En pausa el reloj y la paciencia no corren y la voz se pausa.
2. **Desconexión:** al recibir `lost` en `onStatus` (`main.ts`), pausar solo y mostrar el overlay con el QR y el código de sala para reconectar **a la misma sala**. Al volver `connected`, recalibrar y seguir. Hoy el aviso se escribe en `#conn`, dentro del lobby oculto: nadie lo ve.
3. Probar la reconexión de verdad (recargar `controller.html` en el celular) y anotar el resultado.

**Hecho cuando:** pausar y seguir no altera el reloj; si se corta el celular el juego se pausa, muestra cómo volver y retoma al reconectar.

---

## Sprint 8 · Arreglos del celular (Haiku)

En `controller.html` y `src/controller/main.ts`:
1. Ocultar el texto de depuración "inclinación X°" (`#dbg`) salvo con `?debug`.
2. Íconos ✓ y ✗ en los botones SELLAR y RECHAZAR (no depender solo de verde y rojo).
3. Destello de color a pantalla completa al confirmar cada gesto (iOS no vibra), además de `navigator.vibrate` donde exista.
4. Tipografía y tamaños coherentes con la PC (Press Start 2P / VT323).

**Hecho cuando:** el celular no muestra datos de depuración, cada gesto confirmado se ve aunque no vibre, y `npm run build` pasa.

---

## Sprint 9 · README y guion de la demo (Haiku)

Sin tocar código.
1. Actualizar `README.md` con lo que efectivamente quedó (revisar el código y "Notas entre sprints"): diálogos escritos y LLM opcional (`?llm=1`) con la justificación (el LLM alucinaba y perdía el hilo), voces, menús, historias, modo chicos, pausa.
2. Crear `docs/DEMO.md`:
   - **Checklist de 10 pasos:** título vivo sin nadie jugando → QR sin instalar nada → calibrar → menú con gestos → un gesto de cada tipo → Tomás anotando mal a propósito → voces → cortar el WiFi y retomar → iniciales y fila en `/ranking.html` → aviso de Telegram vía Make.
   - **Plan B:** teclado si falla el celular; modo sin red.
   - **Riesgos:** llevar parlante y probar el audio del aula, usar Edge para las voces argentinas, celular cargado, misma red.
   - **Cómo defender el diseño:** MDA (mecánicas: gestos, recursos, reloj; dinámicas: equilibrar paciencia y atención, verificar antes de sellar; estética: humor, desafío), respuesta a cada gesto, capacitación que enseña haciendo, curva de dificultad, accesibilidad. Del lado IoT: latencia sensor→pantalla a 60 Hz, calibración, vibración, tolerancia a desconexión, telemetría (Neon + Make/Telegram).

**Hecho cuando:** el README describe el juego tal como está y `docs/DEMO.md` se puede seguir en voz alta durante la presentación.

---

## Notas entre sprints

_(Cada sesión agrega acá lo que no pudo hacer, decisiones que afectan a los sprints siguientes o cosas a probar.)_

### Sprint 1 (hecho)

- **Archivos:** motor en `src/host/guion.ts` (clase `MotorGuion`), contenido en `src/host/guiones/nelly.ts` (`GUION_NELLY`). `mock.ts` se borró. Los **tipos** (`Guion`, `VentanillaGuion`, `Reacciones`) quedaron en `guion.ts`, no en `nelly.ts`: así un escenario nuevo los importa del motor y no de otro escenario.
- **Para el Sprint 4:** `Conversation` crea `new MotorGuion(GUION_NELLY)` en un solo lugar (`private guion`); el `Escenario` solo tiene que traer su `Guion`. Los datos de `nelly.ts` (dato, `aceptar`, `animoMinimo`, `clave`) repiten los de `api/_cases.ts`, que sigue siendo la fuente del modo LLM.
- `usingMock` pasó a llamarse **`usandoGuion`** (arranca en `true`; `false` solo con `?llm=1`, y si el LLM falla vuelve a `true` con un aviso). La escena muestra `conv.etiquetaModo`: vacío con el guion, `[LLM]` o `[LLM caído: guion]` con `?llm=1`.
- **Marcas del ciudadano:** viven en `MARCAS` (`guion.ts`). Además de las tres de decisión, ahora `servirMate()` y `derramar()` dejan su línea en `history`. Para que eso no rompa el LLM, `api/dialogue.ts` calcula `preguntaClara` con la última línea de un personaje (saltea las del ciudadano).
- **Cambio de jugabilidad en modo guion:** la apertura de cada ventanilla no cuenta como pregunta clara. Antes, en las ventanillas 3 y 5 la apertura ya decía "sello"/"expediente" y Gerardo soltaba el dato en el primer turno. Con el LLM sigue como antes.
- Después de cualquier decisión (rechazo acertado, sello mal, rechazo de algo correcto) Gerardo reacciona **y repite el dato** (cuenta como `revela`), y Tomás vuelve a anotar.
- Giro de Nelly: tres líneas de Gerardo con intervenciones de Tomás que dependen del paso (`giro.tomas` es una bolsa por hueco). Con relación < 50 se usa `gerardoSi` de la ventanilla 5, que es la versión fría, y si la paciencia alcanza pero la relación no, Gerardo usa `faltaRelacion`.
- Latencia simulada: 450–750 ms Gerardo y 300–600 ms Tomás; el texto llega entero y lo escribe la escena.
- **Probado:** `npm run build`; partida completa con teclado hasta "Escritura firmada" sin pedidos a `/api/` ni errores de consola, sin frases repetidas (38 líneas); rechazo acertado, rechazo de algo correcto, mate y giro en el navegador; con `?llm=1`, `/api/dialogue` responde 200 y se ve `[LLM]`. Sello mal puesto, derrame, los tres niveles de negativa y la versión fría de Nelly se probaron con un script contra el motor, no en el navegador. No se jugó una partida entera con el LLM.

### Sprint 2 (hecho)

- **Archivos:** voces en `src/host/voz.ts`; cambios en `conversation.ts` (hook `voz`, `leer(who, texto)`, narrador, `cancelar()`), `scene.ts` (`onVoz`, texto y boca siguen a la voz), `main.ts` (botón, teclas, `?voz=0`, `?sonido=0`), `audio.ts` (`isMuted`) e `index.html` (botón y aviso).
- **Controles:** V prende o apaga las voces; **S** prende o apaga los efectos de sonido (conectado a `setMuted`). Con `?debug` la consola muestra las voces en español, la elegida para cada rol y cuántos `onboundary` llegaron en cada línea.
- **Para el Sprint 3:** el botón `#audio` del lobby llama a `unlockAudio()` y a `hablar('Voces activadas.', 'narrador')`; al moverlo a la pantalla de título, conservar las dos llamadas dentro del clic o tecla. Sin ningún clic ni tecla en la PC, `vozLista()` da `false` y el juego anda como antes. Para Ajustes: `activa`/`setVoz` (voz.ts) e `isMuted`/`setMuted` (audio.ts); hoy no se guardan en `localStorage`.
- **Voces en esta Mac** (macOS 13.7, navegador de prueba Chromium 156): 18 voces en español, todas locales, es-MX y es-ES (Paulina, Mónica y Eddy, Flo, Grandma, Grandpa, Reed, Rocko, Sandy, Shelley en las dos variantes). **No hay es-AR.** Elegidas: Gerardo → Grandpa es-MX, Tomás → Eddy es-MX, narrador → Paulina.
- **`onboundary`:** sí se disparó en el navegador de prueba (una vez por palabra, `name: 'word'`) en las tres voces, y el texto y la boca la siguieron.
- **Ritmo:** el turno siguiente espera la voz **y** la pausa de lectura de siempre (`readTime`). Con las voces de esta Mac, Tomás habla rápido y puede quedar un silencio de hasta 3–4 s después de sus líneas largas. Si en Edge se siente lento, ajustar `readTime` en `conversation.ts`.
- **Sin voz:** la historia, la capacitación, los avisos, la barra de consejo y los finales no se leen en voz alta (no eran parte del sprint). Para chicos que no leen, la historia y la capacitación serían lo próximo a narrar.
- **Probado:** `npm run build`; en el navegador de la PC con teclado: voces distintas sin pisarse, turnos después de `onend`, narrador en la planilla y corte al decidir, V a mitad de línea, final forzado a mitad de línea, `?voz=0`, lista de voces vacía (simulada), sin clic en la PC, sin `onboundary` (simulado: avanza por caracteres y la boca aletea) y voz que nunca arranca (simulada: se descarta a los 4 s y sigue).
- **No probado:** **nada se escuchó** (se verificó por eventos); Edge (no está instalado, así que las voces es-AR y es-UY no se probaron), Chrome y Safari de escritorio, celular real, y `?llm=1` con voces.
- **Visto de paso (ya pasaba antes):** si una partida nueva arranca mientras la conversación anterior todavía espera una línea, `turn()` de la partida vieja puede dejar un "…" suelto, porque no mira `alive(id)` antes de empezar. Puede importar con el "volver al menú" del Sprint 3; alcanza con ese chequeo al principio de `turn()`.

### Sprint 3 (hecho)

- **Archivos nuevos:** `title.ts` (título), `menu.ts` (menú, ajustes, ranking), `ajustes.ts` (estado y `localStorage`), `navegacion.ts` (inclinación, teclado de menús, resize) y `oficina.ts` (decorado animado), todos en `src/host/`. Cambios en `main.ts`, `boot.ts`, `scene.ts`, `intro.ts`, `puntaje.ts`, `conversation.ts`, `ui.ts`, `art.ts` e `index.html` (se fue el lobby HTML y con él el botón `#audio`).
- **Flujo:** título → (conectar el celular, o Enter / T / clic) → menú → intro o ventanilla → fin → iniciales → **SELLAR otra vez · RECHAZAR menú**. En el menú raíz, rechazar vuelve al título (y ahí hay que sellar para entrar). Si el celular se corta estando en el menú, vuelve al título.
- **Audio:** `activarAudio()` en `main.ts` corre en el primer clic o tecla (en cualquier pantalla) y conserva `unlockAudio()` y `hablar('Voces activadas.', 'narrador')` dentro de ese gesto. El título muestra si ya se activó.
- **Capacitación:** historia + capacitación salen solo en el primer JUGAR de la sesión (`skipIntro`; también `?skip`). "Cómo se juega" abre la capacitación sola; quien ya la hizo ve la historia y no la repite (`capacitado`). En la historia, rechazar o Esc vuelven al menú.
- **Para el Sprint 4 (Historia) y el 6 (Modo chicos):** sumar el campo en `Ajustes`, `leerAjustes()` y `aplicar()` (`ajustes.ts`) y una `Opcion` antes de VOLVER en `opciones()` de `menu.ts` (hay un comentario ahí); las tarjetas se acomodan solas. Hoy `aplicar()` solo conoce booleanos de voz y sonido, y `ajustes.ts` guarda cada clave por separado en `localStorage['mesa-de-entradas:ajustes']`. Al cambiar, `game.registry` emite `changedata-ajustes`.
- **Para el Sprint 4:** textos y arte de Nelly que ahora también están en `title.ts` ("Municipalidad de Villa Expediente"), `menu.ts` (ayuda de JUGAR y AJUSTES, títulos de finales vía `filaRanking`) y `oficina.ts` (usa las texturas `tomas`/`gerardo` y gestos por rol). Si se agregan opciones al menú principal, revisar los índices fijos de `volver()` en `menu.ts` y de `alMenu()` en `intro.ts`.
- **Para el Sprint 7:** salir de `DeskScene` llama a `conv.detener()`. En la partida, Esc solo actúa en la pantalla de iniciales y tabla, así que durante el juego está libre para la pausa. Al cerrar la pestaña del control, la PC **no recibió `lost`** en unos 20 s (viene de `net.ts`, que depende del `close` de PeerJS): probablemente haga falta un latido.
- **Arreglado de paso:** `turn()` ya no deja el "…" suelto (y hay chequeos `alive(id)` después de verificar y de la pausa de la planilla); al omitir el puntaje, el pie ya no queda con las instrucciones de las iniciales.
- **Probado** (`npm run build` y `dev-http`): con teclado, título, menú, ajustes (persisten al recargar), ranking, cómo se juega, rechazo y sello en la planilla hasta la ventanilla 2, final forzado → iniciales → tabla → menú → jugar de nuevo, omitir → otra vez, y reinicio a mitad de línea sin líneas sueltas. Con `controller.html` real en otra pestaña (WebRTC) e inclinación simulada: conectar lleva al menú, inclinar, histéresis y repetición, botones SELLAR y RECHAZAR, capacitación, partida, fin y vuelta al menú. Clic en el título y en las tarjetas. Pantallas de 800×600 y 1280×720.
- **No probado:** celular físico (golpe y sacudida reales en el menú, escaneo del QR con cámara), nada se escuchó, Edge y Safari. El guardado se probó con `/api/score` **simulado en el navegador**: no se escribió en Neon ni se avisó por Make/Telegram (`guardarPartida` no cambió). El corte del celular en el menú se probó forzando `input.connected = false`.
- **README:** sigue describiendo el lobby viejo y el botón "Jugar sin celular"; queda para el Sprint 9.

### Sprint 4 (hecho)

- **Archivos:** tipos en `src/host/escenarios/tipos.ts`, registro en `escenarios/index.ts` y Nelly entera (personajes, mate, textos, finales, tramos y guion) en `escenarios/nelly.ts`. Se borraron `casos.ts` y `guiones/`; `RELOJ` pasó a `reloj.ts`. La historia elegida sale de `escenarioActual()` (`ajustes.ts`).
- **Selector:** Ajustes → HISTORIA (sellar pasa a la siguiente; se guarda en `localStorage`) y `?escenario=<id>` (vale solo para esa visita; un id desconocido se ignora). La historia (tarjetas) se ve una vez por escenario en cada sesión; la capacitación, una sola vez.

**Cómo agregar una historia (Sprint 5):**

1. Copiar `escenarios/nelly.ts` a `escenarios/<id>.ts`, cambiar el contenido y exportar el `Escenario`.
2. Sumarlo a `ESCENARIOS` en `escenarios/index.ts`. No hay que tocar nada más; `npm run build` avisa si falta un campo.

Reglas del contenido:

- Exactamente **5** `casos` y 5 `guion.ventanillas`, en el mismo orden (el puntaje y `/api/score` cuentan con 5).
- `id`: minúsculas, números y guiones. No poner `llm` (el LLM solo conoce Nelly; sin esa marca, `?llm=1` usa el guion).
- `sabio` y `pasante` son los roles; en el guion y las reacciones siguen siendo las claves `gerardo*` y `tomas*`. El pasante tiene que ser **masculino**: el motor arma "<nombre> está perdido" y "lo anotó mal".
- En cada tramo: `tomasPreciso` y `tomasPapelito` contienen la `clave`, `tomasVago` no; `gerardoSi` contiene el dato; ningún `errores` contiene una variante de `aceptar`. La apertura no cuenta como pregunta. Mínimo 6 frases por bolsa.
- `reacciones.mate` y `.derrame` hablan del recurso nuevo. `recurso.dibujar` pinta en 18×26 con `rect()` de `art.ts`; `color` y `pajita` son los contadores de arriba.
- `sprite` (`PersonaSpec`) se recolorea; las expresiones dependen del rol (sabio: ojeras y enojo; pasante: confusión). Para una sabia, `voz` reemplaza la voz del rol (ej. `{ prefer: [/Elena.*Argentin/i, /Paulina/i], pitch: 0.95, rate: 0.9 }`).
- Nombres y `titulo` cortos; `textos.cartel` de unas 20 letras. Para CasaViva ("aplicar configuración") están `textos.planilla`, `textos.sellado` y `textos.rechazado`.
- `textos.capacitacion` y `recurso.capacitacion` se escriben enteros: nombran personajes y recurso.

**Igual en todas las historias:** el nombre del juego (título, menú, introducción y celular), el reloj de 11:00 a 13:00 (las tarjetas tienen que respetarlo), los nombres de las acciones (SELLAR, RECHAZAR, PAPELITO), el decorado (estantes, cuadro, radio, maceta) y el texto del celular antes de conectar ("tu mano en la ventanilla").

- **Ranking global:** no se guarda la historia, así que el título y el menú nombran cada final como la historia elegida en ese momento. `ranking.html` y el aviso de Telegram siguen usando los títulos de Nelly; el payload de Make ahora lleva además `escenario`.
- **Celular:** mensaje nuevo `{ t: 'recurso', boton }` (`protocol.ts`) para el texto del botón de servir.
- **Probado:** `npm run build`; en Chrome headless contra `dev-http`, con teclas, una partida entera de Nelly y otra de un escenario de prueba (ya borrado): menú, selector, historia, capacitación, 5 tramos, sello mal, rechazo de algo correcto, derrame, los 4 finales, iniciales, tabla, otra vez y menú. Texturas de Nelly idénticas píxel por píxel a las anteriores, sus datos copiados sin cambios y 44 textos del código anterior vistos otra vez iguales en la partida (salvo la ayuda de AJUSTES, que ahora dice "Voces, sonido e historia."). `?escenario=`, `?llm=1` (con `/api/dialogue` simulado) y el botón del celular con `controller.html` real en otra pestaña.
- **No probado:** `/api/score` y `/api/ranking` estaban simulados (no se escribió en Neon ni se avisó a Make, así que el campo `escenario` no se vio llegar); nada se escuchó; celular físico, Edge y Safari. Con una sola historia registrada, HISTORIA no tiene a cuál cambiar hasta el Sprint 5.
- **README:** las rutas `casos.ts` y `guiones/` quedaron viejas; Sprint 9.
- **Visto de paso (el código ya usaba esa fuente):** en Press Start 2P algunas mayúsculas con tilde salen como minúsculas ("TOMáS ANOTó" en la planilla).

### Sprint 5 (hecho)

- **Archivos nuevos:** `escenarios/casaviva.ts` (`casaviva`, Rubén y Hogarín, energizante) y `escenarios/veterinaria.ts` (`veterinaria`, Rufina y Lalo, croquetas), registrados en `escenarios/index.ts`.
- **Cambios chicos fuera de los escenarios:** `VentanillaGuion.signos` (signos que cuentan al comparar: sin esto "casa/cerraduraset", "84 kg" o "v2.31" se aceptaban como correctos); `PersonaSpec.melena` (pelo largo para la doctora); `sinTildes()` en `ui.ts` para el encabezado de la planilla (de paso corrige "TOMáS ANOTó": ahora sale "TOMAS ANOTO").
- En pantalla la doctora figura como **Rufina** (el motor arma "Paciencia de …" y "lo que dijo …"); "la doctora Rufina" aparece en la historia y en un final.
- Veterinaria es más fácil que Nelly (menos desgaste de paciencia, menos errores, paciencia mínima más baja) y su ventanilla 5 no tiene `requiereRelacion`: el cuento sale siempre, así que `faltaRelacion` y la versión fría no se usan. Las 12 palabras por frase se cumplen en su contenido, pero **no en los textos fijos del motor** (barra de consejo, avisos como "¡Estaba bien! Rufina odia que le hagan perder el tiempo", ayudas de la capacitación). Para el Sprint 6.
- **Probado:** `npm run build`; script temporal (borrado) con las reglas de contenido en las tres historias y partidas simuladas contra el motor. En el navegador del panel contra `dev-http`, las dos historias nuevas: selector en Ajustes, tarjetas y capacitación con teclas; los 5 tramos con el giro, rechazo acertado, rechazo de algo correcto y derrame (forzado llamando a `derramar()`); sello mal puesto en Veterinaria; y los 4 finales de cada una, sin errores de consola. Durante los tramos las teclas T, R, F y M las mandó un script. Los finales "justo" y "persiana" se forzaron y "cierre" se disparó adelantando el reloj.
- **Reloj en la prueba:** con el panel oculto el juego se dibujaba a ~1 cuadro por segundo y hubo que empujar los cuadros por script (en CasaViva, recién desde el paso 5). Falta medir cuánto dura una partida a ritmo real y con voces.
- **No probado:** nada se escuchó (la voz de Rufina no se verificó en ningún navegador), Edge, Safari, celular físico (incluido cómo entran "SERVIR LATA" y "DAR CROQUETAS" en su botón) y `/api/score` (se omitió el puntaje para no escribir en Neon ni avisar por Make).

### Sprint 6 (hecho)

- **Archivos:** `textos.ts` (nuevo: textos fijos del motor en versión normal y de chicos, `fijos()`); `Escenario.simple` en `escenarios/tipos.ts` (consejos, mate y capacitación en versión simple, cargados en las tres historias); `ajustes.ts` (campo `chicos`, `modoChicos()`; `?chicos=1` vale solo para esa visita); `voz.ts` (`hablando()`); `conversation.ts` (balance); `scene.ts` (tamaños, planilla con íconos, consejo y final narrados); `intro.ts` (historia y capacitación narradas); `menu.ts` (MODO CHICOS antes de VOLVER, con la sugerencia de La Pulga en la ayuda).
- **Balance:** la paciencia baja ×0,6; +2 cebadas y +1 papelito por ventanilla (cuando se acaban las pistas, el papelito repite la última); sellar mal o rechazar de más cuesta la mitad. Se toma al empezar cada partida.
- **Voces:** con modo chicos quedan prendidas: V y VOCES no las apagan. Si después se apaga el modo, las voces siguen prendidas (no se recuerda la preferencia anterior).
- **Tamaños:** diálogo, barra de consejo y planilla ×1,3. El cuadro de diálogo también crece ×1,3: con el tamaño de la ventana de prueba (800×486) las líneas nuevas no entraban y Tomás quedaba oculto.
- **Narración (narrador):** tarjetas de historia, pasos de la capacitación (texto y gesto), resumen de la capacitación y título + texto del final. La barra de consejo se lee cuando cambia; si justo suena una línea de diálogo, se reintenta en el cuadro siguiente.
- **Probado:** `npm run build`; en `dev-http` con teclado: partida sin modo chicos (menú, ajustes, ventanilla 1 con papelito, final forzado) y con `?chicos=1` (historia narrada, capacitación completa con narración, ventanilla 1 con planilla, final forzado con texto narrado). Comprobado por código: caída de paciencia 0,24/s (0,4 × 0,6), penalidad ×0,5, 5 cebadas y 4 papelitos en la primera ventanilla. Frases de 12 palabras o menos, revisadas con un script heurístico.
- **No probado:**
  - **Nada se escuchó.** El navegador de prueba no tiene voces en español, así que se simularon (`speechSynthesis`) y se registró lo que se habría dicho. Falta escuchar tiempos, volumen y si el narrador tapa a los personajes, en Edge y en la PC del aula.
  - No se jugó una partida completa de las cinco ventanillas, ni con modo chicos ni sin él. El equilibrio (si es de verdad más fácil) hay que medirlo jugando.
  - Celular real.
  - En 800×486 el título del tramo se superpone con los rótulos de ATENCIÓN y PACIENCIA. El HUD no se tocó en este sprint; hay que mirarlo a 1280×720.

### Sprint 7 (hecho)

- **Archivos nuevos:** `src/host/pausa.ts` (overlay de pausa) y `qr.ts` (QR compartido con el título). Cambios en `net.ts`, `main.ts`, `input.ts`, `scene.ts`, `conversation.ts`, `title.ts`, `shared/protocol.ts`, `controller/main.ts` y `controller.html`.
- **Pausa:** P o Esc en la PC, o el botón **PAUSA** del celular. Opciones SEGUIR / MENÚ: inclinar o ←/→ eligen, sellar o Enter aceptan; rechazar, P o Esc siguen. No corren el reloj, la paciencia, los turnos ni los avisos. La voz se corta y la línea cortada se repite al seguir.
- **Latido:** el celular manda `ping` cada 1 s y la PC contesta `pong`. Sin sensores ni ping por 3 s, la PC da `lost` y pausa. Sin respuesta por 5 s, el celular tira la conexión y **vuelve a entrar solo** a la misma sala, sin recargar. La PC también vuelve a publicar la sala si se quedó sin internet. Tiempos en `shared/protocol.ts`.
- **Corte en la partida:** overlay "CELULAR DESCONECTADO" con código, QR, estado de la sala y SEGUIR CON TECLADO / MENÚ. Al volver, cuenta de 3 s, recalibra y sigue; si la pausa la había pedido el jugador, queda en pausa. También sale en la pantalla de puntaje.
- **Dos celulares:** maneja el último que entra; el otro queda ignorado y retoma solo si ese se calla.
- **Reconexión probada (navegador del panel, `dev-http`, `controller.html` real en otra pestaña, WebRTC por el servidor público de PeerJS):** al cerrar la pestaña la PC pausó en unos 3,5 s; al reabrirla con la misma sala y tocar CONECTAR volvió, contó 3 s y siguió con el reloj donde estaba. Con un corte silencioso (se anularon los envíos del celular) la PC pausó a los 3,1 s y la misma página reconectó sola.
- **También probado:** `npm run build`; reloj y paciencia quietos 10 s en pausa; botón PAUSA e inclinación del control; P, Esc, R, flechas y MENÚ; pausa mientras el personaje "piensa", con la planilla abierta y justo después de decidir, con las voces es-MX de la Mac (en modo chicos); sala caída y recuperada (socket cerrado y `navigator.onLine` simulados).
- **No probado:** **celular físico y WiFi apagado de verdad** (ni el celular ni la PC), nada se escuchó, Edge, Safari/iOS y `?llm=1`. En el panel los sensores se simularon (se forzó el permiso y se inyectó la inclinación), así que golpe y sacudida reales en la pausa no se probaron.
- **Ensayar antes de la demo:** cortar el WiFi **del celular** y volver a prenderlo, y repetir con el de la PC. La reconexión necesita internet (PeerJS en la nube), no solo la red local. Si el corte es corto, la misma conexión puede revivir sola.
- **Fuera de alcance:** en la capacitación y la historia no hay pausa automática (no corre el reloj; Esc vuelve al menú). En el menú, un corte sigue llevando al título, y al reconectar se entra solo al menú.
- **README:** falta contar la pausa, el latido y P/Esc (Sprint 9).

### Sprint 8 (hecho)

- **Archivos:** `controller.html` y `src/controller/main.ts`. Pausa, latido y reconexión no se tocaron.
- **Hecho:** `#dbg` (inclinación) oculto salvo con `?debug`. SELLAR y RECHAZAR llevan ✓ y ✗. Destello de pantalla completa (`#flash`, verde claro, 0,45 s) al llegar cada `did`, con `navigator.vibrate(30)` donde exista. Título y encabezado en Press Start 2P, resto en VT323, como en la PC.
- **Textos de servir:** "SERVIR MATE", "SERVIR LATA" y "DAR CROQUETAS" entran en una línea a 360 px (DAR CROQUETAS mide 125 px de 137 disponibles). Los nombres salen de `nelly.ts`, `casaviva.ts` y `veterinaria.ts`.
- **Probado:** `npm run build`; `dev-http` con la PC en otra pestaña y `controller.html?r=` a 360×640, conectado, con captura. Tecla T en la PC: el celular recibió `✔ SELLO` y el destello se disparó (1 vez). Las etiquetas se probaron cambiando el texto del botón a mano, no cambiando de historia en la PC.
- **Para probar en el navegador de prueba:** `DeviceMotionEvent.requestPermission` y `DeviceOrientationEvent.requestPermission` tienen que devolver `'granted'` (stub), si no el CONECTAR da "Sin permiso de sensores".
- **No probado:**
  - Celular real: iOS (el destello es lo que da la confirmación) y Android (vibración).
  - Cambiar de historia en la PC y ver el texto llegar por `recurso` en el celular (CasaViva y Veterinaria).
  - `?debug` en el celular (se ve el texto con la clase `hidden` quitada, sin captura).
  - La fuente Press Start 2P sale de Google Fonts; sin internet cae a VT323 y a monoespaciada.
  - Ninguna captura del destello: solo se comprobó que la clase `on` se agrega.
  - Los `navigator.vibrate` bloqueados en la consola del panel son del gesto de usuario, no del código.
