// Pone los estilos de la ayuda cuando llega el módulo que los usa.
//
// Con un `import './ayuda.css'` normal, Astro ve que la página puede llegar a ese
// archivo y lo enlaza en el `<head>`, aunque el módulo sea diferido: todo el que
// abre el portal bajaría los estilos de una ayuda que quizá nunca use. Con
// `?inline` el CSS viaja dentro del propio módulo.
//
// Los dibujos también se prueban en Node, donde no hay página que vestir.

export function ponerEstilos(css: string): void {
  if (typeof document === 'undefined') return
  const s = document.createElement('style')
  s.textContent = css
  document.head.append(s)
}
