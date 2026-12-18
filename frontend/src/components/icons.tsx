import {
  CodeXml,
  CornerLeftUp,
  FileText,
  Folder,
  FolderOpen,
  Globe,
  Layers,
  Lightbulb,
  Link2,
  Lock,
  NotebookPen,
  Target,
  type LucideIcon,
} from 'lucide-react'
import type { NodeType, Visibility } from '../types'

const MODULE_ICONS: Record<string, LucideIcon> = {
  日记: NotebookPen,
  心得: Lightbulb,
  规划: Target,
  技术博客: CodeXml,
}

export function NodeIcon({
  item,
  open = false,
  size = 16,
}: {
  item: { type: NodeType; title: string }
  open?: boolean
  size?: number
}) {
  const Icon =
    item.type === 'module'
      ? MODULE_ICONS[item.title] ?? Layers
      : item.type === 'folder'
        ? open
          ? FolderOpen
          : Folder
        : FileText
  return <Icon size={size} strokeWidth={1.75} className={`node-icon node-icon-${item.type}`} />
}

export const VISIBILITY: Record<Visibility, { label: string; icon: LucideIcon; hint: string }> = {
  inherit: { label: '继承', icon: CornerLeftUp, hint: '沿用上一级的设置' },
  private: { label: '私密', icon: Lock, hint: '只有你自己可见' },
  unlisted: { label: '仅链接', icon: Link2, hint: '拿到分享链接的人可见' },
  public: { label: '公开', icon: Globe, hint: '所有人可见' },
}
