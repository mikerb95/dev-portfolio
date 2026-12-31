// Una silueta por tipo, en 24x24 y a trazo. Módulo PURO: las pinta el servidor
// y también el navegador en las fichas. La forma dice QUÉ es; el color queda
// libre para decir solo una cosa, cómo está.
import type { Tipo } from './tipos'

export const ICONO_TIPO: Record<Tipo, string> = {
  dominio: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M2 12h20 M12 2a15 15 0 0 1 0 20 M12 2a15 15 0 0 0 0 20',
  certificado: 'M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4 M12 15v2.5',
  sitio: 'M2 12h4l3-8 5 16 3-8h5',
  servicio: 'M2.5 6h19v12.5h-19z M2.5 10.5h19 M6.5 14.8h4',
  llave: 'M21 2l-2 2 M11.4 11.6a5.5 5.5 0 1 1-7.8 7.8 5.5 5.5 0 0 1 7.8-7.8z M11.4 11.6l8.1-8.1 M15.5 7.5l3 3L22 7l-3-3',
  cobro: 'M5 2v20l2.5-1.5L10 22l2-1.5L14 22l2.5-1.5L19 22V2z M9 8h6 M9 12.5h6',
  hito: 'M5 22V3 M5 4h13l-3 4.2L18 12.5H5',
  seguimiento: 'M21 11.5a8.4 8.4 0 0 1-12.2 7.5L3 21l2-5.8A8.4 8.4 0 1 1 21 11.5z',
}

export const ICONO = {
  comprobar: 'M3 12a9 9 0 0 1 15.7-6L21 8 M21 3v5h-5 M21 12a9 9 0 0 1-15.7 6L3 16 M3 21v-5h5',
  salir: 'M7 17 17 7 M8 7h9v9',
  fecha: 'M4 5h16v16H4z M4 10h16 M8 2.5V6 M16 2.5V6',
  mas: 'M12 5v14 M5 12h14',
  play: 'M7 4.5v15l12-7.5z',
  pausa: 'M8 5v14 M16 5v14',
  volver: 'M3 12a9 9 0 1 0 3-6.7L3 8 M3 3v5h5',
  campana: 'M6 9a6 6 0 0 1 12 0c0 6 2.5 7 2.5 7h-17S6 15 6 9z M10 20a2.2 2.2 0 0 0 4 0',
  bien: 'M5 12.5l4.5 4.5L19 7.5',
  mal: 'M6 6l12 12 M18 6 6 18',
  correo: 'M3 5h18v14H3z M3 6l9 7 9-7',
  celular: 'M7 2h10v20H7z M11 18.5h2',
} as const
