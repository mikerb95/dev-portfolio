# Plan: ayuda guiada en todo el sitio

Plan vivo. Se actualiza al implementar: fases marcadas ✅ y decisiones nuevas
documentadas aquí, no en un documento aparte.

**Estado al 31 dic 2026:** construidas las siete fases: motor, portal de clientes,
laboratorio, propuestas y cobros, panel con su demo, y las demás páginas públicas.
Sin probar: Safari y el recorrido de dos aparatos con un celular real. Lo que
cambió al construir está en §17, y manda sobre lo que digan las secciones
anteriores.

Punto de partida: la skill `guia-panel`, que ya resolvió los recorridos paso a
paso en el panel de otro proyecto. Aquí se reutiliza su lógica y se le suma lo
que ese panel no necesitaba: explicaciones al pasar el cursor, motion por
concepto, páginas públicas en dos idiomas, ventanas `<dialog>` y un laboratorio
que ocurre en dos dispositivos a la vez.

## 1. Para quién es

| Frente | Quién lo usa | Qué no entiende hoy | Qué debe lograr la ayuda |
|---|---|---|---|
| Portal (`/portal`) | Clientes no técnicos, con tres roles | Qué hacer al entrar, qué pasa al pagar, qué puede ver su equipo | Que pague, escriba y encuentre un documento sin preguntar por WhatsApp |
| Páginas de cliente sin sesión (`/propuesta`, `/acuerdo`, `/c`, `/pay`, `/mis-pagos`) | Quien va a decidir o a pagar | Qué está aceptando, quién procesa el pago | Que decida con toda la información, sin empujarlo |
| Laboratorio (`/lab/*`) | Visitantes curiosos y evaluadores | Bits, entropía, por qué lo reconocen sin cookies | Que lo entienda en dos minutos jugando con sus propios datos |
| Vitrinas técnicas (`/status`, `/engineering`, `/security`, `/docs`, ...) | Reclutadores, clientes, instructores | Siglas y cifras sin contexto | Que cada cifra se explique sola al pasar el cursor |
| Herramienta `/ep` | Aprendices SENA | Fechas, formatos, asunto del correo | Que saque su cronograma y su asunto correcto |
| Panel (`/admin`) | Mike | Tareas que se hacen una vez al mes y se olvidan (cuenta de cobro, PIN, respaldo) | Retomarlas sin releer la wiki |
| Demo del panel (`/demo`) | Visitantes con datos ficticios | Hay más de 30 pantallas y ningún orden para verlas | Un recorrido corto que muestre lo mejor |

El panel tiene en la práctica **un solo usuario con escritura**. Por eso sus
recorridos se eligen por "tarea poco frecuente y con consecuencias", no por
cubrir cada pantalla, y los de la demo pesan más de lo que parece: los ve gente
de afuera.

## 2. Las cinco piezas

**Recorridos.** Una tarea completa de 3 a 8 pasos sobre la pantalla real. Un
globo lleva a la persona al lugar, ilumina dónde tocar, muestra una escena
animada y avanza solo cuando ella lo hace. No bloquea nada ni escribe nada: la
persona usa los botones de siempre.

**Pistas.** La explicación al pasar el cursor, enfocar con teclado o tocar. Van
sobre términos, cifras, estados y controles. Tres tamaños:

| Tamaño | Cuándo | Contenido |
|---|---|---|
| Corta | Botón de ícono, dato obvio con nombre raro | Una frase |
| Ficha | Término o cifra con contexto | Título, qué es, **qué significa aquí con el dato de la pantalla**, qué puedes hacer |
| Viva | Concepto que en texto no se entiende | Ficha más un explicador animado con el que se interactúa |

**Mapa de la pantalla.** Un modo "¿Qué es cada cosa?" que atenúa la página y
dibuja sus zonas. Al pasar el cursor por una, se ilumina con su explicación.
Mientras está abierto, una capa recibe los clics: nadie ejecuta un botón por
explorar. En el celular se toca zona por zona, con «Anterior» y «Siguiente».

**Explicadores.** Las piezas de motion que enseñan un concepto (§6). Se usan
dentro de pistas vivas, en pasos de recorridos y sueltas en la página.

**Centro de ayuda.** El panel que abre el botón «Ayuda»: recorridos de esta
pantalla, mapa, buscador de términos, todos los recorridos con su avance y, en
el portal, «Escríbele a Mike». Es la única puerta: no hay cinco botones.

### Dónde aparece

| Superficie | Botón | Junto al título |
|---|---|---|
| Portal | «Ayuda» en el encabezado, y en el pie donde hoy dice "¿Necesitas ayuda?" | (?) en el `h1` que pinta `PortalLayout` |
| Panel | «Ayuda» en la barra superior, al lado de «Buscar Ctrl K» | (?) en el `h1` de `AdminLayout` |
| Públicas | Sin botón flotante: esa esquina ya la ocupa la burbuja de WhatsApp | (?) en el `h1` de las páginas con recorrido |
| Cotiza con PIN | (?) en `CotizaLayout`, solo con recorridos de Cotiza | Igual |

Además: tecla `?` (fuera de campos de texto) y los recorridos como resultados
de Ctrl K. `buscar.ts` suma el tipo `guia`, y así el asistente del panel puede
responder "¿cómo hago una cuenta de cobro?" con el recorrido, no solo con texto.

## 3. Decisiones de diseño

| Tema | Decisión | Por qué |
|---|---|---|
| Arranque | Nada se abre solo. En la primera visita al portal y a la demo hay una **tarjeta** "¿Te muestro el portal?" con «Sí, muéstrame» y «Ahora no» | Un tour que asalta se cierra sin leer |
| Retomar | Un recorrido a medias reaparece solo si tiene menos de 24 h. Después queda en la lista como «Seguir donde ibas» | Encontrarse un globo tres semanas después desconcierta |
| Avance | `localStorage`, clave `cbm-ayuda:v1:<superficie>:<usuario>`. En demo y en "ver como cliente", `sessionStorage` | Cero costo en Turso. El admin no le marca recorridos hechos al cliente |
| Filtro | El servidor manda solo el índice de recorridos que aplican al rol, a la demo o al PIN | Es **relevancia, no seguridad**: el repo es público. Ningún texto de ayuda puede contener algo que no pueda leer cualquiera |
| Textos | Tuteo, sin jerga, máximo 240 caracteres por paso o ficha. El botón que se toca va entre «» | Y sin voseo ni rayas: lo revisa un test |
| Dinero y contratos | La ayuda **cita y ubica, no interpreta**. En propuesta y acuerdo explica qué es cada sección y enlaza la cláusula; nunca resume una condición con otras palabras | Un resumen que difiera del texto firmado es un problema legal |
| Contraseñas y accesos | Ningún recorrido pide enviar claves por Mensajes o Documentos | El portal no tiene un canal cifrado para eso |
| Confirmaciones nativas | El panel usa muchos `confirm()`, y nada se puede pintar encima. El paso anterior lo avisa: "El navegador te va a pedir confirmación" | Sin aviso, la guía parece congelada |
| Falla | Fail-open: si la ayuda se rompe, la página funciona igual | Convención del repo |
| Idiomas | Lo público en español e inglés; portal, panel y `/ep` solo en español | Igual que hoy |

