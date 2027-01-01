// Recorridos del panel: vigilar los sitios, leer la seguridad y mantener la casa.
//
// El repo y el JavaScript del sitio son públicos: aquí no va ningún umbral, regla
// de detección ni ruta trampa. Lo que se explica es el botón, no la defensa.

import { enPagina, recorrido } from './comunes'

const MONITORES = enPagina('/admin/monitors')
const MONITOR = enPagina('/admin/monitors', { panel: 'form-new', abrir: '#btn-new' })
const SEGURIDAD = enPagina('/admin/security')
const ANALISTA = enPagina('/admin/analista')
const CAOS = enPagina('/admin/lab/chaos')
const RESPALDOS = enPagina('/admin/backup')
const LLAVES = enPagina('/admin/passkeys')
const AJUSTES = enPagina('/admin/settings')

export const RECORRIDOS_OPERACION = [
  recorrido('admin-caida', 'Diagnostica una caída', 'Qué falla de verdad: el servidor, el dominio o el certificado.', [
    MONITORES('[data-ayuda="monitores"]', '¿Es uno o son todos?', 'Si cayó uno solo, el problema es de ese sitio. Si cayeron todos, mira primero el proveedor.', 'vigilar'),
    MONITORES('#diag-input', 'Escribe el sitio', 'La dirección que falla, con o sin https.', 'escribir', { ejemplo: 'codebymike.net', avanza: { tipo: 'lleno', selector: '#diag-input' } }),
    MONITORES('#diag-run', 'Hazle las pruebas', 'Toca «Ejecutar pruebas». Se consultan disponibilidad, certificado, dominio y cabeceras.', 'esperar', { avanza: { tipo: 'aparece', selector: '#diag-results' } }),
    MONITORES('#diag-results', 'Lee la primera en rojo', 'Van en orden: si el dominio no responde, lo de abajo falla por arrastre.', 'leer', { mientras: 'Los resultados salen aquí cuando corras las pruebas.' }),
    MONITORES('#btn-run', 'Confirma que volvió', 'Toca «Chequear ahora». No esperes al siguiente sondeo para avisarle al cliente.', 'reconocer'),
  ]),
  recorrido('admin-monitor', 'Vigila un sitio', 'Que el sistema lo revise solo y te avise si se cae.', [
    MONITORES('#btn-new', 'Un sitio más', 'Toca «+ Monitor».', 'tocar', { avanza: { tipo: 'aparece', selector: '#form-new' } }),
    MONITOR('#mon-url', 'La dirección', 'La página que de verdad importa. A veces la portada responde y la tienda no.', 'escribir', { ejemplo: 'https://tienda.com/pagar', avanza: { tipo: 'lleno', selector: '#mon-url' } }),
    MONITOR('#mon-texto', 'Que diga lo que debe', 'Un texto que siempre esté. Detecta la página que abre bien pero en blanco.', 'escribir', { ejemplo: 'Agregar al carrito' }),
    MONITOR('[data-ayuda="crear-monitor"]', 'Créalo', 'Toca «Crear monitor». Desde ahí se revisa solo, y te llega un aviso si falla.', 'latido', { avanza: { tipo: 'envio', selector: '#form-new', navega: true } }),
  ]),
  recorrido('admin-seguridad', 'Lee la seguridad del día', 'En qué fijarse, en orden, sin perderse en la lista.', [
    SEGURIDAD('[data-ayuda="cifras"]', 'El tamaño del día', 'Compara el día con la semana. Un número alto solo dice que hubo ruido, no que entraron.', 'leer'),
    SEGURIDAD('[data-ayuda="anomalias"]', 'Lo que se salió de lo normal', 'El sistema marca lo que no se parece a tus días anteriores. Léelo y toca «Reconocer».', 'vigilar', { opcional: true }),
    SEGURIDAD('[data-ayuda="categorias"]', 'Qué estaban buscando', 'Casi todo son robots probando puertas que aquí no existen.', 'leer'),
    SEGURIDAD('[data-ayuda="rutas"]', 'Dónde insistieron', 'Si aparece una ruta que sí existe en tu sitio, esa es la que merece una mirada.', 'leer'),
    SEGURIDAD('[data-ayuda="auditoria"]', 'Lo que hiciste tú', 'Tus propias acciones en el panel. Si ves una que no recuerdas, cierra las demás sesiones.', 'reconocer'),
  ]),
  recorrido('admin-bloquear', 'Bloquea y desbloquea una IP', 'Cerrarle la puerta a alguien, y abrirla si te equivocaste.', [
    SEGURIDAD('#block-ip', 'Cuál', 'Pega la IP. Revisa antes que no sea la tuya ni la de un cliente.', 'escribir', { ejemplo: '203.0.113.7', avanza: { tipo: 'lleno', selector: '#block-ip' } }),
    SEGURIDAD('[data-ayuda="bloquear"]', 'Ciérrale', 'Toca «Bloquear 24 h». Vence solo: casi nadie conserva la misma IP mucho tiempo.', 'bloquear'),
    SEGURIDAD('[data-ayuda="bloqueadas"]', 'Si fue un error', 'En esta lista está cada bloqueo con su motivo. «Desbloquear» la devuelve de una vez.', 'reconocer'),
    SEGURIDAD('[data-ayuda="bloqueadas"]', '¿Te bloqueaste tú?', 'Entra desde otra red, como los datos del celular, y quítate de esta lista. O espera: vence solo.', 'acceso'),
  ]),
  recorrido('admin-analista', 'Trabaja con el analista', 'Preguntarle qué pasó y decidir lo que propone.', [
    ANALISTA('#sugerencias', 'Por dónde empezar', 'Tres preguntas que siempre sirven. Toca una, o escribe la tuya abajo.', 'elegir', { opcional: true }),
    ANALISTA('#pregunta', 'Pregúntale normal', 'Como a una persona: qué pasó, quién insistió, si hay que preocuparse.', 'escribir', { ejemplo: '¿Qué pasó anoche?' }),
    ANALISTA('[data-ayuda="bitacora"]', 'Mira qué revisa', 'Cada consulta que hace sale aquí. Nunca ve una IP real, solo su alias.', 'leer'),
    ANALISTA('[data-ayuda="respuesta"]', 'Su respuesta', 'Si propone un bloqueo, se detiene y te muestra el motivo. Sin tu aprobación no pasa nada.', 'sellar'),
    ANALISTA('#abrir-historial', 'Lo de antes', 'Aquí quedan las conversaciones pasadas, con lo que aprobaste y lo que no.', 'panorama'),
  ]),
  recorrido('admin-caos', 'Haz un experimento de caos', 'Dañar algo a propósito, por unos minutos, para ver si el sitio aguanta.', [
    CAOS('#kind', 'Qué se daña', 'Un error, un servicio caído o una respuesta lenta. Empieza por la lenta: es la más suave.', 'elegir'),
    CAOS('#route', 'Dónde', 'Una ruta sola, y que no sea por donde te pagan. El fallo es de verdad para quien entre.', 'escribir', { ejemplo: '/projects' }),
    CAOS('#ttl', 'Cuánto dura', 'Se apaga solo al cumplirse. Con cinco minutos alcanza para verlo.', 'esperar'),
    CAOS('[data-ayuda="activar"]', 'Actívalo', 'Toca «Activar caos» y abre esa ruta en otra pestaña.', 'tocar', { avanza: { tipo: 'envio', selector: '#flag-form' } }),
    CAOS('#flags', 'Qué está dañado ahora', 'Mientras tenga el punto encendido, sigue activo.', 'vigilar'),
    CAOS('#panic', 'Para ya', 'El botón rojo apaga todo de una. Tenlo ubicado antes de empezar.', 'bloquear'),
  ]),
  recorrido('admin-respaldo', 'Saca un respaldo', 'Una copia de la base, cuando vas a tocar algo delicado.', [
    RESPALDOS('#btn-backup', 'Antes de un cambio grande', 'Toca «Crear backup ahora». Hay uno automático cada noche, pero este es del momento.', 'descargar', { avanza: { tipo: 'clic', selector: '#btn-backup' } }),
    RESPALDOS('#backup-status', 'Espera la confirmación', 'Aquí dice si terminó. No cierres la página mientras tanto.', 'esperar', { mientras: 'El aviso sale aquí cuando termine.' }),
    RESPALDOS('#backup-list', 'Compruébalo', 'Tiene que salir de primero y pesar parecido a los anteriores. Uno muy liviano salió mal.', 'leer'),
  ]),
  recorrido('admin-llave', 'Registra una passkey', 'Entrar con la huella o una llave física, sin pasar por GitHub.', [
    LLAVES('#add-key-btn', 'Agrégala', 'Toca «+ Añadir llave». El navegador te pide la huella, el rostro o la llave.', 'acceso'),
    LLAVES('#keys-list', 'Tus llaves', 'Registra dos en aparatos distintos: si pierdes uno, entras con el otro.', 'leer', { mientras: 'Cuando registres la primera, sale en esta página con la fecha en que se usó.' }),
    LLAVES('[data-ayuda="sin-candado"]', 'Nunca te quedas por fuera', 'Aunque las quites todas, siempre puedes entrar con GitHub.', 'reconocer'),
  ]),
  recorrido('admin-pin', 'Da y quita el PIN de Cotiza', 'Para cotizar desde un equipo prestado sin abrir todo el panel.', [
    AJUSTES('#cotiza-pin', 'Ponle un PIN', 'Con él se entra solo a Cotiza: ni clientes, ni costos, ni secretos.', 'clave'),
    AJUSTES('#cotiza-pin-guardar', 'Actívalo', 'Al guardarlo queda listo. Si alguien falla muchas veces, se cierra un rato.', 'sellar'),
    AJUSTES('#cotiza-pin-quitar', 'Quítalo al terminar', 'Toca «Quitar PIN» cuando ya no lo necesites. Las sesiones abiertas con él se cierran.', 'bloquear', { mientras: 'Sale cuando haya un PIN activo.' }),
  ]),
]
