import { ChevronRight } from 'lucide-react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ancestorIds, childrenMap } from '../tree'
import type { TreeItem } from '../types'
import { cls } from '../utils'
import { NodeIcon, VISIBILITY } from './icons'

interface TreeProps {
  items: TreeItem[]
  activeId?: number
  linkFor: (id: number) => string
  storageKey: string
  showVisibility?: boolean
  actions?: (item: TreeItem) => ReactNode
  onMove?: (id: number, parentId: number) => void
}

export default function Tree({ items, activeId, linkFor, storageKey, showVisibility, actions, onMove }: TreeProps) {
  const children = useMemo(() => childrenMap(items), [items])
  const [collapsed, setCollapsed] = useState<Set<number>>(
    () => new Set(JSON.parse(localStorage.getItem(storageKey) ?? '[]')),
  )
  const [dragId, setDragId] = useState<number | null>(null)
  const [dropId, setDropId] = useState<number | null>(null)

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify([...collapsed]))
  }, [collapsed, storageKey])

  useEffect(() => {
    if (activeId === undefined) return
    const ancestors = ancestorIds(items, activeId)
    setCollapsed((prev) =>
      ancestors.some((id) => prev.has(id)) ? new Set([...prev].filter((id) => !ancestors.includes(id))) : prev,
    )
  }, [activeId, items])

  const toggle = (id: number) =>
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const endDrag = () => {
    setDragId(null)
    setDropId(null)
  }

  const renderLevel = (parentId: number | null, depth: number): ReactNode =>
    (children.get(parentId) ?? []).map((item) => {
      const isContainer = item.type !== 'note'
      const kids = children.get(item.id)
      const open = isContainer && !collapsed.has(item.id)
      const canDrop = !!onMove && isContainer && dragId !== null && dragId !== item.id
      const vis = showVisibility && item.visibility && item.visibility !== 'inherit' ? VISIBILITY[item.visibility] : null

      return (
        <div key={item.id}>
          <div
            className={cls(
              'tree-row',
              item.type === 'module' && 'tree-row-module',
              item.id === activeId && 'active',
              dropId === item.id && 'drop-target',
              dragId === item.id && 'dragging',
            )}
            style={{ paddingLeft: 6 + depth * 14 }}
            draggable={!!onMove && item.type !== 'module'}
            onDragStart={(e) => {
              e.dataTransfer.effectAllowed = 'move'
              setDragId(item.id)
            }}
            onDragEnd={endDrag}
            onDragOver={(e) => {
              if (!canDrop) return
              e.preventDefault()
              setDropId(item.id)
            }}
            onDragLeave={() => setDropId((id) => (id === item.id ? null : id))}
            onDrop={(e) => {
              e.preventDefault()
              if (canDrop) onMove!(dragId!, item.id)
              endDrag()
            }}
          >
            <button
              className="tree-toggle"
              style={{ visibility: isContainer && kids?.length ? 'visible' : 'hidden' }}
              onClick={() => toggle(item.id)}
              aria-label={open ? '折叠' : '展开'}
            >
              <ChevronRight size={14} className={cls('chevron', open && 'open')} />
            </button>
            <Link to={linkFor(item.id)} className="tree-link" draggable={false}>
              <NodeIcon item={item} open={open} />
              <span className="tree-title">{item.title}</span>
            </Link>
            {vis && (
              <span className={`tree-vis vis-${item.visibility}`} title={vis.label}>
                <vis.icon size={12} />
              </span>
            )}
            {actions && <span className="tree-actions">{actions(item)}</span>}
          </div>
          {open && kids && renderLevel(item.id, depth + 1)}
        </div>
      )
    })

  return <nav className="tree">{renderLevel(null, 0)}</nav>
}
