import { ChevronRight } from 'lucide-react'
import { Fragment } from 'react'
import { Link } from 'react-router-dom'

interface Props {
  items: { id: number; title: string }[]
  linkFor: (id: number) => string
}

export default function Breadcrumb({ items, linkFor }: Props) {
  if (items.length === 0) return null
  return (
    <div className="breadcrumb">
      {items.map((item, i) => (
        <Fragment key={item.id}>
          {i > 0 && <ChevronRight size={12} />}
          <Link to={linkFor(item.id)}>{item.title}</Link>
        </Fragment>
      ))}
    </div>
  )
}
