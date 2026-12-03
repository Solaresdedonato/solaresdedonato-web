import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { mediaUrl } from '@/shared/utils/mediaUrl'
import { alFallarUsarOriginal, imagenOptima } from '@/shared/utils/imagenOptima'

interface CarruselFotosProps {
  fotos: string[]
  nombre: string
  /** Abre el visor a pantalla completa en esa foto. */
  onAmpliar: (index: number) => void
}

const SWIPE_MIN_PX = 50
/** Cuánto hay que deslizar de costado en el pad para pasar de foto. */
const WHEEL_UMBRAL = 40
/** Pausa sin movimiento que cierra un gesto del pad (así un deslizamiento = una foto). */
const WHEEL_PAUSA_MS = 220
/** Cuántas fotos ya vistas quedan apiladas atrás, a la izquierda. */
const PILA = 3

/**
 * Carrusel de la ficha en forma de rueda: la foto actual adelante, las anteriores apiladas a la
 * izquierda y las siguientes a la derecha (como las tarjetas de "En pozo", pero de costado).
 * Es un círculo: después de la última vuelve a la primera. Se avanza deslizando de costado con el pad o el dedo, con las
 * flechas, con el teclado (← →) o tocando una miniatura. El scroll vertical de la página no se toca.
 * Al tocar la foto se abre el visor a pantalla completa.
 */
export function CarruselFotos({ fotos, nombre, onAmpliar }: CarruselFotosProps) {
  const [index, setIndex] = useState(0)
  const tiraRef = useRef<HTMLDivElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const touchStartX = useRef<number | null>(null)
  const touchStartY = useRef<number | null>(null)
  const total = fotos.length
  const hayVarias = total > 1

  // Es un círculo: después de la última vuelve a la primera, y antes de la primera está la última.
  const vuelta = (i: number) => ((i % total) + total) % total
  const ir = (i: number) => setIndex(vuelta(i))
  const mover = (paso: number) => setIndex((actual) => vuelta(actual + paso))

  // La miniatura activa se mantiene a la vista moviendo solo la tira (no la página).
  useEffect(() => {
    const tira = tiraRef.current
    const activa = tira?.children[index] as HTMLElement | undefined
    if (!tira || !activa) return
    tira.scrollTo({ left: activa.offsetLeft - (tira.clientWidth - activa.clientWidth) / 2, behavior: 'smooth' })
  }, [index])

  // Pad: solo el deslizamiento de costado mueve las fotos; el vertical sigue bajando la página.
  useEffect(() => {
    const stage = stageRef.current
    if (!stage || total < 2) return
    let acumulado = 0
    let bloqueado = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault() // evita también el "volver atrás" del navegador al deslizar
      clearTimeout(timer)
      timer = setTimeout(() => {
        bloqueado = false
        acumulado = 0
      }, WHEEL_PAUSA_MS)
      if (bloqueado) return
      acumulado += e.deltaX
      if (Math.abs(acumulado) >= WHEEL_UMBRAL) {
        mover(acumulado > 0 ? 1 : -1)
        acumulado = 0
        bloqueado = true
      }
    }
    stage.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      stage.removeEventListener('wheel', onWheel)
      clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total])

  if (total === 0) return null

  const src = (u: string, ancho: 640 | 1920) => imagenOptima(mediaUrl(u), ancho) ?? mediaUrl(u)

  // Posición de cada foto según su distancia a la actual.
  // Las anteriores quedan apiladas a la izquierda y las siguientes a la derecha, como una rueda.
  const estilo = (k: number): CSSProperties => {
    const d = Math.abs(k)
    if (d === 0) return { transform: 'none', zIndex: 20, opacity: 1 }
    const lado = k < 0 ? -1 : 1
    return {
      transform: `translateX(${lado * 7.7 * d}%) scale(${1 - 0.07 * d})`,
      filter: `brightness(${1 - 0.2 * d})`,
      zIndex: 20 - d,
      opacity: d > PILA ? 0 : 1,
    }
  }
  // Distancia de cada foto a la actual dando la vuelta por el lado más corto del círculo.
  const distancia = (i: number) => {
    const k = vuelta(i - index)
    return k > total / 2 ? k - total : k
  }

  return (
    <div
      className="rd-carrusel"
      tabIndex={0}
      aria-roledescription="carrusel"
      aria-label={`Fotos de ${nombre}`}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') ir(index + 1)
        if (e.key === 'ArrowLeft') ir(index - 1)
      }}
    >
      <div
        className="rd-car-stage"
        ref={stageRef}
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0].clientX
          touchStartY.current = e.touches[0].clientY
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null || touchStartY.current === null) return
          const dx = e.changedTouches[0].clientX - touchStartX.current
          const dy = e.changedTouches[0].clientY - touchStartY.current
          touchStartX.current = null
          touchStartY.current = null
          if (Math.abs(dx) >= SWIPE_MIN_PX && Math.abs(dx) > Math.abs(dy)) ir(dx < 0 ? index + 1 : index - 1)
        }}
      >
        {fotos.map((u, i) => {
          const k = distancia(i)
          // Solo se montan la actual y las apiladas a los costados: carga rápida aunque haya muchas fotos.
          if (Math.abs(k) > PILA + 1) return null
          return (
            <button
              key={u}
              type="button"
              className={`rd-car-slide${k === 0 ? ' activa' : ''}`}
              style={estilo(k)}
              onClick={() => (k === 0 ? onAmpliar(i) : ir(i))}
              tabIndex={k === 0 ? 0 : -1}
              aria-hidden={k !== 0}
              aria-label={`Ampliar foto ${i + 1} de ${total}`}
            >
              <img
                src={src(u, 1920)}
                alt={`${nombre}, foto ${i + 1} de ${total}`}
                decoding="async"
                onError={alFallarUsarOriginal(mediaUrl(u))}
                // Las fotos verticales se muestran enteras (sin recortar), con márgenes oscuros.
                onLoad={(e) => {
                  const img = e.currentTarget
                  img.classList.toggle('vertical', img.naturalHeight > img.naturalWidth)
                }}
              />
            </button>
          )
        })}

        {hayVarias && (
          <>
            <button type="button" className="rd-car-flecha prev" onClick={() => ir(index - 1)} aria-label="Foto anterior">
              ←
            </button>
            <button type="button" className="rd-car-flecha next" onClick={() => ir(index + 1)} aria-label="Foto siguiente">
              →
            </button>
          </>
        )}
        <span className="rd-car-contador" aria-live="polite">
          {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
        </span>
      </div>

      {hayVarias && (
        <div className="rd-car-tira" ref={tiraRef}>
          {fotos.map((u, i) => (
            <button
              key={u}
              type="button"
              className={`rd-car-mini${i === index ? ' activa' : ''}`}
              onClick={() => ir(i)}
              aria-label={`Ver foto ${i + 1}`}
              aria-current={i === index}
            >
              <img src={src(u, 640)} alt="" loading="lazy" decoding="async" onError={alFallarUsarOriginal(mediaUrl(u))} />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
