# Plan: skill `micro-siem` (el observatorio de seguridad, instalable en cualquier proyecto)

Plan vivo. Se actualiza al implementar: fases marcadas ✅ y decisiones nuevas
documentadas aquí, no en un documento aparte.

Convierte el micro-SIEM de este sitio (`docs/plan-security-observability.md`) en
una skill de Claude que lo instala en otro proyecto, con su base de datos y su
lenguaje, y que al invocarla **pregunta** si ese proyecto quiere reportar sus
anomalías críticas a codebymike. La parte de recibir esos reportes continúa
`docs/plan-siem-multiproyecto.md`, que sigue siendo la referencia de la ingesta.

**Estado al 28 dic 2026.** Existen en código: el motor corregido (Fase 1), su
versión portable **solo en JavaScript** (parte de la 2) y la recepción del nivel
"solo aviso" (parte de la 4). **No existen**: los motores de Python y Java, los
adaptadores de la tabla de §4 y la skill.

Este repositorio es público: aquí se habla de tipos de proyecto. Qué sitio tiene
instalado qué, o qué le falta, no se escribe en este archivo.

## 1. Qué es y qué no es

Es **detección y respuesta dentro de la aplicación**: ve cada petición con el
contexto de la app (sesión, cliente, ruta real), decide en el momento y deja
rastro. En la industria el pariente más cercano es OWASP AppSensor, y en producto
Arcjet o Aikido Zen.

No es un SIEM completo, y la skill lo dice al presentarse: no reúne registros de
servidores, red ni equipos, no correlaciona fuentes distintas y no reemplaza un
WAF ni una revisión de seguridad. Venderlo como más que eso sería la misma
mentira que evita la vitrina de `/security`.

| Frente a | Ellos tienen | Aquí se aprovecha |
| --- | --- | --- |
| Datadog, Wazuh, Elastic | Muchas fuentes, correlación, retención larga | La idea de reglas como datos (Sigma) y de sumar riesgo por origen antes de avisar |
| CrowdSec | Reputación de IP compartida entre miles de sitios | Lo mismo en pequeño, entre proyectos propios (RF-611, después) |
| Arcjet, Aikido Zen | Mantenimiento de firmas y panel alojado | Integración en el código, sin cuenta ni pago ni enviar tráfico afuera |
| OWASP AppSensor | Catálogo de señales de la propia app | Señales de negocio: fuerza bruta, enumeración, permisos ajenos |

### Skills que ya existen

Ninguna de las revisadas instala un sistema propio dentro de la app con reporte
opcional. Tres aportan ideas; ninguna se instala ni se copia tal cual:

- `briiirussell/cybersecurity-skills` (MIT), `log-watch`: detecciones con
  umbrales explícitos y la advertencia de tratar los registros como **texto
  hostil** cuando los lee una IA. Se adoptan las dos cosas.
- `arcjet/skills` (Apache-2.0): el flujo de detectar el lenguaje, cargar solo la
  referencia de ese framework y **verificar con una petición real**. Es la
  estructura que se sigue. Su motor exige cuenta en su servicio.
- `mukul975/Anthropic-Cybersecurity-Skills` (Apache-2.0): alertas por riesgo
  acumulado y honeytokens. Se toman las ideas; el paquete no se instala, porque
  trae cientos de skills de calidad dispareja y una marcada como riesgosa.

## 2. Decisiones de Mike (28 dic 2026)

1. **Corregir primero este micro-SIEM**, y solo entonces copiarlo a otros.
2. **Tres niveles de reporte** a codebymike (§5).
3. **Todos los stacks desde la primera versión**, no por tandas (§4).

## 3. Fases

- ✅ **Fase 1** (28 dic 2026): corregir el motor en este repo. Detalle en §6.
- **Fase 2**: motor portable y adaptadores para todos los stacks (§4), con el
  mismo archivo de casos corriendo en cada lenguaje. ✅ JavaScript
  (`npm run micro-siem:build`); faltan Python, Java y los adaptadores.
- **Fase 3**: la skill (§7) en `~/.claude/skills/micro-siem/`.
- **Fase 4**: el reporte a codebymike (§5): ingesta, alta de proyectos y vista en
  `/admin/security`. Cubre las fases 3 a 5 de `plan-siem-multiproyecto.md`.
  ✅ Nivel "solo aviso" (migración `0053`); falta "con detalle".
