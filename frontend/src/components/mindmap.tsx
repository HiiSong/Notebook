import { commands, type ICommand, type MDEditorProps } from '@uiw/react-md-editor'
import { Network } from 'lucide-react'
import { lazy, Suspense, type ComponentProps } from 'react'

const MarkmapBlock = lazy(() => import('./MarkmapBlock'))

interface HastNode {
  type: string
  value?: string
  tagName?: string
  properties?: { className?: unknown }
  children?: HastNode[]
}

function textOf(node: HastNode): string {
  return node.type === 'text' ? (node.value ?? '') : (node.children ?? []).map(textOf).join('')
}

/** Returns the outline inside a ```markmap fence, or null for any other <pre>. */
function markmapSource(pre: HastNode | undefined): string | null {
  const code = pre?.children?.find((c) => c.tagName === 'code')
  const classes = code?.properties?.className
  if (!code || !Array.isArray(classes) || !classes.includes('language-markmap')) return null
  return textOf(code)
}

function Pre({ node, ...props }: ComponentProps<'pre'> & { node?: unknown }) {
  const source = markmapSource(node as HastNode | undefined)
  if (source === null) return <pre {...props} />
  return (
    <Suspense fallback={<div className="markmap-block markmap-loading">导图加载中…</div>}>
      <MarkmapBlock source={source} />
    </Suspense>
  )
}

type Components = NonNullable<NonNullable<MDEditorProps['previewOptions']>['components']>

/** Pass to Markdown previews so ```markmap blocks render as mind maps. */
export const markdownComponents: Components = { pre: Pre }

const TEMPLATE_TITLE = '中心主题'
const TEMPLATE = [`# ${TEMPLATE_TITLE}`, '## 分支一', '- 要点', '- 要点', '## 分支二', '- 要点'].join('\n')

/** Toolbar button: wraps the selected outline in a ```markmap fence, or inserts a template. */
export const mindmapCommand: ICommand = {
  name: 'mindmap',
  keyCommand: 'mindmap',
  buttonProps: { 'aria-label': '插入思维导图', title: '插入思维导图' },
  icon: <Network size={12} />,
  execute: (state, api) => {
    const before = state.text.slice(0, state.selection.start)
    const after = state.text.slice(state.selection.end)
    const open = `${before && !before.endsWith('\n') ? '\n' : ''}\`\`\`markmap\n`
    const close = `\n\`\`\`${after && !after.startsWith('\n') ? '\n' : ''}`
    const selected = state.selectedText.trim()
    api.replaceSelection(open + (selected || TEMPLATE) + close)
    if (!selected) {
      const start = state.selection.start + open.length + '# '.length
      api.setSelectionRange({ start, end: start + TEMPLATE_TITLE.length })
    }
  },
}

export const editorCommands: ICommand[] = [...commands.getCommands(), commands.divider, mindmapCommand]
