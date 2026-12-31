// Ayuda guiada del portal de clientes. El portal le habla al cliente en primera
// persona ("te aviso", "escríbeme"), y la ayuda usa la misma voz.
//
// Cada selector de este archivo se comprueba contra el código de su página en
// tests/ayuda-portal.test.ts: si alguien renombra un id, falla ahí y no en la
// pantalla de un cliente.
//
// El repositorio es público: nada de lo que se escriba aquí es secreto.

import type { AyudaSuperficie, Recorrido, RolAyuda, Zona } from './tipos'
import { PISTAS_PORTAL } from './pistas-portal'

const TODOS = ['owner', 'member', 'billing'] as const
const EQUIPO = ['owner', 'member'] as const
const PAGAN = ['owner', 'billing'] as const
const DUENO = ['owner'] as const

/** En el orden en que se aprenden: la lista sugiere el primero sin hacer. */
export const RECORRIDOS_PORTAL: readonly Recorrido[] = [
  {
    id: 'portal-conocer',
    titulo: 'Conoce tu portal',
    resumen: 'Qué hay en cada parte y dónde mirar primero.',
    roles: TODOS,
    pasos: [
      {
        pagina: '/portal',
        objetivo: '[data-ayuda="menu"]',
        titulo: 'Todo está en este menú',
        texto: 'Desde aquí cambias de sección. Solo ves las que le corresponden a tu rol dentro de la empresa.',
        escena: 'panorama',
      },
      {
        pagina: '/portal',
        objetivo: '[data-ayuda="por-pagar"]',
        titulo: 'Lo que tienes por pagar',
        texto: 'Si dice «Al día», no debes nada. Cuando haya una factura abierta, aquí sale el total y, al tocar la tarjeta, el detalle.',
        escena: 'leer',
        opcional: true,
      },
      {
        pagina: '/portal',
        objetivo: '[data-ayuda="mensajes"]',
        titulo: 'Tus conversaciones conmigo',
        texto: 'Te dice si tienes respuestas sin leer. Todo queda guardado junto al proyecto, sin perderse en un chat.',
        escena: 'correo',
        roles: EQUIPO,
        opcional: true,
      },
      {
        pagina: '/portal',
        objetivo: '[data-ayuda="hitos"]',
        titulo: 'Cómo va tu proyecto',
        texto: 'Cada punto es una etapa. Verde: terminada. La que late: en la que estoy ahora. Naranja: va con retraso, y te lo muestro igual.',
        escena: 'avanzar',
        opcional: true,
      },
      {
        pagina: '/portal',
        objetivo: '[data-ayuda="actividad"]',
        titulo: 'Lo último que pasó',
        texto: 'Etapas terminadas, facturas, documentos y mensajes, de lo más nuevo a lo más viejo. Se actualiza mientras miras.',
        escena: 'leer',
        opcional: true,
      },
      {
        pagina: '/portal',
        objetivo: '#portal-bell',
        titulo: 'Yo te aviso',
        texto: 'Cuando algo cambie, la campana muestra un número y te llega un correo. Al lado está «Ayuda», por si quieres repetir esto.',
        escena: 'avisos',
      },
    ],
  },
  {
    id: 'portal-pagar',
    titulo: 'Paga una factura',
    resumen: 'De la lista a la confirmación.',
    roles: PAGAN,
    cierreEn: '/portal/facturas/[id]',
    pasos: [
      {
        pagina: '/portal/facturas',
        objetivo: '[data-ayuda="facturas-lista"]',
        titulo: 'Tus facturas',
        texto: 'La columna Estado dice cuáles faltan. Las que se pueden pagar tienen el botón azul al final de la fila.',
        escena: 'leer',
        siNoHay: 'Todavía no tienes facturas. Cuando llegue la primera, este recorrido te espera aquí.',
      },
      {
        pagina: '/portal/facturas',
        objetivo: '[data-ayuda="factura-pagar"]',
        titulo: 'Abre la que vas a pagar',
        texto: 'Toca «Pagar» en su fila. Todavía no se cobra nada: primero ves el detalle.',
        escena: 'tocar',
        siNoHay: 'Estás al día: no hay ninguna factura por pagar. Cuando llegue una, vuelve a este recorrido.',
      },
      {
        pagina: '/portal/facturas/[id]',
        desde: '/portal/facturas',
        abrir: '[data-ayuda="factura-pagar"]',
        comoLlegar: 'Abre una factura desde la lista con el botón «Pagar».',
        objetivo: '[data-ayuda="factura-detalle"]',
        titulo: 'Revisa antes de pagar',
        texto: 'Mira el concepto, la fecha límite y el total. Si algo no cuadra, escríbeme antes de pagar.',
        escena: 'leer',
      },
      {
        pagina: '/portal/facturas/[id]',
        desde: '/portal/facturas',
        abrir: '[data-ayuda="factura-pagar"]',
        comoLlegar: 'Abre una factura desde la lista con el botón «Pagar».',
        objetivo: '#pay',
        titulo: 'Paga',
        texto: 'Toca «Pagar ahora» y sigues en la pasarela. Cuando el banco confirme, la factura pasa sola a Pagada y te llega el recibo.',
        escena: 'viaje-pago',
        avanza: { tipo: 'clic', selector: '#pay', navega: true },
        siNoHay: 'Esta factura ya no se puede pagar: está pagada o anulada. Vuelve a la lista y elige otra.',
      },
    ],
  },
  {
    id: 'portal-descargar',
    titulo: 'Descarga una factura',
    resumen: 'El PDF para tu contabilidad.',
    roles: TODOS,
    pasos: [
      {
        pagina: '/portal/facturas',
        objetivo: '[data-ayuda="factura-ver"]',
        titulo: 'Abre la factura',
        texto: 'Toca su número, a la izquierda. Sirve con cualquiera: pagada, pendiente o vencida.',
        escena: 'tocar',
        siNoHay: 'Todavía no tienes facturas. Cuando llegue la primera, este recorrido te espera aquí.',
      },
      {
        pagina: '/portal/facturas/[id]',
        desde: '/portal/facturas',
        abrir: '[data-ayuda="factura-ver"]',
        comoLlegar: 'Abre una factura desde la lista tocando su número.',
        objetivo: '[data-ayuda="factura-pdf"]',
        titulo: 'Bájala en PDF',
        texto: 'Toca «Descargar PDF». Trae los datos de tu empresa, el detalle y el total, lista para contabilidad.',
        escena: 'descargar',
        avanza: { tipo: 'clic', selector: '[data-ayuda="factura-pdf"]' },
      },
    ],
  },
  {
    id: 'portal-mensaje',
    titulo: 'Escríbeme y sigue la conversación',
    resumen: 'Preguntas, cambios o dudas del proyecto.',
    roles: EQUIPO,
    pasos: [
      {
        pagina: '/portal/mensajes',
        objetivo: '#btn-new',
        titulo: 'Empieza una consulta',
        texto: 'Toca «Nueva consulta». Una por tema funciona mejor: así cada asunto se encuentra después.',
        escena: 'tocar',
      },
      {
        pagina: '/portal/mensajes',
        panel: 'dlg',
        abrir: '#btn-new',
        objetivo: '#subject',
        titulo: 'Di de qué se trata',
        texto: 'Un asunto corto y concreto. Es lo que vas a ver en la lista cuando la busques en unos meses.',
        escena: 'escribir',
        ejemplo: 'Cambio en el menú',
      },
      {
        pagina: '/portal/mensajes',
        panel: 'dlg',
        abrir: '#btn-new',
        objetivo: '#body',
        titulo: 'Cuéntame el detalle',
        texto: 'Escribe con tus palabras. Nunca envíes contraseñas por aquí: si necesito un acceso, te digo cómo dármelo.',
        escena: 'escribir',
        ejemplo: 'Quisiera agregar…',
      },
      {
        pagina: '/portal/mensajes',
        panel: 'dlg',
        abrir: '#btn-new',
        objetivo: '#send',
        titulo: 'Envíala',
        texto: 'Toca «Enviar». Me llega el aviso en el momento y a ti te aviso por correo cuando responda.',
        escena: 'correo',
        escribe: true,
        enLectura: 'Aquí tocarías «Enviar» y me llegaría el aviso en el momento. En este modo no se envía nada.',
      },
      {
        pagina: '/portal/mensajes/[id]',
        desde: '/portal/mensajes',
        abrir: '[data-ayuda="conversacion"]',
        comoLlegar: 'Abre una conversación de la lista. Si acabas de enviar la tuya, espera un segundo.',
        objetivo: '#reply',
        titulo: 'Sigue desde aquí',
        texto: 'Mis respuestas aparecen solas mientras tienes la conversación abierta. Para contestar, escribe en este cuadro.',
        escena: 'escribir',
        ejemplo: 'Gracias, así queda',
      },
    ],
  },
  {
    id: 'portal-documento',
    titulo: 'Comparte un documento',
    resumen: 'Contratos firmados, textos, imágenes o insumos.',
    roles: EQUIPO,
    pasos: [
      {
        pagina: '/portal/documentos',
        objetivo: '#btn-upload',
        titulo: 'Empieza la subida',
        texto: 'Toca «Subir documento».',
        escena: 'tocar',
      },
      {
        pagina: '/portal/documentos',
        panel: 'dlg',
        abrir: '#btn-upload',
        objetivo: '#title',
        titulo: 'Ponle un nombre claro',
        texto: 'Que se entienda sin abrirlo, por ejemplo «Contrato firmado». Debajo eliges la categoría y, si quieres, el proyecto.',
        escena: 'escribir',
        ejemplo: 'Contrato firmado',
      },
      {
        pagina: '/portal/documentos',
        panel: 'dlg',
        abrir: '#btn-upload',
        objetivo: '#file',
        titulo: 'Elige el archivo',
        texto: 'Sirven PDF, imágenes, Office, texto y ZIP. Si es más pesado que el límite que dice abajo, comprímelo en un ZIP.',
        escena: 'subir',
        avanza: { tipo: 'lleno', selector: '#file' },
      },
      {
        pagina: '/portal/documentos',
        panel: 'dlg',
        abrir: '#btn-upload',
        objetivo: '#send',
        titulo: 'Súbelo',
        texto: 'Toca «Subir». Aparece en la lista y me llega un aviso para revisarlo.',
        escena: 'tocar',
        avanza: { tipo: 'envio', selector: '#form', navega: true },
        escribe: true,
        enLectura: 'Aquí tocarías «Subir» y el archivo aparecería en la lista. En este modo no se sube nada.',
      },
    ],
  },
  {
    id: 'portal-invitar',
    titulo: 'Invita a tu equipo',
    resumen: 'Dale a cada persona solo lo que necesita ver.',
    roles: DUENO,
    pasos: [
      {
        pagina: '/portal/cuenta',
        objetivo: '#btn-invite',
        titulo: 'Quién tiene acceso',
        texto: 'Aquí ves a tu equipo. Para sumar a alguien, toca «Invitar».',
        escena: 'tocar',
      },
      {
        pagina: '/portal/cuenta',
        panel: 'dlg-invite',
        abrir: '#btn-invite',
        objetivo: '#inv-email',
        titulo: 'Su correo',
        texto: 'A este correo llega la invitación, y con él va a entrar siempre. Mejor el de trabajo que uno compartido.',
        escena: 'escribir',
        ejemplo: 'ana@empresa.com',
      },
      {
        pagina: '/portal/cuenta',
        panel: 'dlg-invite',
        abrir: '#btn-invite',
        objetivo: '#inv-role',
        titulo: 'Qué puede hacer',
        texto: 'El rol decide a qué entra. Miembro: proyecto, mensajes y documentos. Facturación: solo facturas y pagos. Administrador: todo, incluido invitar.',
        escena: 'roles',
      },
      {
        pagina: '/portal/cuenta',
        panel: 'dlg-invite',
        abrir: '#btn-invite',
        objetivo: '#inv-send',
        titulo: 'Envía la invitación',
        texto: 'Toca «Enviar invitación». El enlace sirve 72 horas y una sola vez. Si se vence, la envías de nuevo.',
        escena: 'correo',
        avanza: { tipo: 'envio', selector: '#form-invite', navega: true },
        escribe: true,
        enLectura: 'Aquí tocarías «Enviar invitación» y le llegaría un enlace que sirve 72 horas. En este modo no se envía nada.',
      },
    ],
  },
  {
    id: 'portal-acceso',
    titulo: 'Quita un acceso',
    resumen: 'Cuando alguien sale del equipo o pierdes un equipo.',
    roles: DUENO,
    pasos: [
      {
        pagina: '/portal/cuenta',
        objetivo: '[data-ayuda="equipo"]',
        titulo: 'Busca a la persona',
        texto: 'Debajo del nombre está su rol y cuándo entró por última vez.',
        escena: 'leer',
      },
      {
        pagina: '/portal/cuenta',
        objetivo: '[data-ayuda="equipo-acceso"]',
        titulo: 'Desactívala',
        texto: '«Desactivar» le cierra la sesión al instante y no borra lo que hizo. Puedes devolverle el acceso cuando quieras.',
        escena: 'acceso',
        siNoHay: 'Por ahora solo estás tú en el equipo, así que no hay ningún acceso que quitar.',
      },
      {
        pagina: '/portal/cuenta',
        objetivo: '[data-ayuda="dispositivos"]',
        titulo: 'Revisa tus dispositivos',
        texto: 'Estas son tus propias sesiones. Si perdiste un equipo o no reconoces alguno, ciérralo y cambia tu contraseña.',
        escena: 'acceso',
      },
    ],
  },
  {
    id: 'portal-avisos',
    titulo: 'Elige qué avisos te llegan',
    resumen: 'Menos correos, sin perderte nada.',
    roles: TODOS,
    pasos: [
      {
        pagina: '/portal',
        objetivo: '#portal-bell',
        titulo: 'La campana guarda todo',
        texto: 'Aunque apagues un correo, el aviso siempre queda aquí. El número son los que no has visto.',
        escena: 'avisos',
      },
      {
        pagina: '/portal/cuenta',
        objetivo: '[data-ayuda="avisos-correo"]',
        titulo: 'Apaga los que no quieras',
        texto: 'Cada casilla es un tipo de correo y se guarda sola al tocarla. Los de facturas no se apagan: son parte del contrato.',
        escena: 'elegir',
      },
      {
        pagina: '/portal/cuenta',
        objetivo: '[data-ayuda="novedades"]',
        titulo: 'Las novedades van aparte',
        texto: 'Esto es publicidad mía: promociones y artículos. Solo te llega si tú marcas la casilla.',
        escena: 'elegir',
      },
    ],
  },
  {
    id: 'portal-clave',
    titulo: 'Cambia tu contraseña',
    resumen: 'Y cierra de paso las sesiones que dejaste abiertas.',
    roles: TODOS,
    pasos: [
      {
        pagina: '/portal/cuenta',
        objetivo: '#current',
        titulo: 'Escribe la actual',
        texto: 'Así confirmo que eres tú. Si la olvidaste, cierra sesión y usa la opción de recuperarla al entrar.',
        escena: 'clave',
      },
      {
        pagina: '/portal/cuenta',
        objetivo: '#next',
        titulo: 'Elige una nueva',
        texto: 'Mínimo 10 caracteres, con letras y números. Una frase corta que solo tú digas es más fácil de recordar que un revoltijo.',
        escena: 'clave',
      },
      {
        pagina: '/portal/cuenta',
        objetivo: '#save-password',
        titulo: 'Guárdala',
        texto: 'Toca «Cambiar contraseña». Este equipo sigue abierto y los demás se cierran solos.',
        escena: 'tocar',
        avanza: { tipo: 'envio', selector: '#password' },
        escribe: true,
        enLectura: 'Aquí tocarías «Cambiar contraseña» y se cerrarían tus otras sesiones. En este modo no se cambia nada.',
      },
    ],
  },
]