- **Fase 5**: piloto en un proyecto real, una semana solo observando. Hasta que
  termine, la skill se considera sin probar fuera de casa.
- **Fase 6**: artículo en `/notes` como caso de estudio.

Las fases 2 y 3 sirven sin la 4: un proyecto que elige no reportar nada tiene el
sistema completo. La 4 no bloquea a las demás.

## 4. Fase 2: motor portable

### Qué se comparte y qué se escribe por stack

```
reglas (datos)  +  casos de prueba (JSON)     ← una sola fuente, este repo
        │
        ├─ motor TypeScript  → Next, Astro, Express, Lambda, funciones de Vercel
        ├─ motor Python      → FastAPI, Flask, Django
        └─ motor Java        → Spring Boot
                │
        almacén: libSQL · Postgres · MySQL · Prisma
```

- **Reglas**: `REGLAS` de `src/lib/security/classify.ts` ya son datos (campo,
  patrones, severidad y si bloquea) y usan solo expresiones regulares que se
  comportan igual en JavaScript, Python y Java. Un script las exporta a JSON.
- **Casos**: `tests/fixtures/micro-siem-casos.json`. Un motor nuevo no se da por
  bueno hasta pasar **todos**, también los visitantes legítimos. Es lo que evita
  que tres motores acaben siendo tres sistemas distintos.
- **Configuración por proyecto**: rutas propias que se parecen a un ataque,
  señuelos, reglas apagadas y reglas extra. Ya existe: `crearClasificador`.

### Adaptadores

| Stack | Dónde se engancha | Cuidado propio |
| --- | --- | --- |
| Next.js | `proxy.ts` (o `middleware.ts` en versiones viejas) | Detectar la versión; las páginas estáticas no pasan por ahí |
| Astro SSR | `src/middleware.ts` | Las prerenderizadas las sirve el CDN |
| Express | Middleware antes de las rutas | `trust proxy` bien puesto o la IP será la del balanceador |
| FastAPI, Flask, Django | Middleware ASGI o WSGI | Tareas en segundo plano para no esperar la escritura |
| Spring Boot | Filtro antes del de Spring Security | Que el propio firewall de Spring no corte antes de registrar |
| AWS Lambda | Envoltura del handler, o autorizador | La IP viene en el contexto del evento, no en una cabecera |
| Apps móviles | **En el backend que consumen**, no en el celular | La app solo manda señales puntuales; todo lo que llega de ella es falsificable |
| Sitios estáticos | Función o WAF de la plataforma, si la hay | Sin servidor no hay sensor: la skill lo dice en vez de instalar algo que no ve nada |

Lo que en este sitio pone Vercel (IP real, país, mantener viva la función) pasa a
ser una pieza por plataforma. La **IP de origen es la decisión más delicada**:
leer `x-forwarded-for` sin saber qué proxy lo escribió deja que cualquiera haga
bloquear la dirección de otro. Sin proxy de confianza configurado se usa la IP de
la conexión y no se activa el bloqueo.

### Detecciones que este sitio no tiene y el portable sí debería

- Ráfaga de 404 de un mismo origen, sin contar lo que pidió una página propia.
- Fuerza bruta y enumeración en el login de la app.
- Cabecera interna de Next usada para saltarse el middleware (CVE-2025-29927).
- Inspección del cuerpo, opcional y por endpoint. Hoy no se inspecciona ninguno.

## 5. Fase 4: el reporte a codebymike

### Los tres niveles

La skill pregunta esto en lenguaje simple, sin marcar ninguno como recomendado:

| Nivel | Qué sale del proyecto | Para qué sirve |
| --- | --- | --- |
| **Nada** (si no hay respuesta) | Nada. El código de envío **no se instala** | Proyectos que no comparten información fuera de su red |
| **Solo aviso** | Tipo de anomalía, gravedad y hora. Sin IP ni rutas | Que Mike sepa que algo pasa y escriba |
| **Con detalle** | Lo anterior más la IP y la ruta de los orígenes críticos | Dar soporte sin pedir acceso al servidor |

"No se instala" es literal: no queda una bandera apagada que un cambio de
variables encienda. Subir de nivel exige volver a correr la skill; bajar o cortar
se hace quitando una variable, sin tocar código. Nunca se envían cuerpos de
peticiones, cookies, credenciales ni datos de usuarios, en ningún nivel.

