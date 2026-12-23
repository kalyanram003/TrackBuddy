import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Link, useParams } from 'react-router-dom'
import { useDock } from '../../app/DockContext'
import { PageHeader } from '../../app/PageHeader'
import { addDays, localDate, parseDay } from '../../lib/dates'
import type { TaskDto } from '../../lib/types'
import { colorOf } from '../today/listColor'
import { TaskRow } from '../today/TaskRow'
import { TaskSheet } from '../today/TaskSheet'
import { useListTasks, useLists } from './useLists'
import './lists.css'

function dayLabel(day: string) {
  const today = localDate()
  if (day === today) return 'Today'
  if (day === addDays(today, 1)) return 'Tomorrow'
  if (day < today) return 'Overdue'
  return parseDay(day).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })
}

export function ListDetailPage() {
  const id = Number(useParams().id)
  const lists = useLists()
  const tasks = useListTasks(id)
  const dock = useDock()
  const list = lists.data?.find((l) => l.id === id)
  const [editing, setEditing] = useState<TaskDto | null>(null)
  const [showDone, setShowDone] = useState(false)
  const [text, setText] = useState('')

  const all = tasks.data ?? []
  const upcoming = all.filter((t) => !t.completedAt && t.dueDate)
  const noDate = all.filter((t) => !t.completedAt && !t.dueDate)
  const done = all.filter((t) => t.completedAt)

  function complete(t: TaskDto) {
    dock.pulsePile()
    dock.toast(`Done: ${t.title}`, () => tasks.uncomplete(t.id))
    return tasks.completeAsync(t.id)
  }

  const rows = (xs: TaskDto[], dated: boolean) => (
    <AnimatePresence initial={false}>
      {xs.map((t, i) => (
        <motion.div key={t.id} layout="position" exit={{ opacity: 0 }}>
          {dated && dayLabel(t.dueDate!) !== (i > 0 ? dayLabel(xs[i - 1].dueDate!) : '') && <span className="when">{dayLabel(t.dueDate!)}</span>}
          <TaskRow task={t} list={list} onComplete={complete} onOpen={setEditing} hideTag />
        </motion.div>
      ))}
    </AnimatePresence>
  )

  if (lists.data && !list) {
    return (
      <>
        <PageHeader><h1 className="page-title">List not found</h1></PageHeader>
        <p className="empty">This list was deleted or never existed. <Link to="/lists">Back to lists</Link></p>
      </>
    )
  }

  return (
    <>
      <PageHeader>
        <Link to="/lists" className="back">Lists</Link>
        <h1 className="page-title ltitle" style={{ ['--c' as string]: colorOf(list?.color) }}>{list?.name ?? ''}</h1>
      </PageHeader>
      <div className="stack ldetail">
        <div className="ghost g2" />
        <div className="ghost g1" />
        <section className="sheet" aria-label={list?.name ?? 'List'}>
          <input className="ladd" placeholder={`Add to ${list?.name ?? 'this list'}`} aria-label={`Add a task to ${list?.name ?? 'this list'}`} value={text} maxLength={500}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && text.trim()) { tasks.create({ title: text.trim() }); setText('') } }} />
          {tasks.isPending && <><div className="skel" /><div className="skel" /></>}
          {tasks.isError && <p className="empty" role="alert">Tasks didn't load. Check your connection.</p>}
          {upcoming.length > 0 && <div className="sec"><h2>Upcoming</h2>{rows(upcoming, true)}</div>}
          {noDate.length > 0 && <div className="sec"><h2>No date</h2>{rows(noDate, false)}</div>}
          {tasks.data && upcoming.length + noDate.length === 0 && <p className="empty">Nothing open in this list. Add something above.</p>}
          {done.length > 0 && (
            <div className="sec">
              <button className="done-toggle" aria-expanded={showDone} onClick={() => setShowDone(!showDone)}>Done ({done.length})</button>
              {showDone && done.map((t) => (
                <div className="done-row" key={t.id}><s>{t.title}</s><button onClick={() => tasks.uncomplete(t.id)}>Not done</button></div>
              ))}
            </div>
          )}
        </section>
      </div>
      <TaskSheet task={editing} lists={lists.data ?? []} onClose={() => setEditing(null)}
        onSave={(tid, patch) => tasks.update(tid, patch)} onDelete={(tid) => tasks.remove(tid)} />
    </>
  )
}
