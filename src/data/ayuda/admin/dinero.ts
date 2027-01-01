// Recorridos del panel: cobrar, registrar lo que cuesta y dejar las tasas al día.
//
// Aquí se dice dónde está cada campo y qué hace, no qué dice la ley: la tarifa la
// valida un contador (ver docs/plan-ayuda-guiada.md §12).

import { enPagina, recorrido } from './comunes'

const CUENTAS = enPagina('/admin/cuentas-cobro')
const NUEVA = enPagina('/admin/cuentas-cobro', { panel: 'dlg', abrir: '#btn-new' })
const CUENTA = enPagina('/admin/cuentas-cobro/[id]', { desde: '/admin/cuentas-cobro', abrir: '[data-ayuda="cuenta"]', comoLlegar: 'Abre la cuenta en la lista. Si no hay ninguna, haz primero una.' })
const COBRAR = enPagina('/cobrar')
const COSTOS = enPagina('/admin/costs')
const COSTO = enPagina('/admin/costs', { panel: 'cost-overlay', abrir: '#btn-new' })
const AJUSTES = enPagina('/admin/settings')
const COMPUTO = enPagina('/admin/computo')
const VIDA = enPagina('/admin/vida')
const FIJO = enPagina('/admin/vida', { panel: 'fijo-overlay', abrir: '#btn-fijo' })
const GASTO = enPagina('/admin/vida', { panel: 'gasto-overlay', abrir: '#btn-gasto' })

