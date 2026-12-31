// Lo que explican las fichas de /admin/vencimientos: qué es cada cosa y qué se
// puede hacer. Los datos de cada caso los ponen `lib/vencimientos/textos.ts` y
// `ui/fichas.ts`; aquí solo hay texto fijo.
//
// Sin jerga y en frases cortas: se leen de pasada, con el cursor encima.

import type { DatosEscena, NombreEscena } from '../lib/vencimientos/ui/escenas'
import type { Estado, Tipo, Vencimiento } from '../lib/vencimientos/tipos'
import type { Vigilado } from '../lib/vencimientos/armar'
import type { FaseId } from '../lib/vencimientos/vida-dominio'

export type Explicacion = { rotulo: string; titulo: string; que: string; hacer?: string; escena: NombreEscena; datos?: DatosEscena }

export const QUE_ES: Record<Tipo, string> = {
  dominio: 'La dirección del sitio. Se alquila por años: si nadie la paga, deja de ser tuya.',
  certificado: 'El candado del navegador. Protege lo que la gente escribe en el sitio y se cambia cada pocos meses.',
  sitio: 'Cada 10 minutos se toca la puerta del sitio y se mide cuánto tarda en abrir.',
  servicio: 'Algo que pagas para que el proyecto funcione: alojamiento, base de datos, correo.',
  llave: 'La clave con la que tu código usa el servicio de otra empresa. Nace con fecha de caducidad.',
  cobro: 'Plata que te deben, desde que enviaste la cuenta hasta que la marcas como pagada.',
  hito: 'Una entrega con fecha que el cliente ve en su portal.',
  seguimiento: 'Alguien a quien quedaste de escribirle.',
}

/** El siguiente paso, según cómo esté. */
export function queHacer(v: Vencimiento, estado: Estado, fecha: string | null): string {
  const donde = v.quien && v.tipo !== 'cobro' ? ` en ${v.quien}` : ''
  switch (v.tipo) {
    case 'dominio':
      if (estado === 'overdue') return `Renuévalo ya${donde}. Los primeros días suele costar lo normal; después cobran un rescate.`
      if (!v.auto) return `Renuévalo${donde} antes de esa fecha.`
      return estado === 'ok' ? 'Nada por ahora: la fecha se confirma sola con el registro.' : `Confirma que la tarjeta${donde || ' del registrador'} siga vigente.`
    case 'certificado':
      return estado === 'ok' ? 'Nada: el alojamiento lo cambia solo.' : 'Revisa que el dominio todavía apunte a tu alojamiento. Sin eso no se puede renovar.'
    case 'sitio':
      return v.salud === 'caido' ? 'Ábrelo tú para confirmarlo y mira el error en Monitoreo.' : 'Mira en Monitoreo si es un pico o lleva días así.'
    case 'servicio':
      if (estado === 'overdue') return 'Si ya lo pagaste, cambia la fecha para que deje de contar como vencido.'
      return v.auto ? `Si ya no lo usas, cancélalo antes del ${fecha}.` : 'Págalo antes de esa fecha y anota aquí la nueva.'
    case 'llave':
      return 'Crea una nueva con el proveedor, cámbiala en el proyecto y anota aquí la fecha nueva.'
    case 'cobro':
      return estado === 'overdue' ? 'Escríbele al cliente. Si ya pagó, márcala como pagada.' : 'Nada todavía.'
    case 'hito':
      return estado === 'overdue' ? 'Márcala como entregada o acuerda otra fecha.' : 'Ábrela para moverla o marcarla como entregada.'
    case 'seguimiento':
      return 'Escríbele y anota el siguiente paso.'
  }
}

/** Qué dibuja cada marca del Horizonte cuando se le pasa el cursor. */
export function escenaDe(v: Vencimiento): NombreEscena {
  return v.tipo
}

export const EXPLICA_ESTADO: Record<Estado, Explicacion> = {
  overdue: { rotulo: 'Estado', titulo: 'Vencido', que: 'La fecha ya pasó, o el sitio está caído en este momento.', hacer: 'Haz clic para ver solo estos.', escena: 'pasado', datos: { tipo: 'cobro' } },
  critical: { rotulo: 'Estado', titulo: 'Urgente', que: 'Queda una semana o menos. El celular vuelve a avisar aunque ya lo hubiera hecho.', hacer: 'Haz clic para ver solo estos.', escena: 'umbral', datos: { umbral: 7, tipo: 'dominio' } },
  soon: { rotulo: 'Estado', titulo: 'Se acerca', que: 'Entró en su plazo de aviso: 30 días para dominios, servicios y llaves; 14 para certificados; 7 para lo que se cobra cada mes.', hacer: 'Haz clic para ver solo estos.', escena: 'umbral', datos: { umbral: 30, tipo: 'dominio' } },
  ok: { rotulo: 'Estado', titulo: 'Al día', que: 'Le falta tiempo o se renueva solo. No tienes que hacer nada.', hacer: 'Haz clic para ver solo estos.', escena: 'renueva', datos: { tipo: 'dominio' } },
}