export const ZONAS_PORTAL: readonly Zona[] = [
  // Inicio
  { pagina: '/portal', selector: '[data-ayuda="menu"]', titulo: 'Menú', texto: 'Cambia de sección. Solo aparecen las de tu rol.' },
  { pagina: '/portal', selector: '[data-ayuda="por-pagar"]', titulo: 'Por pagar', texto: 'Suma de tus facturas abiertas. Al tocarla vas a la lista.' },
  { pagina: '/portal', selector: '[data-ayuda="mensajes"]', titulo: 'Mensajes', texto: 'Cuántas respuestas mías te faltan por leer.', roles: EQUIPO },
  { pagina: '/portal', selector: '[data-ayuda="avance"]', titulo: 'Avance', texto: 'Qué parte de las etapas acordadas ya está terminada.' },
  { pagina: '/portal', selector: '[data-ayuda="hitos"]', titulo: 'Línea de tiempo', texto: 'Las etapas del proyecto con su fecha. Las retrasadas también se ven.' },
  { pagina: '/portal', selector: '[data-ayuda="salud"]', titulo: 'Estado del servicio', texto: 'Si tu sitio está funcionando ahora, según mis propios monitores.' },
  { pagina: '/portal', selector: '[data-ayuda="actividad"]', titulo: 'Actividad', texto: 'Todo lo que ha pasado, de lo más nuevo a lo más viejo.' },
  { pagina: '/portal', selector: '[data-ayuda="producto"]', titulo: 'Tu producto', texto: 'Abre tu sitio o la versión de prueba en otra pestaña.' },
  { pagina: '/portal', selector: '#portal-bell', titulo: 'Avisos', texto: 'El número son los avisos que no has visto.' },
  // Facturas
  { pagina: '/portal/facturas', selector: '[data-ayuda="facturas-resumen"]', titulo: 'Resumen', texto: 'Lo que falta por pagar, lo que ya se venció y lo que llevas pagado este año.' },
  { pagina: '/portal/facturas', selector: '[data-ayuda="facturas-lista"]', titulo: 'Tus facturas', texto: 'Toca el número para ver el detalle. Las que se pueden pagar tienen botón al final.' },
  { pagina: '/portal/facturas/[id]', selector: '[data-ayuda="factura-pdf"]', titulo: 'PDF', texto: 'La factura lista para contabilidad.' },
  { pagina: '/portal/facturas/[id]', selector: '[data-ayuda="factura-detalle"]', titulo: 'El detalle', texto: 'A quién se factura, qué incluye y las fechas.' },
  { pagina: '/portal/facturas/[id]', selector: '[data-ayuda="factura-total"]', titulo: 'El total', texto: 'Subtotal, impuestos si aplican y lo que se paga.' },
  { pagina: '/portal/facturas/[id]', selector: '[data-ayuda="factura-pago"]', titulo: 'Pago', texto: 'El valor por pagar o, si ya se pagó, la fecha en que se recibió.' },
  // Mensajes
  { pagina: '/portal/mensajes', selector: '#btn-new', titulo: 'Nueva consulta', texto: 'Abre una conversación. Una por tema.' },
  { pagina: '/portal/mensajes', selector: '[data-ayuda="conversaciones"]', titulo: 'Conversaciones', texto: 'El punto azul marca las que tienen algo sin leer.' },
  { pagina: '/portal/mensajes/[id]', selector: '[data-ayuda="hilo"]', titulo: 'La conversación', texto: 'Mis mensajes van a la izquierda y los de tu equipo a la derecha.' },
  { pagina: '/portal/mensajes/[id]', selector: '#reply', titulo: 'Tu respuesta', texto: 'Me llega el aviso en el momento.' },
  // Documentos
  { pagina: '/portal/documentos', selector: '#btn-upload', titulo: 'Subir documento', texto: 'Para compartirme contratos firmados, textos o imágenes.' },
  { pagina: '/portal/documentos', selector: '[data-ayuda="documentos-lista"]', titulo: 'Tus documentos', texto: 'Siempre la última versión de cada uno, con quién la subió y su fecha.' },
  // Cuenta
  { pagina: '/portal/cuenta', selector: '[data-ayuda="perfil"]', titulo: 'Perfil', texto: 'Tu nombre, como aparece en los mensajes, y el correo con el que entras.' },
  { pagina: '/portal/cuenta', selector: '[data-ayuda="contrasena"]', titulo: 'Contraseña', texto: 'Al cambiarla se cierran tus otras sesiones.' },
  { pagina: '/portal/cuenta', selector: '[data-ayuda="avisos-correo"]', titulo: 'Avisos por correo', texto: 'Qué correos recibes. En el portal siempre queda todo.' },
  { pagina: '/portal/cuenta', selector: '[data-ayuda="novedades"]', titulo: 'Novedades', texto: 'Publicidad mía, solo si la autorizas.' },
  { pagina: '/portal/cuenta', selector: '[data-ayuda="equipo"]', titulo: 'Tu equipo', texto: 'Quién entra al portal y qué puede hacer.', roles: DUENO },
  { pagina: '/portal/cuenta', selector: '[data-ayuda="dispositivos"]', titulo: 'Dispositivos conectados', texto: 'Dónde está abierta tu cuenta ahora mismo.' },
  // Actividad y avisos
  { pagina: '/portal/actividad', selector: '[data-ayuda="actividad-filtros"]', titulo: 'Filtros', texto: 'Deja solo un tipo de novedad.' },
  { pagina: '/portal/actividad', selector: '[data-ayuda="actividad-lista"]', titulo: 'Historial', texto: 'Todo lo que ha pasado en tus proyectos.' },
  { pagina: '/portal/notificaciones', selector: '[data-ayuda="avisos-lista"]', titulo: 'Tus avisos', texto: 'Los nuevos salen resaltados. Al abrir esta página quedan vistos.' },
]

