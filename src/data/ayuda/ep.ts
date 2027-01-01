// Ayuda de `/ep`, la página de la etapa productiva. La leen aprendices del SENA,
// así que cita y ubica, sin interpretar: ni la ley ni las reglas del centro se
// explican aquí más allá de lo que la página ya dice.
//
// Solo en español, como la página. Cada selector se comprueba contra el código en
// tests/ayuda-ep.test.ts.

import type { AyudaSuperficie, ContextoAyuda, Datos, Pista, Recorrido, Zona } from './tipos'

export const CONTEXTO_EP: ContextoAyuda = {
  superficie: 'ep',
  idioma: 'es',
  usuario: 'visita',
  rol: 'visitante',
  soloLectura: false,
  efimero: false,
}

const pagina = '/ep'
const roles = ['visitante'] as const

export const RECORRIDOS_EP: readonly Recorrido[] = [
  {
    id: 'ep-cronograma',
    titulo: 'Arma tu cronograma',
    resumen: 'Todas tus fechas a partir del día en que empiezas.',
    roles,
    pasos: [
      { pagina, objetivo: '#calc-tipo', escena: 'elegir', titulo: 'Tu programa', texto: 'Elige técnico o tecnólogo. La etapa productiva dura lo mismo en los dos.' },
      {
        pagina,
        objetivo: '#calc-inicio',
        escena: 'escribir',
        ejemplo: '09/09/2026',
        titulo: 'Cuándo empiezas',
        texto: 'Pon el día en que arranca tu etapa productiva. Todo lo demás se calcula desde ahí.',
        avanza: { tipo: 'lleno', selector: '#calc-inicio' },
      },
      {
        pagina,
        objetivo: '#calc-generar',
        escena: 'tocar',
        titulo: 'Genera las fechas',
        texto: 'Toca «Generar cronograma». Salen las bitácoras, las visitas y el cierre.',
        avanza: { tipo: 'aparece', selector: '#calc-timeline' },
      },
      {
        pagina,
        objetivo: '#calc-timeline',
        escena: 'leer',
        titulo: 'Marca lo que entregas',
        texto: 'Cada tarjeta es una fecha. Marca las que ya cumpliste: queda guardado en este navegador.',
        mientras: 'Sale cuando toques «Generar cronograma».',
      },
      {
        pagina,
        objetivo: '#calc-acciones',
        escena: 'compartir',
        titulo: 'Llévatelo',
        texto: '«Exportar con recordatorios» lo pone en tu calendario. El enlace abre este mismo cronograma en otro equipo.',
        mientras: 'Sale cuando toques «Generar cronograma».',
      },
    ],
  },
  {
    id: 'ep-pago',
    titulo: 'Calcula tu pago',
    resumen: 'Cuánto te toca cada mes y qué prestaciones sumas.',
    roles,
    pasos: [
      {
        pagina,
        objetivo: '#pago-inicio',
        escena: 'elegir',
        titulo: 'Desde cuándo',
        texto: 'El día en que empieza tu fase práctica. Viene puesto el de estas fichas: cámbialo por el tuyo.',
      },
      {
        pagina,
        objetivo: '#pago-formacion',
        escena: 'elegir',
        titulo: 'Tu formación',
        texto: 'Está en tu contrato. Si es dual, te pide también cuándo empezó: el porcentaje cambia en el segundo año.',
      },
      { pagina, objetivo: '#pago-trabajo', escena: 'elegir', titulo: 'Dónde trabajas', texto: 'Presencial y remoto llevan auxilios distintos. No se suman: es uno o el otro.' },
      {
        pagina,
        objetivo: '#pago-resultados',
        escena: 'sumar',
        titulo: 'Compáralo',
        texto: 'Cada renglón dice de dónde sale, para ponerlo al lado de tu desprendible. Es una estimación, no una liquidación.',
        mientras: 'Revisa la fecha: sin ella no hay cálculo.',
      },
    ],
  },
  {
    id: 'ep-asunto',
    titulo: 'Escribe el asunto del correo',
    resumen: 'Con el formato que busca tu instructor.',
    roles,
    pasos: [
      { pagina, objetivo: '#correo-tipo', escena: 'elegir', titulo: 'Qué vas a enviar', texto: 'Una bitácora o un formato de visita. Al lado eliges cuál es.' },
      {
        pagina,
        objetivo: '#correo-cc',
        escena: 'escribir',
        ejemplo: '1234567890',
        titulo: 'Tus datos',
        texto: 'Cédula, ficha y nombre. Se guardan solo en este navegador, para no escribirlos cada mes.',
      },
      {
        pagina,
        objetivo: '#correo-copiar',
        escena: 'copiar',
        titulo: 'Cópialo',
        texto: 'Toca «Copiar asunto» y pégalo en tu correo. Si está apagado, el recuadro dice qué dato falta.',
        avanza: { tipo: 'clic', selector: '#correo-copiar' },
      },
    ],
  },
]

