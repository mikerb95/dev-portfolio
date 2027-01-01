// Explicaciones al pasar el cursor en el panel. Orden de cada ficha: qué es, qué
// significa aquí y qué se puede hacer. Las definiciones siguen a
// docs/wiki/20-glosario.md: si una cambia, cambian las dos.

import { PISTAS_COTIZA } from './cotiza'
import type { Pistas } from './comunes'

export const PISTAS_PANEL: Pistas = {
  ...PISTAS_COTIZA,

  // ── Dinero ──
  margen: {
    titulo: 'Margen estimado',
    que: 'Lo cobrado menos un año de servicios. Es estimado: no cuenta tus horas ni los impuestos.',
    explicador: 'margen',
    recorrido: 'admin-costo',
  },
  'costo-mensual': {
    titulo: 'Costo al mes',
    que: 'Todos los servicios llevados a dólares por mes. Uno anual se divide entre doce; uno en pesos se convierte con tu tasa.',
    hacer: 'Si un total se ve raro, revisa primero las tasas en Ajustes.',
    recorrido: 'admin-tasas',
  },
  pagador: {
    titulo: 'Quién lo paga',
    que: 'Unos servicios los pagas tú y otros el cliente. Los suyos se listan para no perderlos de vista, no porque salgan de tu bolsillo.',
  },
  retenciones: {
    titulo: 'Retenciones',
    que: 'Una parte que quien te paga le entrega al Estado a tu nombre. No la pierdes: se descuenta de tus impuestos.',
    hacer: 'Las tarifas se cambian en Ajustes. Valídalas con tu contador.',
    explicador: 'retencion',
    recorrido: 'admin-cuenta-cobro',
  },
  neto: {
    titulo: 'Neto estimado',
    que: 'Lo que debería llegar a tu cuenta después de retenciones. La cuenta de cobro sale por el total, no por este valor.',
  },
  ibc: {
    titulo: 'IBC',
    que: 'Ingreso base de cotización: la parte del cobro sobre la que se paga salud y pensión.',
    hacer: 'Úsalo como guía al liquidar tu planilla.',
  },
  uvt: {
    titulo: 'UVT',
    que: 'Una unidad en pesos que la DIAN actualiza cada año. Los topes de retención se escriben en UVT para no cambiar la norma.',
    recorrido: 'admin-tasas',
  },
  tasas: {
    titulo: 'Tasa de cambio',
    que: 'Cuántas unidades de esa moneda vale un dólar. Las escribes tú: no se actualizan solas.',
    recorrido: 'admin-tasas',
  },
  'cuota-computo': {
    titulo: 'Cuota de cómputo',
    que: 'El tiempo de servidor que el plan gratis regala cada mes. La comparten todos los proyectos de la cuenta.',
    recorrido: 'admin-computo',
  },

  // ── Clientes y propuestas ──
  'ver-como': {
    titulo: 'Ver como cliente',
    que: 'Abre su portal tal como lo ve esa persona. No puedes escribir ni pagar por ella, y queda en el registro.',
  },
  'rango-precio': {
    titulo: 'El rango se cierra',
    que: 'Cada parte empieza con un mínimo y un máximo de horas. Tus respuestas lo estrechan, siempre dentro de esa franja.',
    explicador: 'cono',
    recorrido: 'admin-plano',
  },
  versiones: {
    titulo: 'Versión',
    que: 'Una foto de la propuesta que ya no cambia. Si ajustas algo después, sale otra con la lista de diferencias.',
    explicador: 'versiones',
    recorrido: 'admin-plano-enviar',
  },
  perillas: {
    titulo: 'Lo que el cliente puede mover',
    que: 'Lo que dejes prendido, él lo ajusta en su enlace y ve cambiar el precio. Lo demás le sale fijo.',
  },
  encaje: {
    titulo: 'Encaje con tu vida',
    que: 'Cuántos meses de tus gastos cubre, y si choca con las semanas que ya tienes ocupadas. El cliente no ve esto.',
    recorrido: 'admin-gastos',
  },
  consentimiento: {
    titulo: 'Consentimiento',
    que: 'Solo está quien se apuntó y confirmó desde su correo. Se guarda cuándo lo hizo, por si te lo preguntan.',
    hacer: 'No agregues a nadie a mano: sin permiso, el correo es ilegal y daña tu reputación.',
    recorrido: 'admin-campana',
  },

  // ── Operación ──
  degradado: {
    titulo: 'Degradado',
    que: 'Responde, pero lento o a medias. Todavía no es una caída: es el aviso de que puede venir.',
    recorrido: 'admin-caida',
  },
  sondeo: {
    titulo: 'Quién lo dispara',
    que: 'Un servicio de afuera llama a esta dirección cada pocos minutos. Si dejara de llamar, el silencio también se detecta.',
    explicador: 'latido',
  },
  'presupuesto-error': {
    titulo: 'Presupuesto de error',
    que: 'Cuánta caída cabe en el mes sin incumplir el objetivo. Se gasta con cada falla y se renueva con el tiempo.',
    explicador: 'presupuesto',
  },
  percentil: {
    titulo: 'p95',
    que: 'De cada 100 visitas, 95 esperaron esto o menos. El promedio esconde a las que esperaron mucho.',
    explicador: 'percentil',
  },
  idempotencia: {
    titulo: 'El mismo aviso, dos veces',
    que: 'La pasarela puede repetir un aviso. El sistema reconoce que ya lo atendió y no cobra ni registra de nuevo.',
    explicador: 'repetido',
  },
  rollup: {
    titulo: 'Rollup',
    que: 'Un resumen ya sumado por hora y por día. Leerlo cuesta casi nada; sumar todos los eventos en cada visita, no.',
  },
  anomalia: {
    titulo: 'Anomalía',
    que: 'Algo que no se parece a tus días anteriores. No siempre es malo: un artículo compartido también la dispara.',
    recorrido: 'admin-seguridad',
  },
  bloqueo: {
    titulo: 'Bloqueo',
    que: 'Esa dirección recibe una negativa en todo el sitio hasta que venza. Se renueva solo si insiste.',
    recorrido: 'admin-bloquear',
  },
  rastro: {
    titulo: 'Rastro',
    que: 'Acciones legítimas que conviene poder revisar. Se guardan junto a los ataques, pero nunca se cuentan como uno.',
  },
  'vuelta-atras': {
    titulo: 'Vuelta atrás',
    que: 'Si la versión nueva no responde bien, se publica otra vez la anterior sin que nadie intervenga.',
  },
  hallazgo: {
    titulo: 'Aceptado',
    que: 'Se revisó y se decidió convivir con él, con su razón escrita. No es lo mismo que olvidado.',
  },
  'caos-ttl': {
    titulo: 'Se apaga solo',
    que: 'Cada fallo nace con fecha de vencimiento. Aunque cierres la página, no se queda dañando el sitio.',
    recorrido: 'admin-caos',
  },
}
