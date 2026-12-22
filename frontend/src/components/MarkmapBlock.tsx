import { Transformer } from 'markmap-lib/no-plugins'
import { Markmap } from 'markmap-view'
import { useEffect, useMemo, useRef, useState } from 'react'

type OutlineNode = ReturnType<Transformer['transform']>['root']

const transformer = new Transformer()
const DEBOUNCE_MS = 300

function countLeaves(node: OutlineNode): number {
  return node.children?.length ? node.children.reduce((n, c) => n + countLeaves(c), 0) : 1
}

/** Renders a Markdown outline as a mind map. Re-renders only after typing pauses. */
export default function MarkmapBlock({ source }: { source: string }) {
  const container = useRef<HTMLDivElement>(null)
  const mm = useRef<Markmap | null>(null)
  const [debounced, setDebounced] = useState(source)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(source), DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
  }, [source])

  const root = useMemo(() => transformer.transform(debounced).root, [debounced])
  const height = Math.min(600, Math.max(180, countLeaves(root) * 32 + 48))

  // Each instance owns its <svg>: a destroyed map's pending zoom transition would
  // otherwise land on a shared element and cancel the new map's fit.
  useEffect(() => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    container.current!.append(svg)
    const map = Markmap.create(svg, {
      autoFit: true,
      duration: 300,
      fitRatio: 0.9,
      maxInitialScale: 1,
      maxWidth: 260,
      zoom: false,
    })
    mm.current = map
    return () => {
      map.destroy()
      svg.remove()
      mm.current = null
    }
  }, [])

  useEffect(() => {
    const map = mm.current
    if (!map) return
    map.svg.node()!.style.height = `${height}px`
    map.setData(root).then(() => map.fit())
  }, [root, height])

  return <div ref={container} className="markmap-block" />
}
