// Pure cycle logic: no React, no network. Easy to unit test and reuse.
export const iso = (d) => {
  const x = d instanceof Date ? d : new Date(d)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}
export const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d) }
export const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 864e5)
export const uid = () => crypto.randomUUID()

export const MOODS = ['Low', 'Meh', 'Okay', 'Good', 'Great']
export const SYMPTOMS = ['Cramps', 'Headache', 'Fatigue', 'Bloating', 'Breast tenderness', 'Skin changes', 'Back pain', 'Nausea', 'Mood swings', 'Poor sleep']

export const PHASES = {
  period: { name: 'Period', blurb: 'The lining of the uterus sheds. Energy is often lower, so rest and warmth can help.', tips: ['Warm drinks and gentle stretching can ease tension.', 'Honour lower energy today; slow is fine.', 'Iron-rich foods and water support you through your period.'] },
  follicular: { name: 'Follicular phase', blurb: 'Oestrogen rises after your period. Many people notice more energy and focus.', tips: ['A good day to start something new, if you feel up to it.', 'Try a walk in daylight to lift your mood.', 'Plan social time while energy is building.'] },
  fertile: { name: 'Fertile window', blurb: 'Pregnancy is more likely on these days. This is an estimate, not contraception.', tips: ['Notice how your energy and mood feel today.', 'Stay hydrated and keep movement gentle or lively, as you prefer.', 'Remember: estimates can be off, especially if your cycle varies.'] },
  ovulation: { name: 'Estimated ovulation', blurb: 'An egg may be released around now. The exact day varies from cycle to cycle.', tips: ['Some people feel a mild twinge; tell a doctor if pain is severe.', 'Keep water close and eat regular meals.', 'Log how you feel so patterns become clearer over time.'] },
  luteal: { name: 'Luteal phase', blurb: 'Progesterone rises. PMS-type symptoms such as tiredness or bloating can appear toward the end.', tips: ['Prioritise sleep; an earlier night can help.', 'Gentle movement like yoga or a walk may ease tension.', 'Be kind to yourself if your mood dips; log it to spot patterns.'] },
}

export function predict(periods, settings, today) {
  const starts = periods.map((p) => p.start).sort()
  if (!starts.length) return null
  const gaps = starts.slice(1).map((s, i) => diffDays(starts[i], s)).filter((g) => g >= 15 && g <= 60).slice(-6)
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length
  const avg = gaps.length ? Math.round(mean(gaps)) : settings.cycleLen
  const lens = periods.filter((p) => p.end).map((p) => diffDays(p.start, p.end) + 1).slice(-6)
  const periodLen = lens.length ? Math.round(mean(lens)) : settings.periodLen
  const sd = gaps.length > 1 ? Math.sqrt(mean(gaps.map((g) => (g - avg) ** 2))) : 0
  const margin = gaps.length >= 3 ? Math.max(1, Math.round(sd)) : 3 // wider when we know little
  const last = starts[starts.length - 1]
  const next = addDays(last, avg)
  const ovulation = addDays(next, -14)
  return { avg, periodLen, margin, gaps, basedOn: gaps.length, last, next, ovulation,
    fertileStart: addDays(ovulation, -5), fertileEnd: addDays(ovulation, 1),
    cycleDay: diffDays(last, today) + 1, daysToNext: diffDays(today, next) }
}

export function phaseOf(date, periods, pred) {
  if (!pred) return null
  const starts = periods.map((p) => p.start).sort()
  const s = [...starts].reverse().find((x) => x <= date)
  if (!s) return null
  const nxt = starts.find((x) => x > date)
  const len = nxt ? diffDays(s, nxt) : pred.avg
  const p = periods.find((x) => x.start === s)
  const plen = p?.end ? diffDays(s, p.end) + 1 : pred.periodLen
  let day = diffDays(s, date)
  if (!nxt) day = day % len
  day += 1
  if (day <= plen) return 'period'
  const ov = len - 13 // cycle day of ovulation (1-indexed) = 14 days before next period starts
  if (day === ov) return 'ovulation'
  if (day >= ov - 5 && day <= ov + 1) return 'fertile'
  return day < ov ? 'follicular' : 'luteal'
}

export const tipFor = (phase, date) => { const t = PHASES[phase || 'follicular'].tips; return t[parse(date).getDate() % t.length] }

// Short plain-text summary sent to Awanga AI ONLY when the user has opted in.
export function buildContext(data, pred, today) {
  const lines = []
  if (pred) {
    lines.push(`Cycle day ${pred.cycleDay}; phase: ${PHASES[phaseOf(today, data.periods, pred) || 'follicular'].name}.`)
    lines.push(`Average cycle ${pred.avg} days (from ${pred.basedOn} recorded cycles); period ~${pred.periodLen} days.`)
  } else lines.push('No periods logged yet.')
  Object.values(data.checkins).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 14).forEach((c) =>
    lines.push(`${c.date}: mood ${c.mood ?? '-'}/5, energy ${c.energy ?? '-'}/5, sleep ${c.sleep ?? '-'}h, symptoms: ${(c.symptoms || []).join(', ') || 'none'}`))
  return lines.join('\n').slice(0, 1500)
}
