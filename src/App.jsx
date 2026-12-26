import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase, configured, store } from './supabase'
import { iso, parse, addDays, diffDays, predict, phaseOf, tipFor, buildContext, uid, PHASES, SYMPTOMS, MOODS } from './cycle'

/* ---------- small shared pieces ---------- */
const ICONS = {
  home: 'M3 11l9-8 9 8M5 10v10h14V10', calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2', spark: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6', menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6L6 18', send: 'M4 12l16-8-6 16-3-7z', left: 'M15 6l-6 6 6 6', right: 'M9 6l6 6-6 6',
}
const Icon = ({ n, size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[n]} /></svg>
)
const Logo = ({ size = 34 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="AwaFlow">
    <defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#D8B88C" /><stop offset="1" stopColor="#86566C" /></linearGradient></defs>
    <path d="M32 4a28 28 0 1 1-26 17" fill="none" stroke="url(#lg)" strokeWidth="3.5" strokeLinecap="round" />
    <path d="M12 12c6 8 14 0 20 8s14 0 20 8" fill="none" stroke="#B58A9E" strokeWidth="1.6" strokeLinecap="round" opacity=".7" />
    <text x="32" y="40" textAnchor="middle" fontFamily="Cormorant Garamond, serif" fontWeight="700" fontSize="24" fill="currentColor">AW</text>
  </svg>
)
const fmt = (s, o = { day: 'numeric', month: 'short' }) => parse(s).toLocaleDateString(undefined, o)
const Sheet = ({ title, onClose, children }) => (
  <div className="overlay" onClick={onClose}>
    <div className="sheet" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
      <div className="sheet-head"><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Close"><Icon n="close" /></button></div>
      {children}
    </div>
  </div>
)

/* ---------- App ---------- */
export default function App() {
  const [session, setSession] = useState(null)
  const [ready, setReady] = useState(false)
  const [data, setData] = useState(() => store.loadGuest())
  const [role, setRole] = useState('user')
  const [tab, setTab] = useState('home')
  const [sheet, setSheet] = useState(null) // 'menu' | 'auth' | { day }
  const [toast, setToast] = useState('')
  const [recovery, setRecovery] = useState(false)
  const today = iso(new Date())
  const uidNow = session?.user.id

  const flash = useCallback((m) => { setToast(m); setTimeout(() => setToast(''), 3500) }, [])

  useEffect(() => {
    if (!configured) { setReady(true); return }
    supabase.auth.getSession().then(({ data: { session } }) => { setSession(session); setReady(true) })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((ev, s) => { setSession(s); if (ev === 'PASSWORD_RECOVERY') setRecovery(true) })
    return () => subscription.unsubscribe()
  }, [])

  // On sign-in: move guest data into the account (never lossy), then load the account.
  useEffect(() => {
    if (!uidNow) { setRole('user'); return }
    let off = false
    ;(async () => {
      try {
        const g = store.loadGuest()
        if (g.periods.length || Object.keys(g.checkins).length || g.chat.length) {
          await store.migrate(uidNow, g); store.clearGuest(); flash('Your guest data is now saved to your account')
        }
        const r = await store.loadRemote(uidNow)
        if (!off) { setData(r.data); setRole(r.role) }
      } catch (e) { flash('Could not load your account: ' + e.message) }
    })()
    return () => { off = true }
  }, [uidNow, flash])

  useEffect(() => { if (!session) store.saveGuest(data) }, [data, session])
  useEffect(() => {
    const t = data.settings.theme, el = document.documentElement
    t === 'system' ? el.removeAttribute('data-theme') : el.setAttribute('data-theme', t)
  }, [data.settings.theme])

  const remote = async (fn) => { if (!session) return; try { await fn(uidNow) } catch (e) { flash('Could not save: ' + e.message) } }
  const actions = {
    savePeriod: (p) => { setData((d) => ({ ...d, periods: [...d.periods.filter((x) => x.id !== p.id), p].sort((a, b) => a.start.localeCompare(b.start)) })); remote((u) => store.upsertPeriod(u, p)) },
    removePeriod: (id) => { setData((d) => ({ ...d, periods: d.periods.filter((x) => x.id !== id) })); remote(() => store.deletePeriod(id)) },
    saveCheckin: (c) => { setData((d) => ({ ...d, checkins: { ...d.checkins, [c.date]: c } })); remote((u) => store.upsertCheckin(u, c)) },
    saveSettings: (patch) => { const s = { ...data.settings, ...patch }; setData((d) => ({ ...d, settings: s })); remote((u) => store.saveSettings(u, s)) },
    addChat: (m) => { setData((d) => ({ ...d, chat: [...d.chat, m] })); remote((u) => store.addMessage(u, m)) },
    clearChat: () => { setData((d) => ({ ...d, chat: [] })); remote((u) => store.clearChat(u)) },
    eraseAll: async () => {
      if (session) await remote((u) => store.eraseRemote(u))
      setData((d) => ({ ...d, periods: [], checkins: {}, chat: [] })); flash('All records erased')
    },
    signOut: async () => { await supabase.auth.signOut(); setData(store.loadGuest()); setTab('home'); setSheet(null) },
  }

  const pred = predict(data.periods, data.settings, today)
  const ctx = { data, pred, today, session, role, flash, setData, openDay: (day) => setSheet({ day }), openAuth: () => setSheet('auth'), go: setTab, ...actions }

  if (!ready) return <div className="splash"><Logo size={72} /></div>
  if (recovery) return <NewPassword flash={flash} done={() => setRecovery(false)} />
  const titles = { home: 'Home', calendar: 'Calendar', insights: 'Insights', ai: 'Awanga AI', profile: 'Profile', admin: 'Admin' }
  const nav = [['home', 'Home', 'home'], ['calendar', 'Calendar', 'calendar'], ['insights', 'Insights', 'chart'], ['ai', 'Awanga AI', 'spark'], ['profile', 'Profile', 'user']]

  return (
    <div className="app">
      <header className="top">
        <span className="brand"><Logo size={30} /><span className="brand-name">AwaFlow</span></span>
        <h1 className="sr-only">{titles[tab]}</h1>
        <button className="icon-btn" onClick={() => setSheet('menu')} aria-label="Open settings menu"><Icon n="menu" /></button>
      </header>
      <main>
        {tab === 'home' && <Home {...ctx} />}
        {tab === 'calendar' && <Calendar {...ctx} />}
        {tab === 'insights' && <Insights {...ctx} />}
        {tab === 'ai' && <Chat {...ctx} />}
        {tab === 'profile' && <Profile {...ctx} />}
        {tab === 'admin' && role === 'admin' && <Admin {...ctx} />}
      </main>
      <nav className="bottom" aria-label="Main">
        {nav.map(([k, label, ic]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)} aria-current={tab === k ? 'page' : undefined}><Icon n={ic} /><span>{label}</span></button>
        ))}
      </nav>
      {sheet === 'menu' && <Menu {...ctx} close={() => setSheet(null)} />}
      {sheet === 'auth' && <Auth flash={flash} close={() => setSheet(null)} />}
      {sheet?.day && <DaySheet {...ctx} date={sheet.day} close={() => setSheet(null)} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  )
}

