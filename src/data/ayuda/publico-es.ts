// Textos en español de la ayuda de las páginas públicas. Los lee cualquiera, y casi
// nadie viene de sistemas: primero para qué sirve, después cómo funciona.
//
// Nada de lo que se diga de seguridad puede servir para esquivarla: qué se vigila
// se cuenta en general, como en el resto de esas páginas.

type Texto = { titulo: string; que: string }
type Zona = { titulo: string; texto: string }

export type ClaveZonaPublica =
  | 'instrumento' | 'medidores' | 'pipeline' | 'disponibilidad'
  | 'general' | 'servicio' | 'incidentes' | 'metodo'
  | 'filtro' | 'cifras' | 'capas' | 'hallazgos' | 'controles'
  | 'trazador' | 'piezas' | 'decisiones' | 'limites'
  | 'partitura' | 'disparadores' | 'tareas' | 'automatismos'
  | 'reloj' | 'bitacora'

export type ClavePistaPublica =
  | 'vitals' | 'p75' | 'pipeline' | 'disponibilidad'
  | 'uptime' | 'presupuesto' | 'p95' | 'certificado' | 'latencia' | 'incidente'
  | 'intento' | 'bloqueo' | 'promesa' | 'hallazgo' | 'control'
  | 'capa-cliente' | 'capa-borde' | 'capa-puerta' | 'capa-aplicacion' | 'capa-datos' | 'capa-segundo-plano'
  | 'ci' | 'cron' | 'origen' | 'silencio'
  | 'cuenta' | 'passkey' | 'demo' | 'pase' | 'commit' | 'racha' | 'temario' | 'codigo'

export type TextosPublico = {
  resto: string
  contacto: string
  pistas: Record<ClavePistaPublica, Texto>
  /** `t` ya viene escrito: «3 h 36 min». */
  uptimeAqui: (t: string) => string
  presupuestoAqui: (t: string) => string
  presupuestoAgotado: string
  zonas: Record<ClaveZonaPublica, Zona>
}

