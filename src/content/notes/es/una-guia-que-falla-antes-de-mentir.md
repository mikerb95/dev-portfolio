---
title: Una guía que falla antes de mentir
description: Le puse ayuda paso a paso a todo el sitio. Escribirla fue lo fácil; lo difícil es que dentro de seis meses siga señalando botones que existen.
date: 2026-12-31
tags: [producto, testing, accesibilidad, astro]
lang: es
translationOf: a-guide-that-fails-before-it-lies
decision:
  problem: "Una guía envejece en silencio: cambia un botón y ella sigue señalando el de antes."
  rejected: "Una librería de tours, o videos y capturas"
  chosen: "Recorridos como datos, y una prueba que los compara con cada pantalla"
---

Hay tareas de mi panel que hago una vez al mes: sacar una cuenta de cobro, dar un PIN, comprobar un respaldo. Un mes alcanza justo para olvidarlas. A mis clientes les pasa algo parecido con su portal, y a quien entra al laboratorio le hablo de entropía sin preguntarle si sabe qué es.

Así que le puse ayuda a todo el sitio: recorridos que señalan en la pantalla real qué tocar, y fichas que explican un término al pasar el cursor. Son más de cincuenta recorridos. Con esa cantidad, el problema deja de ser escribirlos.

## Lo que se daña no avisa

Un manual con capturas viejas se nota: la captura no se parece a la pantalla. Una guía interactiva es peor. Ilumina con toda seguridad un lugar donde ya no hay nada, o el botón de al lado, y quien la sigue piensa que el error es suyo.

Las librerías de tours resuelven el globo, la sombra y la flecha. Ninguna responde la pregunta que me importaba: cómo me entero de que un cambio de hoy dañó una guía de hace seis meses.

Por eso cada recorrido es un dato, no un programa. Un paso dice en qué página está, qué señala, qué explica y cuándo se da por hecho:

```ts
{
  pagina: '/admin/cuentas-cobro',
  objetivo: '#concept',
  titulo: 'Concepto',
  avanza: { tipo: 'lleno', selector: '#concept' },
}
```

Y como es un dato, se puede revisar sin abrir un navegador. Una prueba lee el código de cada página y busca ahí lo que cada paso señala. Si alguien le cambia el nombre a un campo, falla antes de publicar, con el recorrido y el paso escritos en el mensaje. La misma prueba revisa que ninguna ficha se quede sin término, que ningún texto sea más largo de lo que cabe en un celular y que nada exista en español y falte en inglés.

## Espera, no empuja

La guía avanza cuando la persona hace lo que tocaba: escribió el nombre, abrió la ventana, guardó. «Siguiente» queda para los pasos que son solo de leer.

Lo que nunca hace es actuar por ella. No marca una casilla, no acepta una propuesta, no paga y no envía. En el laboratorio llega hasta el consentimiento y espera; en una propuesta, la casilla que dice «acepto este valor» la marca quien acepta. Una ayuda que hace clic por ti en el lugar donde te comprometes deja de ser ayuda.

## Debajo de una ventana modal no existe nada

La primera versión se veía perfecta y no servía. Al abrir una ventana con `<dialog>`, el navegador vuelve inerte todo lo que queda por fuera: el globo de la guía seguía ahí, visible, y no se podía tocar.

No hay `z-index` que arregle eso, porque la ventana vive en una capa aparte. La salida fue mudarse: cuando se abre una ventana, la guía entra en ella, y en el mismo instante. Si espera un fotograma, la tecla Escape cierra la ventana en vez de la guía.

## Explicar con tus números

Una ficha que dice «el presupuesto de error es el tiempo que un servicio puede fallar» es un diccionario. La de este sitio lee la cifra que tiene al lado y agrega: «aquí todavía quedan 40 min». El texto es el mismo para todos; la frase que de verdad enseña sale de lo que la persona está mirando.

Lo mismo con los dibujos. El que explica cómo se reduce la multitud con cada señal del navegador hace la cuenta, no la ilustra. Los que usan datos inventados lo dicen.

## Pesa cuando se usa

Al abrir una página se descarga solo un oyente de menos de 3 KB. Los textos, los dibujos y el motor llegan con el primer interés: un cursor que se acerca, un toque, una tecla. Si esa descarga falla, la página queda como estaba. La ayuda es prescindible por diseño: nada del sitio la necesita para funcionar.

## Lo que encontró por el camino

Para probarla de verdad hice cada tarea siguiendo solo lo que decía el globo, llenando los formularios. Aparecieron cosas que no tenían nada que ver con la ayuda:

- Crear una factura sin elegir proyecto fallaba. El «ninguno» llegaba al servidor como `null`, y en JavaScript `Number(null)` es 0: un entero perfectamente válido que no corresponde a ningún proyecto.
- La demo tenía fechas fijas. A los pocos días de sembrarla, «últimas 24 horas» salía vacío y la guía señalaba pantallas sin nada.
- Con el teclado, una ficha se abría y se cerraba sola. El navegador desplazaba la página para traer el término enfocado, y la ficha entendía ese movimiento como que la persona se iba.

Ninguna salió en las pruebas que ya tenía. Salieron de hacer la tarea completa, en orden, como alguien que llega por primera vez. Escribir una guía obliga a eso, y sospecho que es la mitad de su valor.

## Lo que todavía no sé

No la he probado en Safari, y el recorrido de dos aparatos lo hice con dos navegadores separados, no con un celular en la mano. Tampoco mido en qué paso se rinde la gente: haría falta guardar conteos, y prefiero esperar a tener una pregunta concreta antes de recoger un dato más.
