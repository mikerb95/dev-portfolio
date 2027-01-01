# Plan: Vencimientos, la vista única de lo que puede fallar por una fecha

Plan vivo. Se actualiza al implementar.

**Estado al 31 dic 2026:** construido y probado en local. Sin probar todavía: un
aviso real en el celular y el registro de dominios con los dominios de verdad.

`/admin/vencimientos` reemplaza a `/admin/domains`, que ahora redirige. No hay
tablas nuevas, ni librerías nuevas, ni gasto de IA.

## 1. Qué estaba mal

| Antes | Por qué era un problema |
|---|---|
| La página solo veía dominios | Lo demás que vence (servicios, llaves, certificados, cobros, entregas) estaba en siete pantallas distintas |
| La fecha de un dominio solo se consultaba a mano | Un dominio renovado seguía saliendo como vencido, y uno mal anotado nunca avisaba |
| El certificado avisaba desde los 30 días | El alojamiento lo renueva entre 30 y 14 días antes: el aviso llegaba cuando todo iba bien |
| Servicios, llaves y cuentas de cobro no avisaban | Se enteraba uno al abrir la página, o al dejar de funcionar algo |
| El aviso sonaba a las 3 de la mañana | A esa hora se silencia, y al despertar ya no se mira |
| Nadie decía qué NO se estaba vigilando | Un sitio sin monitor se veía igual que uno sano |

## 2. Decisiones

| Decisión | Qué se eligió | Por qué |
|---|---|---|
| Pieza central | Horizonte: una línea por proyecto y todo caminando hacia hoy, con el tiempo adelantable | Muestra qué viene y qué pasaría si nadie hace nada, no solo un número de días |
| Alcance | Todo lo de proyectos: dominios, certificados, sitios caídos, servicios, llaves, cobros, entregas y seguimientos | Una lista de avisos que no lo tiene todo obliga a revisar las otras |
| Avisos | Un solo mensaje al día, al celular a las 8 a. m., y solo cuando algo empeora | Repetir lo mismo cada mañana enseña a ignorarlo |

## 3. Qué avisa y cuándo

Las reglas viven en `src/lib/vencimientos/reglas.ts` y las usan el chequeo
diario, la página, el inicio del panel, el asistente y el simulador. Los días son
de calendario en Colombia.

| Qué | Entra en la lista | Urgente | Avisa al celular |
|---|---|---|---|
| Dominio, servicio, llave | 30 días antes | 7 días antes | Sí, al entrar, al volverse urgente y al vencer |
| Servicio que se cobra cada mes | 7 días antes | 2 días antes | Solo si no se cobra solo |
| Certificado | Con menos de 14 días | 7 días antes | Sí, desde `uptime-check` |
| Sitio | Al caerse o responder lento | - | Al caerse, desde `uptime-check` |
| Cuenta de cobro | 3 días antes del plazo | El día del plazo | Al pasarse del plazo |
| Entrega (hito) | 7 días antes | 2 días antes | No, solo se ve aquí |
| Seguimiento | 2 días antes | El mismo día | No, solo se ve aquí |

- Una cuenta de cobro sin fecha límite cuenta **30 días desde que se envió**.
- Lo que se cobra solo cada mes o cada año corre su fecha al siguiente cobro: la
  anotada se queda vieja apenas pasa el primero.
- Las facturas del portal no las repite este chequeo: ya las avisa
  `invoices-overdue`, que además le escribe al cliente.
- El texto del aviso no lleva nombre del cliente ni monto: pasa por un servidor
  de terceros.

## 4. Qué hace el chequeo diario

`GET /api/cron/domain-check` (3 a. m. de Colombia; conserva el nombre para no
cortar su bitácora ni la vigilancia de silencio). La lógica está en
`src/lib/vencimientos/chequeo.ts`:

1. Le pregunta al registro la fecha de los dominios que toca: a diario si vencen
   en 45 días o menos, cada semana los demás. Si la fecha es otra, la corrige.
2. Lee servicios, llaves y cuentas. **Si una lectura falla, se detiene**: seguir
   borraría la memoria de lo ya avisado y al otro día se repetiría todo.
