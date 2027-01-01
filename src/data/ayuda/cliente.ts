// Ayuda guiada de las páginas que abre un cliente con un enlace: propuesta,
// acuerdo, cobro, pagos. No hay sesión ni panel: la persona llega desde WhatsApp y
// casi siempre desde el celular.
//
// Aquí se decide plata, así que tres reglas que no se negocian (las vigila
// tests/ayuda-cliente.test.ts): la ayuda dice DÓNDE está cada condición pero no la
// interpreta, nunca marca una casilla de aceptación y nunca paga por la persona.
//
// La propuesta habla en la voz de Mike y el acuerdo habla de él; los textos siguen
// a cada página.

import type { AyudaSuperficie, ContextoAyuda, Pista, Recorrido, Zona } from './tipos'

const VISITA = ['visitante'] as const

export const PROPUESTA = '/propuesta/[token]'
export const ACUERDO = '/acuerdo/[token]'

/** Sin token ni datos de la persona: el avance vive en su navegador y no dice de quién es. */
const contexto = (soloPistas: boolean): ContextoAyuda => ({
  superficie: 'cliente',
  idioma: 'es',
  usuario: 'visita',
  rol: 'visitante',
  soloLectura: false,
  efimero: false,
  ...(soloPistas && { soloPistas }),
})
export const CONTEXTO_CLIENTE = contexto(false)
/** Cobro, pago e historial: son de un solo paso y un recorrido ahí estorba. */
export const CONTEXTO_COBRO = contexto(true)