### Cómo se escribe una ficha

Siempre en este orden: **qué es, qué significa aquí, qué puedes hacer.** Muestras
del tono (los textos finales se escriben en cada fase):

| Término | Ficha |
|---|---|
| Entropía | "Qué tan raro es tu navegador. Cada bit parte el grupo a la mitad: con 10 bits te pareces a 1 persona entre 1.024." |
| p95 | "95 de cada 100 visitas cargaron más rápido que esto. Muestra lo que vive la gente con mala suerte, no el promedio." |
| Presupuesto de error | "Los minutos que el sitio puede estar caído este mes sin romper su promesa. Quedan 31 de 43." |
| Factura vencida | "Pasó la fecha límite. Todavía la puedes pagar aquí mismo, con «Pagar ahora»." |
| Idempotencia | "Si el banco avisa dos veces del mismo pago, se registra una sola vez." |
| Cupo | "Lo que ya está incluido en el precio. Cuando se acaba, lo siguiente se propone como adicional antes de hacerlo." |

## 4. Cómo funciona por dentro

### 4.1 Lo que este sitio exige y la skill no traía

Un prototipo en Chromium (31 dic 2026) confirmó el riesgo principal, las
ventanas `<dialog>` abiertas con `showModal()`:

| Prueba | Resultado |
|---|---|
| Globo fuera del diálogo, con cualquier `z-index` o como popover | Queda tapado y no recibe clics ni foco |
| Globo **movido dentro** del diálogo y reabierto con `showPopover()` | Visible, recibe clics y foco, y conserva la posición aunque el diálogo tenga `transform` y `overflow` |
| Mover el globo sin volver a llamar `showPopover()` | Queda cerrado |
| Escape con el foco en el globo (`preventDefault`) | Cierra la guía y el diálogo sigue abierto |
| Escape con el foco en un campo del diálogo | Cierra el diálogo, y el globo que estaba adentro desaparece con él |

De ahí sale la regla del motor: **el globo y las pistas son `popover="manual"`
que viven en el `<dialog>` modal abierto o, si no hay, en `body`**; al cerrarse
el diálogo se devuelven y se reabren. Eso también evita competir en `z-index`
con la barra, la burbuja, los avisos y los recortes de las tablas. Falta
repetirlo en Safari y Firefox (Fase 0).

El resto de diferencias se resuelve con adaptadores, sin reescribir pantallas:

| Diferencia | Dónde | Solución |
|---|---|---|
| Tres tipos de panel | `<dialog>` (portal, facturas, hitos, cuentas de cobro, briefings, certificaciones, capacitación, analista); overlay `<div class="hidden">` (clientes, costos, seguimiento, vida); formulario en línea (proyectos, monitores, servicios de un proyecto) | `lugar()` devuelve `{ pagina, pestana, panel }` con un detector por tipo |
| Tres formas de pestaña | `#tab-nav [data-tab]` con `location.hash` en el proyecto; `data-login-tab` en el login; `data-pestana` en Cotiza | Un adaptador por página, declarado en los datos |
| Scroll distinto | En escritorio el panel desplaza `<main>`; en público lo maneja Lenis | Una sola función `irA(elemento)`. `landing.ts` expone su instancia de Lenis |
| HTML que se vuelve a pintar | `/propuesta`, sala y tablero de huella, valores `data-live` del portal | Pistas por delegación en `document`; el objetivo se busca otra vez en cada paso |
| Páginas en caché iguales para todos | Todas las públicas | Nada por visitante en el servidor: el estado se resuelve en el navegador |
| Pagos en otro dominio | Wompi | El recorrido **termina** en «Pagar ahora» y dice qué verá al volver |
| CSP estricta | Todo el sitio | Sin Lottie, videos externos ni CDN: SVG, CSS y código propio |

### 4.2 Archivos

```
src/data/ayuda/
  tipos.ts               Recorrido, Paso, Pista, Zona, Superficie
  portal.ts              recorridos del portal
  publico.ts             laboratorio, site-check, /ep, propuesta, acuerdo
  admin/{crm,finanzas,operacion,demo}.ts
  pistas/{portal,admin,publico}.ts     glosario único por superficie
src/lib/ayuda/           PURO, sin DOM ni BD
  filtros.ts             recorridosPara(contexto): rol, demo, PIN, respaldo
  logica.ts              pasoInicial, resolverPaso, queFalta, sugerida
  geometria.ts           ubicar globo y ficha, conector, puente del cursor
  estado.ts              leer, migrar y caducar el avance
src/lib/ayuda/ui/        solo navegador, carga diferida
  lanzador.ts  centro.ts  recorrido.ts  pistas.ts  mapa.ts  anfitrion.ts  lugar.ts
src/lib/motion/ayuda/    escenas.ts y un archivo por explicador
src/components/ayuda/    AyudaBoton.astro  Pista.astro  PistasPagina.astro  Explicador.astro
```

`anfitrion.ts` es el único que sabe de `<dialog>` y popovers. `CardPopover` se
reescribe sobre `pistas.ts` sin cambiar cómo la usa `/engineering`: dos
sistemas de hover distintos serían dos comportamientos distintos.

### 4.3 Datos

```ts
type Paso = {
  pagina: string                 // ruta canónica; admite [id]
  pestana?: string
  panel?: { id: string; tipo: 'dialogo' | 'overlay' | 'enlinea' }
  abrir?: string                 // qué botón abre ese panel
  comoLlegar?: string            // obligatorio si hay panel y no hay `abrir`
  objetivo?: string              // selector por id o data-*, nunca por texto ni posición
  titulo: string
  texto: string
  escena: Escena | Explicador
  avanza?:                       // además de cambiar de lugar
    | { tipo: 'aparece'; selector: string }
    | { tipo: 'lleno'; selector: string }
    | { tipo: 'evento'; nombre: string }
  roles?: Rol[]
  escribe?: boolean              // se oculta en demo, respaldo y "ver como cliente"
  opcional?: boolean
}

type Pista = {
  clave: string
  titulo: string
  que: string
  aqui?: string                  // plantilla: "Quedan {quedan} de {total}"
  hacer?: string
  explicador?: Explicador
  mas?: string                   // enlace a wiki, nota o recorrido
}
```

