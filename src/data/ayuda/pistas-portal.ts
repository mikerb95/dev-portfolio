// Explicaciones al pasar el cursor en el portal. Orden fijo de cada ficha: qué
// es, qué significa aquí (con el dato de la pantalla) y qué se puede hacer.
//
// Van aparte de los recorridos porque también las usan las pantallas de acceso,
// que no tienen sesión ni recorridos.

import type { Datos, Pista } from './tipos'

const EQUIPO = ['owner', 'member'] as const

const n = (d: Datos, k: string): number | null => (typeof d[k] === 'number' ? (d[k] as number) : null)
const minutos = (min: number) =>
  min < 1 ? 'menos de un minuto' : min < 90 ? `unos ${Math.round(min)} minutos` : `unas ${Math.round(min / 60)} horas`

export const PISTAS_PORTAL: Readonly<Record<string, Pista>> = {
  // ── Inicio ──
  avance: {
    titulo: 'Avance',
    que: 'La parte de las etapas acordadas que ya está terminada. No mide horas ni esfuerzo: solo etapas entregadas.',
    lee: '[data-live="progress-sub"]',
    aqui: (d) => (d.texto && /^\d/.test(String(d.texto)) ? `En tu proyecto: ${d.texto}.` : null),
    resalta: '[data-ayuda="hitos"]',
  },
  hitos: {
    titulo: 'Línea de tiempo',
    que: 'Las etapas del proyecto con su fecha. Verde es terminada, la que late es la actual y naranja va con retraso.',
    aqui: (d) => (d.siguiente ? `Lo que sigue: ${d.siguiente}.` : null),
    hacer: 'Si una fecha no te sirve, escríbeme y la revisamos.',
  },
  uptime: {
    titulo: 'Tiempo en línea',
    que: 'De cada 100 veces que revisé tu sitio en los últimos 30 días, cuántas respondió bien.',
    aqui: (d) => {
      const pct = n(d, 'pct')
      if (pct === null) return null
      if (pct >= 100) return 'Respondió todas las veces que lo revisé.'
      return `Con ${pct}%, estuvo sin responder ${minutos(((100 - pct) / 100) * 30 * 24 * 60)} en el mes.`
    },
  },
  respuesta: {
    titulo: 'Respuesta media',
    que: 'Lo que tarda tu sitio en contestar cuando alguien lo abre. 1.000 ms es un segundo.',
    aqui: (d) => {
      const ms = n(d, 'ms')
      if (ms === null) return null
      if (ms < 500) return 'Está rápido: la gente no nota la espera.'
      if (ms < 1500) return 'Está normal: se siente, pero no molesta.'
      return 'Está lento. Yo también lo veo y lo reviso.'
    },
  },
  actividad: {
    titulo: 'Actividad',
    que: 'El historial de tu proyecto. Se llena solo cuando termino una etapa, emito una factura o comparto un documento.',
    hacer: 'Con «Ver todo» puedes filtrar por tipo.',
  },

  // ── Facturas ──
  'estado-factura': {
    titulo: 'Estado',
    que: 'Pendiente: está abierta. Vencida: pasó la fecha límite. Pagada: el banco confirmó. Anulada: ya no se paga.',
    hacer: 'Una factura vencida se paga igual, desde aquí mismo.',
    recorrido: 'portal-pagar',
  },
  vencidas: {
    titulo: 'Vencidas',
    que: 'Facturas a las que se les pasó la fecha límite sin que llegara el pago.',
    aqui: (d) => {
      const v = n(d, 'vencidas')
      if (v === null) return null
      return v === 0 ? 'No tienes ninguna.' : v === 1 ? 'Tienes una. La ves en naranja en la lista.' : `Tienes ${v}. Las ves en naranja en la lista.`
    },
  },
  impuestos: {
    titulo: 'Impuestos',
    que: 'Lo que se suma al subtotal según el tipo de servicio. Si la factura no lleva, esta línea no aparece.',
  },
  'pago-seguro': {
    titulo: 'Qué pasa cuando pagas',
    que: 'El pago lo procesa Wompi. Los datos de tu tarjeta van directo a ellos: ni el portal ni yo los vemos.',
    hacer: 'Al terminar vuelves aquí y la factura pasa sola a Pagada.',
    explicador: 'viaje-pago',
    recorrido: 'portal-pagar',
  },

  // ── Mensajes ──
  'proyecto-mensaje': {
    roles: EQUIPO,
    titulo: 'Proyecto',
    que: 'Sirve para que la conversación quede junto a ese proyecto. Si es algo general, déjalo sin elegir.',
  },
  'conversacion-cerrada': {
    roles: EQUIPO,
    titulo: 'Cerrada',
    que: 'El tema quedó resuelto. Puedes leerla cuando quieras.',
    hacer: 'Si vuelve a pasar, responde ahí mismo.',
  },

  // ── Documentos ──
  categoria: {
    roles: EQUIPO,
    titulo: 'Categoría',
    que: 'Contrato: acuerdos firmados. Entregable: lo que te entrego. Acta: lo que se acordó en una reunión. Factura: solo las emito yo.',
  },
  version: {
    roles: EQUIPO,
    titulo: 'Versiones',
    que: 'Cuando reemplazo un documento, aquí queda el más reciente. Los anteriores no se borran: quedan guardados.',
    aqui: (d) => (n(d, 'version') ? `Este va en la versión ${d.version}.` : null),
    hacer: 'Si necesitas una versión anterior, escríbeme.',
    explicador: 'versiones',
  },

  // ── Cuenta ──
  roles: {
    roles: ['owner'],
    titulo: 'Qué puede hacer cada rol',
    que: 'Administrador: todo. Miembro: proyectos, mensajes y documentos; ve las facturas sin pagarlas. Facturación: solo facturas y pagos.',
    explicador: 'roles',
    recorrido: 'portal-invitar',
  },
  'invitacion-pendiente': {
    roles: ['owner'],
    titulo: 'Invitación pendiente',
    que: 'Ya se le envió el correo, pero todavía no ha creado su contraseña. El enlace sirve 72 horas.',
    hacer: 'Si se venció, invita otra vez al mismo correo: la nueva reemplaza a la anterior.',
  },
  dispositivos: {
    titulo: 'Dispositivos conectados',
    que: 'Los navegadores donde tu cuenta está abierta. El número con puntos es la dirección de internet desde la que se entró.',
    hacer: 'Si no reconoces alguno, ciérralo y cambia tu contraseña.',
    recorrido: 'portal-clave',
  },

  // ── Acceso (sin sesión) ──
  'clave-segura': {
    titulo: 'Una buena contraseña',
    que: 'Mínimo 10 caracteres, con letras y números. Una frase corta que solo tú digas funciona mejor que un revoltijo.',
    hacer: 'No uses la misma de tu correo.',
  },
  'olvide-clave': {
    titulo: 'Si no te llega el correo',
    que: 'Revisa la carpeta de spam y que sea el mismo correo al que te llegó la invitación.',
    hacer: 'Si sigue sin llegar, escríbeme y te envío otro acceso.',
  },
}
