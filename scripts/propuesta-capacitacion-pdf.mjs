// Guarda /propuesta/capacitacion-ia como PDF en hojas carta, el que descarga la
// propia página. Volver a correrlo cada vez que cambie la propuesta
// (src/data/propuesta-capacitacion.ts): el PDF es una copia y no se actualiza solo.
//
// Uso, con el servidor de desarrollo corriendo:
//   npm run propuesta:pdf
//   BASE=http://localhost:4400 npm run propuesta:pdf
//   npm run propuesta:pdf -- otra/ruta.pdf     # deja el publicado como está

import { mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const BASE = (process.env.BASE ?? 'http://localhost:4321').replace(/\/$/, '')
const publicado = fileURLToPath(new URL('../public/propuesta/capacitacion-ia.pdf', import.meta.url))
const destino = process.argv[2] ? resolve(process.argv[2]) : publicado

// Sin este ajuste, Chromium sin pantalla redondea el ancho de cada letra a
// píxeles enteros y el PDF sale con espacios disparejos entre palabras.
const navegador = await chromium.launch({ args: ['--font-render-hinting=none'] })
try {
  // Con movimiento reducido la página no monta animaciones: se imprime el estado
  // final y no un cuadro a medio camino.
  const pagina = await navegador.newPage({ viewport: { width: 816, height: 1056 }, reducedMotion: 'reduce' })
  const respuesta = await pagina.goto(`${BASE}/propuesta/capacitacion-ia`, { waitUntil: 'load' })
  if (!respuesta?.ok()) throw new Error(`La página respondió ${respuesta?.status()}`)

  await pagina.emulateMedia({ media: 'print' })
  // La barra de herramientas de Astro en desarrollo saldría impresa. Se tapa con
  // CSS y no se quita: se monta sola un momento después de cargar la página.
  await pagina.addStyleTag({ content: 'astro-dev-toolbar { display: none !important }' })
  await pagina.evaluate(() => document.fonts.ready)

  // Con más texto una hoja se desborda sin avisar: el PDF sale igual, con un
  // renglón suelto en una página de más. El límite es el margen de abajo y no el
  // borde de la hoja: antes de salirse, la última tarjeta ya tapa el pie.
  const sobras = await pagina.$$eval('.hoja', (hojas) =>
    hojas.map((h) => {
      const limite = h.getBoundingClientRect().bottom - parseFloat(getComputedStyle(h).paddingBottom)
      const fondos = [...h.children].filter((e) => !e.matches('.pie')).map((e) => e.getBoundingClientRect().bottom)
      return Math.round(Math.max(...fondos) - limite)
    }),
  )
  if (!sobras.length) throw new Error('La página no tiene hojas: ¿es la propuesta?')
  sobras.forEach((sobra, i) => {
    if (sobra > 0) throw new Error(`El contenido se pasa de la hoja ${i + 1} por ${sobra}px: hay que acortar textos.`)
  })

  await mkdir(dirname(destino), { recursive: true })
  await pagina.pdf({ path: destino, preferCSSPageSize: true, printBackground: true, tagged: true })
  console.log(`Escrito ${destino}`)
} finally {
  await navegador.close()
}
