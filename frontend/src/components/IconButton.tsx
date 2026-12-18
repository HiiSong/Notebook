import type { ReactNode } from 'react'
import { cls } from '../utils'

interface Props {
  title: string
  onClick: () => void
  danger?: boolean
  children: ReactNode
}

export default function IconButton({ title, onClick, danger, children }: Props) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      className={cls('icon-btn', danger && 'danger')}
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
        onClick()
      }}
    >
      {children}
    </button>
  )
}
