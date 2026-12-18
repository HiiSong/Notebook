import { Notebook, PenLine } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useMatch, useParams } from 'react-router-dom'
import { api } from '../api'
import Breadcrumb from '../components/Breadcrumb'
import ChildList from '../components/ChildList'
import EmptyState from '../components/EmptyState'
import { NodeIcon } from '../components/icons'
import Markdown from '../components/Markdown'
import Tree from '../components/Tree'
import { childrenMap } from '../tree'
import type { PublicNode, TreeItem } from '../types'
import { formatDate, formatShortDate } from '../utils'

type Kind = 'public' | 'share'

/** Read-only view used for both the public site and share links. */
export default function Reader({ kind }: { kind: Kind }) {
  const { token } = useParams()
  const match = useMatch(kind === 'public' ? '/n/:id' : '/s/:token/n/:id')
  const [tree, setTree] = useState<TreeItem[] | null>(null)
  const [root, setRoot] = useState<{ id: number; title: string } | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    setError('')
    setTree(null)
    const request =
      kind === 'public'
        ? api.publicTree().then(setTree)
        : api.shareTree(token!).then((s) => {
            setTree(s.tree)
            setRoot({ id: s.root_id, title: s.root_title })
          })
    request.catch((e: Error) => setError(e.message))
  }, [kind, token])

  const base = kind === 'public' ? '' : `/s/${token}`
  const linkFor = useCallback((id: number) => `${base}/n/${id}`, [base])
  const fetchNode = useCallback(
    (id: number) => (kind === 'public' ? api.publicNode(id) : api.shareNode(token!, id)),
    [kind, token],
  )
  const currentId = match ? Number(match.params.id) : kind === 'share' ? root?.id : undefined

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <Link to={base || '/'} className="brand">
            <Notebook size={18} strokeWidth={1.75} />
            <span>{kind === 'share' ? root?.title : '笔记本'}</span>
          </Link>
        </div>
        <div className="sidebar-body">
          {tree && <Tree items={tree} activeId={currentId} linkFor={linkFor} storageKey={`tree:${kind}`} />}
        </div>
        {kind === 'share' ? (
          <div className="sidebar-footer muted small">通过分享链接访问</div>
        ) : (
          <div className="sidebar-footer">
            <Link to="/admin" className="footer-link">
              <PenLine size={14} /> 管理
            </Link>
          </div>
        )}
      </aside>
      <main className="main">
        {error ? (
          <EmptyState title={error} />
        ) : !tree ? null : currentId !== undefined ? (
          <NodeView key={currentId} id={currentId} tree={tree} fetchNode={fetchNode} linkFor={linkFor} />
        ) : (
          <Home tree={tree} linkFor={linkFor} />
        )}
      </main>
    </div>
  )
}

interface NodeViewProps {
  id: number
  tree: TreeItem[]
  fetchNode: (id: number) => Promise<PublicNode>
  linkFor: (id: number) => string
}

function NodeView({ id, tree, fetchNode, linkFor }: NodeViewProps) {
  const [node, setNode] = useState<PublicNode | null>(null)
  const [error, setError] = useState('')
  const children = useMemo(() => childrenMap(tree).get(id) ?? [], [tree, id])

  useEffect(() => {
    fetchNode(id)
      .then(setNode)
      .catch((e: Error) => setError(e.message))
  }, [id, fetchNode])

  if (error) return <EmptyState title={error} />
  if (!node) return null

  return (
    <article className="page">
      <Breadcrumb items={node.breadcrumb} linkFor={linkFor} />
      <h1 className="page-title">{node.title}</h1>
      {node.type === 'note' ? (
        <>
          <div className="page-meta">
            {formatDate(node.created_at)}
            {formatDate(node.updated_at) !== formatDate(node.created_at) && ` · 更新于 ${formatDate(node.updated_at)}`}
          </div>
          <Markdown source={node.content} />
        </>
      ) : (
        <ChildList items={children} linkFor={linkFor} />
      )}
    </article>
  )
}

function Home({ tree, linkFor }: { tree: TreeItem[]; linkFor: (id: number) => string }) {
  const children = useMemo(() => childrenMap(tree), [tree])
  const modules = children.get(null) ?? []

  const notesUnder = (id: number): TreeItem[] =>
    (children.get(id) ?? []).flatMap((c) => (c.type === 'note' ? [c] : notesUnder(c.id)))

  return (
    <div className="page">
      <h1 className="page-title">笔记本</h1>
      <p className="muted page-sub">记录、思考与分享</p>
      {modules.length === 0 ? (
        <EmptyState title="还没有公开的内容" />
      ) : (
        <div className="module-grid">
          {modules.map((m) => {
            const notes = notesUnder(m.id).sort((a, b) => b.updated_at.localeCompare(a.updated_at))
            return (
              <section key={m.id} className="module-card">
                <Link to={linkFor(m.id)} className="module-card-head">
                  <NodeIcon item={m} size={18} />
                  <span>{m.title}</span>
                  <span className="count">{notes.length}</span>
                </Link>
                {notes.length ? (
                  <ul>
                    {notes.slice(0, 5).map((n) => (
                      <li key={n.id}>
                        <Link to={linkFor(n.id)}>{n.title}</Link>
                        <span>{formatShortDate(n.updated_at)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="muted small">暂无笔记</p>
                )}
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
