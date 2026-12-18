import { useOutletContext } from 'react-router-dom'
import ChildList from '../../components/ChildList'
import { adminLink, type AdminContext } from './AdminLayout'

export default function AdminHome() {
  const { tree } = useOutletContext<AdminContext>()
  const recent = tree
    .filter((i) => i.type === 'note')
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .slice(0, 10)

  return (
    <div className="page">
      <h1 className="page-title">欢迎回来</h1>
      <p className="muted page-sub">从左侧选择或新建笔记，拖拽条目可以移动到其他文件夹。</p>
      <h2 className="section-title">最近编辑</h2>
      <ChildList items={recent} linkFor={adminLink} empty="还没有笔记" />
    </div>
  )
}
