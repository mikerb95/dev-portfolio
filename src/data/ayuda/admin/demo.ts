// Los dos recorridos de la demo pública. Quien los hace no conoce el panel ni
// tiene por qué entenderlo entero: seis pasos y ya vio para qué sirve.
//
// Ninguno pisa una ruta vetada en la demo (`isDemoBlockedPath`): lo comprueba
// tests/ayuda-admin.test.ts.

import { enPagina, recorrido } from './comunes'

const DEMO = { roles: ['demo'] as const }

const RESUMEN = enPagina('/admin')
const PROYECTO = enPagina('/admin/projects/[id]', { desde: '/admin', abrir: '[data-ayuda="ir-proyecto"]', comoLlegar: 'Toca uno de los proyectos de la lista.' })
const COSTOS = enPagina('/admin/costs')
const SEGUIMIENTO = enPagina('/admin/seguimiento')
const MONITORES = enPagina('/admin/monitors')
const SLO = enPagina('/admin/lab/slo')
const SEGURIDAD = enPagina('/admin/security')
const PIPELINE = enPagina('/admin/lab/pipeline')

export const RECORRIDOS_DEMO = [
  recorrido(
    'demo-negocio',
    'El negocio en una pantalla',
    'Qué entra, qué cuesta y qué sigue, con datos de mentira.',
    [
      RESUMEN('[data-ayuda="ingresos"]', 'Lo que entró', 'Lo cobrado, lo pendiente y lo proyectado, aparte. Sumarlos sería contar plata que no ha llegado.', 'panorama'),
      RESUMEN('[data-ayuda="margen"]', 'Lo que queda', 'A lo cobrado se le restan los servicios que sostienen los sitios. Quita uno y mira cómo cambia.', 'margen'),
      RESUMEN('[data-ayuda="margen-proyectos"]', 'Quién deja y quién no', 'La misma cuenta, proyecto por proyecto. Toca uno para entrar.', 'sumar'),
      PROYECTO('#tab-nav', 'Todo de un proyecto junto', 'Sus servicios, sus contactos, su plata y cómo está respondiendo el sitio, en pestañas.', 'elegir'),
      COSTOS('[data-ayuda="costos"]', 'Lo que cuesta existir', 'Pagos mensuales, anuales y en otra moneda, llevados todos a dólares al mes para compararlos.', 'sumar'),
      SEGUIMIENTO('[data-ayuda="pendientes"]', 'Lo que se prometió', 'Cada llamada deja una próxima acción con fecha. Aquí se ve qué está vencido y con quién.', 'avanzar', { opcional: true }),
    ],
    DEMO
  ),
  recorrido(
    'demo-sistema',
    'El sitio se cuida solo',
    'Cómo se vigilan los sitios y qué pasa cuando algo falla.',
    [
      MONITORES('[data-ayuda="cifras"]', 'Cómo están todos', 'Cada sitio se revisa cada pocos minutos. Si uno se cae, llega un aviso al celular.', 'latido'),
      MONITORES('[data-ayuda="monitores"]', 'Uno por uno', 'El punto dice cómo está cada sitio: verde responde, amarillo va lento y rojo está caído.', 'vigilar'),
      SLO('#cards', 'Cuánto puede fallar', 'Nada responde siempre. Aquí se decide cuánta caída se tolera al mes y cuánta se ha gastado.', 'presupuesto'),
      SEGURIDAD('[data-ayuda="cifras"]', 'Quién toca la puerta', 'Todo sitio recibe robots buscando fallas. Se cuentan, se clasifican y los insistentes se bloquean.', 'bloquear'),
      SEGURIDAD('[data-ayuda="categorias"]', 'Qué buscaban', 'Los intentos, agrupados por tipo. Aquí son inventados; en el sitio real llegan todos los días.', 'leer'),
      PIPELINE('#runs', 'Nada sale sin pasar por aquí', 'Cada cambio corre las pruebas antes de publicarse. Si queda mal, el sitio vuelve solo a la versión anterior.', 'avanzar'),
    ],
    DEMO
  ),
]