/* ---------- Home ---------- */
function Ring({ day, total }) {
  const r = 54, c = 2 * Math.PI * r, pct = Math.min(day / total, 1)
  return (
    <svg viewBox="0 0 140 140" className="ring" role="img" aria-label={`Cycle day ${day}`}>
      <defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="var(--gold)" /><stop offset="1" stopColor="var(--primary)" /></linearGradient></defs>
      <circle cx="70" cy="70" r={r} fill="none" stroke="var(--line)" strokeWidth="9" />
      <circle cx="70" cy="70" r={r} fill="none" stroke="url(#rg)" strokeWidth="9" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)} transform="rotate(-90 70 70)" />
      <text x="70" y="66" textAnchor="middle" className="ring-label">Day</text>
      <text x="70" y="96" textAnchor="middle" className="ring-num">{day}</text>
    </svg>
  )
}

function Home({ data, pred, today, session, saveCheckin, openDay, openAuth, setData, go }) {
  const hr = new Date().getHours()
  const hello = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening'
  const phase = phaseOf(today, data.periods, pred)
  const ci = data.checkins[today]
  const guestDays = diffDays(data.since, today)
  const nudge = !session && guestDays >= 30 && data.nudgeDismissed !== today
  const recent = [
    ...Object.values(data.checkins).map((c) => ({ date: c.date, text: `Check-in saved${c.mood ? ` · feeling ${MOODS[c.mood - 1].toLowerCase()}` : ''}` })),
    ...data.periods.map((p) => ({ date: p.start, text: 'Period started' })),
  ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4)

  return (
    <div className="stack">
      <h2 className="greet">{hello}{data.settings.name ? `, ${data.settings.name}` : ''}</h2>
      {nudge && (
        <div className="card nudge">
          <strong>You've been here {guestDays} days. Thank you.</strong>
          <p>Create a free account to back up your records and use them on any device. Your guest data moves over automatically. You can keep using AwaFlow as a guest too.</p>
          <div className="row"><button className="btn" onClick={openAuth}>Create account</button><button className="btn ghost" onClick={() => setData((d) => ({ ...d, nudgeDismissed: today }))}>Not now</button></div>
        </div>
      )}
      {pred ? (
        <div className="card hero">
          <Ring day={pred.cycleDay} total={pred.avg} />
          <div className="hero-text">
            <span className={`pill ph-${phase}`}>{PHASES[phase || 'follicular'].name}</span>
            <p className="big num">{pred.daysToNext > 0 ? `${pred.daysToNext} days` : pred.daysToNext === 0 ? 'Today' : `${-pred.daysToNext} days late`}</p>
            <p className="muted">until your estimated next period, around {fmt(pred.next)} (±{pred.margin} days)</p>
            <p className="small muted">Fertile window estimate: {fmt(pred.fertileStart)} to {fmt(pred.fertileEnd)}. {pred.basedOn < 3 ? 'Based on little history, so treat this loosely.' : `Based on your last ${pred.basedOn} cycles.`}</p>
          </div>
        </div>
      ) : (
        <div className="card empty">
          <h3>Start with your last period</h3>
          <p className="muted">Log when your most recent period began and AwaFlow will estimate your cycle. Predictions improve with each cycle you add.</p>
          <button className="btn" onClick={() => openDay(today)}>Log a period</button>
        </div>
      )}
      <div className="card">
        <h3>How are you feeling today?</h3>
        <div className="chips">{MOODS.map((m, i) => (
          <button key={m} className={`chip ${ci?.mood === i + 1 ? 'on' : ''}`} onClick={() => { saveCheckin({ symptoms: [], ...ci, date: today, mood: i + 1 }) }}>{m}</button>
        ))}</div>
        <button className="link" onClick={() => openDay(today)}>Add energy, sleep, symptoms or a note</button>
      </div>
      <div className="card"><h3>Today's suggestion</h3><p>{tipFor(phase, today)}</p><p className="small muted">{PHASES[phase || 'follicular'].blurb}</p></div>
      <div className="card">
        <div className="row between"><h3>Recent activity</h3><button className="link" onClick={() => go('calendar')}>Open calendar</button></div>
        {recent.length ? <ul className="list">{recent.map((r, i) => <li key={i}><span>{r.text}</span><span className="muted small">{fmt(r.date)}</span></li>)}</ul>
          : <p className="muted">Nothing yet. Your check-ins and periods will appear here.</p>}
      </div>
      <p className="disclaimer">Predictions are estimates, not contraception or medical advice.</p>
    </div>
  )
}

