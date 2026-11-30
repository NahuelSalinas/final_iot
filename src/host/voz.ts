// Voces de los personajes con la Web Speech API del navegador: gratis y sin archivos. Solo habla la PC.
// Edge trae voces es-AR; si no están, se cae en es-MX / es-US / es-ES. Sin voces en español el juego anda igual.

export type Rol = 'gerardo' | 'tomas' | 'narrador';
/** Voz preferida (por nombre, en orden) y cómo suena. */
export type PerfilVoz = { prefer: RegExp[]; pitch: number; rate: number };

/** La voz de cada rol. Un escenario puede reemplazar la de sus personajes (setPerfiles). */
const BASE: Record<Rol, PerfilVoz> = {
  // grave y lento
  gerardo: { prefer: [/Tomas.*Argentin/i, /Grandpa/i, /Jorge|Diego/i, /Raul|Alvaro/i], pitch: 0.8, rate: 0.9 },
  // agudo y rápido
  tomas: { prefer: [/Mateo.*Urugu/i, /Reed|Eddy/i, /Juan/i, /Pablo/i], pitch: 1.25, rate: 1.1 },
  narrador: { prefer: [/Elena.*Argentin/i, /Paulina|M[oó]nica/i, /Sabina|Helena/i], pitch: 1, rate: 0.95 },
};
let perfil = BASE;

/** Tope para que la voz empiece a sonar; pasado esto se da por perdida y el juego sigue. */
const ESPERA_ARRANQUE = 4000;
const DEBUG = typeof location !== 'undefined' && new URLSearchParams(location.search).has('debug');

const synth = typeof speechSynthesis !== 'undefined' ? speechSynthesis : undefined;
/** Voces en español, de la más cercana (es-AR) a la más lejana. */
let voces: SpeechSynthesisVoice[] = [];
let elegidas = '';
/** Referencia viva a lo que está sonando: si se la lleva el recolector, Chrome no dispara onend. */
const sonando = new Set<SpeechSynthesisUtterance>();
let cortar: (() => void) | undefined;

const cercania = (v: SpeechSynthesisVoice) => (/es[-_]AR/i.test(v.lang) ? 0 : /es[-_](US|MX|419)/i.test(v.lang) ? 1 : 2);

function elegir(p: PerfilVoz): SpeechSynthesisVoice | undefined {
  for (const re of p.prefer) {
    const v = voces.find((x) => re.test(x.name.normalize('NFC')));
    if (v) return v;
  }
  return voces[0];
}

function cargar() {
  voces = (synth?.getVoices() ?? []).filter((v) => /^es/i.test(v.lang)).sort((a, b) => cercania(a) - cercania(b));
  if (!DEBUG || !voces.length) return;
  const resumen = (Object.keys(perfil) as Rol[]).map((rol) => {
    const v = elegir(perfil[rol]);
    return `[voz] ${rol}: ${v?.name} (${v?.lang}${v?.localService ? ', local' : ', de red'})`;
  });
  if (resumen.join() === elegidas) return;
  elegidas = resumen.join();
  console.log(`[voz] en español: ${voces.map((v) => `${v.name} [${v.lang}]`).join(' · ')}`);
  resumen.forEach((r) => console.log(r));
}

cargar();
synth?.addEventListener('voiceschanged', cargar);
// sin esto la voz sigue hablando después de recargar la página
if (synth) window.addEventListener('pagehide', () => synth.cancel());

/** Cambia las voces propias de la historia; el rol que venga vacío vuelve a la de siempre. */
export function setPerfiles(propios: Partial<Record<Rol, PerfilVoz>>) {
  const definidos = Object.fromEntries(Object.entries(propios).filter(([, v]) => v));
  perfil = { ...BASE, ...definidos };
  cargar(); // con ?debug vuelve a mostrar qué voz quedó para cada rol
}

/** El jugador quiere voces (se apaga con V o ?voz=0). */
export let activa = !!synth;

export function setVoz(on: boolean) {
  activa = on && !!synth;
  if (!on) cancelar();
}

/** ¿Hay algo sonando ya? Sirve para no pisar una línea de diálogo con un aviso. */
export const hablando = (): boolean => !!synth?.speaking;

export function hayVoces(): boolean {
  if (!voces.length) cargar();
  return voces.length > 0;
}

/**
 * ¿La próxima línea se va a escuchar? Hace falta que estén activadas, que haya voces en español y que
 * alguien haya hecho clic o apretado una tecla en la PC (el navegador no deja sonar antes).
 */
export function vozLista(): boolean {
  return activa && hayVoces() && (navigator.userActivation?.hasBeenActive ?? true);
}

/**
 * Dice un texto con la voz del personaje. La promesa se cumple cuando termina de sonar (o enseguida si
 * no hay voz). `onPalabra` recibe la posición en `texto` de cada palabra, si el navegador la informa.
 */
export function hablar(texto: string, rol: Rol, onPalabra?: (i: number) => void, onInicio?: () => void): Promise<void> {
  if (!synth || !vozLista() || !texto.trim()) return Promise.resolve();
  cancelar();
  const p = perfil[rol];
  // Se reemplaza carácter por carácter para que las posiciones de onboundary sigan valiendo en `texto`.
  // Las palabras en mayúsculas pasan a minúsculas porque algunas voces las deletrean.
  const u = new SpeechSynthesisUtterance(texto.replace(/[★…]/g, ' ').replace(/\p{Lu}{3,}/gu, (w) => w.toLowerCase()));
  const v = elegir(p);
  u.voice = v ?? null;
  u.lang = v?.lang ?? 'es-AR';
  u.pitch = p.pitch;
  u.rate = p.rate;

  return new Promise((resolve) => {
    let listo = false;
    let palabras = 0;
    const t0 = performance.now();
    const fin = () => {
      if (listo) return;
      listo = true;
      clearTimeout(tope);
      clearTimeout(sinArranque);
      clearInterval(viva);
      sonando.delete(u);
      if (cortar === parar) cortar = undefined;
      if (DEBUG) console.log(`[voz] ${rol}: ${Math.round(performance.now() - t0)} ms, onboundary x${palabras}`);
      resolve();
    };
    const parar = () => {
      fin();
      synth.cancel();
    };
    const tope = setTimeout(parar, 3000 + texto.length * 110); // por si onend nunca llega (Safari)
    const sinArranque = setTimeout(parar, ESPERA_ARRANQUE);
    // Chrome corta las voces de red a los ~15 s si no se las "pincha"
    const viva = setInterval(() => {
      if (!u.voice?.localService && synth.speaking) {
        synth.pause();
        synth.resume();
      }
    }, 10000);
    u.onstart = () => {
      clearTimeout(sinArranque);
      if (!listo) onInicio?.();
    };
    u.onboundary = (e) => {
      if (listo || e.name === 'sentence') return;
      clearTimeout(sinArranque);
      palabras++;
      onPalabra?.(e.charIndex);
    };
    u.onend = fin;
    u.onerror = (e) => {
      if (DEBUG) console.log(`[voz] ${rol}: error ${e.error}`);
      fin();
    };
    cortar = parar;
    sonando.add(u);
    synth.speak(u);
  });
}

/** Calla lo que esté sonando y cumple su promesa. */
export function cancelar() {
  if (cortar) cortar();
  else if (synth && (synth.speaking || synth.pending)) synth.cancel();
}
