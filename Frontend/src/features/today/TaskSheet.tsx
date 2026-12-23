import { useEffect, useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { localDate } from '../../lib/dates'
import type { ListDto, Priority, TaskDto, TaskPatch } from '../../lib/types'

interface Props {
  task: TaskDto | null
  lists: ListDto[]
  onClose: () => void
  onSave: (id: number, patch: TaskPatch) => void
  onDelete: (id: number) => void
}

const pad = (n: number) => String(n).padStart(2, '0')
function timeOf(iso: string | null) {
  if (!iso) return ''
  const d = new Date(iso)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function Form({ task, lists, onClose, onSave, onDelete }: Props & { task: TaskDto }) {
  const [confirm, setConfirm] = useState(false)
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const date = String(f.get('date') || '')
    const time = String(f.get('time') || '')
    const dur = String(f.get('duration') || '')
    const patch: TaskPatch = {
      title: String(f.get('title')).trim(),
      notes: String(f.get('notes') || '') || null,
      listId: Number(f.get('list')),
      priority: f.get('priority') as Priority,
      dueDate: date || null,
      startAt: time ? new Date(`${date || localDate()}T${time}`).toISOString() : null,
      durationMin: dur ? Number(dur) : null,
    }
    if (!patch.title) return
    onSave(task.id, patch)
    onClose()
  }
  return (
    <form className="task-form" onSubmit={submit}>
      <label className="vh" htmlFor="ts-title">Title</label>
      <input id="ts-title" name="title" className="ts-title" defaultValue={task.title} maxLength={500} required />
      <div className="ts-grid">
        <label>List
          <select name="list" defaultValue={task.listId}>{lists.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
        </label>
        <label>Priority
          <select name="priority" defaultValue={task.priority}><option value="LOW">Low</option><option value="NORMAL">Normal</option><option value="HIGH">High</option></select>
        </label>
        <label>Day<input type="date" name="date" defaultValue={task.dueDate ?? ''} /></label>
        <label>Time<input type="time" name="time" defaultValue={timeOf(task.startAt)} /></label>
        <label>Minutes<input type="number" name="duration" min={1} max={1440} defaultValue={task.durationMin ?? ''} /></label>
      </div>
      <label>Notes<textarea name="notes" rows={3} defaultValue={task.notes ?? ''} maxLength={10000} /></label>
      <div className="ts-actions">
        {confirm
          ? <button type="button" className="quiet danger" onClick={() => { onDelete(task.id); onClose() }}>Delete for good</button>
          : <button type="button" className="quiet" onClick={() => setConfirm(true)}>Delete</button>}
        <button className="primary">Save changes</button>
      </div>
    </form>
  )
}

export function TaskSheet(props: Props) {
  const { task, onClose } = props
  useEffect(() => {
    if (!task) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [task, onClose])
  return (
    <AnimatePresence>
      {props.task && (
        <>
          <motion.div key="veil" className="veil" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={props.onClose} />
          <motion.section key="sheet" className="upsheet" aria-label="Edit task" initial={{ y: '105%' }} animate={{ y: 0 }} exit={{ y: '105%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 320 }}>
            <div className="grab" />
            <Form {...props} task={props.task} />
          </motion.section>
        </>
      )}
    </AnimatePresence>
  )
}
