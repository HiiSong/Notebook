import type { TreeItem } from './types'

const collator = new Intl.Collator('zh-CN', { numeric: true })

export function compareItems(a: TreeItem, b: TreeItem): number {
  if (a.type === 'module' && b.type === 'module') return a.id - b.id
  if (a.type !== b.type) return a.type === 'note' ? 1 : -1
  return collator.compare(a.title, b.title)
}

export function childrenMap(items: TreeItem[]): Map<number | null, TreeItem[]> {
  const ids = new Set(items.map((i) => i.id))
  const map = new Map<number | null, TreeItem[]>()
  for (const item of items) {
    const key = item.parent_id !== null && ids.has(item.parent_id) ? item.parent_id : null
    if (!map.has(key)) map.set(key, [])
    map.get(key)!.push(item)
  }
  for (const list of map.values()) list.sort(compareItems)
  return map
}

export function ancestorIds(items: TreeItem[], id: number): number[] {
  const byId = new Map(items.map((i) => [i.id, i]))
  const result: number[] = []
  let cur = byId.get(id)
  while (cur && cur.parent_id !== null) {
    result.push(cur.parent_id)
    cur = byId.get(cur.parent_id)
  }
  return result
}

export function descendantCount(items: TreeItem[], id: number): number {
  const children = childrenMap(items)
  const walk = (pid: number): number =>
    (children.get(pid) ?? []).reduce((sum, c) => sum + 1 + walk(c.id), 0)
  return walk(id)
}

export function rootModuleTitle(items: TreeItem[], id: number): string | undefined {
  const byId = new Map(items.map((i) => [i.id, i]))
  let cur = byId.get(id)
  while (cur && cur.parent_id !== null) cur = byId.get(cur.parent_id)
  return cur?.title
}

/** The node whose explicit visibility setting applies to `id` (itself or an ancestor). */
export function visibilitySource(items: TreeItem[], id: number): TreeItem | undefined {
  const byId = new Map(items.map((i) => [i.id, i]))
  let cur = byId.get(id)
  while (cur && cur.visibility === 'inherit' && cur.parent_id !== null) cur = byId.get(cur.parent_id)
  return cur
}
