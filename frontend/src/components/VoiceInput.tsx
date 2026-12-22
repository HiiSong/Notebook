import { Check, LoaderCircle, Mic, X } from 'lucide-react'
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { api } from '../api'
import { cls } from '../utils'

type Phase = 'idle' | 'starting' | 'recording' | 'transcribing'

const MIME_TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']

function pickMimeType(): string | undefined {
  return MIME_TYPES.find((t) => MediaRecorder.isTypeSupported(t))
}

/** The transcription API detects the format from the file extension. */
function extensionFor(mimeType: string): string {
  if (mimeType.includes('mp4')) return 'mp4'
  if (mimeType.includes('ogg')) return 'ogg'
  return 'webm'
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

/** Keeps focus (and the caret) in the editor when a voice button is pressed. */
const keepFocus = (e: MouseEvent) => e.preventDefault()

/** Microphone button floating in the editor; hands the transcribed text to `onText`. */
export default function VoiceInput({ onText }: { onText: (text: string) => void }) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [seconds, setSeconds] = useState(0)
  const [error, setError] = useState('')
  const recorder = useRef<MediaRecorder | null>(null)
  const discard = useRef(false)
  const alive = useRef(true)
  const onTextRef = useRef(onText)

  useEffect(() => {
    onTextRef.current = onText
  })

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      recorder.current?.stop()
    }
  }, [])

  useEffect(() => {
    if (phase !== 'recording') return
    setSeconds(0)
    const timer = window.setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => window.clearInterval(timer)
  }, [phase])

  useEffect(() => {
    if (!error) return
    const timer = window.setTimeout(() => setError(''), 6000)
    return () => window.clearTimeout(timer)
  }, [error])

  const transcribe = async (audio: Blob) => {
    setPhase('transcribing')
    try {
      const { text } = await api.transcribe(audio, `recording.${extensionFor(audio.type)}`)
      if (!alive.current) return
      if (text) onTextRef.current(text)
      else setError('没有识别到内容')
    } catch (e) {
      if (alive.current) setError((e as Error).message)
    }
    if (alive.current) setPhase('idle')
  }

  const start = async () => {
    setError('')
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('当前浏览器不支持录音')
      return
    }
    setPhase('starting')
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      setError('无法使用麦克风，请在浏览器设置中允许麦克风权限')
      setPhase('idle')
      return
    }
    if (!alive.current) {
      stream.getTracks().forEach((t) => t.stop())
      return
    }

    const mimeType = pickMimeType()
    // A low bitrate keeps long dictation well under the 25 MB upload limit.
    const rec = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 32000 })
    const chunks: Blob[] = []
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data)
    }
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop())
      recorder.current = null
      if (!alive.current) return
      const audio = new Blob(chunks, { type: rec.mimeType || mimeType || 'audio/webm' })
      if (discard.current || !audio.size) setPhase('idle')
      else transcribe(audio)
    }
    discard.current = false
    recorder.current = rec
    rec.start()
    setPhase('recording')
  }

  const finish = (keep: boolean) => {
    discard.current = !keep
    recorder.current?.stop()
  }

  return (
    <div className={cls('voice-fab', phase !== 'idle' && 'active')}>
      {error && (
        <div className="voice-error" role="alert">
          {error}
        </div>
      )}
      {phase === 'recording' ? (
        <div className="voice-pill">
          <button className="voice-icon-btn" title="取消录音" onMouseDown={keepFocus} onClick={() => finish(false)}>
            <X size={16} />
          </button>
          <span className="voice-timer">
            <span className="rec-dot" />
            {formatDuration(seconds)}
          </span>
          <button
            className="voice-icon-btn voice-confirm"
            title="完成并转写"
            onMouseDown={keepFocus}
            onClick={() => finish(true)}
          >
            <Check size={16} />
          </button>
        </div>
      ) : phase === 'transcribing' ? (
        <div className="voice-pill busy">
          <LoaderCircle size={15} className="spin" /> 转写中…
        </div>
      ) : (
        <button
          className="voice-mic"
          title="语音输入"
          aria-label="语音输入"
          onMouseDown={keepFocus}
          onClick={start}
          disabled={phase === 'starting'}
        >
          <Mic size={17} />
        </button>
      )}
    </div>
  )
}