3. Decide qué empeoró desde el último aviso y manda un solo mensaje, pidiéndole a
   ntfy que lo entregue a las 8 a. m.
4. Guarda lo avisado **después** de enviar. Si ningún canal lo entregó, no se
   guarda, y al día siguiente lo vuelve a intentar.

Los certificados no pasan por aquí: los mira `uptime-check` en cada sondeo, con la
misma tabla de umbrales y la misma espera hasta las 8 a. m. Una caída no espera.

## 5. Las piezas de la página

| Pieza | Qué muestra | Componente |
|---|---|---|
| Resumen | Cuántas cosas hay por atender, por cuál empezar y si los avisos están conectados | `Resumen.astro` |
| Atender primero | Hasta seis tarjetas, de lo más grave a lo menos, con una mecha que se quema según el plazo y el botón que lo resuelve | `Atender.astro`, `Franja.astro` |
| Horizonte | Todo lo que vence por proyecto, acercándose a hoy; al adelantar el tiempo corre las reglas reales y un celular muestra los avisos que llegarían | `Horizonte.astro` |
| Puntos ciegos | Qué dominio, certificado, sitio o pago no vigila nadie, y cómo taparlo | `Cobertura.astro` |
| Si un dominio se vence | Las etapas de un dominio vencido, con sus fechas | `VidaDominio.astro` |
| Lista | Lo mismo en renglones, con filtros; aquí se cambian las fechas | `Lista.astro` |
| Anotar | Un dominio, una llave o un servicio, con la vista previa de qué días avisará | `Anotar.astro` |

Todo elemento con explicación abre una ficha al pasar el cursor, al enfocarlo con
el teclado o al tocarlo: qué es, cómo está el caso concreto, qué hacer, y una
escena animada. Las escenas (`ui/escenas.ts`) se descargan al abrir la primera.

El simulador **no imita** las reglas: ejecuta `avisosDelDia`, la misma función del
chequeo, día por día (`simulacion.ts`).

## 6. Dónde queda cada dato

| Dato | Dónde |
|---|---|
| Dominios, servicios y llaves | `project_services`; una llave es la categoría `token`. Se guarda su nombre y su fecha, **nunca la llave**: el formulario rechaza lo que parezca una |
| Último aviso enviado de cada cosa | `app_settings`, claves `domain_alert:<id>`, `service_alert:<id>`, `token_alert:<id>`, `invoice_alert:<id>` y `ssl_alert:<id>` |
| Lo último que dijo el registro | `app_settings`, una sola fila (`dominios_rdap`) |

Todo sale de tablas de pocas filas. Nada recorre `monitor_checks`.

## 7. Lo que se decidió al construir

- **El orden es por gravedad, no por fecha.** Un sitio caído va antes que una
  cuenta atrasada aunque la cuenta lleve más días.
- **Un dato que no se pudo leer se dice.** En una página que existe para avisar,
  un hueco en silencio se lee como "todo bien".
- **El mismo dominio anotado dos veces cuenta una vez**, y un sitio se asigna al
  proyecto activo que lo tenga enlazado.
- **Lo pausado a propósito no es un hueco**, pero tampoco cuenta como vigilado.
- **En la demo no se escribe nada**: sin botones de acción y sin enlaces hacia
  páginas vetadas.
- **El enlace al registrador solo sale cuando es seguro.** Con un mayorista no se
  sabe a qué revendedor se le compró, y mandar al sitio equivocado es peor.

## 8. Cómo se comprueba

| Qué | Dónde |
|---|---|
| Reglas, avisos, simulación, posiciones, puntos ciegos, formulario | `tests/vencimientos.test.ts` |
| El chequeo completo contra una base real, con un registro simulado | `tests/vencimientos-chequeo-db.test.ts` |
| Página, simulador, teclado, guardar, sin JavaScript y demo | `e2e/vencimientos.spec.ts` |

## 9. Pendiente

- Recibir un aviso real: botón «Probar aviso» en la página.
- Ver la respuesta del registro con los dominios reales: la primera corrida del
  chequeo los consulta todos.