### Quién autoriza

En un proyecto de un cliente **autoriza el cliente, por escrito**, no quien
ejecuta la skill. La skill deja un texto corto para firmar: qué se envía, para
qué, por cuánto tiempo, cómo se revoca y en cuánto responde el soporte. La
Superintendencia de Industria y Comercio trata la IP como dato personal y pide
reportar incidentes en plazos cortos: antes de usarlo con un cliente real, el
texto lo revisa un abogado.

### Riesgos que trae

- **codebymike pasa a guardar el mapa de debilidades de todos.** Por eso: secreto
  por proyecto en la bóveda, detalle con retención corta (30 días) y ninguna
  vista pública que diga qué proyectos están vigilados.
- **Una sola cuota.** La cuenta de Vercel es compartida y corta en vez de cobrar.
  Se envían solo anomalías ya resumidas, no peticiones; un proyecto bajo ataque
  no puede gastar más por ser atacado (tope de envíos por hora en el origen).
- **Si codebymike cae, el proyecto sigue igual**: detecta, bloquea y avisa por su
  cuenta. El reporte es una copia, no una pieza del camino.
- **Un proyecto comprometido puede mentir**, pero solo sobre sí mismo: firma con
  su propio secreto y nada de lo que envía bloquea a nadie en otro sitio.

### La recepción, como quedó

`POST /api/security/ingest`, hermana de la de cómputo: firma HMAC con clave por
proyecto, cinco minutos de ventana contra repeticiones, tope de tamaño antes de
leer y 20 avisos por hora y proyecto. El cuerpo es `{ id, tipo, gravedad, hora }`,
con cabeceras `x-siem-project`, `x-siem-timestamp` y `x-siem-signature`.

- Los tipos son una **lista cerrada** (`src/lib/security/reporte.ts`) y la tabla
  no tiene dónde guardar una IP, una ruta ni un texto. Si un proyecto manda de más
  por error, se descarta.
- El `id` lo pone el origen y hace el aviso idempotente: puede reintentar sin que
  el celular suene dos veces. Si este lado falla responde 503, y el origen guarda
  el aviso y lo reintenta.
- La clave se genera, cambia o pausa en `/admin/security`, sección "Otros
  proyectos". Se muestra una sola vez.

## 6. Fase 1: qué se corrigió en este sitio ✅

Lo que habría heredado cada proyecto. Todo con pruebas; ver RF-601, RF-602,
RF-604, RF-605 y RF-614.

1. **Clasificador.** Decide sobre la petición ya descifrada y sobre las cabeceras
   que un atacante usa para inyectar. Distingue lo que **bloquea** de lo que solo
   se **observa**, para que un enlace viejo no deje a un cliente fuera una
   semana. Con los 236 casos escritos para esto, el anterior detectaba 51 de 144
   ataques y habría bloqueado a 10 de 77 visitantes legítimos; el actual, 144 y
   0. Son casos propios, y el motor se ajustó contra ellos: sirven para no
   retroceder, no para prometer una tasa de detección en la calle.
2. **IPv6 por red.** Quien ataca por IPv6 estrena dirección en cada petición.
   Bloqueo, historial, límites de tasa y conteos van ahora por /64.
3. **Anomalías que no avisaban.** Se evaluaba la hora cerrada anterior, así que
   un ataque podía tardar más de una hora en existir; una categoría sin historia
   o siempre en calma no podía disparar nunca; y una anomalía abierta callaba las
   de cualquier otra categoría. Ahora: últimos 60 minutos corridos, ceros donde no hubo nada,
   umbral absoluto sin historia y silencio por categoría, que se rompe si el
   ataque triplica lo ya avisado.
4. **Rastro que se perdía.** Dos acciones de auditoría en el mismo segundo
   quedaban en una; una ráfaga contaba golpes de menos. Ahora la auditoría no se
   junta nunca y una ráfaga cuesta dos escrituras, sin importar su tamaño.
5. **Costo.** Un escáner ya bloqueado costaba una consulta y una escritura por
   golpe. El historial de anomalías se lee con índice (migración `0052`).
