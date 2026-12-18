import type { Visibility } from '../types'
import { cls } from '../utils'
import { VISIBILITY } from './icons'

interface Props {
  value: Visibility
  allowInherit: boolean
  onChange: (value: Visibility) => void
}

export default function VisibilityPicker({ value, allowInherit, onChange }: Props) {
  const options: Visibility[] = allowInherit
    ? ['inherit', 'private', 'unlisted', 'public']
    : ['private', 'unlisted', 'public']

  return (
    <div className="segmented" role="radiogroup">
      {options.map((v) => {
        const { label, icon: Icon, hint } = VISIBILITY[v]
        return (
          <button
            key={v}
            role="radio"
            aria-checked={value === v}
            title={hint}
            className={cls('segment', value === v && 'selected', `vis-${v}`)}
            onClick={() => value !== v && onChange(v)}
          >
            <Icon size={13} />
            {label}
          </button>
        )
      })}
    </div>
  )
}