/* ---------- Calendar ---------- */
function Calendar({ data, pred, today, openDay, savePeriod, removePeriod, flash }) {
  const [m, setM] = useState(() => { const d = parse(today); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const dim = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate()
  const cells = [...Array(m.getDay()).fill(null), ...Array.from({ length: dim }, (_, i) => iso(new Date(m.getFullYear(), m.getMonth(), i + 1)))]
  const step = (n) => setM(new Date(m.getFullYear(), m.getMonth() + n, 1))
  const edit = (p, patch) => {
    const n = { ...p, ...patch }
    if (n.start > today) return flash('A period cannot start in the future')
    if (n.end && (n.end < n.start || diffDays(n.start, n.end) > 14)) return flash('End date must be within 14 days after the start')
    savePeriod(n)
  }
  return (
    <div className="stack">
      <div className="card">
        <div className="row between">
          <button className="icon-btn" onClick={() => step(-1)} aria-label="Previous month"><Icon n="left" /></button>
          <h2 className="month">{m.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</h2>
          <button className="icon-btn" onClick={() => step(1)} aria-label="Next month"><Icon n="right" /></button>
        </div>
        <div className="grid dow">{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <span key={i}>{d}</span>)}</div>
        <div className="grid">
          {cells.map((d, i) => d ? (
            <button key={d} className={`day ph-${phaseOf(d, data.periods, pred) || 'none'} ${d === today ? 'today' : ''}`} onClick={() => openDay(d)} aria-label={`${fmt(d, { dateStyle: 'long' })}${phaseOf(d, data.periods, pred) ? ', ' + PHASES[phaseOf(d, data.periods, pred)].name : ''}`}>
              <span className="num">{parse(d).getDate()}</span>{data.checkins[d] && <i className="dot" />}
            </button>
          ) : <span key={'e' + i} />)}
        </div>
        <div className="legend">{['period', 'fertile', 'ovulation', 'follicular', 'luteal'].map((k) => <span key={k}><i className={`sw ph-${k}`} />{PHASES[k].name.replace(' phase', '')}</span>)}</div>
        <p className="small muted">Colours after your latest period are estimates that update as you log.</p>
      </div>
      <div className="card">
        <h3>Cycle history</h3>
        {data.periods.length === 0 && <p className="muted">No periods logged. Tap any past day above to log one.</p>}
        {[...data.periods].reverse().map((p, i, arr) => {
          const prev = arr[i + 1]
          return (
            <div className="hist" key={p.id}>
              <div className="row between">
                <span className="small muted">{prev ? `${diffDays(prev.start, p.start)}-day cycle` : 'First logged'}{p.end ? ` · ${diffDays(p.start, p.end) + 1}-day period` : ''}</span>
                <button className="link danger" onClick={() => { removePeriod(p.id); flash('Period removed') }}>Delete</button>
              </div>
              <div className="row">
                <label className="field half">Start<input type="date" max={today} value={p.start} onChange={(e) => e.target.value && edit(p, { start: e.target.value })} /></label>
                <label className="field half">End<input type="date" max={today} value={p.end || ''} min={p.start} onChange={(e) => edit(p, { end: e.target.value || null })} /></label>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function CheckinForm({ date, existing, saveCheckin, flash }) {
  const [f, setF] = useState({ mood: null, energy: null, sleep: '', symptoms: [], note: '', ...existing })
  const [err, setErr] = useState('')
  const toggle = (s) => setF((x) => ({ ...x, symptoms: x.symptoms.includes(s) ? x.symptoms.filter((y) => y !== s) : [...x.symptoms, s] }))
  const save = () => {
    const sleep = f.sleep === '' || f.sleep == null ? null : Number(f.sleep)
    if (sleep !== null && (Number.isNaN(sleep) || sleep < 0 || sleep > 24)) return setErr('Sleep must be between 0 and 24 hours')
    if ((f.note || '').length > 500) return setErr('Notes can be up to 500 characters')
    setErr(''); saveCheckin({ ...f, date, sleep }); flash('Check-in saved')
  }
  const scale = (key) => <div className="chips">{MOODS.map((m, i) => <button key={m} type="button" className={`chip ${f[key] === i + 1 ? 'on' : ''}`} onClick={() => setF({ ...f, [key]: i + 1 })}>{m}</button>)}</div>
  return (
    <div className="stack tight">
      <h3>Daily check-in</h3>
      <div><label className="lab">Mood</label>{scale('mood')}</div>
      <div><label className="lab">Energy</label>{scale('energy')}</div>
      <label className="field">Hours slept<input type="number" inputMode="decimal" min="0" max="24" step="0.5" value={f.sleep ?? ''} onChange={(e) => setF({ ...f, sleep: e.target.value })} /></label>
      <div><label className="lab">Symptoms</label><div className="chips">{SYMPTOMS.map((s) => <button key={s} type="button" className={`chip ${f.symptoms.includes(s) ? 'on' : ''}`} onClick={() => toggle(s)}>{s}</button>)}</div></div>
      <label className="field">Note<textarea rows="3" maxLength="500" value={f.note || ''} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
      {err && <p className="error" role="alert">{err}</p>}
      <button className="btn" onClick={save}>Save check-in</button>
    </div>
  )
}

function DaySheet({ date, data, pred, today, savePeriod, removePeriod, saveCheckin, flash, close }) {
  const future = date > today
  const phase = phaseOf(date, data.periods, pred)
  const plen = pred?.periodLen || data.settings.periodLen
  const inPeriod = data.periods.find((p) => date >= p.start && date <= (p.end || addDays(p.start, plen - 1)))
  const startsHere = data.periods.some((p) => p.start === date)
  const open = [...data.periods].reverse().find((p) => p.start <= date && !p.end && diffDays(p.start, date) <= 14)
  return (
    <Sheet title={fmt(date, { weekday: 'long', day: 'numeric', month: 'long' })} onClose={close}>
      <div className="stack tight">
        {phase && <p><span className={`pill ph-${phase}`}>{PHASES[phase].name}</span> <span className="small muted">estimate</span></p>}
        {future ? <p className="muted">This day is in the future, so you can't log it yet.</p> : (
          <>
            <div className="row wrap">
              {!startsHere && <button className="btn" onClick={() => { savePeriod({ id: uid(), start: date, end: null }); flash('Period start logged'); close() }}>Period started</button>}
              {open && date > open.start && <button className="btn" onClick={() => { savePeriod({ ...open, end: date }); flash('Period end logged'); close() }}>Period ended</button>}
              {inPeriod && <button className="btn ghost danger" onClick={() => { removePeriod(inPeriod.id); flash('Period removed'); close() }}>Remove this period</button>}
            </div>
            <CheckinForm date={date} existing={data.checkins[date]} saveCheckin={saveCheckin} flash={flash} />
          </>
        )}
      </div>
    </Sheet>
  )
}

/* ---------- Insights ---------- */
function Insights({ data, pred, today }) {
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13))
  const W = 300, H = 110
  const line = (key) => days.map((d, i) => { const v = data.checkins[d]?.[key]; if (!v) return ''; const cmd = i > 0 && data.checkins[days[i - 1]]?.[key] ? 'L' : 'M'; return `${cmd}${(i / 13) * W},${H - ((v - 1) / 4) * (H - 10) - 5}` }).join(' ')
  const all = Object.values(data.checkins)
  const counts = {}
  all.forEach((c) => (c.symptoms || []).forEach((s) => { (counts[s] ||= []).push(c.date) }))
  const top = Object.entries(counts).sort((a, b) => b[1].length - a[1].length).slice(0, 5)
  let pattern = null
  if (top[0] && top[0][1].length >= 3 && pred) {
    const byPhase = {}; top[0][1].forEach((d) => { const p = phaseOf(d, data.periods, pred); if (p) byPhase[p] = (byPhase[p] || 0) + 1 })
    const [ph, n] = Object.entries(byPhase).sort((a, b) => b[1] - a[1])[0] || []
    if (ph && n >= 2) pattern = `You logged ${top[0][0].toLowerCase()} most often around your ${PHASES[ph].name.toLowerCase()} (${n} of ${top[0][1].length} times). This is a pattern in your records, not a cause.`
  }
  const sleeps = days.map((d) => data.checkins[d]?.sleep).filter((v) => v != null)
  const avgSleep = sleeps.length ? (sleeps.reduce((a, b) => a + b, 0) / sleeps.length).toFixed(1) : null
  const phase = phaseOf(today, data.periods, pred)
  const maxGap = Math.max(...(pred?.gaps || [0]), 1)
  return (
    <div className="stack">
      <div className="card">
        <h3>Cycle length</h3>
        {pred?.gaps.length ? (
          <>
            <div className="bars">{pred.gaps.map((g, i) => <div key={i} className="bar-col"><span className="num small">{g}</span><i style={{ height: `${(g / maxGap) * 90}px` }} /></div>)}</div>
            <p className="small muted">Your last {pred.gaps.length} cycles in days. Average: <b className="num">{pred.avg}</b>. Cycles vary naturally, and 28 days is not a rule.</p>
          </>
        ) : <p className="muted">Log two periods to see your cycle length.</p>}
      </div>
      <div className="card">
        <h3>Mood and energy, last 14 days</h3>
        {all.length ? (
          <>
            <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label="Mood and energy over the last 14 days">
              <path d={line('mood')} fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d={line('energy')} fill="none" stroke="var(--gold)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="legend"><span><i className="sw" style={{ background: 'var(--primary)' }} />Mood</span><span><i className="sw" style={{ background: 'var(--gold)' }} />Energy</span></div>
          </>
        ) : <p className="muted">Complete a few daily check-ins to see your trends.</p>}
      </div>
      <div className="card">
        <h3>Symptoms you log most</h3>
        {top.length ? top.map(([s, ds]) => <div className="meter" key={s}><span>{s}</span><div><i style={{ width: `${(ds.length / top[0][1].length) * 100}%` }} /></div><span className="num small">{ds.length}</span></div>) : <p className="muted">No symptoms logged yet.</p>}
        {pattern && <p className="insight">{pattern}</p>}
      </div>
      <div className="card"><h3>Sleep</h3>{avgSleep ? <p>You averaged <b className="num">{avgSleep}</b> hours over {sleeps.length} logged nights this fortnight.</p> : <p className="muted">Add hours slept in a check-in to see your average.</p>}</div>
      <div className="card"><h3>Learn: {PHASES[phase || 'follicular'].name}</h3><p>{PHASES[phase || 'follicular'].blurb}</p></div>
      <p className="disclaimer">Insights describe patterns in what you recorded. They are not diagnoses. See a doctor if symptoms are severe or worry you.</p>
    </div>
  )
}

/* ---------- Awanga AI ---------- */
const STARTERS = ['What phase am I in, and what does it mean?', 'Why might I feel tired before my period?', 'How can I sleep better this week?', 'What patterns do you see in my records?']
function Chat({ data, pred, today, session, addChat, clearChat, saveSettings, flash }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const end = useRef(null)
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [data.chat.length, busy])
  const send = async (q) => {
    q = (q ?? text).trim()
    if (!q || busy) return
    if (!configured) return setErr('Awanga AI needs Supabase. Add your keys to .env and deploy the awanga-ai function (see README).')
    const msg = { id: uid(), role: 'user', content: q, at: new Date().toISOString() }
    addChat(msg); setText(''); setBusy(true); setErr('')
    try {
      const { data: res, error } = await supabase.functions.invoke('awanga-ai', {
        body: { messages: [...data.chat, msg].slice(-12).map(({ role, content }) => ({ role, content })), context: data.settings.aiContext ? buildContext(data, pred, today) : null },
      })
      if (error || res?.error) throw new Error(res?.error || error.message)
      addChat({ id: uid(), role: 'assistant', content: res.reply, at: new Date().toISOString() })
    } catch (e) { setErr(`Awanga AI couldn't reply: ${e.message}. Try again in a moment.`) } finally { setBusy(false) }
  }
  return (
    <div className="chat">
      <div className="card ai-head">
        <div className="ai-badge"><Icon n="spark" size={20} /></div>
        <div><strong>Awanga AI</strong><p className="small muted">An AI companion for cycle and wellness questions. Not a doctor.</p></div>
      </div>
      <label className="switch card">
        <input type="checkbox" checked={data.settings.aiContext} onChange={(e) => saveSettings({ aiContext: e.target.checked })} />
        <span>Let Awanga AI use my cycle records<small className="muted"> {data.settings.aiContext ? 'On: a short summary of your recent records is sent with each question.' : 'Off: answers are general and nothing from your records is shared.'}</small></span>
      </label>
      <div className="msgs" aria-live="polite">
        {data.chat.length === 0 && (
          <div className="starters"><p className="muted">Try asking:</p>{STARTERS.map((s) => <button key={s} className="chip wide" onClick={() => send(s)}>{s}</button>)}</div>
        )}
        {data.chat.map((m) => (
          <div key={m.id} className={`msg ${m.role}`}><p>{m.content}</p><time>{new Date(m.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time></div>
        ))}
        {busy && <div className="msg assistant typing" aria-label="Awanga AI is typing"><i /><i /><i /></div>}
        {err && <p className="error" role="alert">{err}</p>}
        <div ref={end} />
      </div>
      <div className="composer">
        <input value={text} maxLength={1000} placeholder="Ask Awanga AI…" onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} aria-label="Message" />
        <button className="btn round" onClick={() => send()} disabled={busy || !text.trim()} aria-label="Send"><Icon n="send" size={20} /></button>
      </div>
      {data.chat.length > 0 && <button className="link center" onClick={() => { clearChat(); flash('Conversation deleted') }}>Delete conversation history</button>}
    </div>
  )
}

/* ---------- Profile, menu, auth ---------- */
function Profile({ data, session, saveSettings, eraseAll, openAuth, signOut, today, flash }) {
  const [name, setName] = useState(data.settings.name)
  useEffect(() => setName(data.settings.name), [data.settings.name])
  const guestDays = diffDays(data.since, today)
  const exp = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ periods: data.periods, checkins: data.checkins, settings: data.settings }, null, 2)], { type: 'application/json' }))
    a.download = 'awaflow-export.json'; a.click(); URL.revokeObjectURL(a.href)
  }
  return (
    <div className="stack">
      <div className="card">
        {session ? <><h3>Your account</h3><p className="muted">{session.user.email}</p></> : (
          <>
            <h3>Guest mode · day {guestDays + 1}</h3>
            <p className="muted">Your records live only on this device. Create a free account to back them up and sync across devices. Everything you have logged comes with you.</p>
            <button className="btn" onClick={openAuth}>Create account or sign in</button>
          </>
        )}
      </div>
      <div className="card">
        <label className="field">Your name<input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} onBlur={() => name !== data.settings.name && saveSettings({ name: name.trim() })} /></label>
      </div>
      <div className="card stack tight">
        <h3>Your data</h3>
        <button className="btn ghost" onClick={exp}>Export my data (JSON)</button>
        <button className="btn ghost danger" onClick={() => window.confirm('Erase all periods, check-ins and AI conversations? This cannot be undone.') && eraseAll()}>Erase all my records</button>
      </div>
      {session && <button className="btn ghost" onClick={signOut}>Sign out</button>}
    </div>
  )
}