export const RECORRIDOS_DINERO = [
  recorrido('admin-cobrar', 'Cobra por WhatsApp', 'Un enlace de pago hecho desde el celular, en menos de un minuto.', [
    COBRAR('#amount', 'Cuánto', 'El valor en pesos. Arriba hay tres montos listos para no escribir.', 'escribir', { ejemplo: '150.000', avanza: { tipo: 'lleno', selector: '#amount' } }),
    COBRAR('#phone', 'A quién', 'El celular del cliente. Si ya tiene ficha, el cobro se une solo a ella.', 'escribir', { ejemplo: '310 000 0000', avanza: { tipo: 'lleno', selector: '#phone' } }),
    COBRAR('[data-ayuda="vence"]', 'Hasta cuándo', 'Pasado ese tiempo el enlace deja de recibir pagos. Tres días alcanza casi siempre.', 'elegir'),
    COBRAR('#btn-confirm', 'Créalo', 'Toca «Confirmar». Se crea el enlace; todavía no se le ha escrito a nadie.', 'tocar', { avanza: { tipo: 'aparece', selector: '#step-preview' } }),
    COBRAR('#btn-wa', 'Envíalo', 'Abre WhatsApp con el mensaje escrito. Lo revisas y lo mandas tú.', 'compartir', { mientras: 'Sale cuando confirmes el cobro.' }),
    COBRAR('[data-ayuda="pendientes"]', 'Si no han pagado', 'Aquí quedan los abiertos. Puedes reenviar el mismo enlace o anularlo.', 'esperar', { siNoHay: 'Cuando haya cobros sin pagar, salen en el inicio de esta página.' }),
  ]),
  recorrido('admin-cuenta-cobro', 'Haz una cuenta de cobro', 'Para quién, qué cobras, qué te van a retener y cuánto llega.', [
    CUENTAS('#btn-new', 'Empieza el borrador', 'Toca «Nueva cuenta de cobro».', 'tocar'),
    NUEVA('#clientId', 'Quién te debe', 'Elige el deudor. Si le falta el NIT o la ciudad, aquí mismo te lo dice.', 'elegir', { avanza: { tipo: 'lleno', selector: '#clientId' } }),
    NUEVA('#periodStart', 'De qué periodo', 'El inicio y el fin del trabajo. Contabilidad lo pide para saber a qué mes va.', 'elegir'),
    NUEVA('#concept', 'Concepto', 'Qué hiciste, en una frase. Es lo que el pagador copia en su documento.', 'escribir', { ejemplo: 'Desarrollo de la tienda en línea', avanza: { tipo: 'lleno', selector: '#concept' } }),
    NUEVA('#items', 'El detalle', 'Una línea por cosa cobrada. El total de abajo se suma solo.', 'sumar'),
    NUEVA('[data-ayuda="retenciones"]', 'Lo que te van a descontar', 'Marca las que practica quien paga. La cuenta sale por el total; el neto es solo para ti.', 'retencion'),
    NUEVA('#ssPlanilla', 'La planilla', 'El número de tu planilla PILA, si te la piden. Es opcional.', 'escribir', { ejemplo: '1234567890' }),
    NUEVA('#save', 'Guárdala', 'Toca «Crear borrador». Se abre la cuenta para que la revises antes de emitir.', 'sellar', { avanza: { tipo: 'envio', selector: '#form', navega: true } }),
  ]),
  recorrido('admin-cuenta-emitir', 'Emítela y márcala pagada', 'Revisar el PDF, dejarla fija y cerrar el ciclo.', [
    CUENTA('[data-ayuda="pdf"]', 'Léela como tu cliente', 'Abre el PDF y revísalo completo. Mientras sea borrador todavía se corrige.', 'leer'),
    CUENTA('#btn-issue', 'Déjala fija', 'Toca «Emitir». El navegador pide confirmar: tus datos y los del deudor quedan congelados. Si está apagado, el recuadro rojo dice qué falta.', 'sellar', { opcional: true }),
    CUENTA('#btn-paid', 'Cuando te paguen', 'Toca «Marcar pagada». Deja de salir en «Por cobrar» y entra en tus ingresos.', 'avanzar', { mientras: 'Sale en una cuenta emitida y sin pagar.' }),
    CUENTA('#btn-void', 'Si salió mal', 'Una emitida no se edita: toca «Anular» y haz otra. La anulada queda en el archivo.', 'bloquear', { siNoHay: 'Este botón sale en una cuenta emitida y sin pagar.' }),
  ]),
  recorrido('admin-costo', 'Registra un costo', 'Un servicio, cuánto vale y cuándo se renueva.', [
    COSTOS('#btn-new', 'Un gasto del negocio', 'Toca «Nuevo costo».', 'tocar'),
    COSTO('#f-name', 'Qué es', 'El servicio con su plan, para distinguirlo en un año.', 'escribir', { ejemplo: 'Dominio .com', avanza: { tipo: 'lleno', selector: '#f-name' } }),
    COSTO('#f-cycle', 'Cada cuánto se paga', 'Con el costo y el ciclo se calcula cuánto pesa al mes, aunque se pague una vez al año.', 'sumar'),
    COSTO('#f-renewal', 'Cuándo se renueva', 'Con esta fecha te avisa a tiempo. Sin ella, no hay cómo recordártelo.', 'avisos'),
    COSTO('#cost-save', 'Guárdalo', 'Toca «Guardar». Si lo uniste a un proyecto, su margen se recalcula.', 'sellar', { avanza: { tipo: 'envio', selector: '#cost-form', navega: true } }),
  ]),
  recorrido('admin-secreto', 'Guarda y consulta un secreto', 'Dónde va una clave, cómo queda guardada y cómo verla.', [
    COSTOS('#btn-new', 'Van con su servicio', 'Toca «Nuevo costo», o edita uno que ya tengas.', 'tocar'),
    COSTO('#f-apikey', 'Pégala aquí', 'La llave, el token o la contraseña se cifran antes de guardarse. En las notas de abajo, no.', 'cifrar'),
    COSTO('#cost-save', 'Guárdalo', 'Toca «Guardar». Al editar, los campos vacíos conservan lo que ya había.', 'sellar', { avanza: { tipo: 'envio', selector: '#cost-form' } }),
    COSTOS('[data-reveal]', 'Verla después', 'Toca «revelar» en su fila. Cada vez que se abre queda en el registro.', 'clave', { siNoHay: 'Ningún servicio tiene secretos todavía. Cuando guardes uno, su botón sale en la fila.' }),
  ]),
  recorrido('admin-tasas', 'Pon al día las tasas y valores del año', 'El dólar, la UVT y el salario mínimo, que cambian todo lo demás.', [
    AJUSTES('[data-ayuda="tasas"]', 'Cuánto vale cada moneda', 'Con esto se pasan a dólares tus costos e ingresos. Una tasa vieja daña todos los totales.', 'escribir', { ejemplo: '4.000' }),
    AJUSTES('#save-rates', 'Guárdalas', 'Toca «Guardar tasas».', 'sellar', { avanza: { tipo: 'clic', selector: '#save-rates' } }),
    AJUSTES('#uvt_pesos', 'UVT', 'La publica la DIAN cada año. De ella salen los topes desde los que te retienen.', 'retencion'),
    AJUSTES('#save-cc', 'Guarda el resto', 'Toca «Guardar emisor y retenciones». Valida las tarifas con tu contador antes de usarlas.', 'sellar'),
  ]),
  recorrido('admin-computo', 'Mide y cotiza el cómputo', 'Cuánto de la cuota gratis usa cada cliente y qué cobrarle.', [
    COMPUTO('[data-ayuda="cuota"]', 'La cuota es una sola', 'Todos tus proyectos comparten el plan gratis. Si uno la agota, se detienen todos.', 'sumar'),
    COMPUTO('#nuevo-medido', 'Mide otro proyecto', 'Elige cuál. En su sitio se instala un medidor pequeño que reporta aquí.', 'elegir', { opcional: true }),
    COMPUTO('[data-secreto="nuevo"]', 'Su clave', 'Toca «Generar secreto» y cópiala de una vez: no se vuelve a mostrar.', 'clave', { opcional: true }),
    COMPUTO('#cotizador', 'Qué cobrar', 'Con las visitas que espera el cliente, calcula cuánto ocuparía y un valor fijo al mes.', 'sumar'),
  ]),
  recorrido('admin-gastos', 'Lleva tus gastos personales', 'Lo que se repite cada mes y lo que sale de vez en cuando.', [
    VIDA('#btn-fijo', 'Lo que se repite', 'Toca «Nuevo fijo»: arriendo, internet, suscripciones.', 'tocar'),
    FIJO('#fx-amount', 'Cuánto y qué día', 'Escribe lo esperado y el día de pago. Cada mes sale como pendiente hasta que lo marques.', 'escribir', { ejemplo: '95.000' }),
    VIDA('#btn-gasto', 'Lo de una vez', 'Toca «Registrar gasto» para lo que no se repite.', 'tocar'),
    GASTO('#gx-amount', 'Anótalo en el momento', 'De aquí sale tu gasto mensual, y con él se mide si una propuesta te alcanza.', 'sumar'),
  ]),
]
