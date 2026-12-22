import MDEditor, { type RefMDEditor } from '@uiw/react-md-editor'
import { Check, Copy, ExternalLink, FilePlus, FolderPlus, RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { api, type NodePatch } from '../../api'
import Breadcrumb from '../../components/Breadcrumb'
import ChildList from '../../components/ChildList'
import EmptyState from '../../components/EmptyState'
import IconButton from '../../components/IconButton'
import { VISIBILITY } from '../../components/icons'
import VisibilityPicker from '../../components/VisibilityPicker'
import VoiceInput from '../../components/VoiceInput'
import { editorCommands, markdownComponents } from '../../components/mindmap'
import { ancestorIds, childrenMap, visibilitySource } from '../../tree'
import type { AdminNode, Visibility } from '../../types'
import { cls } from '../../utils'
import { adminLink, type AdminContext } from './AdminLayout'

type SaveState = 'saved' | 'dirty' | 'saving' | 'error'

const PREVIEW_OPTIONS = { components: markdownComponents }

const SAVE_LABELS: Record<SaveState, string> = {
  saved: '已保存',
  dirty: '未保存',
  saving: '保存中…',
  error: '保存失败，将在下次编辑时重试',
}

export default function AdminNodePage() {
  const nodeId = Number(useParams().id)
  const { tree, refresh, create } = useOutletContext<AdminContext>()
  const location = useLocation()
  const navigate = useNavigate()
  const [node, setNode] = useState<AdminNode | null>(null)
  const [error, setError] = useState('')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [save, setSave] = useState<SaveState>('saved')
  const titleRef = useRef<HTMLInputElement>(null)
  const pending = useRef<{ id: number; patch: NodePatch } | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const editorRef = useRef<RefMDEditor>(null)
  const caret = useRef<{ start: number; end: number } | null>(null)
  const pendingCaret = useRef<number | null>(null)

  const flush = useCallback(async () => {
    window.clearTimeout(timer.current)
    const job = pending.current
    if (!job) return
    pending.current = null
    setSave('saving')
    try {
      await api.updateNode(job.id, job.patch)
      setSave(pending.current ? 'dirty' : 'saved')
      if (job.patch.title !== undefined) await refresh()
    } catch {
      pending.current ??= job
      setSave('error')
    }
  }, [refresh])

  const queue = (patch: NodePatch) => {
    pending.current = { id: nodeId, patch: { ...pending.current?.patch, ...patch } }
    setSave('dirty')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(flush, 800)
  }

  useEffect(() => {
    let cancelled = false
    setNode(null)
    setError('')
    caret.current = null
    api
      .adminNode(nodeId)
      .then((n) => {
        if (cancelled) return
        setNode(n)
        setTitle(n.title)
        setContent(n.content)
        setSave('saved')
      })
      .catch((e: Error) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
      flush()
    }
  }, [nodeId, flush])

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (pending.current) e.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [])

  useLayoutEffect(() => {
    const pos = pendingCaret.current
    if (pos === null) return
    pendingCaret.current = null
    const textarea = editorRef.current?.textarea
    textarea?.focus()
    textarea?.setSelectionRange(pos, pos)
  }, [content])

  /** Inserts dictated text at the caret, or as a new paragraph if the note was never focused. */
  const insertText = (text: string) => {
    const textarea = editorRef.current?.textarea
    const current = textarea?.value ?? content
    const sel =
      textarea && document.activeElement === textarea
        ? { start: textarea.selectionStart, end: textarea.selectionEnd }
        : caret.current
    let next: string
    let pos: number
    if (sel) {
      next = current.slice(0, sel.start) + text + current.slice(sel.end)
      pos = sel.start + text.length
    } else {
      next = current + (current && !current.endsWith('\n') ? '\n\n' : '') + text
      pos = next.length
    }
    caret.current = { start: pos, end: pos }
    pendingCaret.current = pos
    setContent(next)
    queue({ content: next })
  }

  const fresh = (location.state as { fresh?: boolean } | null)?.fresh
  useEffect(() => {
    if (!node || !fresh) return
    titleRef.current?.focus()
    titleRef.current?.select()
    navigate(location.pathname, { replace: true, state: null })
  }, [node, fresh, navigate, location.pathname])

  const breadcrumb = useMemo(() => {
    const byId = new Map(tree.map((i) => [i.id, i]))
    return ancestorIds(tree, nodeId)
      .reverse()
      .flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []))
  }, [tree, nodeId])
  const children = useMemo(() => childrenMap(tree).get(nodeId) ?? [], [tree, nodeId])
  const effective = tree.find((i) => i.id === nodeId)?.effective ?? node?.effective
  const source = visibilitySource(tree, nodeId)
  const inheritedFrom = source && source.id !== nodeId ? source : null

  const changeVisibility = async (visibility: Visibility) => {
    try {
      await api.updateNode(nodeId, { visibility })
      setNode((prev) => prev && { ...prev, visibility })
      await refresh()
    } catch (e) {
      alert((e as Error).message)
    }
  }

  const resetShare = async () => {
    if (!confirm('重置后，旧的分享链接将立即失效。继续吗？')) return
    const n = await api.resetShare(nodeId)
    setNode((prev) => prev && { ...prev, share_token: n.share_token })
  }

  if (error) return <EmptyState title={error} />
  if (!node) return null
  const isNote = node.type === 'note'

  return (
    <div className={cls('editor-page', isNote && 'editor-page-note')}>
      <div className="editor-top">
        <Breadcrumb items={breadcrumb} linkFor={adminLink} />
        <span className={`save-state save-${save}`}>{SAVE_LABELS[save]}</span>
      </div>

      <input
        ref={titleRef}
        className="title-input"
        value={title}
        placeholder="无标题"
        onChange={(e) => {
          setTitle(e.target.value)
          if (e.target.value.trim()) queue({ title: e.target.value.trim() })
        }}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        onBlur={flush}
      />

      <div className="meta-row">
        <VisibilityPicker value={node.visibility} allowInherit={node.type !== 'module'} onChange={changeVisibility} />
        {effective && (
          <span className="meta-hint">
            {inheritedFrom ? (
              <>
                当前为 <b className={`vis-text-${effective}`}>{VISIBILITY[effective].label}</b>，继承自
                <Link to={adminLink(inheritedFrom.id)}>「{inheritedFrom.title}」</Link>
              </>
            ) : (
              VISIBILITY[effective].hint
            )}
          </span>
        )}
      </div>

      {effective === 'unlisted' && (
        <ShareBox label="分享链接" url={`${window.location.origin}/s/${node.share_token}`} onReset={resetShare} />
      )}
      {effective === 'public' && <ShareBox label="公开地址" url={`${window.location.origin}/n/${node.id}`} />}

      {isNote ? (
        <div className="md-wrap" data-color-mode="light">
          <MDEditor
            ref={editorRef}
            value={content}
            onChange={(v) => {
              const next = v ?? ''
              setContent(next)
              queue({ content: next })
            }}
            height="100%"
            preview="live"
            commands={editorCommands}
            previewOptions={PREVIEW_OPTIONS}
            visibleDragbar={false}
            textareaProps={{
              placeholder: '开始写作…（支持 Markdown）',
              onBlur: (e) => {
                caret.current = { start: e.currentTarget.selectionStart, end: e.currentTarget.selectionEnd }
              },
            }}
          />
          <VoiceInput key={node.id} onText={insertText} />
        </div>
      ) : (
        <div className="container-view">
          <div className="container-actions">
            <button className="btn" onClick={() => create(node.id, 'note')}>
              <FilePlus size={14} /> 新建笔记
            </button>
            <button className="btn" onClick={() => create(node.id, 'folder')}>
              <FolderPlus size={14} /> 新建文件夹
            </button>
          </div>
          <ChildList items={children} linkFor={adminLink} empty="这里还是空的，新建一篇笔记吧" />
        </div>
      )}
    </div>
  )
}

function ShareBox({ label, url, onReset }: { label: string; url: string; onReset?: () => void }) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    await navigator.clipboard.writeText(url)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="share-box">
      <span className="share-label">{label}</span>
      <input className="share-url" readOnly value={url} onFocus={(e) => e.target.select()} />
      <IconButton title={copied ? '已复制' : '复制'} onClick={copy}>
        {copied ? <Check size={14} /> : <Copy size={14} />}
      </IconButton>
      <a className="icon-btn" href={url} target="_blank" rel="noreferrer" title="在新标签页打开">
        <ExternalLink size={14} />
      </a>
      {onReset && (
        <IconButton title="重置链接" onClick={onReset}>
          <RefreshCw size={14} />
        </IconButton>
      )}
    </div>
  )
}
