import { Notebook } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../../api'

export default function Login() {
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api.login(password)
      navigate('/admin', { replace: true })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={submit}>
        <div className="login-brand">
          <Notebook size={22} strokeWidth={1.75} />
          笔记本
        </div>
        <p className="muted small">登录后管理你的笔记</p>
        <input
          className="input"
          type="password"
          placeholder="密码"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <div className="form-error">{error}</div>}
        <button className="btn btn-primary" disabled={busy || !password}>
          {busy ? '登录中…' : '登录'}
        </button>
        <Link to="/" className="muted small back-link">
          ← 返回公开页
        </Link>
      </form>
    </div>
  )
}