export const RECORRIDOS_CLIENTE: readonly Recorrido[] = [
  {
    id: 'propuesta-leer',
    titulo: 'Lee tu propuesta',
    resumen: 'Cuánto vale, qué incluye, cuándo se paga y dónde están las condiciones.',
    roles: VISITA,
    si: '#propuesta',
    pasos: [
      { pagina: PROPUESTA, objetivo: '[data-ayuda="precio"]', titulo: 'Cuánto vale', texto: 'El total de lo que está incluido hoy. Justo debajo dice en cuántos pagos queda.', escena: 'sumar' },
      { pagina: PROPUESTA, objetivo: '#pv-plano', titulo: 'Tu proyecto, dibujado', texto: 'Cada habitación es una parte del proyecto. Las punteadas no están incluidas, pero se pueden agregar.', escena: 'panorama' },
      { pagina: PROPUESTA, objetivo: '#pv-lineas', titulo: 'Qué entra y qué no', texto: 'Revisa la lista con calma, sobre todo la parte que dice qué no incluye. Si falta algo, escríbeme antes de aceptar.', escena: 'leer' },
      { pagina: PROPUESTA, objetivo: '#pv-pagos', titulo: 'Cuándo se paga', texto: 'Cada renglón es un pago, con su fecha y su valor. El primero es el anticipo.', escena: 'avanzar' },
      { pagina: PROPUESTA, objetivo: '#pv-clausulas', titulo: 'Las condiciones', texto: 'Cada una trae un resumen y, al tocarla, el texto formal. El formal es el que vale: léelo completo.', escena: 'leer' },
      { pagina: PROPUESTA, objetivo: '#pv-firmar', titulo: 'Cuando lo tengas claro', texto: 'Se acepta aquí abajo. No hay afán: el precio se mantiene hasta la fecha que dice arriba.', escena: 'sellar', opcional: true },
    ],
  },
  {
    id: 'propuesta-ajustar',
    titulo: 'Ajústala a tu medida',
    resumen: 'Agrega o quita partes y mira cómo cambian el precio y los pagos.',
    roles: VISITA,
    si: '[data-version], [data-linea], [data-plan]',
    pasos: [
      { pagina: PROPUESTA, objetivo: '#pv-sec-versiones', titulo: 'Elige una versión', texto: 'Cada versión trae más o menos partes. Al tocar una cambian el precio, los pagos y las fechas.', escena: 'elegir', opcional: true },
      { pagina: PROPUESTA, objetivo: '[data-ayuda="ajustable"]', titulo: 'Agrega o quita partes', texto: 'Toca una habitación del plano para sumarla o quitarla. En la lista de abajo están los mismos interruptores.', escena: 'elegir', opcional: true },
      { pagina: PROPUESTA, objetivo: '#pv-pagos', titulo: 'Mira cómo quedan los pagos', texto: 'Aquí ves los pagos con lo que marcaste. Si hay varias formas de pagar, se elige en este mismo lugar.', escena: 'avanzar' },
      { pagina: PROPUESTA, objetivo: '[data-ayuda="precio"]', titulo: 'Prueba sin miedo', texto: 'Mover esto no pide ni compromete nada. Lo que cuenta es lo que esté marcado cuando aceptes.', escena: 'sumar' },
    ],
  },
  {
    id: 'propuesta-aceptar',
    titulo: 'Acepta la propuesta',
    resumen: 'Qué te piden, qué queda guardado y qué sigue después.',
    roles: VISITA,
    si: '#pv-form',
    entero: true,
    pasos: [
      { pagina: PROPUESTA, objetivo: '#pv-clausulas', titulo: 'Antes de aceptar', texto: 'Abre cada condición y lee su texto formal. Si algo no te queda claro, escríbeme primero.', escena: 'leer' },
      { pagina: PROPUESTA, objetivo: '#pv-nombre', titulo: 'Tu nombre completo', texto: 'El de quien acepta. Queda escrito en el registro de la propuesta.', escena: 'escribir', ejemplo: 'Laura Ríos', avanza: { tipo: 'lleno', selector: '#pv-nombre' } },
      { pagina: PROPUESTA, objetivo: '#pv-documento', titulo: 'Cédula o NIT', texto: 'Cédula si aceptas a nombre propio, NIT si lo haces por la empresa.', escena: 'escribir', ejemplo: '900 123 456', avanza: { tipo: 'lleno', selector: '#pv-documento' } },
      { pagina: PROPUESTA, objetivo: '[data-ayuda="acepto"]', titulo: 'La casilla la marcas tú', texto: 'Dice el valor exacto que estás aceptando. Léelo antes de marcarla: esta ayuda nunca lo hace por ti.', escena: 'elegir', avanza: { tipo: 'lleno', selector: '#pv-acepto' } },
      { pagina: PROPUESTA, objetivo: '[data-ayuda="aceptar"]', titulo: 'Envía tu aceptación', texto: 'Toca «Aceptar propuesta». Se guarda la versión exacta que estás viendo, con la fecha.', escena: 'sellar', avanza: { tipo: 'aparece', selector: '#pv-cierre' } },
      { pagina: PROPUESTA, objetivo: '#pv-cierre', titulo: 'Lo que sigue', texto: 'Aquí quedan tu constancia y el paso para el anticipo. Puedes volver a este enlace cuando quieras.', escena: 'avanzar', mientras: 'Esto aparece cuando la propuesta quede aceptada.' },
    ],
  },
  {
    id: 'propuesta-despues',
    titulo: 'Después de aceptar',
    resumen: 'Tu constancia, el anticipo y los pagos que quedan.',
    roles: VISITA,
    si: '#pv-cierre',
    pasos: [
      { pagina: PROPUESTA, objetivo: '[data-ayuda="constancia"]', titulo: 'Tu constancia', texto: 'Este código identifica la versión que aceptaste. Guárdalo o tómale una foto.', escena: 'sellar' },
      { pagina: PROPUESTA, objetivo: '#pv-pagar', titulo: 'El anticipo', texto: 'Toca «Pagar el anticipo». Se abre la página de Wompi: los datos de tu tarjeta se escriben allá, no aquí.', escena: 'viaje-cobro', opcional: true },
      { pagina: PROPUESTA, objetivo: '#pv-pagos', titulo: 'Los pagos que quedan', texto: 'Las fechas y los valores de los demás siguen aquí, en este mismo enlace.', escena: 'avanzar' },
    ],
  },
  {
    id: 'acuerdo-leer',
    titulo: 'Lee tu acuerdo',
    resumen: 'Qué recibes, qué queda por fuera, cuánto vale y cuándo se paga.',
    roles: VISITA,
    si: '[data-ayuda="incluye"]',
    pasos: [
      { pagina: ACUERDO, objetivo: '[data-ayuda="incluye"]', titulo: 'Lo que recibes', texto: 'Cada renglón es algo que Mike te entrega. A la derecha dice qué tipo de trabajo es.', escena: 'leer' },
      { pagina: ACUERDO, objetivo: '[data-ayuda="excluye"]', titulo: 'Lo que queda por fuera', texto: 'Léelo con calma. Si necesitas algo de esta lista, dilo antes de aceptar.', escena: 'leer', opcional: true },
      { pagina: ACUERDO, objetivo: '[data-ayuda="dentro"]', titulo: 'Reuniones y cambios incluidos', texto: 'El precio trae un número de reuniones y de rondas de cambios. Lo que pase de ahí se te consulta antes.', escena: 'cupos' },
      { pagina: ACUERDO, objetivo: '[data-ayuda="valor"]', titulo: 'Cuánto y cuándo', texto: 'Arriba el total. Debajo, cada pago con el momento en que toca y cuánto es.', escena: 'avanzar' },
      { pagina: ACUERDO, objetivo: '#aceptar', titulo: 'Si estás de acuerdo', texto: 'Se acepta en este formulario. Mientras la propuesta esté vigente, puedes volver al enlace y pensarlo.', escena: 'sellar', opcional: true },
    ],
  },
  {
    id: 'acuerdo-aceptar',
    titulo: 'Acepta el acuerdo',
    resumen: 'Qué te piden y qué queda registrado.',
    roles: VISITA,
    si: '#aceptar',
    entero: true,
    pasos: [
      { pagina: ACUERDO, objetivo: '#ac-nombre', titulo: 'Tu nombre completo', texto: 'El de quien acepta. Queda registrado con la fecha y la hora.', escena: 'escribir', ejemplo: 'Laura Ríos', avanza: { tipo: 'lleno', selector: '#ac-nombre' } },
      { pagina: ACUERDO, objetivo: '#ac-documento', titulo: 'Cédula o NIT', texto: 'Cédula si aceptas a nombre propio, NIT si lo haces por la empresa.', escena: 'escribir', ejemplo: '900 123 456', avanza: { tipo: 'lleno', selector: '#ac-documento' } },
      { pagina: ACUERDO, objetivo: '[data-ayuda="acepto"]', titulo: 'La casilla la marcas tú', texto: 'Lee la frase completa antes de marcarla. Esta ayuda nunca lo hace por ti.', escena: 'elegir', avanza: { tipo: 'lleno', selector: '#ac-acepto' } },
      { pagina: ACUERDO, objetivo: '[data-ayuda="enviar"]', titulo: 'Envía tu aceptación', texto: 'Toca «Acepto la propuesta». Mike recibe el aviso y te escribe para arrancar.', escena: 'sellar', avanza: { tipo: 'aparece', selector: '[data-ayuda="constancia"]' } },
      { pagina: ACUERDO, objetivo: '[data-ayuda="constancia"]', titulo: 'Quedó registrada', texto: 'Aquí se ve quién aceptó y cuándo. El mismo enlace te sirve para seguir el trabajo.', escena: 'avanzar', mientras: 'Esto aparece cuando el acuerdo quede aceptado.' },
    ],
  },
  {
    id: 'acuerdo-adicional',
    titulo: 'Decide un pedido aparte',
    resumen: 'Qué es, cuánto cuesta y qué pasa si dices que no.',
    roles: VISITA,
    si: '[data-decidir]',
    pasos: [
      { pagina: ACUERDO, objetivo: '[data-ayuda="por-aprobar"]', titulo: 'Un pedido por fuera del acuerdo', texto: 'Dice qué es, cuántas horas toma y cuánto cuesta. Mike no lo empieza sin tu aprobación.', escena: 'cupos', siNoHay: 'Ya no queda nada por aprobar. Tu decisión está más abajo, en los adicionales ya decididos.' },
      { pagina: ACUERDO, objetivo: '#decide-nombre', titulo: 'Quién decide', texto: 'Escribe tu nombre: queda junto a la decisión, con la fecha.', escena: 'escribir', ejemplo: 'Laura Ríos', siNoHay: 'Ya no queda nada por aprobar. Tu decisión está más abajo, en los adicionales ya decididos.' },
      { pagina: ACUERDO, objetivo: '[data-ayuda="decidir"]', titulo: 'Sí, o no por ahora', texto: 'Si apruebas, el navegador te pide confirmar. Si dices que no, el resto del acuerdo sigue igual.', escena: 'elegir', siNoHay: 'Listo: tu decisión quedó registrada más abajo, en los adicionales ya decididos.' },
    ],
  },
]

