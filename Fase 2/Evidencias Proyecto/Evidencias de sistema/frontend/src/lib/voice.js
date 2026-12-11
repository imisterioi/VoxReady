import { useEffect, useState } from 'react';

// ---------------------------------------------------------------------------
// Voz del entrevistador (síntesis de voz del navegador, gratis).
//
// Cada navegador trae voces distintas. Las más humanas son las "Natural"
// de Microsoft Edge (p. ej. "Catalina" y "Lorenzo" de Chile) y, en Chrome,
// las voces "Google español". Aquí se elige la mejor disponible y se
// recuerda la elección del usuario.
// ---------------------------------------------------------------------------

const KEY = 'voxready_voice';

// Puntaje de "naturalidad" de una voz: mayor = más humana
function scoreVoice(voice) {
  const name = voice.name.toLowerCase();
  const lang = voice.lang.toLowerCase().replace('_', '-');
  let score = 0;

  if (/natural|neural|online/.test(name)) score += 100; // voces neuronales (Edge)
  if (/google/.test(name)) score += 60; // voces en la nube de Chrome
  if (!voice.localService) score += 10; // las voces en línea suelen ser mejores

  if (lang === 'es-cl') score += 30; // acento chileno primero
  else if (/^es-(419|mx|ar|co|pe|us)$/.test(lang)) score += 20; // luego Latinoamérica
  else if (lang === 'es-es') score += 10;
  else if (lang === 'en-us') score += 30; // inglés: Estados Unidos primero
  else if (/^en-(gb|ca|au|ie|nz)$/.test(lang)) score += 20;

  if (/sabina|helena|laura|pablo/.test(name) && !/natural|online/.test(name)) score -= 20; // voces antiguas de Windows
  return score;
}

// Idioma de la práctica ('es' | 'en') → prefijo de las voces y etiqueta BCP-47 por defecto.
const baseLang = (lang) => (String(lang || 'es').toLowerCase().startsWith('en') ? 'en' : 'es');
export const speechLangFor = (lang) => (baseLang(lang) === 'en' ? 'en-US' : 'es-CL');

// Voces del navegador para un idioma, de la más natural a la menos.
export function getVoicesFor(lang = 'es') {
  if (typeof window === 'undefined' || !window.speechSynthesis) return [];
  const prefix = baseLang(lang);
  return window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang.toLowerCase().startsWith(prefix))
    .sort((a, b) => scoreVoice(b) - scoreVoice(a));
}

export function getSpanishVoices() {
  return getVoicesFor('es');
}

export function isNaturalVoice(voice) {
  return scoreVoice(voice) >= 60;
}

// Nombre corto para mostrar: "Microsoft Catalina Online (Natural) - Spanish (Chile)" → "Catalina · Chile"
export function voiceLabel(voice) {
  const clean = voice.name
    .replace(/^Microsoft\s+/i, '')
    .replace(/\s*Online\s*\(Natural\)/i, '')
    .replace(/\s*-\s*(?:Spanish|English)\s*\(([^)]+)\)/i, ' · $1');
  return isNaturalVoice(voice) ? `${clean} (natural)` : clean;
}

// Hook: voces del idioma de la práctica + voz elegida (persistida por idioma)
export function useInterviewerVoice(lang = 'es') {
  const code = baseLang(lang);
  const storageKey = code === 'es' ? KEY : `${KEY}_${code}`;
  const [voices, setVoices] = useState(() => getVoicesFor(code));
  const [voiceURI, setVoiceURIState] = useState(() => {
    try {
      return localStorage.getItem(storageKey) || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    if (!window.speechSynthesis) return;
    // Las voces se cargan de forma asíncrona en la mayoría de navegadores
    const update = () => setVoices(getVoicesFor(code));
    update();
    try {
      setVoiceURIState(localStorage.getItem(storageKey) || '');
    } catch {
      /* almacenamiento no disponible */
    }
    window.speechSynthesis.addEventListener('voiceschanged', update);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', update);
  }, [code, storageKey]);

  const setVoiceURI = (uri) => {
    setVoiceURIState(uri);
    try {
      localStorage.setItem(storageKey, uri);
    } catch {
      /* almacenamiento no disponible */
    }
  };

  // Si la voz guardada no está disponible, se usa la primera de la lista.
  const voice = voices.find((v) => v.voiceURI === voiceURI) || voices[0] || null;

  return { voices, voice, setVoiceURI };
}

// Lectura APLAZADA pendiente. Cuando la síntesis está ocupada se cancela y se deja pasar un
// tick antes de hablar (Chromium descarta la utterance si se cancela y se habla en el mismo
// tick). Ese temporizador NO lo detiene `speechSynthesis.cancel()`, así que se guarda aquí:
// sin esto, una pregunta aplazada podía empezar a sonar después de terminar la entrevista.
let pendingSpeak = null;

function clearPendingSpeak() {
  if (pendingSpeak != null) {
    clearTimeout(pendingSpeak);
    pendingSpeak = null;
  }
}

// Silencia al entrevistador por completo: la lectura en curso, la que espera en la cola del
// navegador y la aplazada. Es la forma segura de cortar la voz al terminar o descartar la
// práctica. Nunca lanza: sin soporte de síntesis no hay nada que detener.
export function stopSpeaking() {
  clearPendingSpeak();
  if (typeof window === 'undefined') return;
  try {
    window.speechSynthesis?.cancel();
  } catch {
    /* el navegador no expone cancel(): no hay nada que detener */
  }
}

// Lee un texto con la voz indicada. Devuelve la utterance para escuchar eventos.
// `onEnd` sólo se llama si la reproducción TERMINA normalmente; `onError` recibe el motivo
// técnico ('not-allowed', 'interrupted', 'synthesis-failed'…). Sin `onError`, se mantiene
// el comportamiento anterior (onEnd también en error) para no romper otros llamadores.
export function speak(text, voice, { onStart, onEnd, onError, lang } = {}) {
  if (!window.speechSynthesis) {
    (onError || onEnd)?.('unavailable'); // no se finge que se reprodujo
    return null;
  }

  const utterance = new SpeechSynthesisUtterance(text);
  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  } else {
    // Sin voz del idioma instalada: al menos se pide el idioma correcto al navegador.
    utterance.lang = speechLangFor(lang);
  }
  // Velocidad del entrevistador (1 = normal). Las voces básicas suenan mejor algo más lentas que las naturales
  utterance.rate = voice && isNaturalVoice(voice) ? 1.3 : 1.2;
  utterance.pitch = 1;

  utterance.onstart = () => onStart?.();
  utterance.onend = () => onEnd?.();
  utterance.onerror = (event) => {
    const reason = event?.error || 'synthesis-failed';
    if (onError) onError(reason);
    else onEnd?.();
  };

  // Sólo se cancela si hay algo en curso. Cancelar siempre (aunque no hubiera nada) es lo
  // que hacía que Chromium descartara la utterance recién creada. Tras cancelar se deja
  // pasar un tick para que el navegador procese la cancelación antes de hablar.
  const busy = window.speechSynthesis.speaking || window.speechSynthesis.pending;
  if (busy) {
    window.speechSynthesis.cancel();
    // Una sola lectura aplazada: la nueva reemplaza a la anterior y ambas se pueden
    // cancelar después con `stopSpeaking()`.
    clearPendingSpeak();
    pendingSpeak = setTimeout(() => {
      pendingSpeak = null;
      window.speechSynthesis.speak(utterance);
    }, 0);
  } else {
    clearPendingSpeak();
    window.speechSynthesis.speak(utterance);
  }
  return utterance;
}
