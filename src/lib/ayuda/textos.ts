// Lo que dice la propia ayuda (botones, avisos, títulos), en cada idioma. No va
// en los diccionarios de `src/i18n` porque se descarga con la ayuda y no con la
// página: quien no la abre no lo paga.
//
// Módulo puro.

import type { Locale } from '../../i18n/config'

const es = {
  ayuda: 'Ayuda',
  pasoAPaso: 'Ayuda paso a paso',
  siguiente: 'Siguiente',
  terminar: 'Terminar',
  atras: 'Atrás',
  entendido: 'Entendido',
  cerrar: 'Cerrar',
  salir: 'Salir del recorrido',
  cuenta: (n: number, de: number) => `${n} de ${de}`,
  paso: (n: number, de: number) => `Paso ${n} de ${de}`,
  enCelular: 'En tu celular',
  enComputador: 'En este computador',
  enOtro: 'En el otro aparato',
  // Cuando la persona todavía no está donde toca.
  llevame: 'Llévame',
  otraPagina: 'Este paso es en otra página.',
  hayVentana: 'Hay una ventana abierta encima.',
  cerrarVentana: 'Cerrarla y seguir',
  tocaIluminado: 'Para seguir, toca el botón iluminado.',
  sinAbrir: 'Este paso es en una ventana que todavía no está abierta.',
  noEsta: 'No encuentro esto en la pantalla. Prueba recargando la página.',
  // Cierre.
  terminaste: (t: string) => `Terminaste «${t}»`,
  sigue: (t: string) => `Sigue «${t}», o vuelve cuando quieras.`,
  todosHechos: 'Ya hiciste todos. Los puedes repetir desde «Ayuda».',
  quedanOtros: 'Los demás recorridos están en «Ayuda».',
  seguir: 'Seguir',
  // Centro.
  cerrarAyuda: 'Cerrar la ayuda',
  teLoMuestro: 'Te lo muestro en la pantalla, paso a paso.',
  todosRecorridos: 'Ya hiciste todos los recorridos.',
  llevas: (n: number, de: number) => `Llevas ${n} de ${de} recorridos.`,
  buscar: 'Buscar en la ayuda',
  queNecesitas: '¿Qué necesitas hacer?',
  seguirDonde: 'Seguir donde ibas',
  mapa: '¿Qué es cada cosa?',
  mapaSub: 'Señalo las partes de esta pantalla.',
  aqui: 'En esta pantalla',
  recorridos: 'Recorridos',
  pasos: (n: number) => (n === 1 ? '1 paso' : `${n} pasos`),
  yaHecho: ', ya lo hiciste',
  noEstaLoQueBuscas: '¿No está lo que buscas?',
  queSignifica: 'Qué significa',
  nada: (q: string) => `No encontré nada con «${q}». Prueba con otra palabra o escríbeme.`,
  resultados: (n: number) => (n === 0 ? 'Sin resultados' : n === 1 ? '1 resultado' : `${n} resultados`),
  // Mapa.
  cerrarMapa: 'Cerrar el mapa',
  anterior: 'Anterior',
  // Fichas.
  queEs: (t: string) => `¿Qué es ${t}?`,
  muestrame: 'Muéstrame cómo',
}

export type TextosAyuda = typeof es

const en: TextosAyuda = {
  ayuda: 'Help',
  pasoAPaso: 'Help, step by step',
  siguiente: 'Next',
  terminar: 'Finish',
  atras: 'Back',
  entendido: 'Got it',
  cerrar: 'Close',
  salir: 'Leave the tour',
  cuenta: (n, de) => `${n} of ${de}`,
  paso: (n, de) => `Step ${n} of ${de}`,
  enCelular: 'On your phone',
  enComputador: 'On this computer',
  enOtro: 'On the other device',
  llevame: 'Take me there',
  otraPagina: 'This step is on another page.',
  hayVentana: 'There is a window open on top.',
  cerrarVentana: 'Close it and continue',
  tocaIluminado: 'To continue, tap the highlighted button.',
  sinAbrir: 'This step is in a window that is not open yet.',
  noEsta: 'I can’t find this on the screen. Try reloading the page.',
  terminaste: (t) => `You finished “${t}”`,
  sigue: (t) => `Next is “${t}”, or come back whenever you like.`,
  todosHechos: 'You have done them all. You can repeat them from “Help”.',
  quedanOtros: 'The other tours are under “Help”.',
  seguir: 'Continue',
  cerrarAyuda: 'Close help',
  teLoMuestro: 'I’ll show you on the screen, step by step.',
  todosRecorridos: 'You have done every tour.',
  llevas: (n, de) => `You have done ${n} of ${de} tours.`,
  buscar: 'Search the help',
  queNecesitas: 'What do you need to do?',
  seguirDonde: 'Pick up where you left off',
  mapa: 'What is each thing?',
  mapaSub: 'I point out the parts of this screen.',
  aqui: 'On this screen',
  recorridos: 'Tours',
  pasos: (n) => (n === 1 ? '1 step' : `${n} steps`),
  yaHecho: ', already done',
  noEstaLoQueBuscas: 'Can’t find it?',
  queSignifica: 'What it means',
  nada: (q) => `Nothing found for “${q}”. Try another word or write to me.`,
  resultados: (n) => (n === 0 ? 'No results' : n === 1 ? '1 result' : `${n} results`),
  cerrarMapa: 'Close the map',
  anterior: 'Previous',
  queEs: (t) => `What is ${t}?`,
  muestrame: 'Show me how',
}

export const textosAyuda = (idioma: Locale): TextosAyuda => (idioma === 'en' ? en : es)