function Menu({ data, role, saveSettings, go, close }) {
  const [c, setC] = useState(data.settings.cycleLen), [p, setP] = useState(data.settings.periodLen), [err, setErr] = useState('')
  const saveLen = () => {
    if (!(c >= 21 && c <= 45) || !(p >= 2 && p <= 10)) return setErr('Cycle length must be 21 to 45 days and period length 2 to 10 days')
    setErr(''); saveSettings({ cycleLen: Number(c), periodLen: Number(p) })
  }
  return (
    <Sheet title="Settings" onClose={close}>
      <div className="stack">
        <fieldset className="radio"><legend>Appearance</legend>
          {[['light', 'Light'], ['dark', 'Dark'], ['system', 'System default']].map(([v, l]) => (
            <label key={v}><input type="radio" name="theme" checked={data.settings.theme === v} onChange={() => saveSettings({ theme: v })} />{l}</label>
          ))}
        </fieldset>
        <div><h3>Typical cycle</h3><p className="small muted">Used until you have logged enough cycles for AwaFlow to learn your own.</p>
          <div className="row">
            <label className="field half">Cycle length (days)<input type="number" min="21" max="45" value={c} onChange={(e) => setC(e.target.value)} onBlur={saveLen} /></label>
            <label className="field half">Period length (days)<input type="number" min="2" max="10" value={p} onChange={(e) => setP(e.target.value)} onBlur={saveLen} /></label>
          </div>{err && <p className="error" role="alert">{err}</p>}
        </div>
        {role === 'admin' && <button className="btn ghost" onClick={() => { go('admin'); close() }}>Open admin dashboard</button>}
        <p className="small muted">AwaFlow shares educational information only. It is not medical advice and does not diagnose conditions. Cycle and fertility predictions are estimates and are not a method of contraception.</p>
      </div>
    </Sheet>
  )
}