`avanza` es nuevo frente a la skill, que solo avanzaba al cambiar de lugar. Aquí
hace falta: en el laboratorio el paso siguiente depende de que **otro
dispositivo** entre a la sala.

Los valores que llegan de la página se insertan siempre con `textContent`, nunca
con `innerHTML`.

### 4.4 Peso y rendimiento

| Pieza | Cuándo se carga | Tope (gzip) |
|---|---|---|
| Lanzador y estado | Siempre | 3 KB |
| Pistas | Al primer hover, foco o toque | 8 KB |
| Recorridos y mapa | Al abrir el centro o con un recorrido activo | 25 KB |
| Textos de recorridos | Por área, con el recorrido | 10 KB por área |
| Explicador | Al mostrarse | 6 KB cada uno, sin contar GSAP |

GSAP no se carga hoy en el panel ni en el portal con sesión iniciada, y sigue
así: ahí las escenas son CSS y Web Animations. Los explicadores con GSAP quedan
para páginas públicas que ya lo traen. Solo se animan `transform`, `opacity` y
trazos SVG, y todo se pausa fuera de pantalla o con la pestaña oculta. La
posición se recalcula por eventos (scroll en captura, `ResizeObserver`,
`MutationObserver` agrupado), no con un `requestAnimationFrame` permanente como
en la skill.

## 5. Cómo se comporta el hover

- **Intención:** abre a los 130 ms y cierra a los 200 ms, como `CardPopover`. Al
  pasar de una pista a la vecina abre de inmediato: explorar se siente fluido.
- **Puente:** el cursor puede ir del término a la ficha sin que se cierre,
  aunque cruce el hueco en diagonal.
- **Conexión visible:** la ficha crece desde el término, con un trazo que los
  une. Se entiende de dónde salió.
- **Resalta lo que explica:** si la ficha habla de una barra o una fila, esa
  parte se ilumina y el resto baja de intensidad. Y al revés: pasar por una
  parte del explicador ilumina su dato en la página.
- **Marca:** subrayado punteado en términos y un punto pequeño en cifras. Sin
  íconos de ayuda regados por toda la pantalla.
- **Táctil:** se toca. En pantallas de menos de 640 px sale como hoja inferior.
  **Nunca se pone una pista sobre un botón de acción**: el toque lo ejecutaría.
  La marca va al lado.
- **Teclado:** se llega con Tab, se abre con foco, se cierra con Escape y el
  foco no se pierde. Cumple WCAG 1.4.13 (se puede cerrar, recorrer y permanece).
- **Movimiento reducido:** todo aparece sin animación. Cada escena y explicador
  tiene un cuadro final que se entiende quieto.

Los `title="..."` nativos del panel y del portal (cerca de 30) se reemplazan por
pistas cortas: hoy no existen para quien usa celular o teclado.

## 6. Motion

Tres niveles, para que no todo se mueva igual:

**De la interfaz.** El foco viaja de un paso al siguiente en vez de desaparecer y
reaparecer; el trazo se dibuja del globo al objetivo; un cursor de muestra toca
donde hay que tocar; al terminar, un cierre breve con el recorrido sugerido.

**Escenas de acción.** Las 12 de la skill (tocar, escribir, elegir, subir,
revisar, aprobar, llamar, tope, leer, avanzar, correo, filtrar) redibujadas con
la paleta del sitio, y cinco nuevas: `escanear` (QR con el celular), `copiar`,
`compartir` (WhatsApp), `esperar` (llega algo de otro lado) y `cifrar`.

**Explicadores de concepto.** Se construyen de verdad y se tocan:

| Explicador | Qué se ve | Qué pasa al pasar el cursor | Dónde |
|---|---|---|---|
| `multitud` | 1.024 puntos; cada señal apaga a los que no la comparten hasta dejar uno | En una señal: solo ese filtro, con cuántos quedan | Huella, `/lab` |
| `trazo-canvas` | La misma letra dibujada en dos equipos, ampliada hasta los píxeles | La lupa sigue el cursor y marca los píxeles distintos | Huella |
| `onda-audio` | Una onda entra igual a dos equipos y sale con una diferencia mínima | Amplía el punto donde se separan | Huella |
| `fuentes` | Un texto cambia de ancho si la fuente está instalada | Alterna con y sin la fuente | Huella |
| `cookies-huella` | Se borran las cookies y la huella se arma otra vez | Compara lo que se borra con lo que queda | Huella |
| `roles` | Tres personas y las puertas que abre cada una | En un rol: sus puertas se abren y las demás se cierran | Portal: Cuenta |
| `viaje-pago` | El pago sale del portal, pasa por Wompi y vuelve confirmado | En cada tramo: quién ve qué dato | Portal, `/pay`, `/c` |
| `versiones` | Documentos que se apilan, con el último encima | Separa la pila y muestra las fechas | Portal: Documentos |
| `cono` | El rango de precio se cierra con cada respuesta | Mueve una respuesta y el rango cambia | Plano, `/propuesta` |
| `cupos` | Los cupos se gastan; el siguiente pasa a adicional | En un cupo: qué lo consumió | Cotiza, `/acuerdo` |
| `retencion` | Una cuenta de cobro se parte en bruto, retenciones y neto | En cada parte: de dónde sale | Cuentas de cobro |
| `margen` | Ingresos y costos en otras monedas y ciclos se vuelven un solo mes | En un costo: su conversión | Costos, Resumen |
| `presupuesto` | Un tanque de minutos que baja con cada caída | En una caída: cuánto gastó | `/status`, SLO |
| `percentil` | 100 visitas ordenadas por tiempo, con p75 y p95 | Arrastrar la línea lee "X de cada 100" | `/engineering`, Observabilidad |
| `vitals` | Una página en miniatura que carga, salta y responde | En LCP, INP o CLS: repite ese instante | `/engineering`, `/lab/site-check` |
| `mutante` | Una línea de código cambia y las pruebas la atrapan, o no | En un mutante: qué prueba lo detuvo | `/lab` |
| `repetido` | El mismo pago llega tres veces y se registra una | En cada copia: por qué se descarta | `/lab`, Pasarela |
| `latido` | Un proceso que late; si se calla, suena la alarma | En un silencio: cuánto se esperó | `/automatizaciones`, Monitores |

Reglas: las cifras salen de las **funciones reales** (entropía, retenciones, SLO,
margen, estados de pago), nunca escritas en el dibujo. `EscenaCaso` de `/tools`
ya tiene escenas de monitores, márgenes, bóveda, pipeline, caos y seguridad: se
extraen y se comparten en vez de dibujarlas dos veces. Los colores se leen con
`paleta()` y se repintan con `alCambiarTema`.

## 7. Catálogo: portal de clientes

