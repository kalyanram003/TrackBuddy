import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { useDock } from '../../app/DockContext'
import { PageHeader } from '../../app/PageHeader'
import { useScrollFold } from '../../app/useScrollFold'
import { useDayRollover } from '../../app/useDayRollover'
import { api } from '../../lib/api'
import { addDays, parseDay } from '../../lib/dates'
import type { ListDto, TaskDto } from '../../lib/types'
import { colorOf, listById } from './listColor'
import { ProgressRing } from './ProgressRing'
import { TaskRow } from './TaskRow'
import { TaskSheet } from './TaskSheet'
import { useToday } from './useToday'
import './today.css'

const open = (t: TaskDto) => !t.completedAt

/** moves a task to another day, keeping its time of day */
function shiftTo(t: TaskDto, day: string) {
  if (!t.startAt) return { dueDate: day }
  const s = new Date(t.startAt)
  const d = parseDay(day)
  d.setHours(s.getHours(), s.getMinutes(), 0, 0)
  return { dueDate: day, startAt: d.toISOString() }
}

function isNow(t: TaskDto, now: number) {
  if (!t.startAt) return false
  const start = new Date(t.startAt).getTime()
  return now >= start && now < start + (t.durationMin ?? 30) * 60_000
}

export function TodayPage() {
  const folded = useScrollFold()
  const dock = useDock()
  const today = useToday()
  const { data } = today
  const lists = useQuery({ queryKey: ['lists'], queryFn: () => api<ListDto[]>('/api/lists') })
  const tomorrowDay = data ? addDays(data.date, 1) : null
  const tomorrow = useQuery({
    queryKey: ['tasks', 'day', tomorrowDay],
    queryFn: () => api<TaskDto[]>(`/api/tasks?date=${tomorrowDay}&status=open`),
    enabled: !!tomorrowDay,
  })
  const [editing, setEditing] = useState<TaskDto | null>(null)
  const [showDone, setShowDone] = useState(false)
  const [leaving, setLeaving] = useState<Set<number>>(() => new Set())
  const qc = useQueryClient()
  useDayRollover(() => qc.invalidateQueries({ queryKey: ['today'] }))
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 60_000); return () => clearInterval(id) }, [])

  const doneToday = useMemo(() => (data ? [...data.timed, ...data.untimed].filter((t) => t.completedAt) : []), [data])
  useEffect(() => { dock.setPile(() => setShowDone(true)); return () => dock.setPile() }, [dock])

  const date = data ? parseDay(data.date) : new Date()
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(date); d.setDate(date.getDate() - date.getDay() + i); return d })
  const overdue = data?.overdue.filter(open) ?? []
  const fromYesterday = data && overdue.every((t) => t.dueDate === addDays(data.date, -1))

  // a row being ticked stays on the sheet until its animation is over
  function complete(t: TaskDto) {
    setLeaving((s) => new Set(s).add(t.id))
    dock.pulsePile()
    dock.toast(`Done: ${t.title}`, () => today.uncomplete(t.id))
    return today.completeAsync(t.id)
  }
  function settled(t: TaskDto) {
    setLeaving((s) => { const n = new Set(s); n.delete(t.id); return n })
  }
  function toTomorrow(t: TaskDto) {
    if (!data) return
    today.update(t.id, shiftTo(t, addDays(data.date, 1)))
    dock.toast(`Moved to tomorrow: ${t.title}`, () => today.update(t.id, shiftTo(t, data.date)))
  }
  function pullOverdue() {
    if (!data) return
    overdue.forEach((t) => today.update(t.id, shiftTo(t, data.date)))
    dock.toast(`Moved ${overdue.length} to today`)
  }

  const row = (t: TaskDto, timed: boolean) => (
    <motion.div key={t.id} layout="position" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
      <TaskRow task={t} list={listById(lists.data, t.listId)} showTime={timed} now={timed && isNow(t, now)}
        onComplete={complete} onSettled={settled} onOpen={setEditing} onTomorrow={toTomorrow} />
    </motion.div>
  )

  const shown = (t: TaskDto) => open(t) || leaving.has(t.id)
  const timed = data?.timed.filter(shown) ?? []
  const untimed = data?.untimed.filter(shown) ?? []

  return (
    <>
      <PageHeader folded={folded} extra={data && <ProgressRing done={data.doneToday} total={data.totalToday} />} below={
        <div className="week" aria-label="This week">
          {week.map((d) => (
            <div key={d.toDateString()} aria-current={d.toDateString() === date.toDateString() ? 'date' : undefined}>
              {d.toLocaleDateString([], { weekday: 'short' })}<b>{d.getDate()}</b>
            </div>
          ))}
        </div>
      }>
        <h1 className="date">
          <span className="day">{date.getDate()}</span>
          <span><span className="wd">{date.toLocaleDateString([], { weekday: 'long' })}</span><span className="mon">{date.toLocaleDateString([], { month: 'long' })}</span></span>
        </h1>
      </PageHeader>

      <div className="board">
        <div className="stack">
          <div className="ghost g2" />
          <div className="ghost g1">{tomorrow.data && <span>Tomorrow, {tomorrow.data.length} {tomorrow.data.length === 1 ? 'task' : 'tasks'}</span>}</div>
          <AnimatePresence>
            {overdue.length > 0 && (
              <motion.button key="flag" className="flag" onClick={pullOverdue} initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
                exit={{ y: 30, opacity: 0, rotate: 8 }} transition={{ type: 'spring', damping: 18, stiffness: 260 }}>
                {overdue.length} left from {fromYesterday ? 'yesterday' : 'earlier'}
              </motion.button>
            )}
          </AnimatePresence>
          <section className="sheet" aria-label="Today">
            {today.isPending && <div aria-busy="true"><div className="skel" /><div className="skel" /><div className="skel" /></div>}
            {today.isError && (
              <div className="oops" role="alert">
                <p className="empty">Today's sheet didn't load. Check your connection.</p>
                <button className="quiet" onClick={() => today.refetch()}>Try again</button>
              </div>
            )}
            {data && (
              <>
                {timed.length > 0 && (
                  <div className="sec"><h2>Schedule</h2><AnimatePresence initial={false}>{timed.map((t) => row(t, true))}</AnimatePresence></div>
                )}
                <div className="sec">
                  {timed.length > 0 && <h2>Anytime today</h2>}
                  <AnimatePresence initial={false}>{untimed.map((t) => row(t, false))}</AnimatePresence>
                  {timed.length + untimed.length === 0 && (
                    <p className="empty">{data.doneToday > 0 ? `All ${data.doneToday} done. The sheet is clear.` : 'Nothing on today\u2019s sheet. Type a task below.'}</p>
                  )}
                </div>
              </>
            )}
          </section>
        </div>

        <aside className="side">
          <h2>Lists</h2>
          <nav className="lists" aria-label="Lists">
            {lists.data?.map((l) => (
              <Link key={l.id} to={`/lists/${l.id}`} style={{ ['--c' as string]: colorOf(l.color) }}>
                <i aria-hidden />{l.name} <small>{l.openCount}</small>
              </Link>
            ))}
          </nav>
        </aside>
      </div>

      <TaskSheet task={editing} lists={lists.data ?? []} onClose={() => setEditing(null)}
        onSave={(id, patch) => today.update(id, patch)}
        onDelete={(id) => { const t = editing; today.remove(id); if (t) dock.toast(`Deleted: ${t.title}`) }} />

      <AnimatePresence>
        {showDone && (
          <>
            <motion.div key="veil" className="veil" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowDone(false)} />
            <motion.section key="done" className="upsheet done-list" aria-label="Done today" initial={{ y: '105%' }} animate={{ y: 0 }} exit={{ y: '105%' }}
              transition={{ type: 'spring', damping: 32, stiffness: 320 }}>
              <div className="grab" />
              <h2>Done today</h2>
              {doneToday.length === 0 && <p className="empty">Nothing done yet. Tick a task and it lands here.</p>}
              {doneToday.map((t) => (
                <div className="done-row" key={t.id}><s>{t.title}</s><button onClick={() => today.uncomplete(t.id)}>Not done</button></div>
              ))}
            </motion.section>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
