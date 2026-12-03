/** Número de WhatsApp comercial (formato internacional, sin + ni espacios). */
export const WHATSAPP_NUMERO = '5491151407693'

/** Link general de WhatsApp: lo usan todos los botones de WhatsApp de la web. */
export const WHATSAPP_URL =
  'https://api.whatsapp.com/send?phone=5491151407693&text=Hola,%20vengo%20de%20la%20web%20y%20quiero%20m%C3%A1s%20informaci%C3%B3n%20sobre%20https://solaresdedonato.com.ar/'

/** Saludo con el que arrancan los mensajes que mandan los formularios de la web. */
export const SALUDO_WEB = 'Hola! Vengo de la WEB...'

/** Arma el mensaje de un formulario: el saludo y después una línea por cada dato completado. */
export function mensajeDesdeWeb(lineas: Array<string | null | undefined | false>): string {
  return [SALUDO_WEB, ...lineas.filter((l): l is string => Boolean(l && l.trim()))].join('\n')
}

/** Abre el chat de WhatsApp comercial con el mensaje ya escrito. */
export function abrirWhatsApp(mensaje: string) {
  const url = `https://api.whatsapp.com/send?phone=${WHATSAPP_NUMERO}&text=${encodeURIComponent(mensaje)}`
  // Sin 'noopener' en las opciones: con él, window.open siempre devuelve null y no se podría
  // saber si el navegador bloqueó la pestaña. Se corta el vínculo a mano.
  const ventana = window.open(url, '_blank')
  if (ventana) ventana.opener = null
  // Si el navegador bloquea la pestaña nueva (pasa en algunos celulares), se abre en la misma.
  else window.location.href = url
}
