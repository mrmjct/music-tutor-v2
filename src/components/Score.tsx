import { useEffect, useRef, useState } from 'react'
import ABCJS from 'abcjs'

export type Mark = 'phrase' | 'ok' | 'bad' | 'now'
export type Marks = { char: number; mark: Mark }[]

interface Rendered {
  getElementFromChar(c: number): { abselem?: { elemset?: (SVGElement | null)[] } } | null
}

const CLASSES = ['m-phrase', 'm-ok', 'm-bad', 'm-now']

/** Sheet music. `focus` is the text position to keep in view. */
export function Score({ abc, marks, focus }: { abc: string; marks: Marks; focus?: number }) {
  const host = useRef<HTMLDivElement>(null)
  const obj = useRef<Rendered | null>(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width / 20) * 20))
    ro.observe(host.current!.parentElement!)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    if (!width) return
    // The page shows the title itself; swapping the letter keeps text positions the same.
    const narrow = width < 620
    obj.current = ABCJS.renderAbc(host.current!, abc.replace(/^T:/gm, '%:'), {
      add_classes: true,
      responsive: 'resize',
      paddingtop: 0, paddingleft: 4, paddingright: 4, paddingbottom: 0,
      ...(narrow && {
        staffwidth: Math.max(320, width),
        wrap: { minSpacing: 1.4, maxSpacing: 2.4, preferredMeasuresPerLine: 2 },
      }),
    })[0] as unknown as Rendered
  }, [abc, width])

  const elements = (char: number) =>
    (obj.current?.getElementFromChar(char)?.abselem?.elemset ?? []).filter((e) => e !== null)

  useEffect(() => {
    host.current!.querySelectorAll(CLASSES.map((c) => `.${c}`).join()).forEach((e) => e.classList.remove(...CLASSES))
    for (const { char, mark } of marks) for (const el of elements(char)) el.classList.add(`m-${mark}`)
  }, [marks, abc, width])

  useEffect(() => {
    if (focus === undefined) return
    const el = elements(focus)[0]
    if (!el) return
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' })
  }, [focus, abc, width])

  return <div className="paper"><div ref={host} role="img" aria-label="Sheet music" /></div>
}
