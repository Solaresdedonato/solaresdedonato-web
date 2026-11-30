import { useLayoutEffect, useRef } from 'react'

/** Ajustes de espacio entre palabras que se prueban, del más sutil al más notorio (px). */
const PASOS = [-0.4, -0.8, -1.2, -1.6, 0.4, 0.8, 1.2, 1.6, 2, 2.4, 2.8, 3.2]

/** Cuántas líneas ocupa el texto en cada mitad (columna izquierda / derecha) del contenedor. */
function lineasPorColumna(caja: HTMLElement): [number, number] {
  const mitad = caja.getBoundingClientRect().left + caja.clientWidth / 2
  const izq = new Set<number>()
  const der = new Set<number>()
  caja.querySelectorAll('p').forEach((p) => {
    const rango = document.createRange()
    rango.selectNodeContents(p)
    for (const r of Array.from(rango.getClientRects())) {
      if (r.width === 0) continue
      ;(r.left < mitad ? izq : der).add(Math.round(r.top))
    }
  })
  return [izq.size, der.size]
}

/**
 * Texto del proyecto en dos columnas que empiezan y terminan a la misma altura.
 * Si la cantidad de líneas sale impar, ajusta apenas el espacio entre palabras (menos de 2px,
 * no se nota) hasta que las dos columnas queden con las mismas líneas. En celular (una sola
 * columna) no hace nada.
 */
export function TextoEnColumnas({ parrafos }: { parrafos: string[] }) {
  const ref = useRef<HTMLDivElement | null>(null)
  const clave = parrafos.join('\n')

  useLayoutEffect(() => {
    const caja = ref.current
    if (!caja) return
    const emparejar = () => {
      caja.style.wordSpacing = ''
      if (getComputedStyle(caja).columnCount !== '2') return
      const [a, b] = lineasPorColumna(caja)
      if (a === b) return
      for (const paso of PASOS) {
        caja.style.wordSpacing = `${paso}px`
        const [x, y] = lineasPorColumna(caja)
        if (x === y) return
      }
      caja.style.wordSpacing = ''
    }
    emparejar()
    let ultimoAncho = caja.clientWidth
    const obs = new ResizeObserver(() => {
      if (caja.clientWidth === ultimoAncho) return
      ultimoAncho = caja.clientWidth
      emparejar()
    })
    obs.observe(caja)
    document.fonts?.ready.then(emparejar).catch(() => {})
    return () => obs.disconnect()
  }, [clave])

  return (
    <div className="rd-body" ref={ref}>
      {parrafos.map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  )
}
