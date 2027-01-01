// El mapa «¿Qué es cada cosa?» del panel: las partes de cada pantalla. Una frase
// por parte; lo que necesita pasos va en un recorrido.

import { zona } from './comunes'
import { ZONAS_COTIZA } from './cotiza'

const PLANO = '/admin/plano/[id]'
const PROYECTO = '/admin/projects/[id]'

export const ZONAS_PANEL = [
  ...ZONAS_COTIZA,
  zona('/admin', '[data-ayuda="asistente"]', 'Pregunta o busca', 'Encuentra pantallas y datos. Si propone un cambio, tú lo apruebas.'),
  zona('/admin', '[data-ayuda="ingresos"]', 'Ingresos', 'Lo cobrado, y aparte lo pendiente y lo proyectado.'),
  zona('/admin', '[data-ayuda="margen"]', 'Margen', 'Lo cobrado menos un año de servicios.'),
  zona('/admin', '[data-ayuda="margen-proyectos"]', 'Por proyecto', 'Cuáles dejan plata y cuáles solo cuestan.'),
  zona('/admin', '[data-ayuda="mensajes"]', 'Mensajes', 'Los últimos que llegaron por el formulario.'),

  zona('/admin/clients', '#btn-new', 'Cliente nuevo', 'Abre la ficha vacía.'),
  zona('/admin/clients', '[data-ayuda="clientes"]', 'La lista', 'Cada cliente con sus proyectos y el último contacto.'),
  zona('/admin/projects', '#btn-new', 'Proyecto nuevo', 'Abre el formulario en esta misma página.'),
  zona(PROYECTO, '#tab-nav', 'Pestañas', 'Todo lo del proyecto, por tema.'),
  zona(PROYECTO, '#btn-edit-project', 'Editar', 'Datos, cliente y si sale en la vitrina.'),
  zona('/admin/seguimiento', '[data-ayuda="pendientes"]', 'Qué sigue', 'Lo vencido y lo próximo, con quién y para cuándo.'),
  zona('/admin/seguimiento', '#filter-form', 'Filtros', 'Por tipo, proyecto o cliente.'),

  zona('/admin/portal', '[data-ayuda="clientes"]', 'Accesos', 'Quién tiene portal, quién entró y qué tiene abierto.'),
  zona('/admin/portal/facturas', '#btn-new', 'Factura nueva', 'Nace como borrador: el cliente no la ve.'),
  zona('/admin/portal/facturas', '[data-ayuda="facturas"]', 'Las emitidas', 'Cada una con su estado y lo que falta por cobrar.'),
  zona('/admin/portal/hitos', '[data-ayuda="proyectos"]', 'De qué proyecto', 'Cambia de proyecto para ver sus etapas.'),
  zona('/admin/portal/hitos', '#btn-new', 'Hito nuevo', 'Una etapa con su fecha.'),

  zona(PLANO, '#p-conversacion', 'La conversación', 'Lo que hablaste con el cliente, para que la IA arme el borrador.'),
  zona(PLANO, '#r-componentes', 'Componentes', 'Las partes del proyecto. Sus respuestas cierran el precio.'),
  zona(PLANO, '[data-ayuda="pagos"]', 'Pagos y fechas', 'Cómo se reparte el valor y cuándo toca cada parte.'),
  zona(PLANO, '[data-ayuda="condiciones"]', 'Condiciones', 'Las cláusulas que lleva esta propuesta.'),
  zona(PLANO, '#r-medidor', 'Medidor', 'Precio y horas, siempre al día.'),
  zona(PLANO, '#r-encaje', 'Encaje', 'Si te alcanza el tiempo y cuánto te aporta.'),

  zona('/admin/marketing', '[data-ayuda="campanas"]', 'Campañas', 'Cada correo con su estado y a cuántos llegó.'),
  zona('/admin/marketing', '[data-ayuda="suscriptores"]', 'Suscriptores', 'Quién dio permiso para recibir correos.'),
  zona('/admin/presentaciones', '[data-ayuda="subir-deck"]', 'Subir', 'Agrega una presentación desde tu computador.'),
  zona('/admin/presentaciones', '[data-ayuda="biblioteca"]', 'Biblioteca', 'Todas las que tienes, listas para proyectar.'),
  zona('/admin/capacitacion', '[data-ayuda="recursos"]', 'Recursos', 'Los materiales y quién los puede ver.'),
  zona('/admin/capacitacion', '[data-ayuda="programas"]', 'Programas', 'Lo que ofreces, con su temario.'),
  zona('/admin/capacitacion', '[data-ayuda="codigos"]', 'Códigos', 'Quién entra al material de cada grupo.'),

  zona('/admin/cuentas-cobro', '#btn-new', 'Cuenta nueva', 'Nace como borrador hasta que la emitas.'),
  zona('/admin/cuentas-cobro/[id]', '[data-ayuda="pdf"]', 'El PDF', 'El documento tal como lo recibe quien paga.'),
  zona('/admin/costs', '[data-ayuda="costos"]', 'Totales', 'Cuánto cuesta al mes y al año, todo en dólares.'),
  zona('/admin/costs', '[data-ayuda="desgloses"]', 'Desgloses', 'En qué se va, quién lo paga y qué se renueva pronto.'),
  zona('/admin/settings', '[data-ayuda="tasas"]', 'Tasas de cambio', 'Cuánto vale cada moneda frente al dólar.'),
  zona('/admin/settings', '#acceso-cotiza', 'PIN de Cotiza', 'Para cotizar sin abrir el panel completo.'),
  zona('/admin/settings', '[data-ayuda="emisor"]', 'Emisor', 'Tus datos en las cuentas de cobro.'),
  zona('/admin/settings', '[data-ayuda="retenciones"]', 'Retenciones y UVT', 'Los valores del año para calcular el neto.'),
  zona('/admin/computo', '[data-ayuda="cuota"]', 'Cuota', 'Cuánto del plan gratis va usado este mes.'),
  zona('/admin/computo', '[data-ayuda="medidos"]', 'Medidos', 'Lo que consume cada sitio.'),
  zona('/admin/computo', '#cotizador', 'Cotizador', 'Cuánto cobrarle a un cliente nuevo por alojarlo.'),
  zona('/admin/vida', '[data-ayuda="fijos-mes"]', 'Fijos del mes', 'Lo que se repite, y si ya lo pagaste.'),
  zona('/admin/vida', '[data-ayuda="gastos-mes"]', 'Gastos', 'Lo que salió este mes, uno por uno.'),

  zona('/admin/monitors', '[data-ayuda="cifras"]', 'Estado general', 'Cuántos están caídos, lentos o bien.'),
  zona('/admin/monitors', '#form-diag', 'Pruebas en vivo', 'Revisa cualquier dirección en el momento.'),
  zona('/admin/monitors', '[data-ayuda="monitores"]', 'Los sitios', 'Cada uno con su historia de un mes.'),
  zona('/admin/lab/slo', '#cards', 'Presupuesto por sitio', 'Cuánta caída le queda a cada uno este mes.'),
  zona('/admin/security', '[data-ayuda="cifras"]', 'Cifras', 'Los eventos de hoy y de la semana.'),
  zona('/admin/security', '[data-ayuda="anomalias"]', 'Anomalías', 'Lo que no se parece a los días anteriores.'),
  zona('/admin/security', '[data-ayuda="categorias"]', 'Categorías', 'Qué tipo de intentos fueron.'),
  zona('/admin/security', '[data-ayuda="bloqueadas"]', 'Bloqueos', 'A quién se le cerró la puerta, y hasta cuándo.'),
  zona('/admin/security', '[data-ayuda="auditoria"]', 'Auditoría', 'Lo que hiciste tú en el panel.'),
  zona('/admin/analista', '[data-ayuda="bitacora"]', 'Lo que revisa', 'Cada consulta que hace antes de responder.'),
  zona('/admin/analista', '[data-ayuda="respuesta"]', 'Su análisis', 'Qué encontró y qué propone.'),
  zona('/admin/lab/chaos', '#flag-form', 'Dañar algo', 'Qué falla, dónde y por cuánto tiempo.'),
  zona('/admin/lab/chaos', '#panic', 'Apagar todo', 'Quita todos los fallos activos de una vez.'),
  zona('/admin/lab/pipeline', '#runs', 'Publicaciones', 'Cada cambio, si pasó las pruebas y cómo quedó.'),
  zona('/admin/lab/payments-lab', '#attacks', 'Ataques de prueba', 'Lo que podría salir mal en un pago, a propósito.'),
  zona('/admin/lab/payments-lab', '#experiments', 'Historial', 'Qué pasó en cada intento.'),
  zona('/admin/backup', '#backup-list', 'Copias', 'Las de los últimos 30 días.'),
]