export const EXPLICA_ESCALA: Record<string, Explicacion> = {
  pasado: { rotulo: 'Escala', titulo: 'Antes de hoy', que: 'Lo que ya se pasó de fecha. Cuanto más a la izquierda, más días lleva.', escena: 'pasado', datos: { tipo: 'dominio' } },
  '0': { rotulo: 'Escala', titulo: 'Hoy', que: 'Todo camina hacia esta línea. El punto blanco baja por ella con el día: a mediodía va por la mitad.', escena: 'umbral', datos: { umbral: 0, tipo: 'servicio' } },
  '7': { rotulo: 'Escala', titulo: 'Quedan 7 días', que: 'Al cruzar esta línea pasa a urgente y el celular avisa por segunda vez.', escena: 'umbral', datos: { umbral: 7, tipo: 'llave' } },
  '30': { rotulo: 'Escala', titulo: 'Quedan 30 días', que: 'Aquí llega el primer aviso: un mes para resolverlo con calma.', escena: 'umbral', datos: { umbral: 30, tipo: 'dominio' } },
  '90': { rotulo: 'Escala', titulo: 'Quedan 3 meses', que: 'La escala se aprieta a lo lejos. A escala real, la semana que viene sería un punto.', escena: 'lejos' },
  '365': { rotulo: 'Escala', titulo: 'Queda un año', que: 'Aquí cae un dominio recién renovado. Lo lejano ocupa poco porque hoy no hay que mirarlo.', escena: 'lejos' },
}

export const EXPLICA: Record<string, Explicacion> = {
  celular: { rotulo: 'Aviso', titulo: 'Al celular', que: 'Cada madrugada se revisa todo y a las 8 llega lo que haya cambiado. Un aviso no se repite: solo vuelve a sonar si algo empeora.', escena: 'celular' },
  correo: { rotulo: 'Aviso', titulo: 'Al correo', que: 'La misma lista que llega al celular, para tenerla por escrito.', escena: 'correo' },
  tiempo: { rotulo: 'Simulación', titulo: 'Adelantar el tiempo', que: 'Corre con las mismas reglas que deciden los avisos de verdad. No cambia nada: enseña qué pasaría si nadie hace nada.', hacer: 'Cada palito de la cinta es un día en que sonaría el celular.', escena: 'tiempo' },
  falla: { rotulo: 'Simulación', titulo: 'Si falla la renovación', que: 'Lo que se renueva solo depende de que el cobro pase. Enciéndelo y adelanta el tiempo para ver qué se vendría abajo.', escena: 'falla', datos: { tipo: 'dominio' } },
  revision: { rotulo: 'Chequeo', titulo: 'La revisión diaria', que: 'Todas las madrugadas se leen las fechas, se confirman los dominios con el registro y se decide qué avisar.', escena: 'celular' },
}

export const VIGILADO: Record<Vigilado, { nombre: string; tipo: Tipo; que: string }> = {
  dominio: { nombre: 'Dominio', tipo: 'dominio', que: 'Que la dirección no se venza sin que nadie se entere.' },
  certificado: { nombre: 'Certificado', tipo: 'certificado', que: 'Que el candado del navegador se renueve a tiempo.' },
  sitio: { nombre: 'Sitio', tipo: 'sitio', que: 'Que el sitio abra, y que abra rápido.' },
  pagos: { nombre: 'Pagos y llaves', tipo: 'servicio', que: 'Que todo lo que se paga o caduca tenga una fecha anotada.' },
}

export const NOMBRE_COBERTURA = { cubierto: 'Vigilado', 'a-medias': 'A medias', ciego: 'Sin vigilar', pausado: 'En pausa', 'no-aplica': 'No aplica' } as const

export const CLASE_CARRIL = {
  proyecto: { rotulo: 'Proyecto', que: 'Todo lo que mantiene vivo este proyecto, en una sola línea.' },
  sitio: { rotulo: 'Sitio suelto', que: 'Un dominio o un sitio que no está enlazado a ningún proyecto.' },
  cobros: { rotulo: 'Cobros', que: 'Cuentas enviadas que no están ligadas a un proyecto.' },
  cuenta: { rotulo: 'Tu cuenta', que: 'Lo que pagas o usas tú, sin ser de un proyecto en particular.' },
} as const

export const PULSO = {
  bien: 'El sitio responde bien.',
  lento: 'El sitio responde, pero lento.',
  caido: 'El sitio está caído.',
  pausado: 'La vigilancia del sitio está en pausa.',
} as const

export const FASE_TEXTO: Record<FaseId, { que: string; hacer: string }> = {
  activo: { que: 'El sitio abre y los correos llegan.', hacer: 'Se puede renovar en cualquier momento, y los años se suman: no pierdes los días que te quedan.' },
  gracia: { que: 'El registrador suele apagar el sitio y los correos en los primeros días.', hacer: 'Todavía es tuyo. Renovarlo suele costar lo mismo de siempre.' },
  rescate: { que: 'Quien busca el sitio no encuentra nada.', hacer: 'Se puede recuperar, pagando un rescate que cuesta varias veces lo que vale renovar.' },
  borrado: { que: 'Está en la fila para borrarse.', hacer: 'Ya no se puede hacer nada, ni pagando.' },
  libre: { que: 'Cualquiera lo puede comprar, y con él las visitas que recibías.', hacer: 'Si alguien lo compra primero, solo queda negociar con esa persona.' },
}