export const PISTAS_CLIENTE = {
  // ── Propuesta ──
  precio: {
    titulo: 'Cómo se llegó a este valor',
    que: 'Un proyecto empieza con un rango amplio. Cada respuesta que diste lo fue cerrando, hasta poder darte un solo valor.',
    hacer: 'Si algo cambió desde que hablamos, escríbeme antes de aceptar.',
    explicador: 'cono',
    recorrido: 'propuesta-leer',
  },
  vigencia: {
    titulo: 'Hasta cuándo vale',
    que: 'Hasta ese día puedes aceptar con este precio y estas fechas. Después, el enlace deja de recibir la aceptación.',
    hacer: 'Si necesitas más tiempo, escríbeme y la actualizo.',
  },
  'formas-pago': {
    titulo: 'Formas de pago',
    que: 'Por entregas, pagas a medida que avanza. En cuotas, lleva un recargo que se ve en cada fila. De contado, es un solo pago.',
    lee: '[data-precio-nota]',
    aqui: (d) => (d.texto ? `Así está ahora: ${d.texto}.` : null),
  },
  cronograma: {
    titulo: 'Fechas estimadas',
    que: 'Se calculan con lo que está marcado hoy. Si agregas o quitas una parte, se mueven solas.',
  },
  'texto-formal': {
    titulo: 'Texto formal',
    que: 'El resumen está para ubicarte. El acuerdo es el texto formal, que se abre al tocar cada condición.',
    hacer: 'Antes de aceptar, ábrelas todas.',
  },
  constancia: {
    titulo: 'Constancia',
    que: 'Un código que se calcula con el contenido exacto que se aceptó. Si cambiara una sola letra, saldría otro.',
    hacer: 'Guárdalo: sirve para comprobar que nadie tocó el texto después.',
  },
  wompi: {
    titulo: 'Quién procesa el pago',
    que: 'Wompi, la pasarela de pagos de Bancolombia. Tu tarjeta o tu cuenta se escriben en su página: a este sitio solo vuelve si el pago pasó.',
    explicador: 'viaje-cobro',
  },
  // ── Acuerdo ──
  cupos: {
    titulo: 'Lo incluido se cuenta',
    que: 'Las primeras reuniones y rondas de cambios van en el precio. La que siga lleva su propio valor, y la apruebas o no.',
    explicador: 'cupos',
    recorrido: 'acuerdo-leer',
  },
  recargo: {
    titulo: 'Recargo por horario',
    que: 'Se suma solo al trabajo que se pida por fuera del horario acordado. Lo ya acordado conserva su valor.',
  },
  'resumen-reunion': {
    titulo: 'Resumen de la reunión',
    que: 'Lo que se habló, por escrito, para que nadie dependa de la memoria. Si algo quedó mal, se corrige dentro del plazo.',
    hacer: 'Respóndele a Mike con la corrección por el mismo medio de siempre.',
  },
  adicional: {
    titulo: 'Adicional',
    que: 'Trabajo que no estaba en lo acordado. Se cotiza aparte y no cambia el precio original.',
    recorrido: 'acuerdo-adicional',
  },
  // ── Cobro, pago e historial ──
  vence: {
    titulo: 'Este enlace vence',
    que: 'Los enlaces de cobro duran poco, para que uno viejo no se pague por error meses después.',
    hacer: 'Si se te venció, escríbeme y te mando otro.',
  },
  'monto-firmado': {
    titulo: 'El valor no se puede alterar',
    que: 'El valor no viaja en el enlace. Lo pone mi servidor en el momento de pagar, y Wompi rechaza cualquier otro.',
  },
  'cuenta-cobro': {
    titulo: 'Cuenta de cobro',
    que: 'El soporte del pago con mis datos, el concepto y el valor. La usa quien trabaja como persona natural y no cobra IVA.',
    hacer: 'Pídela por WhatsApp con el nombre y la cédula o el NIT de quien paga.',
  },
  'estados-pago': {
    titulo: 'Qué dice cada estado',
    que: 'Creado: aún no se paga. Pendiente: el banco no ha confirmado. Aprobado: ya llegó. Rechazado o Error: no se cobró. Anulado: ya no vale.',
  },
  'vista-resumida': {
    titulo: 'Por qué sale resumido',
    que: 'Cualquiera podría escribir tu número aquí. Por eso solo se ven la fecha, el estado y una parte del valor.',
    hacer: 'El detalle completo está en el enlace personal que te llega con cada cobro.',
  },
} satisfies Record<string, Pista>

