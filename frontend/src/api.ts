import type { AdminNode, NodeType, PublicNode, ShareTree, TreeItem, Visibility } from './types'

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const json = body !== undefined && !(body instanceof FormData)
  const res = await fetch(`/api${path}`, {
    method,
    credentials: 'include',
    headers: json ? { 'Content-Type': 'application/json' } : undefined,
    body: json ? JSON.stringify(body) : (body as FormData | undefined),
  })
  if (!res.ok) {
    let message = '请求失败'
    try {
      const data = await res.json()
      if (typeof data.detail === 'string') message = data.detail
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(res.status, message)
  }
  return (res.status === 204 ? undefined : await res.json()) as T
}

export interface NodePatch {
  title?: string
  content?: string
  visibility?: Visibility
  parent_id?: number
}

export const api = {
  me: () => request<{ authenticated: boolean }>('GET', '/auth/me'),
  login: (password: string) => request<{ authenticated: boolean }>('POST', '/auth/login', { password }),
  logout: () => request<{ authenticated: boolean }>('POST', '/auth/logout'),

  adminTree: () => request<TreeItem[]>('GET', '/admin/tree'),
  adminNode: (id: number) => request<AdminNode>('GET', `/admin/nodes/${id}`),
  createNode: (data: { parent_id: number | null; type: NodeType; title: string }) =>
    request<AdminNode>('POST', '/admin/nodes', data),
  updateNode: (id: number, data: NodePatch) => request<AdminNode>('PATCH', `/admin/nodes/${id}`, data),
  deleteNode: (id: number) => request<void>('DELETE', `/admin/nodes/${id}`),
  resetShare: (id: number) => request<AdminNode>('POST', `/admin/nodes/${id}/share/reset`),
  transcribe: (audio: Blob, filename: string) => {
    const form = new FormData()
    form.append('file', audio, filename)
    return request<{ text: string }>('POST', '/admin/transcribe', form)
  },

  publicTree: () => request<TreeItem[]>('GET', '/public/tree'),
  publicNode: (id: number) => request<PublicNode>('GET', `/public/nodes/${id}`),
  shareTree: (token: string) => request<ShareTree>('GET', `/share/${token}`),
  shareNode: (token: string, id: number) => request<PublicNode>('GET', `/share/${token}/nodes/${id}`),
}
