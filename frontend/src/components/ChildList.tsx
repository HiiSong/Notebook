import { Link } from 'react-router-dom'
import type { TreeItem } from '../types'
import { formatDate } from '../utils'
import { NodeIcon } from './icons'

interface Props {
  items: TreeItem[]
  linkFor: (id: number) => string
  empty?: string
}

export default function ChildList({ items, linkFor, empty = '这里还没有内容' }: Props) {
  if (items.length === 0) return <p className="muted child-empty">{empty}</p>
  return (
    <ul className="child-list">
      {items.map((item) => (
        <li key={item.id}>
          <Link to={linkFor(item.id)} className="child-row">
            <NodeIcon item={item} />
            <span className="child-title">{item.title}</span>
            <span className="child-date">{formatDate(item.updated_at)}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