export const PUBLICO_ES: TextosPublico = {
  resto: 'En otras páginas',
  contacto: 'Escríbeme',
  pistas: {
    vitals: { titulo: 'Web Vitals', que: 'Cuánto tarda la página en mostrar lo importante, en responder cuando tocas algo, y cuánto se mueve sola mientras carga.' },
    p75: { titulo: 'p75', que: 'De cada 100 visitas, 75 fueron así de rápidas o más. Se usa en vez del promedio porque una sola visita muy lenta no lo tuerce.' },
    pipeline: { titulo: 'Pipeline', que: 'El camino de cada cambio: se prueba, se publica y se revisa ya publicado. Si algo sale mal, vuelve sola la versión anterior.' },
    disponibilidad: { titulo: 'Disponibilidad', que: 'Cada pocos minutos un programa visita el sitio y anota si respondió. El porcentaje dice cuántas de esas visitas salieron bien.' },
    uptime: { titulo: 'Uptime', que: 'Cuántas de las revisiones encontraron el servicio funcionando. Cada décima cuenta: en un mes, un 0,1 % son 43 minutos.' },
    presupuesto: { titulo: 'Error budget', que: 'El tiempo que el servicio puede estar caído sin romper lo prometido. Cada caída gasta un poco.' },
    p95: { titulo: 'p95', que: '95 de cada 100 respuestas fueron más rápidas que esto. Muestra cómo le va a quien le toca lento, que el promedio esconde.' },
    certificado: { titulo: 'Certificado', que: 'Lo que pone el candado en el navegador. Vence cada tanto y se renueva; aquí se ve cuántos días le quedan.' },
    latencia: { titulo: 'Latencia', que: 'Cuánto tardó el servicio en contestar. Va en milésimas: 1.000 son un segundo.' },
    incidente: { titulo: 'Incidente', que: 'Una caída, desde la primera revisión que falla hasta que el servicio vuelve. Se abre y se cierra solo, y queda escrito cuánto duró.' },
    intento: { titulo: 'Detectado', que: 'Una visita que buscaba una falla. Casi todas son robots que prueban las mismas puertas en miles de sitios.' },
    bloqueo: { titulo: 'Bloqueo automático', que: 'Cuando alguien insiste, el sistema le cierra la entrada por un tiempo sin esperar a que una persona lo vea.' },
    promesa: { titulo: 'Objetivos', que: 'Lo que la vigilancia tiene que cumplir para no estorbar: cuánto puede demorar una visita y qué tan rápido reacciona.' },
    hallazgo: { titulo: 'Hallazgo', que: 'Una debilidad que salió al revisar el código. Cada uno enlaza el cambio que lo corrigió, para que lo compruebes.' },
    control: { titulo: 'Control', que: 'Una protección que ya estaba puesta cuando se hizo la revisión. Los dibujos muestran qué pasa si alguien la prueba.' },
    'capa-cliente': { titulo: 'Cliente', que: 'Tu navegador. Las páginas le llegan listas para leer; solo traen programa las partes que se mueven o responden.' },
    'capa-borde': { titulo: 'Borde', que: 'Servidores repartidos por el mundo. Contesta el más cercano, y si ya tiene la página guardada no molesta a los demás.' },
    'capa-puerta': { titulo: 'Puerta', que: 'Lo primero que corre en cada visita: mira quién entra y con qué permiso antes de armar la página.' },
    'capa-aplicacion': { titulo: 'Aplicación', que: 'Donde se arma cada página, con los datos de ese momento. También responde lo que piden los formularios.' },
    'capa-datos': { titulo: 'Datos', que: 'Lo que hay que recordar. La demo tiene su propia base, con datos inventados: desde ella no se llega a la real.' },
    'capa-segundo-plano': { titulo: 'En segundo plano', que: 'Lo que pasa aunque nadie esté mirando: revisar sitios, sacar respaldos y avisar cuando algo falla.' },
    ci: { titulo: 'Integración continua', que: 'Cada cambio pasa por las mismas pruebas antes de publicarse, sin que nadie tenga que acordarse de correrlas.' },
    cron: { titulo: 'Tarea programada', que: 'Un trabajo que arranca solo a su hora, como una alarma. En sistemas le dicen «cron».' },
    origen: { titulo: 'Origen', que: 'Quién la despierta. Vercel lo hace una vez al día; lo que va más seguido lo llama un programador externo.' },
    silencio: { titulo: 'Silencio', que: 'Cuánto lleva la tarea sin dar señales. Si la barra se llena, ya se demoró más de lo normal y sale un aviso.' },
    cuenta: { titulo: 'Cliente o Admin', que: '«Cliente» es para quien tiene un proyecto conmigo. «Admin» es mi propio panel: ahí no entra nadie más.' },
    passkey: { titulo: 'Llave de seguridad', que: 'Entrar con la huella, el rostro o una llave física. No hay contraseña que robar ni que olvidar.' },
    demo: { titulo: 'La demo', que: 'Es el panel de verdad con clientes, cobros y visitas inventados. Abre y toca lo que quieras: nada se guarda.' },
    pase: { titulo: 'Pase', que: 'Un permiso que vive en tu navegador, dura dos horas y solo abre la demo. No dice quién eres.' },
    commit: { titulo: 'Commit', que: 'Un cambio guardado en el código, con su hora y una frase que dice qué se hizo.' },
    racha: { titulo: 'Racha', que: 'Días seguidos con práctica registrada, sin saltarse ninguno. Aquí sale la más larga, no la de hoy.' },
    temario: { titulo: 'Temario', que: 'Qué parte del plan de estudio ya está vista, tema por tema.' },
    codigo: { titulo: 'Código del grupo', que: 'Lo dicta quien dio la capacitación, al cerrarla. Es el mismo para todo el grupo. Si no lo tienes, pídeselo.' },
  },
  uptimeAqui: (t) => `Esto equivale a ${t} sin responder en esos 30 días.`,
  presupuestoAqui: (t) => `Aquí todavía quedan ${t}.`,
  presupuestoAgotado: 'Aquí ya se gastó completo.',
  zonas: {
    instrumento: { titulo: 'Tu visita, medida', texto: 'Lo que tardó esta página en tu aparato, ahora. Aparece a medida que ocurre.' },
    medidores: { titulo: 'Cinco medidas de rapidez', texto: 'Salen de visitas reales. Verde es bueno, y el punto marcado es tu visita.' },
    pipeline: { titulo: 'El último cambio', texto: 'Las etapas por las que pasó antes de quedar publicado, y cuánto tardó.' },
    disponibilidad: { titulo: 'Noventa días', texto: 'Una barra por día. Las cortas son días con fallas, y los huecos, días sin datos.' },
    general: { titulo: 'Cómo está todo', texto: 'El resumen de todos los servicios, ahora y en los últimos 30 días.' },
    servicio: { titulo: 'Un servicio', texto: 'Su estado, cuánto tarda y sus últimos 90 días. Pasa por las barras para leer cada día.' },
    incidentes: { titulo: 'Las caídas', texto: 'Cuándo fue cada una y cuánto duró. Se publican todas.' },
    metodo: { titulo: 'De dónde sale', texto: 'Quién revisa, cada cuánto y qué cuenta como «funcionando».' },
    filtro: { titulo: 'El filtro', texto: 'Cada punto es una visita cruzando las capas. Toca para lanzar un intento de mentira.' },
    cifras: { titulo: 'El mes en números', texto: 'Cuántos intentos llegaron y cuántas entradas se cerraron solas.' },
    capas: { titulo: 'Cómo se defiende', texto: 'Las cuatro capas, de afuera hacia adentro, contadas en general.' },
    hallazgos: { titulo: 'Lo que se corrigió', texto: 'Cada debilidad encontrada con el cambio que la cerró. Lo pendiente no se publica.' },
    controles: { titulo: 'Lo que ya estaba bien', texto: 'Protecciones que la revisión encontró puestas, cada una con su demostración.' },
    trazador: { titulo: 'El camino de una visita', texto: 'Elige un caso y míralo pasar. También puedes dañar una pieza y ver qué aguanta.' },
    piezas: { titulo: 'Pieza por pieza', texto: 'Qué hace cada parte. Varias enlazan a su versión funcionando.' },
    decisiones: { titulo: 'Por qué así', texto: 'Las preguntas que se resolvieron al diseñarlo, con su respuesta.' },
    limites: { titulo: 'Lo que falta', texto: 'Lo que este diseño todavía no resuelve, dicho de frente.' },
    partitura: { titulo: 'Las últimas 24 horas', texto: 'Un renglón por tarea y una marca por cada vez que corrió. El simulacro calla unas cuantas.' },
    disparadores: { titulo: 'Qué pasa con cada cambio', texto: 'Elige qué ocurrió y mira qué pruebas arrancan solas.' },
    tareas: { titulo: 'Las tareas con horario', texto: 'Qué hace cada una, qué pasa si falla y cuándo corrió por última vez.' },
    automatismos: { titulo: 'Lo que se resuelve solo', texto: 'Bloquear, avisar, pasar a un respaldo o volver atrás, y cuándo ocurre cada cosa.' },
    reloj: { titulo: 'El mes, hora por hora', texto: 'Una columna por hora y una fila por día. Cada punto es un cambio; las barras, ratos de trabajo.' },
    bitacora: { titulo: 'Cambio por cambio', texto: 'Los mismos cambios en lista. Filtra por proyecto o por tipo.' },
  },
}
