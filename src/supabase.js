import { createClient } from '@supabase/supabase-js'
import { iso } from './cycle'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
export const configured = Boolean(url && key)
export const supabase = configured ? createClient(url, key) : null

const KEY = 'awaflow:guest:v1'
export const blank = () => ({
  since: iso(new Date()), periods: [], checkins: {}, chat: [], nudgeDismissed: null,
  settings: { name: '', theme: 'system', cycleLen: 28, periodLen: 5, aiContext: false },
})
const profileRow = (s) => ({ display_name: s.name || null, theme: s.theme, cycle_length: s.cycleLen, period_length: s.periodLen, ai_context: s.aiContext })
const check = (r) => { if (r.error) throw r.error; return r }
const periodRow = (u, p) => ({ id: p.id, user_id: u, start_date: p.start, end_date: p.end || null })
const checkinRow = (u, c) => ({ user_id: u, date: c.date, mood: c.mood ?? null, energy: c.energy ?? null, sleep_hours: c.sleep ?? null, symptoms: c.symptoms || [], note: c.note || null, updated_at: new Date().toISOString() })

// One data layer. Guests -> localStorage. Signed-in users -> Supabase (protected by RLS).
export const store = {
  loadGuest() {
    try {
      const r = JSON.parse(localStorage.getItem(KEY))
      if (r) return { ...blank(), ...r, settings: { ...blank().settings, ...r.settings } }
    } catch { /* fall through to a fresh guest */ }
    const b = blank(); localStorage.setItem(KEY, JSON.stringify(b)); return b
  },
  saveGuest: (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)) } catch { /* storage full or blocked */ } },
  clearGuest: () => localStorage.removeItem(KEY),

  async loadRemote(uid) {
    const [p, per, ci, ch] = (await Promise.all([
      supabase.from('profiles').select('*').eq('id', uid).single(),
      supabase.from('periods').select('*').order('start_date'),
      supabase.from('checkins').select('*').order('date'),
      supabase.from('ai_messages').select('*').order('created_at').limit(200),
    ])).map(check)
    return {
      role: p.data.role,
      data: {
        ...blank(), since: p.data.created_at.slice(0, 10),
        settings: { name: p.data.display_name || '', theme: p.data.theme, cycleLen: p.data.cycle_length, periodLen: p.data.period_length, aiContext: p.data.ai_context },
        periods: per.data.map((r) => ({ id: r.id, start: r.start_date, end: r.end_date })),
        checkins: Object.fromEntries(ci.data.map((r) => [r.date, { date: r.date, mood: r.mood, energy: r.energy, sleep: r.sleep_hours, symptoms: r.symptoms || [], note: r.note || '' }])),
        chat: ch.data.map((r) => ({ id: r.id, role: r.role, content: r.content, at: r.created_at })),
      },
    }
  },
  upsertPeriod: async (u, p) => check(await supabase.from('periods').upsert(periodRow(u, p))),
  deletePeriod: async (id) => check(await supabase.from('periods').delete().eq('id', id)),
  upsertCheckin: async (u, c) => check(await supabase.from('checkins').upsert(checkinRow(u, c), { onConflict: 'user_id,date' })),
  saveSettings: async (u, s) => check(await supabase.from('profiles').update(profileRow(s)).eq('id', u)),
  addMessage: async (u, m) => check(await supabase.from('ai_messages').insert({ id: m.id, user_id: u, role: m.role, content: m.content, created_at: m.at })),
  clearChat: async (u) => check(await supabase.from('ai_messages').delete().eq('user_id', u)),
  async eraseRemote(u) {
    for (const t of ['periods', 'checkins', 'ai_messages']) check(await supabase.from(t).delete().eq('user_id', u))
  },
  // Guest -> account migration. Upserts by id/date so it is safe to retry and never loses data.
  async migrate(u, g) {
    if (g.periods.length) check(await supabase.from('periods').upsert(g.periods.map((p) => periodRow(u, p))))
    const cs = Object.values(g.checkins)
    if (cs.length) check(await supabase.from('checkins').upsert(cs.map((c) => checkinRow(u, c)), { onConflict: 'user_id,date' }))
    if (g.chat.length) check(await supabase.from('ai_messages').upsert(g.chat.map((m) => ({ id: m.id, user_id: u, role: m.role, content: m.content, created_at: m.at }))))
    check(await supabase.from('profiles').update(profileRow(g.settings)).eq('id', u))
  },
}
