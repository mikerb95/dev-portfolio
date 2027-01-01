// Quién mira el panel, para la ayuda. No es un permiso: eso lo decide el
// middleware antes de que la página exista.

import type { ContextoAyuda } from '../tipos'

const contexto = (rol: 'admin' | 'pin' | 'demo', soloLectura = false): ContextoAyuda => ({
  superficie: 'admin',
  idioma: 'es',
  usuario: rol,
  rol,
  soloLectura,
  // Lo que un visitante avanzó en la demo no tiene por qué recibir al siguiente.
  efimero: soloLectura,
})

export const CONTEXTO_ADMIN = contexto('admin')
export const CONTEXTO_PIN = contexto('pin')
export const CONTEXTO_DEMO = contexto('demo', true)
