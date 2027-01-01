// Recorridos del panel: clientes, portal, propuestas, campañas, presentaciones y
// capacitación.

import { enPagina, recorrido } from './comunes'

const CLIENTES = enPagina('/admin/clients')
const FICHA = enPagina('/admin/clients', { panel: 'cl-overlay', abrir: '#btn-new' })
const PROYECTOS = enPagina('/admin/projects')
const PROYECTO = enPagina('/admin/projects/[id]', { desde: '/admin/projects', abrir: '[data-ayuda="proyecto"]', comoLlegar: 'Toca el proyecto en la lista.' })
const SEGUIMIENTO = enPagina('/admin/seguimiento')
const NOTA = enPagina('/admin/seguimiento', { panel: 'int-overlay', abrir: '#btn-new' })
const PORTAL = enPagina('/admin/portal')
const INVITAR = enPagina('/admin/portal', { panel: 'dlg', abrir: '[data-ayuda="invitar"]', comoLlegar: 'Toca «Invitar» en la fila del cliente.' })
const FACTURAS = enPagina('/admin/portal/facturas')
const FACTURA = enPagina('/admin/portal/facturas', { panel: 'dlg', abrir: '#btn-new' })
const HITOS = enPagina('/admin/portal/hitos')
const HITO = enPagina('/admin/portal/hitos', { panel: 'dlg', abrir: '#btn-new' })
const PLANO = enPagina('/admin/plano')
// Crear una propuesta deja una fila en la base: ese botón no lo toca «Llévame».
const PROPUESTA = enPagina('/admin/plano/[id]', { desde: '/admin/plano', abrir: '#nueva', aMano: true, comoLlegar: 'Toca «Nueva propuesta», o abre una de la lista.' })
const ENVIAR = enPagina('/admin/plano/[id]', { desde: '/admin/plano', abrir: '[data-ayuda="propuesta"]', comoLlegar: 'Abre la propuesta que vas a enviar.' })
const CAMPANAS = enPagina('/admin/marketing')
const CAMPANA = enPagina('/admin/marketing/[id]', { desde: '/admin/marketing', abrir: '[data-ayuda="nueva-campana"]', comoLlegar: 'Toca «Nueva campaña», o abre un borrador.' })
const DECKS = enPagina('/admin/presentaciones')
const LANZAR = enPagina('/admin/presentaciones/[id]/lanzar', { desde: '/admin/presentaciones', abrir: '[data-ayuda="presentar"]', comoLlegar: 'Toca «Presentar» en la que vas a usar.' })
const SUSTENTACION = enPagina('/admin/sustentacion')
const CAPACITACION = enPagina('/admin/capacitacion')

const EN_VIVO = 'Sale cuando inicies la sesión.'

