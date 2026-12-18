import { ExternalLink, FilePlus, FolderPlus, LogOut, Notebook, Plus, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, Outlet, useMatch, useNavigate } from 'react-router-dom'
import { api } from '../../api'
import IconButton from '../../components/IconButton'
import Tree from '../../components/Tree'
import { ancestorIds, descendantCount, rootModuleTitle } from '../../tree'
import type { NodeType, TreeItem } from '../../types'
import { today } from '../../utils'

export interface AdminContext {
  tree: TreeItem[]
  refresh: () => Promise<void>
  create: (parentId: number | null, type: NodeType) => Promise<void>
}

export const adminLink = (id: number) => `/admin/n/${id}`

export default function AdminLayout() {
  const navigate = useNavigate()
  const match = useMatch('/admin/n/:id')
  const activeId = match ? Number(match.params.id) : undefined
  const [ready, setReady] = useState(false)
  const [tree, setTree] = useState<TreeItem[]>([])

  const refresh = useCallback(async () => {
    setTree(await api.adminTree())
  }, [])

  useEffect(() => {
    api.me().then(async ({ authenticated }) => {
      if (!authenticated) return navigate('/admin/login', { replace: true })
      await refresh()
      setReady(true)
    })
  }, [navigate, refresh])

  const create = useCallback(
    async (parentId: number | null, type: NodeType) => {
      const title =
        type === 'module'
          ? '新模块'
          : type === 'folder'
            ? '新建文件夹'
            : rootModuleTitle(tree, parentId!) === '日记'
              ? today()
              : '未命名笔记'
      try {
        const node = await api.createNode({ parent_id: parentId, type, title })
        await refresh()
        navigate(adminLink(node.id), { state: { fresh: true } })
      } catch (e) {
        alert((e as Error).message)
      }
    },
    [tree, refresh, navigate],
  )

  const remove = async (item: TreeItem) => {
    const count = descendantCount(tree, item.id)
    if (!confirm(`删除「${item.title}」${count ? `及其中的 ${count} 项内容` : ''}？此操作无法撤销。`)) return
    try {
      await api.deleteNode(item.id)
      if (activeId !== undefined && (activeId === item.id || ancestorIds(tree, activeId).includes(item.id))) {
        navigate('/admin')
      }
      await refresh()
    } catch (e) {
      alert((e as Error).message)
    }
  }

  const move = async (id: number, parentId: number) => {
    try {
      await api.updateNode(id, { parent_id: parentId })
      await refresh()
    } catch (e) {
      alert((e as Error).message)
    }
  }

  const logout = async () => {
    await api.logout()
    navigate('/admin/login')
  }

  if (!ready) return null

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <Link to="/admin" className="brand">
            <Notebook size={18} strokeWidth={1.75} />
            <span>笔记本</span>
          </Link>
          <span className="badge">管理</span>
        </div>
        <div className="sidebar-body">
          <Tree
            items={tree}
            activeId={activeId}
            linkFor={adminLink}
            storageKey="tree:admin"
            showVisibility
            onMove={move}
            actions={(item) => (
              <>
                {item.type !== 'note' && (
                  <>
                    <IconButton title="新建笔记" onClick={() => create(item.id, 'note')}>
                      <FilePlus size={14} />
                    </IconButton>
                    <IconButton title="新建文件夹" onClick={() => create(item.id, 'folder')}>
                      <FolderPlus size={14} />
                    </IconButton>
                  </>
                )}
                <IconButton title="删除" danger onClick={() => remove(item)}>
                  <Trash2 size={14} />
                </IconButton>
              </>
            )}
          />
          <button className="add-module" onClick={() => create(null, 'module')}>
            <Plus size={14} /> 新建模块
          </button>
        </div>
        <div className="sidebar-footer">
          <a href="/" target="_blank" rel="noreferrer" className="footer-link">
            <ExternalLink size={14} /> 公开页
          </a>
          <button className="footer-link" onClick={logout}>
            <LogOut size={14} /> 退出
          </button>
        </div>
      </aside>
      <main className="main">
        <Outlet context={{ tree, refresh, create } satisfies AdminContext} />
      </main>
    </div>
  )
}
