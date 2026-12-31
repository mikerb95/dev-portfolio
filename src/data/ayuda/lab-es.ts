// Textos en español de la ayuda del laboratorio. Los lee cualquiera, sepa o no de
// sistemas: primero para qué sirve, después cómo funciona.
//
// Dos cosas que no se pueden suavizar: la rareza es una estimación, no un censo, y
// ninguna defensa es infalible.

type Paso = { titulo: string; texto: string; ejemplo?: string; mientras?: string }
type Pista = { titulo: string; que: string; hacer?: string }
type Zona = { titulo: string; texto: string }
type Recorrido<N extends number> = { titulo: string; resumen: string; pasos: readonly Paso[] & { length: N } }

export type ClaveSenalLab =
  | 'canvas' | 'webgl' | 'audio' | 'fonts' | 'screen' | 'timezone' | 'hwConcurrency' | 'deviceMemory' | 'platform' | 'languages' | 'touch' | 'ua'

/** Los ids de `diagnosticSuite` (src/lib/diagnostics.ts), en su orden. */
export type IdPrueba =
  | 'reachability' | 'tls' | 'https-redirect' | 'security-headers' | 'dns' | 'domain-expiry'
  | 'robots' | 'sitemap' | 'seo-meta' | 'performance' | 'lighthouse' | 'accessibility'

export type TextosLab = {
  resto: string
  contacto: string
  recorridos: {
    comunes: { creaSala: string; abreEnCelular: string; vencida: string; otraSala: string }
    medir: Recorrido<4>
    comparar: Recorrido<5>
    celular: Recorrido<4>
    sitio: Recorrido<3>
  }
  pistas: {
    senales: Record<ClaveSenalLab, Pista>
    tuSenal: (unoEn: number) => string
    sinSenal: string
    contexto: Pista
    gestos: Pista
    bits: Pista
    bitsAqui: (unoEn: string) => string
    rareza: Pista
    sinCookies: Pista
    defensas: Pista
    /** Por el nombre de la pestaña elegida en el tablero. */
    defensasAqui: Record<string, string>
    pruebas: Record<IdPrueba, Pista>
    pruebaAqui: Record<'pass' | 'warn' | 'fail' | 'info', string>
    pasivo: Pista
    efimero: Pista
    redes: Pista
    pipelines: Pista
    cobertura: Pista
    experimentos: Pista
    absorbidos: Pista
    repetidos: Pista
    mutacion: Pista
    mutacionAqui: (pct: number) => string
    aceptado: Pista
    quiebre: Pista
    recuperacion: Pista
    p95: Pista
    p95Aqui: (s: number) => string
    desorden: Pista
    montos: Pista
  }
  zonas: Record<
    | 'banco' | 'cifras' | 'pipeline' | 'hallazgos' | 'carga' | 'pasarela' | 'analizador'
    | 'visor' | 'senales' | 'medidor' | 'acepto' | 'crear'
    | 'aceptar' | 'etiqueta' | 'tusSenales' | 'rareza'
    | 'qr' | 'contador' | 'tarjetas' | 'defensas'
    | 'dominio' | 'analizar' | 'pruebas' | 'resultados',
    Zona
  >
}