export const PISTAS_EP = {
  smmlv: {
    titulo: 'SMMLV',
    que: 'Salario mínimo mensual legal vigente. El Gobierno lo fija cada año y tu apoyo es un porcentaje de ese valor.',
    aqui: (d: Datos) => (d.valor && d.anio ? `En ${d.anio} son ${d.valor}.` : null),
    recorrido: 'ep-pago',
  },
  fases: {
    titulo: 'Lectiva y práctica',
    que: 'La lectiva es la de clases en el centro. La práctica es la etapa productiva: aplicar lo aprendido en un contexto real.',
    recorrido: 'ep-cronograma',
  },
  auxilio: {
    titulo: 'El auxilio',
    que: 'Un valor aparte del apoyo, para llegar al trabajo o para conectarte desde la casa. Va en su propio renglón del desprendible.',
    recorrido: 'ep-pago',
  },
  prestaciones: {
    titulo: 'Prestaciones',
    que: 'Lo que se suma además del pago de cada mes. Unas llegan en fechas fijas y otras al terminar el contrato.',
    hacer: 'En «Prestaciones proyectadas al cierre», más abajo, sale cada una con su valor.',
  },
  bitacora: {
    titulo: 'La bitácora',
    que: 'Tu informe del mes: qué hiciste y con qué evidencias. El formato es el GFPI-F-147, y se envía al instructor.',
    hacer: 'El formato está en «Formatos». El asunto del correo te lo arma esta misma página.',
    recorrido: 'ep-asunto',
  },
  visita: {
    titulo: 'La visita',
    que: 'Una reunión de seguimiento con tu instructor. Son tres, y en cada una se llena el GFPI-F-023.',
    hacer: 'Se agenda en la reserva de citas del centro, con el botón «Agendar visita».',
  },
} as const satisfies Record<string, Pista>

export const ZONAS_EP: readonly Zona[] = [
  { pagina, selector: '#ep-estado', titulo: 'En qué día vas', texto: 'La etapa entera, día por día. Pasa por la cinta y te dice qué se vence en cada fecha.' },
  { pagina, selector: '#agenda', titulo: 'Citas con el instructor', texto: 'Si hay cupo para una visita ahora mismo, y cómo va la semana.' },
  { pagina, selector: '#remuneracion', titulo: 'Tu pago', texto: 'Qué te corresponde, qué revisar en el contrato y una calculadora con tus fechas.' },
  { pagina, selector: '#correos', titulo: 'Correos', texto: 'El formato que pide el instructor y un botón que te escribe el asunto.' },
  { pagina, selector: '#cierre', titulo: 'Para certificarte', texto: 'Los documentos del final. Marca los que tengas y mira cuántos faltan.' },
  { pagina, selector: '#calc', titulo: 'Tu cronograma', texto: 'Pon tu fecha de inicio y salen todas las demás. Sirve para cualquier ficha.' },
]

export const AYUDA_EP: AyudaSuperficie = {
  recorridos: RECORRIDOS_EP,
  pistas: PISTAS_EP,
  zonas: ZONAS_EP,
  resto: 'Otros recorridos',
  // Es quien hizo la página, no el SENA: lo de la etapa lo resuelve el instructor.
  contacto: () => ({ texto: 'Avisar de un error en la página', href: '/contact' }),
}