Roles: `owner` (todo), `member` (proyectos, mensajes y documentos; ve facturas
pero no paga), `billing` (solo facturas y pagos).

### Recorridos

| Recorrido | Rol | Pasos | Lugar y objetivos | Escenas |
|---|---|---|---|---|
| Conoce tu portal | owner, member | 5 | Inicio: por pagar, mensajes, avance, línea de tiempo, actividad | `avanzar`, `leer` |
| Paga una factura | owner, billing | 4 | Facturas, fila pendiente, detalle, `#pay` | `viaje-pago` |
| Descarga una factura | todos | 3 | Facturas, detalle, PDF | `leer` |
| Escribe y sigue una conversación | owner, member | 5 | `#btn-new`, `#subject`, `#body`, `#send`; luego `#reply` | `escribir`, `correo` |
| Comparte un documento | owner, member | 5 | `#btn-upload`, `#category`, `#file`, `#send`, versiones | `subir`, `versiones` |
| Invita a tu equipo | owner | 5 | Cuenta: `#btn-invite`, `#inv-email`, `#inv-role`, `#inv-send` | `roles`, `correo` |
| Quita un acceso | owner | 3 | Cuenta: lista del equipo, suspender o revocar | `aprobar` |
| Elige qué avisos recibir | todos | 3 | `#portal-bell`, preferencias en Cuenta | `filtrar` |
| Cambia tu contraseña | todos | 3 | Cuenta: `#current`, `#next`, `#save-password` | `escribir` |

### Pistas

- **Inicio:** avance, hito, salud del sitio, "tu producto", actividad.
- **Facturas:** emitida, pagada, vencida, anulada, IVA, referencia de pago.
- **Mensajes:** leído y sin leer, quién recibe el mensaje, a qué proyecto va.
- **Documentos:** categoría, versión, quién lo ve.
- **Cuenta:** cada rol, invitación de 72 horas, sesiones abiertas.
- **Acceso:** en activar invitación, olvidé y restablecer solo hay pistas (regla
  de la contraseña, enlace vencido). Ahí un recorrido estorba.

### Primeros pasos

Tarjeta en Inicio mientras falte algo, y se puede ocultar. Cada ítem se marca
solo con datos que **ya existen**: revisar tu proyecto, completar tu perfil,
enviar el primer mensaje, invitar a alguien (solo `owner`). Un `billing` ve:
revisar tus facturas y completar tu perfil.

La lista "firmar contrato, pagar anticipo, entregar accesos" de
`plan-portal-clientes.md` queda **fuera**: necesita datos que hoy no se guardan y
un canal seguro para recibir accesos.

Los estados vacíos (sin facturas, sin mensajes, sin documentos) dicen qué va a
aparecer ahí y ofrecen el recorrido que corresponde.

## 8. Catálogo: laboratorio de huella

Es la pieza más ambiciosa, porque el concepto es invisible y pasa en dos
aparatos.

| Momento | Recorrido | Pistas y explicadores |
|---|---|---|
| Entrada `/lab/fingerprint` | **Mide tu huella** (4): qué se mide, consentir en `#consent`, crear sala con `#create-room`, abrirla en el celular | Cada fila del libro de señales explica su dato con `trazo-canvas`, `onda-audio` o `fuentes`. El medidor de bits usa `multitud` |
| Sala en el celular | **Lee tu resultado** (4): aceptar en `#accept`, tu etiqueta, tus señales, tu rareza en `#entropy-odds` | En `#signals`, cada señal muestra **tu** valor y cuánto te delata |
| Tablero en el computador | **Compara dispositivos** (5): el QR, esperar la llegada en `#device-count`, comparar tarjetas, volver en incógnito, ver que te reconoce | `cookies-huella`; en las defensas, qué cambia cada una |