export const LAB_ES: TextosLab = {
  resto: 'En el resto del laboratorio',
  contacto: 'Escríbeme',
  recorridos: {
    comunes: {
      creaSala: 'Primero hay que crear una sala: marca la casilla de aceptar y toca «Crear sala y generar QR». Yo te espero ahí.',
      abreEnCelular: 'Este recorrido es en el celular. Crea una sala aquí, escanea el código y ábrelo allá, en «Ayuda».',
      vencida: 'Esta sala ya venció: duran dos horas y se borran solas. Crea otra y seguimos.',
      otraSala: 'Crear otra sala',
    },
    medir: {
      titulo: 'Mide tu huella',
      resumen: 'Qué cuenta tu navegador de ti y cómo abrir una sala para verlo.',
      pasos: [
        { titulo: 'Esto es lo que se mide', texto: 'Cada línea es algo que cualquier página puede preguntarle a tu navegador. El (?) del final te muestra cómo.' },
        { titulo: 'Nada empieza sin tu permiso', texto: 'Marca la casilla si quieres participar. Lo medido solo vive en la sala, que se borra a las dos horas.' },
        { titulo: 'Abre tu sala', texto: 'Toca «Crear sala y generar QR». Si está apagado, falta marcar la casilla.' },
        { titulo: 'Ahora, tu celular', texto: 'Apunta la cámara a este código y abre el enlace. Allá también hay un botón de ayuda que te acompaña.' },
      ],
    },
    comparar: {
      titulo: 'Compara dispositivos',
      resumen: 'Entra con el celular, vuelve de incógnito y mira si te reconoce.',
      pasos: [
        { titulo: 'Entra con tu celular', texto: 'Apunta la cámara al código, abre el enlace y acepta. En cuanto llegue, sigo solo.' },
        { titulo: 'Esperando al primero', texto: 'Este número sube cuando un aparato entra y acepta. No tienes que tocar nada aquí.' },
        { titulo: 'Ya llegó', texto: 'Cada tarjeta es un aparato. El dibujo sale de sus señales: si entra otro distinto, sale otro dibujo.' },
        { titulo: 'Intenta que no te reconozca', texto: 'En el mismo celular, abre una ventana de incógnito, escanea otra vez y acepta.' },
        {
          titulo: 'Te reconoció',
          texto: 'La tarjeta es la misma y ahora cuenta una revisita. No hizo falta ninguna cookie: el navegador se delató igual.',
          mientras: 'Si salió una tarjeta nueva, tu navegador alteró sus señales. Safari en privado y Brave lo hacen a propósito.',
        },
      ],
    },
    celular: {
      titulo: 'Lee tu resultado',
      resumen: 'Qué contó este aparato y qué tan fácil es distinguirte.',
      pasos: [
        { titulo: 'Tú decides si entras', texto: 'Toca «Entiendo, continuar». La medición toma un par de segundos.' },
        { titulo: 'Este es tu número', texto: 'Es el turno en que entraste a la sala. No es tu nombre ni tu cuenta: nada de eso se pidió.' },
        { titulo: 'Tus señales', texto: 'Cada una muestra lo que respondió tu navegador y cuánto pesa. Toca el nombre y te explico qué es.' },
        { titulo: 'Qué tan fácil es distinguirte', texto: 'Juntas te separan de los demás. Es una estimación con pesos de estudios publicados, no un conteo real.' },
      ],
    },
    sitio: {
      titulo: 'Revisa tu sitio',
      resumen: 'Doce pruebas a cualquier página y cómo arreglar lo que falle.',
      pasos: [
        { titulo: 'Escribe tu dominio', texto: 'Sin https ni barras, solo el nombre. Usa uno tuyo o uno que tengas permiso de revisar.', ejemplo: 'ejemplo.com' },
        { titulo: 'Pon a correr las pruebas', texto: 'Toca «Analizar». Las doce salen al tiempo y cada resultado aparece apenas termina.' },
        {
          titulo: 'Lee lo que salió',
          texto: 'Verde: bien. Amarillo: se puede mejorar. Naranja: hay que arreglarlo. Toca el nombre de una prueba y te digo cómo.',
          mientras: 'Los resultados salen aquí en cuanto toques «Analizar».',
        },
      ],
    },
  },
  pistas: {
    tuSenal: (n) => `En tu caso responde esto, y lo comparte más o menos 1 de cada ${n}.`,
    sinSenal: 'Tu navegador no la contó. Eso te protege: esta señal no suma.',
    senales: {
      canvas: { titulo: 'El dibujo invisible', que: 'La página dibuja un texto que no ves y mira los píxeles. Cada equipo suaviza los bordes a su manera.' },
      webgl: { titulo: 'Tarjeta gráfica', que: 'El nombre del chip que dibuja la pantalla. Lo da el navegador para los juegos y los mapas en 3D.' },
      audio: { titulo: 'El sonido que no suena', que: 'Se genera un tono sin reproducirlo y se suman sus valores. Cada equipo redondea los decimales distinto.' },
      fonts: { titulo: 'Fuentes instaladas', que: 'Nadie te pide la lista: se mide el ancho de un texto con cada fuente y se deduce cuáles tienes.' },
      screen: { titulo: 'Pantalla', que: 'El tamaño y la densidad de tu pantalla. Sirve para acomodar la página, y también para distinguirte.' },
      timezone: { titulo: 'Zona horaria', que: 'La de tu reloj. Dice en qué parte del mundo estás, aunque ocultes tu dirección de internet.' },
      hwConcurrency: { titulo: 'Núcleos del procesador', que: 'Cuántas tareas puede hacer tu equipo al tiempo. Hay pocos valores comunes, así que sola dice poco.' },
      deviceMemory: { titulo: 'Memoria', que: 'La memoria del equipo, redondeada a propósito. Safari y Firefox no la cuentan.' },
      platform: { titulo: 'Sistema', que: 'Si es un celular, un Mac, Windows o Linux. Casi todos comparten la respuesta con millones.' },
      languages: { titulo: 'Idiomas', que: 'Los que tienes configurados y en qué orden. Una combinación poco común pesa más de lo que parece.' },
      touch: { titulo: 'Puntos de toque', que: 'Cuántos dedos reconoce la pantalla a la vez. Separa celulares de computadores.' },
      ua: { titulo: 'Navegador', que: 'El nombre y la versión de tu navegador. Lo manda en cada visita, a todas las páginas.' },
    },
    contexto: { titulo: 'Las que parecen inocentes', que: 'La hora, el idioma y el procesador los comparte mucha gente. Juntos, ya no tanta.', hacer: 'En el medidor de al lado puedes ver cuánto pesa cada una.' },
    gestos: { titulo: 'Cómo te mueves', que: 'La velocidad del cursor y el ritmo al teclear. Se guarda la velocidad, nunca lo que escribes.' },
    bits: { titulo: 'Qué son los bits', que: 'Cada bit parte la multitud en dos: con uno quedan la mitad, con diez queda uno de cada 1.024.', hacer: 'Elige una señal y mira a cuántos deja por sí sola.' },
    bitsAqui: (n) => `Con lo leído hasta ahora: ${n}. Es una estimación.`,
    rareza: { titulo: 'Qué tan rara es tu huella', que: 'Cuántos equipos habría que juntar para encontrar otro igual al tuyo. Es una estimación, no un conteo.', hacer: 'Elige una señal y mira a cuántos deja por sí sola.' },
    sinCookies: { titulo: 'Reconocer sin cookies', que: 'Una cookie es una nota guardada en tu equipo, y se borra. La huella no se guarda: se vuelve a calcular en cada visita.' },
    defensas: { titulo: 'Qué cambia cada defensa', que: 'Ninguna es infalible. Unas te mezclan con los demás y otras no tocan tus señales.', hacer: 'Elige una de las pestañas y vuelve a mirar aquí.' },
    defensasAqui: {
      'Sin defensa': 'Sin defensa: cada equipo tiene su propio dibujo.',
      Incógnito: 'Incógnito: se borra la cookie, pero el dibujo es el mismo.',
      'Tor Browser': 'Tor: todos responden igual, así que no hay a quién separar.',
      Firefox: 'Firefox: mide con menos detalle. Junta algunos equipos, no todos.',
    },
    pruebas: {
      reachability: { titulo: 'Disponibilidad', que: 'Si el sitio responde y cuánto tarda. Lo que no abre, no existe para quien te busca.', hacer: 'Si falla, revisa que el hosting esté pago y que el dominio apunte a él.' },
      tls: { titulo: 'Certificado', que: 'Lo que pone el candado en el navegador. Si vence, la gente ve una advertencia y se va.', hacer: 'Actívalo con renovación automática. En casi todos los hostings es gratis.' },
      'https-redirect': { titulo: 'Paso a la versión segura', que: 'Quien escribe tu dirección sin https debe terminar en la versión con candado.', hacer: 'Se activa en el panel del hosting, como «forzar HTTPS».' },
      'security-headers': { titulo: 'Cabeceras de seguridad', que: 'Instrucciones para el navegador: qué puede cargar tu página y quién puede meterla dentro de otra.', hacer: 'Quien administra el servidor las agrega una vez. Empieza por HSTS y nosniff.' },
      dns: { titulo: 'Registros DNS', que: 'La libreta que dice dónde vive tu sitio y a dónde llegan tus correos.', hacer: 'Si faltan los de correo (MX), tus mensajes no llegan. Se corrige donde compraste el dominio.' },
      'domain-expiry': { titulo: 'Vencimiento del dominio', que: 'La fecha en que dejas de ser dueño del nombre si no renuevas. Otro puede comprarlo.', hacer: 'Activa la renovación automática y revisa que la tarjeta siga vigente.' },
      robots: { titulo: 'robots.txt', que: 'Una nota para los buscadores: qué pueden recorrer y qué no. No esconde ni protege nada.', hacer: 'Con dos líneas basta. Confirma que no bloquee todo el sitio por error.' },
      sitemap: { titulo: 'sitemap.xml', que: 'La lista de tus páginas para que Google las encuentre sin adivinar.', hacer: 'Casi todos los gestores de contenido lo generan solos. Luego se registra en Search Console.' },
      'seo-meta': { titulo: 'Título y descripción', que: 'Lo que Google muestra de ti en los resultados. Es tu primera frase de venta.', hacer: 'Un título y una descripción distintos en cada página, escritos para personas.' },
      performance: { titulo: 'Peso de la página', que: 'Cuánto pesa el documento y cuántos archivos pide. Con datos móviles, cada uno se siente.', hacer: 'Quita los scripts que ya no uses y comprime las imágenes.' },
      lighthouse: { titulo: 'Lighthouse', que: 'La nota que le pone Google a la página, probándola como la abriría un celular.', hacer: 'De 90 a 100 es buena. Empieza por la más baja de las cuatro.' },
      accessibility: { titulo: 'Accesibilidad', que: 'Si alguien que no ve la pantalla puede usar tu página. Es una revisión rápida, no una auditoría.', hacer: 'Describe las imágenes y ponle nombre a cada campo de tus formularios.' },
    },
    pruebaAqui: {
      pass: 'En este sitio salió bien: no hay nada que hacer.',
      warn: 'En este sitio se puede mejorar.',
      fail: 'En este sitio hay que arreglarlo.',
      info: 'En este sitio es solo un dato, sin nota.',
    },
    pasivo: { titulo: 'Solo lee lo público', que: 'Pide lo mismo que pediría cualquier visitante. No intenta entrar, no envía formularios y no cambia nada.' },
    efimero: { titulo: 'No guarda nada', que: 'El resultado existe solo en tu pantalla. Si recargas, se pierde: no hay historial.' },
    redes: { titulo: 'No entra a redes internas', que: 'Antes de conectarse comprueba que el dominio lleve a internet y no a una red privada. Así nadie lo usa para espiar por dentro.' },
    pipelines: { titulo: 'Publicaciones que salieron bien', que: 'Cada cambio pasa por pruebas antes de publicarse. Si el sitio queda mal después, vuelve solo a la versión anterior.' },
    cobertura: { titulo: 'Cobertura', que: 'Qué parte del código se ejecuta al menos una vez en las pruebas. No dice si las pruebas son buenas.', hacer: 'Para eso está el mutation score, en esta misma fila.' },
    experimentos: { titulo: 'Experimentos superados', que: 'Fallas y ataques que provoco yo mismo para ver si el sistema se defiende solo. Arriba los puedes reproducir.' },
    absorbidos: { titulo: 'Ataques absorbidos', que: 'Pagos repetidos, tardíos o alterados que llegaron y no hicieron daño. El más común: el mismo pago dos veces.' },
    repetidos: { titulo: 'Pagos repetidos', que: 'El mismo pago enviado varias veces, por un doble toque o un reintento. Todos traen la misma llave: solo cuenta el primero.' },
    mutacion: { titulo: 'Mutation score', que: 'Daño el código a propósito y miro si alguna prueba protesta. Es la forma de probar las pruebas.' },
    mutacionAqui: (p) => `Hoy, de cada 100 daños, mis pruebas detectan ${Math.round(p)}.`,
    aceptado: { titulo: 'Aceptado a conciencia', que: 'Un hallazgo que revisé y decidí dejar, con la razón escrita. Se cuenta aparte: no lo escondo como resuelto.' },
    quiebre: { titulo: 'Punto de quiebre', que: 'Cuántas visitas por segundo aguanta antes de empezar a fallar. Lo busco a propósito, en una copia aparte.' },
    recuperacion: { titulo: 'Recuperación', que: 'Cuánto tarda en volver a la normalidad cuando la carga baja. Caerse es malo; no levantarse es peor.' },
    p95: { titulo: 'Qué es el p95', que: 'De cada 100 respuestas, 95 fueron más rápidas que esto. El promedio esconde a los que esperaron mucho.' },
    p95Aqui: (s) => `En esa prueba, 95 de cada 100 respondieron en ${String(s).replace('.', ',')} segundos o menos.`,
    desorden: { titulo: 'Eventos fuera de orden', que: 'Un aviso viejo que llega tarde y quiere devolver un pago aprobado a pendiente. Se guarda, pero no se aplica.' },
    montos: { titulo: 'Montos alterados', que: 'Un aviso que dice que se pagó una cifra distinta a la cobrada. Se rechaza aunque la firma sea válida.' },
  },
  zonas: {
    banco: { titulo: 'Banco de ensayo', texto: 'Elige un ataque y mira, paso a paso, qué defensa lo detiene.' },
    cifras: { titulo: 'Las cifras', texto: 'Resultados reales, leídos de la base de datos del sitio.' },
    pipeline: { titulo: 'Publicaciones', texto: 'Los últimos cambios del sitio y en qué etapa quedó cada uno. Cada fila abre su registro público.' },
    hallazgos: { titulo: 'Hallazgos', texto: 'Cuántos problemas encontró el análisis automático y cuántos ya se cerraron.' },
    carga: { titulo: 'Prueba de carga', texto: 'Cada escalón suma visitas hasta que el sistema falla, y luego se mide cuánto tarda en volver.' },
    pasarela: { titulo: 'Pasarela de pagos', texto: 'Avisos de pago hostiles que llegaron, y la defensa que frenó cada tipo.' },
    analizador: { titulo: 'Analizador', texto: 'Doce pruebas para cualquier sitio. Está abierto: puedes usarlo con el tuyo.' },
    visor: { titulo: 'Tu huella', texto: 'Se dibuja con lo que tu navegador responde. Se calcula en tu equipo y no sale de ahí.' },
    senales: { titulo: 'Las señales', texto: 'Qué se le pregunta a tu navegador. Un punto lleno es una señal ya leída.' },
    medidor: { titulo: 'El medidor', texto: 'Qué tan distinguible eres con lo leído. Sube cuando aceptas.' },
    acepto: { titulo: 'Tu permiso', texto: 'Sin esta casilla no hay sala, y el dibujo, el audio y las fuentes no se leen.' },
    crear: { titulo: 'Crear la sala', texto: 'Abre un tablero con un código para entrar desde otros aparatos.' },
    aceptar: { titulo: 'Entrar a la sala', texto: 'Hasta que lo toques, este aparato no comparte nada.' },
    etiqueta: { titulo: 'Tu número', texto: 'El turno en que entraste. Con ese número sales en el tablero.' },
    tusSenales: { titulo: 'Tus señales', texto: 'Lo que respondió tu navegador y cuánto te distingue cada respuesta.' },
    rareza: { titulo: 'Tu rareza', texto: 'La suma de todo. Es una estimación, no un conteo.' },
    qr: { titulo: 'El código', texto: 'Escanéalo con la cámara de otro aparato para entrar a esta sala.' },
    contador: { titulo: 'Cuántos hay', texto: 'Los aparatos distintos que han entrado. Se actualiza solo.' },
    tarjetas: { titulo: 'Los aparatos', texto: 'Uno por tarjeta, con su dibujo. Si vuelve el mismo, sube su cuenta de revisitas.' },
    defensas: { titulo: 'Cómo defenderte', texto: 'Elige una defensa y mira si los cuatro aparatos de ejemplo se siguen distinguiendo.' },
    dominio: { titulo: 'El dominio', texto: 'El sitio que quieres revisar. Con el nombre basta.' },
    analizar: { titulo: 'Analizar', texto: 'Lanza las doce pruebas a la vez.' },
    pruebas: { titulo: 'Las doce pruebas', texto: 'Elige una para saber qué revisa. Se encienden cuando llega su resultado.' },
    resultados: { titulo: 'Los resultados', texto: 'Una tarjeta por prueba, en el orden en que terminan.' },
  },
}