function Auth({ flash, close }) {
  const [mode, setMode] = useState('signup')
  const [f, setF] = useState({ name: '', email: '', password: '' })
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false), [info, setInfo] = useState('')
  if (!configured) return <Sheet title="Account" onClose={close}><p>Accounts need Supabase. Add your keys to <code>.env</code> and restart (see README). Guest mode works without it.</p></Sheet>
  const submit = async (e) => {
    e.preventDefault(); setErr('')
    if (!/^\S+@\S+\.\S+$/.test(f.email)) return setErr('Enter a valid email address')
    if (mode !== 'forgot' && f.password.length < 8) return setErr('Password must be at least 8 characters')
    setBusy(true)
    try {
      if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(f.email, { redirectTo: window.location.origin }); if (error) throw error
        setInfo('Check your email for a reset link.')
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email: f.email, password: f.password, options: { data: { display_name: f.name.trim() } } }); if (error) throw error
        if (data.session) { flash('Welcome to AwaFlow'); close() } else setInfo('Almost there. Check your email to confirm your address, then sign in.')
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: f.email, password: f.password }); if (error) throw error
        flash('Signed in'); close()
      }
    } catch (e2) { setErr(e2.message) } finally { setBusy(false) }
  }
  const T = { signup: 'Create your account', signin: 'Sign in', forgot: 'Reset password' }
  return (
    <Sheet title={T[mode]} onClose={close}>
      {info ? <p>{info}</p> : (
        <form className="stack" onSubmit={submit} noValidate>
          {mode === 'signup' && <label className="field">Name (optional)<input value={f.name} maxLength={40} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="given-name" /></label>}
          <label className="field">Email<input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" /></label>
          {mode !== 'forgot' && <label className="field">Password<input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} /></label>}
          {err && <p className="error" role="alert">{err}</p>}
          <button className="btn" disabled={busy}>{busy ? 'Please wait…' : T[mode]}</button>
          <div className="row between">
            <button type="button" className="link" onClick={() => setMode(mode === 'signup' ? 'signin' : 'signup')}>{mode === 'signup' ? 'I already have an account' : 'Create an account'}</button>
            {mode === 'signin' && <button type="button" className="link" onClick={() => setMode('forgot')}>Forgot password?</button>}
          </div>
        </form>
      )}
    </Sheet>
  )
}

