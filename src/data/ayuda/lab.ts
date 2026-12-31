// Ayuda guiada del laboratorio: qué señala cada paso y cuándo avanza. Los textos
// van aparte (`lab-es.ts`, `lab-en.ts`) y se descarga solo el del idioma de la
// página; al compartir esta estructura, los dos idiomas no pueden separarse.
//
// Cada selector se comprueba contra el código en tests/ayuda-lab.test.ts.
//
// El repositorio es público, y el laboratorio también: aquí no va ninguna regla
// de detección ni nada que sirva para atacar el sitio.

import type { AyudaSuperficie, ContextoAyuda, Datos, Pista, Recorrido, Zona } from './tipos'
import type { Locale } from '../../i18n/config'
import type { TextosLab } from './lab-es'

const VISITA = ['visitante'] as const

export const ENTRADA = '/lab/fingerprint'
export const SALA = '/lab/fingerprint/[room]'
export const TABLERO = '/lab/fingerprint/[room]/board'
export const SITIO = '/lab/site-check'

/** Las páginas del laboratorio son iguales para todos: el contexto también. */
export const contextoLab = (idioma: Locale): ContextoAyuda => ({
  superficie: 'lab',
  idioma,
  usuario: 'visita',
  rol: 'visitante',
  soloLectura: false,
  efimero: false,
})

export const recorridosLab = ({ recorridos: r }: TextosLab): Recorrido[] => {
  /** Al tablero se llega creando una sala, y eso lo decide la persona. */
  const alTablero = { pagina: TABLERO, desde: ENTRADA, abrir: '[data-ayuda="acepto"]:not([data-marcada]), #create-room:not([disabled])', comoLlegar: r.comunes.creaSala, aMano: true } as const
  const alCelular = { pagina: SALA, desde: ENTRADA, comoLlegar: r.comunes.abreEnCelular } as const
  const corta = { si: '#board-expired', texto: r.comunes.vencida, boton: r.comunes.otraSala, recorrido: 'lab-medir' }
  return [
    {
      id: 'lab-medir',
      titulo: r.medir.titulo,
      resumen: r.medir.resumen,
      roles: VISITA,
      entero: true,
      corta,
      pasos: [
        { pagina: ENTRADA, objetivo: '[data-ayuda="senales"]', ...r.medir.pasos[0], escena: 'leer' },
        { pagina: ENTRADA, objetivo: '[data-ayuda="acepto"]', ...r.medir.pasos[1], escena: 'elegir', avanza: { tipo: 'lleno', selector: '#consent' } },
        { pagina: ENTRADA, objetivo: '#create-room', ...r.medir.pasos[2], escena: 'tocar' },
        { ...alTablero, objetivo: '[data-ayuda="qr"]', ...r.medir.pasos[3], escena: 'escanear', donde: 'otra' },
      ],
    },
    {
      id: 'lab-comparar',
      titulo: r.comparar.titulo,
      resumen: r.comparar.resumen,
      roles: VISITA,
      en: 'computador',
      corta,
      pasos: [
        { ...alTablero, objetivo: '[data-ayuda="qr"]', ...r.comparar.pasos[0], escena: 'escanear', donde: 'otra', avanza: { tipo: 'llega', selector: '#device-count', a: 1 } },
        { ...alTablero, objetivo: '[data-ayuda="contador"]', ...r.comparar.pasos[1], escena: 'esperar', donde: 'aqui', avanza: { tipo: 'llega', selector: '#device-count', a: 1 } },
        { ...alTablero, objetivo: '#devices', ...r.comparar.pasos[2], escena: 'leer', donde: 'aqui' },
        { ...alTablero, objetivo: '[data-ayuda="qr"]', ...r.comparar.pasos[3], escena: 'cookies-huella', donde: 'otra', avanza: { tipo: 'aparece', selector: '[data-revisita]' } },
        { ...alTablero, objetivo: '[data-revisita]', ...r.comparar.pasos[4], escena: 'reconocer', donde: 'aqui' },
      ],
    },
    {
      id: 'lab-celular',
      titulo: r.celular.titulo,
      resumen: r.celular.resumen,
      roles: VISITA,
      en: 'celular',
      pasos: [
        { ...alCelular, objetivo: '#accept', ...r.celular.pasos[0], escena: 'tocar', donde: 'aqui', avanza: { tipo: 'aparece', selector: '#result' } },
        { ...alCelular, objetivo: '[data-ayuda="etiqueta"]', ...r.celular.pasos[1], escena: 'panorama', donde: 'aqui' },
        { ...alCelular, objetivo: '#signals', ...r.celular.pasos[2], escena: 'leer', donde: 'aqui' },
        { ...alCelular, objetivo: '[data-ayuda="rareza"]', ...r.celular.pasos[3], escena: 'multitud', donde: 'aqui' },
      ],
    },
    {
      id: 'lab-sitio',
      titulo: r.sitio.titulo,
      resumen: r.sitio.resumen,
      roles: VISITA,
      pasos: [
        { pagina: SITIO, objetivo: '#site-check-input', ...r.sitio.pasos[0], escena: 'escribir', avanza: { tipo: 'lleno', selector: '#site-check-input' } },
        { pagina: SITIO, objetivo: '#site-check-submit', ...r.sitio.pasos[1], escena: 'tocar', avanza: { tipo: 'aparece', selector: '#site-check-results > *' } },
        { pagina: SITIO, objetivo: '#site-check-results', ...r.sitio.pasos[2], escena: 'leer' },
      ],
    },
  ]
}