export const RECORRIDOS_CLIENTES = [
  recorrido('admin-cliente', 'Crea un cliente', 'La ficha que luego usan proyectos, facturas y cobros.', [
    CLIENTES('#btn-new', 'Empieza la ficha', 'Toca «Nuevo cliente». La ficha se abre a la derecha.', 'tocar'),
    FICHA('#c-name', 'Nombre', 'El de la persona o la razón social. Es lo único obligatorio.', 'escribir', { ejemplo: 'Laura Ríos', avanza: { tipo: 'lleno', selector: '#c-name' } }),
    FICHA('#c-bill-add', 'Datos de facturación', 'NIT, dirección y ciudad. Salen impresos en la factura y el PDF, en el orden en que los pongas.', 'leer'),
    FICHA('#cl-save', 'Guarda', 'Toca «Guardar». Desde ahí lo puedes unir a proyectos, briefings y seguimiento.', 'sellar', { avanza: { tipo: 'clic', selector: '#cl-save', navega: true } }),
  ]),
  recorrido('admin-proyecto', 'Crea un proyecto completo', 'El proyecto, su cliente, sus servicios y su plata en un solo lugar.', [
    PROYECTOS('#btn-new', 'Un proyecto nuevo', 'Toca «Nuevo proyecto». El formulario se abre aquí mismo.', 'tocar', { avanza: { tipo: 'aparece', selector: '#form-new' } }),
    PROYECTOS('#new-slug', 'Slug', 'La parte final de su dirección en el sitio: corta, en minúsculas y con guiones.', 'escribir', { panel: 'form-new', abrir: '#btn-new', ejemplo: 'tienda-la-espiga', avanza: { tipo: 'lleno', selector: '#new-slug' } }),
    PROYECTOS('#new-client', 'De quién es', 'Elige el cliente. Así sus facturas, hitos y portal quedan unidos a este proyecto.', 'elegir', { panel: 'form-new', abrir: '#btn-new' }),
    PROYECTOS('#btn-save-new', 'Guárdalo', 'Toca «Guardar». Nace oculto en la vitrina hasta que lo marques visible.', 'sellar', { panel: 'form-new', abrir: '#btn-new', avanza: { tipo: 'clic', selector: '#btn-save-new' } }),
    PROYECTO('[data-tab="services"]', 'Lo que cuesta cada mes', 'En «Servicios» anotas hosting, dominio y demás. De ahí sale el margen del proyecto.', 'sumar'),
    PROYECTO('[data-tab="finances"]', 'Cómo va la plata', 'Aquí se comparan los ingresos cobrados con lo que cuesta sostenerlo.', 'margen'),
  ]),
  recorrido('admin-seguimiento', 'Registra un seguimiento', 'Una llamada o reunión, con lo que sigue y para cuándo.', [
    SEGUIMIENTO('#btn-new', 'Algo pasó con un cliente', 'Toca «Nueva interacción».', 'tocar'),
    NOTA('#i-title', 'Qué fue', 'Una frase que reconozcas en un mes: con quién y de qué hablaron.', 'escribir', { ejemplo: 'Llamada de arranque', avanza: { tipo: 'lleno', selector: '#i-title' } }),
    NOTA('#i-next', 'Lo que sigue', 'La próxima acción, en infinitivo. Es lo que vas a leer en «Próximos».', 'escribir', { ejemplo: 'Enviar cotización' }),
    NOTA('#i-due', 'Para cuándo', 'Con fecha, el Resumen te lo recuerda. Sin fecha, queda solo como historia.', 'elegir'),
    NOTA('[data-ayuda="guardar"]', 'Guárdala', 'Toca «Guardar». Cuando la cumplas, márcala como hecha en esta misma página.', 'sellar', { avanza: { tipo: 'envio', selector: '#int-form', navega: true } }),
  ]),
  recorrido('admin-portal', 'Ábrele el portal a un cliente', 'Activar el acceso, invitar a la persona y pasarle el enlace.', [
    PORTAL('[data-ayuda="activar"]', 'Primero, activo', 'Si dice Inactivo, tócalo. Un cliente sin portal activo no puede entrar, aunque tenga usuario.', 'elegir', { siNoHay: 'Todavía no hay clientes. Crea uno y vuelve aquí para abrirle el portal.' }),
    INVITAR('#email', 'A quién invitas', 'El correo de la persona, no el de la empresa: cada quien entra con su cuenta.', 'escribir', { ejemplo: 'laura@empresa.com', avanza: { tipo: 'lleno', selector: '#email' } }),
    INVITAR('#role', 'Qué puede hacer', 'Administrador ve todo e invita. Miembro no paga. Facturación no ve mensajes ni documentos.', 'roles'),
    INVITAR('#send', 'Envíala', 'Toca «Enviar invitación». Le llega un correo con un enlace de un solo uso.', 'correo', { avanza: { tipo: 'aparece', selector: '#result' } }),
    INVITAR('#copy', 'Por si el correo no llega', 'Copia el enlace y mándaselo por WhatsApp. Vence en 72 horas.', 'copiar', { mientras: 'El enlace sale aquí cuando envíes la invitación.' }),
  ]),
  recorrido('admin-factura', 'Emite una factura del portal', 'El borrador, las líneas y el momento en que el cliente la ve.', [
    FACTURAS('#btn-new', 'Empieza un borrador', 'Toca «Nueva factura». Nadie la ve hasta que la emitas.', 'tocar'),
    FACTURA('#clientId', 'Para quién', 'Elige el cliente y, si aplica, el proyecto.', 'elegir', { avanza: { tipo: 'lleno', selector: '#clientId' } }),
    FACTURA('#items', 'Qué cobras', 'Una línea por concepto, con cantidad y valor. El total de abajo se suma solo.', 'sumar'),
    FACTURA('#taxRate', 'IVA', 'La tarifa que aplica a toda la factura. Si no cobras IVA, déjala en cero.', 'elegir'),
    FACTURA('#save', 'Guárdala', 'Toca «Crear borrador». Todavía la puedes corregir o borrar.', 'sellar', { avanza: { tipo: 'envio', selector: '#form' } }),
    FACTURAS('[data-ayuda="emitir"]', 'Emítela', 'Al tocar «Emitir» el navegador te pide confirmar: el cliente recibe un correo y ya no se edita.', 'correo', { siNoHay: 'No hay borradores por emitir. Cuando crees uno, su botón sale en la lista.' }),
  ]),
  recorrido('admin-hito', 'Publica un hito', 'Una etapa con fecha, que el cliente ve en su línea de tiempo.', [
    HITOS('#btn-new', 'Una etapa nueva', 'Arriba eliges el proyecto. Luego toca «Nuevo hito».', 'tocar', { siNoHay: 'Los hitos cuelgan de un proyecto con cliente. Todavía no hay ninguno.' }),
    HITO('#title', 'Cómo se llama', 'Con palabras del cliente: lo que va a tener, no la tarea técnica.', 'escribir', { ejemplo: 'Diseño aprobado', avanza: { tipo: 'lleno', selector: '#title' } }),
    HITO('#visibleToClient', 'Quién lo ve', 'Marcado, sale en el portal del cliente. Sin marcar, queda solo para ti.', 'elegir'),
    HITO('#save', 'Créalo', 'Toca «Crear». Cuando lo marques completado, al cliente le llega un correo.', 'avanzar', { avanza: { tipo: 'envio', selector: '#form', navega: true } }),
  ]),
  recorrido('admin-plano', 'Arma una propuesta a la medida', 'De la conversación de WhatsApp al precio, en una sola pantalla.', [
    PLANO('#nueva', 'Una propuesta nueva', 'Toca «Nueva propuesta». Se crea un borrador que solo ves tú.', 'tocar', { avanza: { tipo: 'clic', selector: '#nueva' } }),
    PROPUESTA('#p-conversacion', 'Pega la conversación', 'El chat de WhatsApp tal cual. También sirve la transcripción de una nota de voz.', 'escribir', { ejemplo: 'Quiero vender por internet' }),
    PROPUESTA('[data-accion="ia-chat"]', 'Que la IA la lea', 'Toca «Leer conversación». Elige partes de tu tabla y te dice qué preguntar. Nunca pone precios.', 'esperar'),
    PROPUESTA('#r-componentes', 'Responde las preguntas', 'Cada respuesta estrecha el rango de horas de esa parte. Así el precio deja de ser un cálculo al ojo.', 'cono'),
    PROPUESTA('[data-ayuda="pagos"]', 'Cómo se paga', 'Por entregas, en cuotas o de contado, con las fechas que salen de esas horas.', 'avanzar'),
    PROPUESTA('[data-ayuda="condiciones"]', 'Las condiciones', 'Salen de tu biblioteca según lo que lleva el proyecto. Prende o apaga las que apliquen.', 'elegir'),
    PROPUESTA('[data-accion="ia-revision"]', 'Búscale huecos', 'Toca «Revisar como cliente difícil». Te señala por dónde pedirían de más.', 'vigilar'),
    PROPUESTA('#r-medidor', 'El medidor', 'Precio, horas y colchón, siempre a la vista. Los avisos de abajo dicen qué falta para enviar.', 'sumar'),
  ]),
  recorrido('admin-plano-enviar', 'Envía la propuesta', 'Congelar la versión, mandar el enlace y ver lo que ve el cliente.', [
    ENVIAR('[data-accion="version"]', 'Congela una versión', 'Toca «Guardar versión». Queda fija, con su PDF y su huella. Los cambios siguientes van en otra.', 'versiones', { opcional: true }),
    ENVIAR('[data-ayuda="enviar"]', 'Envíala', 'Con este botón se congela lo último y el enlace empieza a responder. No sale ningún mensaje solo.', 'compartir', { opcional: true }),
    ENVIAR('[data-accion="copiar"]', 'Mándale el enlace', 'Toca «Copiar enlace» y pégalo en WhatsApp. Arriba verás cuántas veces lo abrió.', 'copiar', { mientras: 'El enlace sale aquí cuando la propuesta esté enviada.' }),
    ENVIAR('[data-ayuda="ver-cliente"]', 'Míralo como tu cliente', 'Toca «Ver como cliente». Él también tiene ayuda paso a paso en su página.', 'leer', { mientras: 'Sale cuando la propuesta esté enviada.' }),
  ]),
  recorrido('admin-campana', 'Envía una campaña', 'Escribir el correo, probarlo contigo y ponerlo en cola.', [
    CAMPANAS('[data-ayuda="nueva-campana"]', 'Empieza el correo', 'Toca «Nueva campaña», o abre un borrador que ya tengas.', 'tocar'),
    CAMPANA('[data-ayuda="contenido"]', 'Escríbelo', 'Asunto, título, texto y un botón si hace falta. Al lado se ve cómo va a llegar.', 'escribir', { ejemplo: 'Una mejora para tu sitio' }),
    CAMPANA('#ed-guardar', 'Guárdalo', 'Toca «Guardar borrador». Con eso se habilitan la prueba y el envío.', 'sellar', { opcional: true }),
    CAMPANA('#ed-prueba', 'Pruébalo contigo', 'Toca «Enviarme una prueba» y ábrelo en el celular: ahí lo va a leer casi todo el mundo.', 'correo', { mientras: 'Sale cuando guardes el borrador.' }),
    CAMPANA('#ed-disparar', 'Ponlo en cola', 'Toca «Disparar campaña». Solo va a quien dio su permiso, por lotes y en horario permitido.', 'compartir', { mientras: 'Sale cuando guardes el borrador.' }),
    CAMPANAS('#mk-procesar', 'Si no quieres esperar', 'La cola sale sola cada rato. «Enviar lo pendiente ahora» adelanta el siguiente lote.', 'esperar', { siNoHay: 'Cuando haya una campaña en cola, aquí la puedes adelantar.' }),
  ]),
  recorrido('admin-presentacion', 'Lanza una presentación', 'Proyectar en una pantalla y manejarla desde el celular.', [
    DECKS('[data-ayuda="subir-deck"]', 'Sube la carpeta', 'La que exporta tu herramienta de diseño, entera: el HTML con sus archivos.', 'subir'),
    DECKS('[data-ayuda="presentar"]', 'Elige cuál', 'Toca «Presentar» en la que vas a usar.', 'tocar', { siNoHay: 'Todavía no hay ninguna. Sube la primera arriba.' }),
    LANZAR('#start-session', 'Empieza la sesión', 'Toca «Iniciar». Se crea un PIN para el público, que dura 6 horas.', 'clave', { opcional: true }),
    LANZAR('[data-ayuda="pantalla"]', 'La pantalla', 'Ábrela en el equipo del proyector y ponla a pantalla completa.', 'proyectar', { mientras: EN_VIVO }),
    LANZAR('[data-ayuda="control"]', 'El control', 'Escanea el código con tu celular. Te pide tu sesión: nadie más puede mover las láminas.', 'escanear', { mientras: EN_VIVO }),
  ]),
  recorrido('admin-sustentacion', 'Abre la sustentación', 'Revisar que todo responda, abrir la sesión y conectar el celular.', [
    SUSTENTACION('#diagnostico', 'Primero, prueba', 'Toca «Probar Redis». Si algo falla, mejor saberlo antes de tener público.', 'vigilar'),
    SUSTENTACION('#abrir', 'Abre la sesión', 'Si ya hay una en curso, el mismo botón la recupera sin perder el avance.', 'tocar'),
    SUSTENTACION('#pin-presentador', 'Tu PIN', 'Es el que mueve la presentación. No lo muestres en pantalla: el del público es el otro.', 'clave', { mientras: 'Sale cuando abras la sesión.' }),
    SUSTENTACION('[data-ayuda="control"]', 'Conecta tu celular', 'Escanea el código y escribe el PIN una vez. Queda guardado en ese teléfono.', 'escanear'),
    SUSTENTACION('#rotar', 'Si el PIN se filtró', 'Toca «Emitir PINes nuevos». Saca a todos los que hayan entrado, así que úsalo solo por eso.', 'bloquear'),
  ]),
  recorrido('admin-capacitacion', 'Prepara un grupo de capacitación', 'El programa, sus materiales y el código para entrar.', [
    CAPACITACION('#btn-programa', 'El programa', 'Toca «Nuevo programa»: para quién es, cuánto dura y qué van a saber hacer al final.', 'tocar'),
    CAPACITACION('#btn-recurso', 'Los materiales', 'Toca «Nuevo recurso» para cada guía, ejercicio o presentación. Decides si es público o del grupo.', 'subir'),
    CAPACITACION('#btn-codigo', 'El código del grupo', 'Toca «Generar código». Con él entra al material marcado con código.', 'tocar'),
    CAPACITACION('[data-ayuda="generar"]', 'Para quién y hasta cuándo', 'Ponle el nombre del grupo, los días que dura y, si quieres, un tope de personas. Luego toca «Generar».', 'clave', { panel: 'dlg-codigo', abrir: '#btn-codigo', avanza: { tipo: 'envio', selector: '#form-codigo' } }),
    CAPACITACION('#codigo-valor', 'Díctalo al grupo', 'No se vuelve a mostrar, así que cópialo ya. Cada persona lo escribe una sola vez.', 'copiar', { panel: 'dlg-codigo', abrir: '#btn-codigo', mientras: 'El código sale aquí cuando lo generes.' }),
    CAPACITACION('[data-ayuda="codigos"]', 'Cuando termine', 'En esta lista se ve cuántos lo usaron. Desde aquí lo puedes cerrar.', 'bloquear'),
  ]),
]