6. **Sal de los hashes.** Se leía de una sola fuente de entorno y podía llegar
   vacía. Ahora se lee con `serverEnv`, en el momento de usarla.

### Consecuencias a tener en cuenta

- El hash de una IP cambia cuando la sal pasa a aplicarse: los orígenes de antes
  y de después del despliegue no se cruzan entre sí en las vistas por hash.
- En IPv6, bloquear una red bloquea a todos los que están detrás de ella: en una
  casa, la casa. Es la unidad que asigna un proveedor a un cliente.

### Límites que siguen

- El cuerpo de las peticiones no se inspecciona.
- El piso para avisar de un pico se eligió con una sola semana de tráfico real.
  Revisarlo tras un mes.

## 7. Fase 3: la skill

Misma forma que `chat-ia`, `panel-ia` y `guia-panel`: `SKILL.md` corto y el
detalle en `references/`, que se lee solo cuando toca (un proyecto en Python no
carga lo de Java).

```
~/.claude/skills/micro-siem/
├── SKILL.md
├── references/   preguntas · arquitectura · un archivo por stack · almacenes ·
│                 reporte · operación · errores conocidos · plan del proyecto
└── assets/       motores · reglas.json · casos.json · migraciones · texto de autorización
```

El recorrido, en orden:

1. **Mirar el repo antes de preguntar**: lenguaje, framework, base de datos,
   dónde está desplegado, si ya hay algo parecido instalado.
2. **Preguntar** en lenguaje simple: nivel de reporte (§5), quién autoriza, a
   dónde llegan los avisos, si hay panel donde poner la vista, cuánto se guarda.
3. **Escribir el plan de ese proyecto** en su propio repo y esperar un sí.
4. **Instalar en modo observación**: registra y avisa, no bloquea a nadie.
5. **Probar con peticiones reales**: un ataque queda registrado, una visita
   normal no, y con la base caída el sitio responde igual.
6. **Ofrecer el bloqueo días después**, con los datos de esos días a la vista. Se
   activa solo si nadie legítimo habría quedado fuera y si el dueño no puede
   bloquearse a sí mismo (sesión, IPs propias, vía de recuperación escrita).

Reglas fijas, aprendidas aquí y sin preguntar: si el sensor falla, la petición
sigue; todo bloqueo vence; la auditoría no es amenaza; nada público dice qué
regla saltó; y los registros son texto hostil si los lee una IA.

La skill no despliega, no hace commits y no aplica migraciones sin permiso.

### Lo aprendido al instalarlo a mano la primera vez

Para que la skill lo traiga resuelto:

- **La consulta de la dirección lleva datos personales** más seguido de lo que
  parece (documentos, celulares). Por defecto se guarda solo la ruta, y la consulta
  únicamente en un ataque, con números largos y correos tapados.
- **En sitios estáticos con funciones, el sensor no ve las páginas.** Unas rutas
  trampa en la configuración de la plataforma llevan a una función lo que solo
  piden los escáneres. Una prueba debe comprobar que ninguna tapa una página real.
- **Las señales de la propia app valen más que las firmas**: contraseña mala,
  documento que no existe, y sobre todo una entrada correcta justo después de
  varios fallos. Esa revisión tiene que esperar a que la ráfaga de fallos termine
  de escribirse, o un ataque rápido que acierta pasa inadvertido.
- **Una copia nueva del sitio puede convivir con una pantalla vieja**: el panel no
  debe romperse si la pieza de seguridad no cargó.
- **Poca carga cambia el diseño**: con poco tráfico bastan umbrales fijos por hora
  evaluados al escribir, sin cron ni estadística.

## 8. Fase 5: piloto

- Un proyecto con tráfico real y dueño disponible. Elegido por Mike el 28 dic
  2026; su plan y sus datos viven en su propio repositorio.
- Una semana solo observando. Se mide: visitantes legítimos que habría bloqueado
  (meta: ninguno), ataques vistos, latencia añadida y costo en su base de datos.
- Lo que falle se corrige en la skill, no solo en el proyecto.

## 9. Por decidir

- Cuánto se cobra el soporte y en cuánto se responde. Sin eso, el nivel "con
  detalle" promete algo que no está definido.
- La lista de bloqueo compartida entre proyectos (RF-611) queda fuera de esta
  skill hasta resolver la duda de `plan-siem-multiproyecto.md` §7.
