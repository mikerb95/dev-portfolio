// Tipos de la ayuda guiada (docs/plan-ayuda-guiada.md). Solo formas: los textos
// viven en un archivo por superficie, para que el portal nunca descargue los
// del laboratorio ni al revés.

import type { Locale } from '../../i18n/config'

export type Superficie = 'portal' | 'lab' | 'cliente' | 'admin' | 'publico' | 'ep'

/**
 * `visitante` es quien entra a una página pública: no hay cuenta ni permisos. En
 * el panel, `admin` es la sesión real, `pin` quien entró solo a Cotiza y `demo`
 * quien lo recorre con datos ficticios.
 */
export type RolAyuda = 'owner' | 'member' | 'billing' | 'visitante' | 'admin' | 'pin' | 'demo'

/** Quién mira la pantalla y qué puede hacer en ella. Lo arma el servidor. */
export type ContextoAyuda = {
  superficie: Superficie
  idioma: Locale
  /** Separa el avance de dos personas que comparten navegador. No es un permiso. */
  usuario: string
  rol: RolAyuda
  /** Demo, respaldo o "ver como cliente": se mira, no se guarda nada. */
  soloLectura: boolean
  /** El avance dura lo que la pestaña: en la demo o cuando mira el admin. */
  efimero: boolean
  /** Pantallas de acceso: todavía no hay sesión, así que solo hay fichas. */
  soloPistas?: boolean
}

export type Escena =
  | 'panorama'
  | 'tocar'
  | 'escribir'
  | 'elegir'
  | 'subir'
  | 'leer'
  | 'avanzar'
  | 'correo'
  | 'avisos'
  | 'descargar'
  | 'acceso'
  | 'clave'
  | 'escanear'
  | 'esperar'
  | 'reconocer'
  | 'copiar'
  | 'compartir'
  | 'cifrar'
  | 'sellar'
  | 'sumar'
  | 'vigilar'
  | 'bloquear'
  | 'proyectar'

export type Explicador =
  | 'roles'
  | 'viaje-pago'
  | 'viaje-cobro'
  | 'versiones'
  | 'multitud'
  | 'trazo-canvas'
  | 'onda-audio'
  | 'fuentes'
  | 'cookies-huella'
  | 'mutante'
  | 'repetido'
  | 'cono'
  | 'cupos'
  | 'retencion'
  | 'margen'
  | 'presupuesto'
  | 'percentil'
  | 'vitals'
  | 'latido'

/** Qué cuenta como "ya lo hizo", además de llegar al lugar del paso siguiente. */
export type Avance = {
  /**
   * `clic`: tocó el botón. `lleno`: eligió un valor en el campo. `envio`: envió el
   * formulario, que el navegador solo deja salir si está completo.
   *
   * Los otros dos no los hace un gesto, así que se miran cada tanto. `aparece`: ya
   * se ve algo que antes no. `llega`: la cifra del elemento alcanzó `a`, porque
   * otro aparato hizo su parte.
   */
  tipo: 'clic' | 'lleno' | 'envio' | 'aparece' | 'llega'
  selector: string
  /** Solo `llega`. */
  a?: number
  /** La acción cambia o recarga la página: el cierre se muestra en la siguiente. */
  navega?: boolean
}

export type Paso = {
  /** Ruta sin idioma. `[id]` casa con cualquier segmento. */
  pagina: string
  /** Desde dónde se llega a una página con `[id]`: «Llévame» no puede adivinar el id. */
  desde?: string
  /** Id del panel (dialog, capa, pestaña o formulario) que tiene que estar abierto. */
  panel?: string
  /** Botón que abre ese panel, o enlace que lleva a esa página. */
  abrir?: string
  /** Cómo llegar cuando `abrir` no está a la vista. */
  comoLlegar?: string
  /**
   * `abrir` lo toca la persona y nunca «Llévame»: es un consentimiento, o crea
   * algo. Con esto, `comoLlegar` se dice siempre.
   */
  aMano?: boolean
  /** En qué pantalla se hace: `aqui`, o en `otra` que la persona tiene a mano. */
  donde?: 'aqui' | 'otra'
  /** Qué se ilumina. Siempre por id o `data-*`: por texto o posición se rompe solo. */
  objetivo?: string
  titulo: string
  texto: string
  escena: Escena | Explicador
  /** Texto de muestra de la escena `escribir`. */
  ejemplo?: string
  avanza?: Avance
  roles?: readonly RolAyuda[]
  /** El paso guarda o envía algo. Exige `enLectura`. */
  escribe?: boolean
  /** Qué se dice cuando no se puede guardar (demo, "ver como cliente"). */
  enLectura?: string
  /** El objetivo puede no existir según los datos: se avisa y se pasa al siguiente. */
  opcional?: boolean
  /** El objetivo puede no existir y sin él no hay recorrido: se explica y se cierra. */
  siNoHay?: string
  /** El objetivo sale cuando la persona haga algo: qué decir mientras se espera. */
  mientras?: string
}

export type Recorrido = {
  id: string
  titulo: string
  resumen: string
  roles: readonly RolAyuda[]
  pasos: readonly Paso[]
  /** Con más de treinta recorridos, el panel los reparte por tema en vez de una sola lista. */
  tema?: string
  /** Dónde felicitar cuando el último paso sale de la página (p. ej. al volver de pagar). */
  cierreEn?: string
  /**
   * Solo se ofrece si algo de esto se ve. Hay páginas que cambian con su estado
   * (una propuesta ya aceptada no se puede aceptar) y no con la ruta.
   */
  si?: string
  /** Siempre desde el primer paso, aunque se abra parado en una página del medio. */
  entero?: boolean
  /** Dónde tiene sentido hacerlo: no se sugiere el del celular en un computador. */
  en?: Pantalla
  /** Si esto se ve, seguir ya no sirve: se dice y se ofrece empezar otro recorrido. */
  corta?: { si: string; texto: string; boton: string; recorrido: string }
}

export type Pantalla = 'celular' | 'computador'

export type Datos = Record<string, string | number>

export type Pista = {
  titulo: string
  /** Qué es. */
  que: string
  /** Qué significa aquí, con el dato de la pantalla. Null si no hay dato que decir. */
  aqui?: (d: Datos) => string | null
  /** De dónde leer `texto` en el momento de abrir: hay cifras que cambian solas. */
  lee?: string
  /** Qué puede hacer la persona. */
  hacer?: string
  explicador?: Explicador
  /** Parte de la página que se ilumina mientras la ficha está abierta. */
  resalta?: string
  /** Recorrido que enseña a hacerlo. */
  recorrido?: string
  /** Quién ve la pantalla donde está: el buscador no ofrece lo que no le toca. */
  roles?: readonly RolAyuda[]
}

/** Un pedazo de pantalla en el mapa «¿Qué es cada cosa?». */
export type Zona = {
  pagina: string
  selector: string
  titulo: string
  texto: string
  roles?: readonly RolAyuda[]
}

/** Lo que una superficie entrega al motor. */
export type AyudaSuperficie = {
  recorridos: readonly Recorrido[]
  pistas: Readonly<Record<string, Pista>>
  zonas: readonly Zona[]
  /** Título de los recorridos que no pasan por esta pantalla. */
  resto: string
  /**
   * Ventanas hechas con un `<div>` y no con `<dialog>`: su id y el botón que las
   * cierra. Tapan la página igual, pero el navegador no avisa que se abrieron.
   */
  capas?: Readonly<Record<string, string>>
  /** A quién acudir cuando la ayuda no alcanza. */
  contacto: (rol: RolAyuda) => { texto: string; href: string }
}