- **Dos pantallas:** cada paso dice en cuál va ("En tu celular", "En este
  computador") con un ícono fijo. El tablero avanza solo cuando `#device-count`
  sube.
- **Consentimiento intacto:** la ayuda **no mide nada**. Antes de aceptar, los
  explicadores usan datos de ejemplo y lo dicen. Después leen lo que la página
  ya muestra, sin pedir ni guardar nada más.
- **Honestidad:** la rareza es una estimación y la ficha lo aclara. Ninguna
  defensa se presenta como infalible.
- **Sala vencida:** el recorrido lo detecta y ofrece crear otra.

## 9. Catálogo: páginas públicas

| Página | Qué lleva | Prioridad |
|---|---|---|
| `/lab` | Mapa y pistas (mutación, idempotencia, hallazgos, carga); `mutante`, `repetido` | Alta |
| `/lab/site-check` | Recorrido "Revisa tu sitio" (3) y una ficha por cada una de las 12 pruebas: qué es, por qué importa, cómo se arregla. Reemplaza el modal actual | Alta |
| `/engineering` | Migrar `CardPopover`; `vitals`, `percentil` | Alta |
| `/status` | Pistas (disponibilidad, latencia, incidente); `presupuesto` | Alta |
| `/propuesta/[token]` | Recorrido "Cómo leer tu propuesta" (5): plano, qué incluye, formas de pago, condiciones, qué pasa al aceptar; `cono` | Alta |
| `/acuerdo/[token]` | Recorrido "Cómo leer tu acuerdo" (4); `cupos` | Alta |
| `/c/[code]`, `/pay`, `/mis-pagos` | Solo pistas: quién procesa el pago, qué pasa después, estados; `viaje-pago` | Alta |
| `/ep` | Recorridos "Arma tu cronograma" (4), "Calcula tu pago" (4), "Genera el asunto del correo" (3); pistas de SMMLV, fase lectiva y práctica, auxilios, formatos | Media |
| `/security` | Pistas de las capas, solo en términos generales | Media |
| `/architecture` | Mapa del trazador; pistas por componente | Media |
| `/automatizaciones` | Pistas (cron, detector de silencio); `latido` | Media |
| `/docs` | Leyenda por hover en los diagramas propios (BPMN, casos de uso, despliegue, comunicación, actividades, componentes) y en la matriz RACI. Los de Mermaid, leyenda fija | Media |
| `/login` | Pistas: Cliente o Admin, passkey | Media |
| `/demo` | Qué se puede tocar y qué no, y las dos demos | Media |
| `/tools`, `/log`, `/changelog`, `/certifications` | Pistas sueltas en cifras | Baja |
| `/capacitacion/acceso` | Pista del código | Baja |

**OPSEC:** en `/security`, `/status` y `/lab` las fichas explican el concepto y
el agregado que ya se publica. Ni reglas, ni umbrales, ni rutas señuelo, ni el
orden exacto de las defensas.

## 10. Catálogo: panel de administración

Prioridad **A**: mueve dinero, llega al cliente o cuesta deshacerlo. **B**: se
usa a menudo. **C**: cuando sobre tiempo. En la demo, los pasos con `escribe` se
ocultan y las rutas vetadas por `isDemoBlockedPath` no aparecen.

### Clientes y proyectos

| Recorrido | Prioridad | Pasos | Lugar y objetivos |
|---|---|---|---|
| Crear un cliente | B | 4 | Clientes: `#btn-new`, `#c-name`, datos de cobro, `#cl-save` |
| Crear un proyecto completo | B | 6 | Proyectos: `#btn-new`, `#btn-save-new`; pestañas Servicios, Contactos y Finanzas |
| Registrar un seguimiento | B | 5 | Seguimiento: `#btn-new`, `#i-type`, `#i-next`, `#i-due` |
| Abrirle el portal a un cliente | A | 5 | Portal: invitar, `#role`, `#send`, `#copy` |
| Emitir una factura del portal | A | 6 | Facturas: `#btn-new`, `#clientId`, `#items`, `#dueAt`, `#save` |
| Publicar un hito | A | 4 | Hitos: `#btn-new`, `#dueAt`, `#visibleToClient`, `#save` |
| Armar una propuesta en Plano | A | 8 | Plano: `#nueva`, conversación, componentes, pagos, condiciones, revisión, medidor, encaje |
| Enviar la propuesta | A | 4 | Plano: versión, congelar, enlace, qué ve el cliente |
| Cotizar una asesoría | A | 7 | Cotiza: `#nuevo`, `#ia-pedido`, `#entregables`, `#guardar`, `#congelar`, `#enlace-generar` |
| Cobrar un adicional | A | 5 | Cotiza: pestaña Adicional, clasificar con IA, precio, enviar, aprobación |
| Enviar una campaña | A | 6 | Marketing: audiencia con consentimiento, prueba, envío, `#mk-procesar` |
| Lanzar una presentación | B | 5 | Presentaciones: subir, notas, lanzar, pantalla, celular |
| Abrir la sustentación | A | 5 | Sustentación: `#diagnostico`, `#abrir`, los dos PIN, control |
| Preparar un grupo de capacitación | C | 5 | Capacitación: `#btn-programa`, `#btn-recurso`, `#btn-codigo` |

### Dinero

| Recorrido | Prioridad | Pasos | Lugar y objetivos |
|---|---|---|---|
| Hacer una cuenta de cobro | A | 8 | `#btn-new`, `#clientId`, periodo, `#items`, seguridad social, `#neto`, `#save` |
| Emitirla y marcarla pagada | A | 4 | Detalle: revisar, `#btn-issue`, PDF, `#btn-paid` |
| Cobrar por WhatsApp | A | 6 | `/cobrar`: `#amount`, `#phone`, `#concept`, `#btn-confirm`, `#btn-wa`, pendientes |
| Registrar un costo | B | 5 | Costos: `#btn-new`, `#f-cost`, `#f-cycle`, `#f-renewal`, `#cost-save` |
| Guardar y consultar un secreto | A | 4 | Costos: campos cifrados, guardar, revelar, cerrar |
| Actualizar tasas y valores del año | A | 4 | Ajustes: tasas, `#uvt_pesos`, `#smmlv_pesos`, `#save-cc` |
| Cotizar el cómputo de un cliente | C | 4 | Cómputo: `#nuevo-medido`, `#cotizador` |
| Registrar gastos personales | C | 4 | Vida: `#btn-fijo`, `#btn-gasto` |

### Operación y seguridad

| Recorrido | Prioridad | Pasos | Lugar y objetivos |
|---|---|---|---|
| Vigilar un sitio | B | 4 | Monitores: `#btn-new`, `#form-new`, `#btn-run` |
| Diagnosticar una caída | A | 5 | Monitores: tarjeta en rojo, `#form-diag`, `#diag-results`, qué hacer |
| Leer la seguridad del día | B | 5 | Seguridad: resumen, anomalías, origen, bloqueo |
| Bloquear y desbloquear una IP | A | 4 | Seguridad: `#block-form`, duración, quitar, **qué hacer si te bloqueas tú** |
| Trabajar con el analista | B | 5 | Analista: `#pregunta`, respuesta, `#aprobacion`, `#abrir-historial` |
| Hacer un experimento de caos | A | 6 | Caos: `#flag-form`, `#ttl`, ver el efecto, `#panic` |
| Sacar un respaldo | A | 3 | Respaldo: `#btn-backup`, `#backup-list`, qué contiene |
| Registrar una passkey | A | 3 | Passkeys: `#add-key-btn`, nombre, probar |
| Dar y quitar el PIN de Cotiza | A | 3 | Ajustes: `#cotiza-pin`, `#cotiza-pin-guardar`, `#cotiza-pin-quitar` |

### Demo pública

| Recorrido | Pasos | Qué muestra |
|---|---|---|
| El negocio en una pantalla | 6 | Resumen, un proyecto, sus costos, su margen, el seguimiento |
| El sitio se cuida solo | 6 | Monitores, SLO, seguridad, pipeline |

### Pantallas sin recorrido

Se entienden con pistas o con el mapa, y un recorrido ahí sería relleno:

| Pantallas | Qué llevan |
|---|---|
| Resumen (dashboard) | Mapa y pistas en cada indicador |
| Semana, Mensajes, Asesor, Briefings, Dominios, Infraestructura, Presencia en IA | Pistas en estados y cifras |
| SLO, Pipeline, Pasarela de pruebas, Carga, Hallazgos | Mapa y los explicadores `presupuesto`, `repetido` y `mutante` |
| Sesiones | Pista: qué pasa al cerrar una sesión |
| Certificaciones, Educación, Aprendizaje, Repos, Descargas de la hoja de vida | Solo lo que hoy es `title` nativo |
| Documentación y Wiki | Nada: ya son explicación |

### Pistas del panel

- **Dinero:** margen, costo normalizado, bruto y neto, retención, IBC, UVT, tope
  de IVA, estados de pago.
- **Clientes:** etapas, congelar, versión, cupo, adicional, medidor y encaje de
  Plano, consentimiento.
- **Operación:** SLO, presupuesto, p95, latencia, mutación, TTL, rollup,
  anomalía, bloqueo temporal y permanente, evento de rastro.

Las definiciones parten de `docs/wiki/20-glosario.md`. Un test avisa si un
término está en los dos sitios con nombres distintos.

## 11. Dónde no va

- **Pantallas proyectadas o en mano durante una charla** (`/present`,
  `/remote`, `/sustentacion`, `/present-admin`, `/present-tablet`): la ayuda va
  antes de lanzar, nunca encima.
- **Portada, `/contact`, `/paginas-web`, `/capacitacion-ia`:** ya hablan claro y
  buscan que la persona escriba. Un tour ahí distrae.
- **`/hackaton`:** el evento fue el 14 nov 2026.
- **`/notes`:** son artículos; el texto ya explica.
- **Páginas de un solo paso o de evento** (`/hola`, `/feedback`, `/entrar`,
  `/platziconf`, `/cv/descargar`) y las de error.
- **Mientras se escribe:** ninguna ficha se abre sola sobre un campo activo.

## 12. Pruebas

| Prueba | Qué evita |
|---|---|
| **Selectores contra el código:** cada id, `data-*`, pestaña y panel citado existe en los archivos de su página | Guías que iluminan la nada tras un cambio. Es obligatoria |
| **Pistas sin huérfanos:** cada `data-pista` tiene ficha, cada ficha se usa, y la lista de cada página coincide | Términos sin explicación o textos muertos |
| **Contexto:** por rol, demo, respaldo, "ver como cliente" y PIN | Que un `billing` reciba "Escribe un mensaje", o la demo pida guardar |
| **Texto:** sin rayas, sin voseo, máximo 240 caracteres, botón entre «» | Tono y largo fuera de regla |
| **Paridad es/en** en lo público | Fichas a medias en `/en` |
| **Lógica:** paso inicial, avance, caducidad, `avanza`, estado dañado | Saltos de pasos (ya pasó en la skill) |
| **Geometría:** bordes, elementos altos, 360 px | Globos fuera de pantalla |
| **Peso:** cada archivo generado bajo su tope de §4.4 | Que la ayuda haga lento el sitio |
| **E2E:** un recorrido completo por frente, uno dentro de `<dialog>`, uno entre dos páginas y el de huella con dos navegadores | Que funcione por piezas y no junto |
| **axe** con globo, ficha y mapa abiertos | Fallas de accesibilidad nuevas |
| **Visual:** capturas a 360, 390 y 1440 px, en los dos temas donde aplique y con movimiento reducido | Entregar motion sin haberlo visto |

**Una pantalla está terminada** cuando sus recorridos se hicieron completos en
el navegador con cada rol, sus pistas se leyeron en escritorio y celular, y las
capturas se revisaron. No cuando compila.

## 13. Fases

Cada fase queda usable por sí sola.

**Fase 0. Cimientos. ✅ (31 dic 2026)** Prototipo del globo en Safari y Firefox, táctil incluido;
adaptadores de lugar; alta de los requisitos en `documentacion.ts` como
`planeado`. *Cierra cuando* el mismo globo funciona en una página, un `<dialog>`,
un overlay y un formulario en línea.

**Fase 1. Motor y pistas. ✅ (31 dic 2026)** Lógica pura con pruebas, anfitrión, centro de ayuda,
pistas, mapa y escenas. `CardPopover` migra. *Cierra cuando* `/engineering`
usa el sistema nuevo sin perder nada.

**Fase 2. Portal. ✅ (31 dic 2026)** Los 9 recorridos, primeros pasos, estados vacíos, pistas y
los explicadores `roles`, `viaje-pago` y `versiones`. *Cierra cuando* los tres
roles completan los suyos en computador y celular.

**Fase 3. Laboratorio. ✅ en código (31 dic 2026)** Los 3 recorridos, los 5 explicadores de huella, `/lab` y
`/lab/site-check`, en los dos idiomas. *Cierra cuando* el recorrido de
comparación se completa con dos dispositivos reales: hasta hoy se completó con
dos navegadores separados en la misma máquina, falta hacerlo con un celular.

**Fase 4. Propuestas, acuerdos y cobros. ✅ (31 dic 2026)** Páginas de cliente sin sesión y los
recorridos de prioridad A de clientes y dinero. Explicadores `cono`, `cupos`,
`retencion` y `margen`. *Cierra cuando* una propuesta se arma, se envía y se lee
siguiendo solo la ayuda.

**Fase 5. Operación y demo. ✅ (31 dic 2026)** Recorridos de operación, los dos de la demo, Ctrl K
y el asistente. *Cierra cuando* un visitante de `/demo` termina uno sin chocar
con una ruta vetada.

**Fase 6. Resto de páginas públicas. ✅ (31 dic 2026)** Vitrinas, `/ep`, `/docs` y sus
explicadores. *Cierra cuando* no queda ningún `title` nativo como ayuda (criterio
exacto en §17).

**Fase 7. Cierre. ✅ (31 dic 2026)** Recorridos B y C que falten, wiki, manual de usuario, plan de
capacitación (MC-2 a MC-4 prometían un "recorrido guiado dentro del portal" que no
existía), artículo en `/notes`, y lo aprendido de vuelta a la skill
`guia-panel` (diálogos, pistas, `avanza`).

**Después, solo si hace falta:** saber qué recorridos se abandonan y en qué paso.
Pediría una tabla de conteos por día, sin usuarios. No entra ahora.

## 14. Requisitos

| Id | Requisito | Fase |
|---|---|---|
| RF-722 | Motor único de ayuda: recorridos, pistas, mapa y centro de ayuda | 1 |
| RF-812 | Ayuda guiada y primeros pasos en el portal, por rol | 2 |
| RF-511 | Ayuda guiada del laboratorio con explicadores interactivos | 3 |
| RF-227 | Ayuda guiada del panel y de su demo | 4 y 5 |
| RF-048 | Pistas y recorridos en páginas públicas, en español e inglés | 3, 4 y 6 |
| RNF-35 | La ayuda es accesible, respeta topes de peso y no puede romper la página | 1 |

Se confirma que sigan libres al darlos de alta (RF-226 ya está en uso en el
código).

## 15. Riesgos

| Riesgo | Qué se hace |
|---|---|
| Una pantalla cambia y su guía queda mal | El test de selectores falla antes de publicar. La guía se ajusta en el mismo cambio |
| Demasiadas ayudas y se vuelven ruido | Tope de 7 pistas visibles por pantalla; el resto vive en el mapa |
| Motion que cansa en la quinta visita | Las escenas corren dos veces y se quedan quietas; se repiten al pasar el cursor |
| Diferencias entre navegadores con `popover` | Se prueba en la Fase 0. Sin soporte, posición fija normal: solo se pierde estar encima de todo |
| Textos en dos idiomas que se separan | Test de paridad |
| El catálogo es grande | Las fases entregan valor por separado. Los C pueden no hacerse nunca |
| Cambios en paralelo sobre las mismas pantallas | La ayuda solo agrega ids y `data-*`; no toca la lógica de las páginas |

## 16. Decisiones de Mike (31 dic 2026)

1. **Se empieza por el portal**, porque ahí hay clientes reales.
2. **Primera visita:** la tarjeta "¿Te muestro el portal?", que se puede ignorar.
   Nada se abre solo.
3. **La demo del panel lleva sus dos recorridos**, en la Fase 5.

## 17. Lo que cambió al construir

### Motor y portal (fases 0 a 2)

| Tema | Plan | Quedó así, y por qué |
|---|---|---|
| `CardPopover` | Migraba a las pistas en la Fase 1 | No se toca: el puntero de la sustentación depende de su comportamiento (RF-717). El sistema nuevo se probó en el portal |
| Filtro | El servidor manda los recorridos del rol | Manda solo el contexto (superficie, rol, solo lectura). Los textos bajan con la ayuda, un archivo por superficie, y el navegador filtra |
| (?) junto a cada título | En todos los `h1` | No está. Con «Ayuda» fija en la cabecera y la tecla `?` sobraba |
| Largo de los textos | 240 caracteres | 165, medido en el celular: con más, la hoja tapa lo que señala |
| Versiones de documentos | El cliente ve las fechas de la pila | El cliente no crea versiones y siempre ve la última. El dibujo explica eso |
| Primeros pasos | Perfil, proyecto, mensaje, equipo | Conocer el portal, primer mensaje, invitar al equipo (solo `owner`) y elegir avisos. Mensaje y equipo se marcan con datos del servidor; el resto, al terminar su recorrido |
| Solo lectura | Se ocultan los pasos que escriben | Se muestran con otro texto: "Aquí tocarías «Enviar»... En este modo no se envía nada". Así la demo enseña la tarea completa |
| Botón entre «» | Toda cita es un botón | Solo la que sigue a "Toca" o abre la frase. «Al día» es un estado y se dibujaba como tecla |
| Ventanas | El globo va cerca del campo | Va **al lado** de la ventana si cabe: encima tapaba los campos siguientes |
| Globo sin sitio | Esquina inferior | Antes de rendirse se acuesta (escena a un lado, texto al otro), que ocupa la mitad de alto |
| Permisos por rol | Se daban por sabidos | Viven en `src/lib/portal/permisos.ts`, y un test los compara con los `requireRole` de los endpoints. De paso, un `member` ya no ve «Pagar» en una factura que no puede pagar |

Archivos reales (los nombres de §4.2 eran tentativos):

```
src/data/ayuda/{tipos,portal,pistas-portal}.ts
src/lib/ayuda/{estado,logica,geometria}.ts                       puros
src/lib/ayuda/ui/{lanzador,centro,recorrido,pistas,mapa,bienvenida,almacen,cargar,dom,estilos}.ts
src/lib/motion/ayuda/{escenas,roles,viaje-pago,versiones}.ts
src/lib/portal/{ayuda,permisos,primeros-pasos}.ts
src/components/ayuda/{AyudaRaiz,AyudaBoton,Pista,PrimerosPasos}.astro
src/styles/{ayuda,ayuda-escenas}.css
```

Peso medido en el build (gzip): 1,8 KB al abrir cualquier página del portal, 25 KB
más con la primera ficha (motor, dibujos y textos) y 8 KB más con el centro y los
recorridos. En Inicio, mientras la tarjeta esté a la vista, los dibujos (9 KB)
bajan de una vez.

### Laboratorio (fase 3)

| Tema | Plan | Quedó así, y por qué |
|---|---|---|
| Botón en lo público | (?) en el `h1` | «Ayuda paso a paso» debajo de la entrada. Un (?) suelto no dice que hay un recorrido, y la esquina ya es de WhatsApp |
| Consentimiento | «Llévame» abre lo que haga falta | Un paso puede llevar `aMano`: la guía llega hasta la casilla o el botón y espera. Nunca acepta ni crea la sala por la persona, y un e2e lo vigila |
| Dos aparatos | Avanzar al subir `#device-count` | Dos avances nuevos: `llega` (una cifra alcanza un valor) y `aparece` (se ve algo que antes no). Se miran cada 350 ms y solo en esos pasos |
| Volver de incógnito | Sumar otro aparato | El tablero reconoce la revisita y avanza cuando sale la insignia; la cuenta sigue en 1, y ahí está la lección |
| Sala vencida | Detectarla | `corta` en el recorrido: cambia el paso por un aviso con «Crear otra sala» |
| `/lab/site-check` | Una ficha por prueba, máximo 7 por pantalla | Las 12 a la vista: son la lista de lo que se va a revisar, y se encienden con el resultado. Es la excepción a la regla de 7. La ventana emergente se quitó; el detalle técnico quedó plegado en la página |
| Marcas | Cualquier `[data-pista]` | Solo `.pista[data-pista]`: cuatro figuras del sitio ya usaban ese atributo para otra cosa |
| Abrir con el cursor | Al entrar el cursor | Al **mover** el cursor sobre el término. Si la página se desplaza y el término queda debajo de un cursor quieto, no se abre nada |
| Color | Variables de acento | Debajo de un texto va `--background-color-cyan`; `--color-cyan` es tinta y en claro da negro sobre verde oscuro. En el portal no se veía porque es solo oscuro |
| Paso en otra página | Globo completo | Sin la escena: ilustra algo que no está a la vista y tapaba media página |
| Señales en inglés | No se contemplaba | La sala en inglés mostraba los nombres en español. Ahora salen del diccionario (`fpRoom.signals`) |

Los explicadores no miden nada: dibujan con datos inventados que lo dicen, salvo
`fuentes` (compara anchos de letra en la propia página, sin guardar) y
`multitud`, que en la sala usa los pesos de las señales ya mostradas. Un test
revisa que ninguno toque el recolector.

`mutante` corre las pruebas de verdad sobre las tres versiones de la regla: el
veredicto sale de la función, no de un texto. `multitud` tampoco es un dibujo
suelto: con 1.024 personas, cada señal sola deja exactamente 1.024 / 2^bits.

```
src/data/ayuda/{lab,lab-es,lab-en}.ts
src/lib/ayuda/marca.ts                                 puro, para marcas hechas en el navegador
src/lib/motion/ayuda/{senales,taller,lab}.ts
src/lib/motion/ayuda/{multitud,trazo-canvas,onda-audio,fuentes,cookies-huella,mutante,repetido}.ts
src/components/ayuda/{AyudaPublica,PistaBase,PistaLab}.astro
src/styles/ayuda-lab.css
```

Peso medido en el build (gzip), siguiendo los archivos que se piden: 2,6 KB al
abrir una página del laboratorio, 28 KB más con la primera ficha (motor, dibujos
y los textos de un solo idioma), 13 KB más con el primer explicador (los siete
van juntos) y 8 KB más con el centro y los recorridos. Ningún estilo de la ayuda
se enlaza en el `<head>`.

### Propuestas, panel, demo y páginas públicas (fases 4 a 7)

| Tema | Plan | Quedó así, y por qué |
|---|---|---|
| Superficies | Portal, laboratorio, panel, público | Seis: `portal`, `lab`, `cliente`, `admin`, `publico` y `ep`. Cada una baja solo sus textos |
| Quién ve qué | Roles del portal | También `admin`, `cotiza` (PIN) y `demo`. Lo decide el servidor al armar el contexto |
| Ventanas hechas con `<div>` | Cubrir `overlay` | Se declaran en `CAPAS_PANEL` con su botón de cerrar. Un formulario que se abre dentro de la página es un `panel` suelto: no tapa nada |
| Formularios que se envían | `avanza: envio` | Suma `navega` para los que recargan: el avance se guarda antes de irse. Al volver, la guía sigue |
| Abrir desde un enlace | No estaba | `?guia=<id>`: lo usan Ctrl K, el asistente y la demo. Se borra de la dirección cuando la guía **ya arrancó**; antes, una recarga a media descarga la perdía |
| Recorridos según los datos | Un paso opcional | Además `si` en el recorrido: «Acepta la propuesta» no se ofrece si ya fue aceptada |
| Último paso que hoy no aplica | Cerraba sin más | Si es el último, el recorrido cuenta como hecho. Si es uno del medio, dice qué falta y deja seguir (`mientras`) |
| Lista del centro | Una sola | Con más de treinta recorridos, el panel los reparte por tema (`tema` en cada recorrido): clientes, dinero, Cotiza y operación |
| Barra fija | Medir la cabecera | Solo cuenta la que lleva `data-ayuda-barra` y de verdad está fija |
| Explicadores | Uno por archivo | Tres descargas (laboratorio, dinero y sistema); los del portal van con las escenas. Casi nunca se abre uno solo |
| Demo | Solo sus dos recorridos | También hubo que correrle las fechas (`demo-fechas.ts`, en el cron diario): a los pocos días de sembrada, «últimas 24 horas» salía vacío |
| `/tools` | Con fichas | Sin ayuda: cada herramienta ya trae su explicación y su escena |
| `/docs` | Fichas en los diagramas | Leyenda viva: señalar un símbolo dice qué es y apaga los demás; señalar la leyenda enciende los símbolos. En secuencia, clases y objetos la leyenda es fija, porque el dibujo lo arma Mermaid |
| `title` nativo | Ninguno | Ninguno que **explique**. Se queda si nombra un botón de ícono, completa un texto recortado o lee un dato de una gráfica |
| Objetivo más alto que la pantalla | Partirlo | En celular se ve su parte de arriba y la hoja tapa el resto. Pasa en cuatro pasos; partirlos sumaba pasos sin decir nada nuevo |

```
src/data/ayuda/{cliente,ep,publico,publico-es,publico-en}.ts
src/data/ayuda/admin/{index,comunes,contexto,clientes,dinero,cotiza,operacion,demo,vitrina,pistas,zonas}.ts
src/lib/asistente/buscar-guias.ts, src/lib/demo-fechas.ts
src/lib/motion/ayuda/{cono,cupos,retencion,margen,dinero,percentil,presupuesto,latido,vitals,sistema}.ts
src/lib/motion/notacion.ts, src/components/docs/{NotacionViva,LeyendaMermaid}.astro
src/components/ayuda/{PistaAdmin,PistaCliente,PistaPublica,PistaEp}.astro
```

Peso medido en el build (gzip): 2,7 KB al abrir cualquier página con ayuda. Con la
primera ficha llegan unos 30 KB más en una página pública (motor, dibujos y los
textos de un solo idioma), 30 KB en una propuesta y 42 KB en el panel, que tiene más
recorridos. El centro con los recorridos suma 8 KB, y cada grupo de explicadores,
entre 7 y 15 KB cuando se abre el primero. Ningún estilo de la ayuda queda enlazado
en la página.

Fallos del sitio, ajenos a la ayuda, que salieron al hacer cada tarea siguiendo
solo la guía: crear una factura del portal sin proyecto respondía 500
(`Number(null)` es 0); el documento BPMN imprimible sumaba dos márgenes y dejaba
tres hojas casi vacías; `/capacitacion` y sus páginas se desplazaban de lado.

### Lo que falta por comprobar

- **Dos aparatos reales.** Ver el cierre de la Fase 3.

- **Safari.** Firefox se probó (guía dentro de una ventana, foco, Escape y fichas);
  el WebKit de esta máquina no arranca con la versión de Playwright del repo.
- **Topes de peso:** se midieron a mano; ningún test los vigila.

### Para sumar otra superficie

1. Marcar con `data-ayuda="..."` lo que se va a señalar.
2. Escribir sus recorridos, zonas y fichas en `src/data/ayuda/` y registrarlos en
   `ui/cargar.ts`.
3. Poner `AyudaRaiz` y `AyudaBoton` en el layout, con su contexto.
4. Copiar `tests/ayuda-portal.test.ts` (o `ayuda-lab.test.ts` si va en dos idiomas):
   es lo que evita guías que señalan la nada.

### Fallos que costó ver

- **Una ficha que se abría y se cerraba sola con el teclado.** Si el término está
  fuera de la pantalla, el navegador desplaza la página para traerlo, y la ficha
  leía ese movimiento como que la persona se iba. La distancia ahora cuenta desde
  que el término llega.
- **El mapa quitaba el foco después de cerrarse.** El aviso de cierre de un
  `<dialog>` llega tarde si el equipo está ocupado, y devolvía el foco al botón
  cuando la persona ya iba por otro término. Ahora solo lo devuelve si no lo tiene
  nadie. Lo encontró la suite completa, con dos navegadores a la vez.
- **Un paso que mandaba a tocar un botón apagado.** «Emitir» no se puede tocar si
  faltan datos: el texto dice dónde ver cuáles.
- **El primer toque se perdía** mientras bajaba el archivo de fichas. Un toque
  llega en tres partes (pasar, enfocar, tocar) y se repetía la primera, que en
  táctil no abre nada. Ahora se repite la última.
- **Un instante inerte al abrir una ventana.** La guía entraba a ella en el
  fotograma siguiente, y hasta entonces no recibía foco: Escape cerraba la
  ventana y no la guía. Ahora entra en el mismo turno.
- **El CSS diferido no lo era.** Un `import './x.css'` dentro de un módulo de carga
  diferida termina enlazado en el `<head>`: Astro sigue la cadena de imports y no
  distingue. Solo se ve en el build. Ahora entra con `?inline` y lo pone el módulo
  (`ui/estilos.ts`).
- **Playwright se congelaba al cambiar de página.** Chromium sin pantalla deja de
  producir fotogramas tras una transición entre documentos (`@view-transition`
  en `global.css`). En los e2e se apaga solo esa función.