const num = (d: Datos, k: string) => (typeof d[k] === 'number' ? (d[k] as number) : null)

/** Las señales que el celular muestra con tu valor, una ficha por cada una. */
const EXPLICA: Partial<Record<string, Pista['explicador']>> = { canvas: 'trazo-canvas', audio: 'onda-audio', fonts: 'fuentes' }

export const pistasLab = ({ pistas: p }: TextosLab): Record<string, Pista> => {
  const senales = Object.fromEntries(
    Object.entries(p.senales).map(([clave, t]): [string, Pista] => [
      `senal-${clave}`,
      {
        ...t,
        explicador: EXPLICA[clave],
        aqui: (d) => {
          const bits = num(d, 'bits')
          if (bits === null) return null
          return bits > 0 ? p.tuSenal(2 ** bits) : p.sinSenal
        },
      },
    ])
  )
  const pruebas = Object.fromEntries(
    Object.entries(p.pruebas).map(([id, t]): [string, Pista] => [`prueba-${id}`, { ...t, aqui: (d) => p.pruebaAqui[d.estado as keyof typeof p.pruebaAqui] ?? null }])
  )
  return {
    ...senales,
    ...pruebas,
    contexto: p.contexto,
    gestos: p.gestos,
    bits: { ...p.bits, explicador: 'multitud', lee: '[data-uno-en]', aqui: (d) => (d.texto ? p.bitsAqui(String(d.texto)) : null) },
    rareza: { ...p.rareza, explicador: 'multitud' },
    'sin-cookies': { ...p.sinCookies, explicador: 'cookies-huella' },
    defensas: { ...p.defensas, lee: '.fd-tab[aria-selected="true"]', aqui: (d) => (d.texto ? (p.defensasAqui[String(d.texto)] ?? null) : null) },
    pasivo: p.pasivo,
    efimero: p.efimero,
    redes: p.redes,
    pipelines: p.pipelines,
    cobertura: p.cobertura,
    experimentos: { ...p.experimentos, resalta: '[data-ayuda="banco"]' },
    absorbidos: { ...p.absorbidos, explicador: 'repetido' },
    repetidos: { ...p.repetidos, explicador: 'repetido' },
    mutacion: { ...p.mutacion, explicador: 'mutante', aqui: (d) => (num(d, 'pct') === null ? null : p.mutacionAqui(num(d, 'pct')!)) },
    aceptado: p.aceptado,
    quiebre: p.quiebre,
    recuperacion: p.recuperacion,
    p95: { ...p.p95, aqui: (d) => (num(d, 'ms') === null ? null : p.p95Aqui(Math.round(num(d, 'ms')! / 100) / 10)) },
    desorden: p.desorden,
    montos: p.montos,
  }
}

export const zonasLab = ({ zonas: z }: TextosLab): Zona[] => {
  const de = (pagina: string, selector: string, t: { titulo: string; texto: string }): Zona => ({ pagina, selector, ...t })
  return [
    de('/lab', '[data-ayuda="banco"]', z.banco),
    de('/lab', '[data-ayuda="cifras"]', z.cifras),
    de('/lab', '[data-ayuda="pipeline"]', z.pipeline),
    de('/lab', '[data-ayuda="hallazgos"]', z.hallazgos),
    de('/lab', '[data-ayuda="carga"]', z.carga),
    de('/lab', '[data-ayuda="pasarela"]', z.pasarela),
    de('/lab', '[data-ayuda="analizador"]', z.analizador),
    de(ENTRADA, '[data-huella]', z.visor),
    de(ENTRADA, '[data-ayuda="senales"]', z.senales),
    de(ENTRADA, '[data-medidor]', z.medidor),
    de(ENTRADA, '[data-ayuda="acepto"]', z.acepto),
    de(ENTRADA, '#create-room', z.crear),
    de(SALA, '#accept', z.aceptar),
    de(SALA, '[data-ayuda="etiqueta"]', z.etiqueta),
    de(SALA, '#signals', z.tusSenales),
    de(SALA, '[data-ayuda="rareza"]', z.rareza),
    de(TABLERO, '[data-ayuda="qr"]', z.qr),
    de(TABLERO, '[data-ayuda="contador"]', z.contador),
    de(TABLERO, '#devices', z.tarjetas),
    de(TABLERO, '[data-defensas]', z.defensas),
    de(SITIO, '#site-check-input', z.dominio),
    de(SITIO, '#site-check-submit', z.analizar),
    de(SITIO, '[data-ayuda="pruebas"]', z.pruebas),
    de(SITIO, '#site-check-results', z.resultados),
  ]
}

export const ayudaLab = (t: TextosLab): AyudaSuperficie => ({
  recorridos: recorridosLab(t),
  pistas: pistasLab(t),
  zonas: zonasLab(t),
  resto: t.resto,
  contacto: () => ({ texto: t.contacto, href: '/contact' }),
})