function NewPassword({ flash, done }) {
  const [pw, setPw] = useState(''), [err, setErr] = useState('')
  const save = async (e) => {
    e.preventDefault()
    if (pw.length < 8) return setErr('Password must be at least 8 characters')
    const { error } = await supabase.auth.updateUser({ password: pw })
    if (error) return setErr(error.message)
    flash('Password updated'); done()
  }
  return <form className="app stack pad" onSubmit={save}><Logo size={56} /><h2>Choose a new password</h2>
    <label className="field">New password<input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" /></label>
    {err && <p className="error" role="alert">{err}</p>}<button className="btn">Update password</button></form>
}

/* ---------- Admin (data comes from SECURITY DEFINER functions that re-check the admin role in the database) ---------- */
function Admin({ flash }) {
  const [s, setS] = useState(null), [users, setUsers] = useState([])
  const load = useCallback(async () => {
    const [a, b] = await Promise.all([supabase.rpc('admin_stats'), supabase.rpc('admin_users')])
    if (a.error || b.error) return flash('Admin access denied or unavailable')
    setS(a.data); setUsers(b.data)
  }, [flash])
  useEffect(() => { load() }, [load])
  if (!s) return <p className="muted pad">Loading…</p>
  const stat = (l, v) => <div className="stat"><b className="num">{v}</b><span className="small muted">{l}</span></div>
  const max = Math.max(...s.signups_14d.map((x) => x.n), 1)
  return (
    <div className="stack">
      <div className="card"><h3>Overview</h3><div className="stats">
        {stat('Registered users', s.total_users)}{stat('New, 7 days', s.new_7d)}{stat('New, 30 days', s.new_30d)}
        {stat('Active, 7 days', s.active_7d)}{stat('Check-ins logged', s.checkins_total)}{stat('Periods logged', s.periods_total)}
        {stat('AI requests, 7 days', s.ai_requests_7d)}{stat('AI tokens, 7 days', s.ai_tokens_7d)}
      </div></div>
      <div className="card"><h3>Sign-ups, last 14 days</h3><div className="bars">{s.signups_14d.map((x) => <div key={x.day} className="bar-col"><span className="num small">{x.n}</span><i style={{ height: `${(x.n / max) * 70 + 2}px` }} /></div>)}</div></div>
      <div className="card"><h3>Users</h3>
        <p className="small muted">Admins see account details only, never health records or AI conversations.</p>
        <ul className="list">{users.map((u) => (
          <li key={u.id}><span>{u.display_name || u.email}<br /><span className="small muted">{u.email} · joined {fmt(u.created_at.slice(0, 10))}</span></span>
            <button className="link" onClick={async () => { const r = u.role === 'admin' ? 'user' : 'admin'; if (!window.confirm(`Change role to ${r}?`)) return; const { error } = await supabase.rpc('admin_set_role', { target: u.id, new_role: r }); error ? flash(error.message) : load() }}>{u.role}</button></li>
        ))}</ul>
      </div>
    </div>
  )
}
