import { useRef, useState, useEffect } from 'react'
import { MessageCircle, Send } from 'lucide-react'
import { useApp } from '../hooks/AppContext'
import { useData } from '../hooks/DataContext'
import { askChatbot } from '../services/api'
import { describeError } from '../utils/forecast'

const TXT = {
  fr: { hello: 'Bonjour ! Posez-moi une question sur votre trésorerie.', ph: 'Votre question…', err: 'Le assistant est indisponible pour le moment.', noData: 'Ajoutez au moins une transaction pour utiliser le chatbot.' },
  en: { hello: 'Hi! Ask me anything about your cash flow.', ph: 'Your question…', err: 'The assistant is unavailable right now.', noData: 'Add at least one transaction to use the chatbot.' },
  ar: { hello: 'مرحباً! اسألني عن سيولتك المالية.', ph: 'سؤالك…', err: 'المساعد غير متاح حالياً.', noData: 'أضف معاملة واحدة على الأقل لاستخدام المساعد.' },
}

export default function Chatbot() {
  const { t, lang } = useApp()
  const { forecastRequest } = useData()
  const x = TXT[lang] || TXT.fr
  const [msgs, setMsgs] = useState([{ role: 'bot', text: x.hello }])
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const end = useRef(null)
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs])

  const send = async (e) => {
    e.preventDefault()
    const question = q.trim()
    if (!question || busy) return
    setQ(''); setBusy(true); setMsgs((m) => [...m, { role: 'user', text: question }])
    try {
      const { payload } = forecastRequest(30)
      if (!payload.transactions.length) throw Object.assign(new Error('nodata'), { nodata: true })
      const r = await askChatbot(question, payload)
      setMsgs((m) => [...m, { role: 'bot', text: r.answer }])
    } catch (err) {
      const d = err.nodata ? x.noData : describeError(err).detail || x.err
      setMsgs((m) => [...m, { role: 'bot', text: d, error: true }])
    } finally { setBusy(false) }
  }

  return (
    <div className="flex h-[70vh] flex-col rounded-3xl border border-rose-soft/40 bg-white shadow-sm dark:border-white/10 dark:bg-[#211D26]">
      <div className="flex items-center gap-2 border-b border-rose-soft/30 p-4 font-semibold dark:border-white/10">
        <MessageCircle className="h-5 w-5 text-rose" aria-hidden /> {t('chatbot')}
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {msgs.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <p className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm ${m.role === 'user' ? 'bg-rose text-white' : m.error ? 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300' : 'bg-slate-100 dark:bg-white/10'}`}>{m.text}</p>
          </div>
        ))}
        {busy && <p className="text-sm text-slate-400">…</p>}
        <div ref={end} />
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-rose-soft/30 p-3 dark:border-white/10">
        <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={1000} placeholder={x.ph}
          className="flex-1 rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm outline-none focus:border-rose dark:border-white/10" />
        <button disabled={busy || !q.trim()} className="rounded-xl bg-rose px-4 text-white disabled:opacity-50" aria-label="send"><Send className="h-4 w-4" /></button>
      </form>
    </div>
  )
}
