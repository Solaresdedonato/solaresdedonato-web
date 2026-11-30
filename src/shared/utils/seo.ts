import { useEffect } from 'react'

/** Dominio público de la web. Al conectar solaresdedonato.com.ar, cambiarlo acá (y en index.html,
 *  public/robots.txt y public/sitemap.xml). */
export const SITIO_URL = 'https://solaresdedonato-web.vercel.app'

interface MetaDePagina {
  titulo: string
  descripcion: string
  /** Ruta de la página, empezando con "/" (ej. "/desarrollos/julian-alvarez"). */
  ruta: string
}

function setMeta(selector: string, atributo: 'name' | 'property', clave: string, valor: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(atributo, clave)
    document.head.appendChild(el)
  }
  el.setAttribute('content', valor)
}

function aplicar({ titulo, descripcion, ruta }: MetaDePagina) {
  const url = `${SITIO_URL}${ruta}`
  document.title = titulo
  setMeta('meta[name="description"]', 'name', 'description', descripcion)
  setMeta('meta[property="og:title"]', 'property', 'og:title', titulo)
  setMeta('meta[property="og:description"]', 'property', 'og:description', descripcion)
  setMeta('meta[property="og:url"]', 'property', 'og:url', url)
  setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', titulo)
  setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', descripcion)
  let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!canonical) {
    canonical = document.createElement('link')
    canonical.rel = 'canonical'
    document.head.appendChild(canonical)
  }
  canonical.href = url
}

/** Lo que trae index.html (el inicio): se restaura al salir de una página con meta propios. */
const META_INICIO: MetaDePagina = {
  titulo: document.title,
  descripcion: document.head.querySelector('meta[name="description"]')?.getAttribute('content') ?? '',
  ruta: '/',
}

/**
 * Título, descripción, canonical y etiquetas para redes propios de la página. Google ejecuta
 * el JavaScript de la web y toma estos valores; así cada ficha aparece con su nombre en los
 * resultados en vez de "Solares de Donato" para todas.
 */
export function useMetaDePagina(meta: MetaDePagina | null) {
  const clave = meta ? `${meta.titulo}|${meta.descripcion}|${meta.ruta}` : ''
  useEffect(() => {
    if (!meta) return
    aplicar(meta)
    return () => aplicar(META_INICIO)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave])
}
