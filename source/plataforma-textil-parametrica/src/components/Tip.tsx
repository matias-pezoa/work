/**
 * Ayuda desplegable: el panel muestra solo los titulos; la descripcion
 * aparece al pasar el mouse por el titulo (o al enfocarlo con el teclado).
 * Una marca "?" discreta indica que hay ayuda. Sin texto, solo el titulo.
 */
import type { ReactNode } from 'react'

export function Tip({
  text,
  children,
  focusable = true,
}: {
  text?: ReactNode
  children: ReactNode
  /** false dentro de un boton (no anidar elementos enfocables). */
  focusable?: boolean
}) {
  if (text === undefined || text === null || text === false || text === '')
    return <>{children}</>
  return (
    <span className="tip" tabIndex={focusable ? 0 : undefined}>
      {children}
      <span className="tip-mark" aria-hidden="true">
        ?
      </span>
      <span className="tip-body" role="tooltip">
        {text}
      </span>
    </span>
  )
}
