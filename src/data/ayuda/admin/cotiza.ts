// Ayuda de Cotiza. Va en su propio archivo porque también la abre quien entró con
// el PIN: esa vista no menciona el resto del panel, y descargar aquí los demás
// textos sería enseñarlo.

import type { AyudaSuperficie } from '../tipos'
import { COTIZA, enPagina, recorrido, zona, type Pistas } from './comunes'

const LISTA = enPagina('/admin/cotiza')
const NUEVO = enPagina('/admin/cotiza/[id]', { desde: '/admin/cotiza', abrir: '#nuevo', aMano: true, comoLlegar: 'Toca «Nuevo encargo», o abre un borrador de la lista.' })
const ACEPTADO = enPagina('/admin/cotiza/[id]', { desde: '/admin/cotiza', abrir: '[data-ayuda="encargo-aceptado"]', comoLlegar: 'Abre un encargo que el cliente ya haya aceptado.' })
const SOLO_ACEPTADO = 'Esto sale cuando el cliente ya aceptó. Abre un encargo aceptado y vuelve a empezar.'
const DETALLE = '/admin/cotiza/[id]'

export const RECORRIDOS_COTIZA = [
  recorrido(
    'cotiza-asesoria',
    'Cotiza una asesoría',
    'Del pedido del cliente a un precio fijo con su enlace.',
    [
      LISTA('#nuevo', 'Un encargo nuevo', 'Toca «Nuevo encargo». Queda como borrador, sin precio todavía.', 'tocar', { avanza: { tipo: 'clic', selector: '#nuevo' } }),
      NUEVO('#ia-pedido', 'Pega lo que te pidió', 'El mensaje del cliente, tal cual. Con «Leer pedido con IA» se arma un primer borrador.', 'escribir', { ejemplo: 'Necesito unas presentaciones', opcional: true }),
      NUEVO('#entregables', 'Qué vas a entregar', 'Una fila por cosa. Las horas y el valor salen de tu tarifa, no de la IA.', 'sumar', { opcional: true }),
      NUEVO('[data-ayuda="limites"]', 'Lo que no va', 'Escribe lo que queda por fuera y lo que das por hecho. Ahí se evitan los malentendidos.', 'leer', { opcional: true }),
      NUEVO('#congelar', 'Deja fijo el precio', 'Toca «Congelar propuesta». El navegador pide confirmar: después ya no se edita.', 'sellar', { opcional: true }),
      NUEVO('#enlace-generar', 'Su enlace', 'Con él, el cliente lee, acepta y decide los adicionales. Uno nuevo daña el anterior.', 'compartir', { mientras: 'Sale cuando congeles la propuesta.' }),
      NUEVO('[data-copiar="propuesta"]', 'Mándaselo', 'Toca «Copiar para WhatsApp»: lleva el resumen con el precio y las condiciones.', 'copiar', { mientras: 'Sale cuando congeles la propuesta.' }),
    ],
    { roles: COTIZA }
  ),
  recorrido(
    'cotiza-adicional',
    'Cobra un adicional',
    'Qué hacer cuando el cliente pide algo más.',
    [
      ACEPTADO('[data-ayuda="cupos"]', 'Primero, los cupos', 'Si le quedan reuniones o rondas, el pedido no cuesta más. Si se acabaron, es un adicional.', 'cupos', { siNoHay: SOLO_ACEPTADO }),
      ACEPTADO('[data-ayuda="anotar"]', 'Anota lo que pidió', 'Con sus palabras y la hora en que lo pidió: fuera de horario lleva recargo.', 'escribir', { ejemplo: '¿Me haces otra versión?', siNoHay: SOLO_ACEPTADO }),
      ACEPTADO('#ia-clasificar', '¿Está incluido?', 'Toca «Sugerir con IA». Compara el pedido con lo acordado y te dice por qué. Decides tú.', 'elegir', { siNoHay: SOLO_ACEPTADO }),
      ACEPTADO('[data-ayuda="adicionales"]', 'Propónselo', 'El adicional sale aquí con su valor. Copia el mensaje: también lo ve en su enlace.', 'compartir', { siNoHay: SOLO_ACEPTADO }),
      ACEPTADO('[data-decidir="aprobado"]', 'No empieces sin su sí', 'Si aprueba en su enlace, se marca solo. Si te lo dijo por otro lado, márcalo tú.', 'sellar', { siNoHay: 'No hay adicionales esperando respuesta. Cuando propongas uno, sus botones salen aquí.' }),
    ],
    { roles: COTIZA }
  ),
]

export const PISTAS_COTIZA: Pistas = {
  congelar: {
    titulo: 'Congelar',
    que: 'Fija el precio, las tarifas y los cupos de hoy. Si mañana cambias tu tarifa, este encargo no se mueve.',
    hacer: 'Mientras el cliente no acepte, puedes devolverlo a borrador.',
    recorrido: 'cotiza-asesoria',
  },
  huella: {
    titulo: 'Huella',
    que: 'Un código que sale del contenido exacto de la propuesta. Si cambiara una letra, sería otro: así se prueba qué se aceptó.',
  },
  cupos: {
    titulo: 'Cupos',
    que: 'Las reuniones y rondas de cambios que van en el precio. Se descuentan solas al anotarlas.',
    explicador: 'cupos',
    recorrido: 'cotiza-adicional',
  },
  adicional: {
    titulo: 'Adicional',
    que: 'Lo que no estaba en lo pactado. Lleva precio propio y aprobación escrita, y nunca reabre el precio base.',
    recorrido: 'cotiza-adicional',
  },
}

export const ZONAS_COTIZA = [
  zona('/admin/cotiza', '[data-ayuda="encargos"]', 'Encargos', 'Cada trabajo con su estado y cuánto cupo le queda.'),
  zona('/admin/cotiza', '[data-ayuda="tarifa"]', 'Tarifa por hora', 'La tabla de la que sale todo precio. Se cambia en el código, no aquí.'),
  zona('/admin/cotiza', '[data-ayuda="incluido"]', 'Incluido', 'Los cupos con los que nace cada encargo.'),
  zona(DETALLE, '#ia-pedido', 'El pedido', 'Pega el mensaje del cliente para armar un borrador.'),
  zona(DETALLE, '#entregables', 'Entregables', 'Lo que vas a hacer, con sus horas.'),
  zona(DETALLE, '[data-ayuda="limites"]', 'Límites', 'Qué no incluye y qué se da por hecho.'),
  zona(DETALLE, '#resumen', 'Precio', 'De dónde sale el valor, línea por línea.'),
  zona(DETALLE, '[data-ayuda="enlace"]', 'Enlace del cliente', 'La página donde lee, acepta y decide.'),
  zona(DETALLE, '[data-ayuda="cupos"]', 'Cupos', 'Lo que queda de reuniones y cambios.'),
  zona(DETALLE, '[data-ayuda="adicionales"]', 'Adicionales', 'Los pedidos aparte y su respuesta.'),
  zona(DETALLE, '[data-ayuda="anotar"]', 'Anotar', 'La bitácora: pedidos, reuniones y rondas.'),
]

/** Lo único que recibe quien entró con el PIN. */
export const AYUDA_COTIZA: AyudaSuperficie = {
  recorridos: RECORRIDOS_COTIZA,
  pistas: PISTAS_COTIZA,
  zonas: ZONAS_COTIZA,
  resto: 'Otros recorridos',
  contacto: () => ({ texto: 'Volver a los encargos', href: '/admin/cotiza' }),
}
