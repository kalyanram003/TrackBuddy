import { useRef } from 'react'
import { motion, useMotionValue, useTransform } from 'motion/react'
import { TickPath } from '../../app/Icons'
import { duration, hhmm } from '../../lib/dates'
import type { ListDto, TaskDto } from '../../lib/types'
import { colorOf } from './listColor'
import { useCompleteMotion } from './useCompleteMotion'

interface Props {
  task: TaskDto
  list?: ListDto
  now?: boolean
  showTime?: boolean
  /** sends the completion, rejects if the server says no */
  onComplete: (t: TaskDto) => Promise<unknown>
  /** the row finished leaving (ok) or came back (failed) */
  onSettled?: (t: TaskDto, ok: boolean) => void
  onOpen: (t: TaskDto) => void
  onTomorrow?: (t: TaskDto) => void
  hideTag?: boolean
}

export function TaskRow({ task, list, now, showTime, onComplete, onSettled, onOpen, onTomorrow, hideTag }: Props) {
  const row = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLElement>(null)
  const { play, reset } = useCompleteMotion()
  const x = useMotionValue(0)
  const hint = useTransform(x, [-120, -40, 0], [1, 0.4, 0])
  const busy = useRef(false)

  async function tick() {
    const el = row.current
    if (busy.current || !el || !title.current) return
    busy.current = true
    // send now so closing the app mid animation still saves it
    let sent: Promise<unknown>
    try { sent = Promise.resolve(onComplete(task)) } catch (e) { sent = Promise.reject(e) }
    const [res] = await Promise.allSettled([sent, play(el, title.current)])
    const ok = res.status === 'fulfilled'
    if (!ok) reset(el)
    busy.current = false
    onSettled?.(task, ok)
  }

  const timed = showTime && task.startAt
  return (
    <div className="t-wrap">
      {onTomorrow && <motion.span className="swipe-hint" style={{ opacity: hint }} aria-hidden>Tomorrow</motion.span>}
      <motion.div
        ref={row}
        className={`t${timed ? '' : ' untimed'}${now ? ' now' : ''}`}
        style={{ ['--c' as string]: colorOf(list?.color), x }}
        drag={onTomorrow ? 'x' : false}
        dragConstraints={{ left: -140, right: 0 }}
        dragElastic={0.12}
        dragSnapToOrigin
        onDragEnd={(_, info) => { if (info.offset.x < -100) onTomorrow?.(task) }}
      >
        {timed && <div className="time">{hhmm(task.startAt!)}<small>{duration(task.durationMin)}</small></div>}
        <button className="tick-btn" aria-label={`Mark ${task.title} done`} onClick={tick}>
          <span className="tick"><TickPath /></span>
        </button>
        <button className="what" onClick={() => onOpen(task)} aria-label={`Edit ${task.title}`}>
          <b ref={title}>{task.title}</b>
          {timed && <span>{list?.name}</span>}
        </button>
        {!timed && list && !hideTag && <span className="tag">{list.name}</span>}
      </motion.div>
    </div>
  )
}
