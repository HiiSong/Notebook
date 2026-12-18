import { FileQuestion, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface Props {
  title: string
  icon?: LucideIcon
  children?: ReactNode
}

export default function EmptyState({ title, icon: Icon = FileQuestion, children }: Props) {
  return (
    <div className="empty-state">
      <Icon size={36} strokeWidth={1.25} />
      <p className="empty-title">{title}</p>
      {children}
    </div>
  )
}
