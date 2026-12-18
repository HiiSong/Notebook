export type NodeType = 'module' | 'folder' | 'note'
export type Visibility = 'inherit' | 'private' | 'unlisted' | 'public'
export type Effective = Exclude<Visibility, 'inherit'>

export interface TreeItem {
  id: number
  parent_id: number | null
  type: NodeType
  title: string
  updated_at: string
  visibility?: Visibility
  effective?: Effective
}

export interface AdminNode extends TreeItem {
  visibility: Visibility
  effective: Effective
  content: string
  share_token: string
  created_at: string
  inherited_from: { id: number; title: string } | null
}

export interface PublicNode {
  id: number
  type: NodeType
  title: string
  content: string
  created_at: string
  updated_at: string
  breadcrumb: { id: number; title: string }[]
}

export interface ShareTree {
  root_id: number
  root_title: string
  tree: TreeItem[]
}