/**
 * La lista de bienvenida. Cada punto se da por hecho si el servidor ya lo sabe
 * (`dato`) o si la persona terminó el recorrido que lo enseña.
 */
export const PRIMEROS_PASOS: readonly {
  recorrido: string
  texto: string
  dato?: 'mensaje' | 'equipo'
  roles: readonly RolAyuda[]
}[] = [
  { recorrido: 'portal-conocer', texto: 'Conoce tu portal', roles: TODOS },
  { recorrido: 'portal-mensaje', texto: 'Escribe tu primer mensaje', dato: 'mensaje', roles: EQUIPO },
  { recorrido: 'portal-pagar', texto: 'Mira cómo se paga una factura', roles: ['billing'] },
  { recorrido: 'portal-invitar', texto: 'Invita a alguien de tu equipo', dato: 'equipo', roles: DUENO },
  { recorrido: 'portal-avisos', texto: 'Elige qué avisos te llegan', roles: TODOS },
]

export const AYUDA_PORTAL: AyudaSuperficie = {
  recorridos: RECORRIDOS_PORTAL,
  pistas: PISTAS_PORTAL,
  zonas: ZONAS_PORTAL,
  resto: 'En el resto del portal',
  contacto: (rol) =>
    rol === 'billing'
      ? { texto: 'Escríbeme', href: '/contact' }
      : { texto: 'Escríbeme por Mensajes', href: '/portal/mensajes?nueva=1' },
}