const z = (pagina: string, selector: string, titulo: string, texto: string): Zona => ({ pagina, selector, titulo, texto })

export const ZONAS_CLIENTE: readonly Zona[] = [
  z(PROPUESTA, '[data-ayuda="precio"]', 'Precio', 'El total de lo que está incluido ahora mismo.'),
  z(PROPUESTA, '#pv-plano', 'Plano', 'Las partes del proyecto. Punteado es lo que se puede agregar.'),
  z(PROPUESTA, '#pv-cierre', 'Aceptación', 'Quién aceptó, la constancia y cómo va el anticipo.'),
  z(PROPUESTA, '#pv-sec-versiones', 'Versiones', 'Distintos alcances del mismo proyecto, cada uno con su precio.'),
  z(PROPUESTA, '#pv-lineas', 'Qué incluye', 'Todo lo que entra, lo que se puede agregar y lo que no va.'),
  z(PROPUESTA, '#pv-pagos', 'Pagos', 'Cuántos son, cuándo y de cuánto.'),
  z(PROPUESTA, '#pv-crono', 'Cronograma', 'Las entregas con su fecha estimada.'),
  z(PROPUESTA, '#pv-clausulas', 'Condiciones', 'El resumen de cada una y, al tocarla, el texto formal.'),
  z(PROPUESTA, '#pv-firmar', 'Aceptar', 'Donde das el sí, con tu nombre y tu documento.'),
  z(ACUERDO, '[data-ayuda="por-aprobar"]', 'Por aprobar', 'Pedidos que no estaban en lo acordado y esperan tu decisión.'),
  z(ACUERDO, '[data-ayuda="incluye"]', 'Qué incluye', 'Lo que Mike te entrega.'),
  z(ACUERDO, '[data-ayuda="excluye"]', 'No incluye', 'Lo que queda por fuera del precio.'),
  z(ACUERDO, '[data-ayuda="supuestos"]', 'Se da por hecho', 'Lo que tiene que cumplirse para que el precio y los tiempos se mantengan.'),
  z(ACUERDO, '[data-ayuda="dentro"]', 'Dentro del precio', 'Reuniones, rondas de cambios y horario de atención.'),
  z(ACUERDO, '[data-ayuda="valor"]', 'Valor', 'El total y el momento de cada pago.'),
  z(ACUERDO, '#aceptar', 'Aceptar', 'Donde das el sí, con tu nombre y tu documento.'),
  z(ACUERDO, '[data-ayuda="resumenes"]', 'Resúmenes de reunión', 'Lo que se habló en cada una y hasta cuándo se puede corregir.'),
  z(ACUERDO, '[data-ayuda="decididos"]', 'Ya decididos', 'Los pedidos aparte que aprobaste o rechazaste.'),
]

export const AYUDA_CLIENTE: AyudaSuperficie = {
  recorridos: RECORRIDOS_CLIENTE,
  pistas: PISTAS_CLIENTE,
  zonas: ZONAS_CLIENTE,
  resto: 'Otros recorridos',
  contacto: () => ({ texto: 'Escríbele a Mike', href: 'https://wa.me/573104641228' }),
}
