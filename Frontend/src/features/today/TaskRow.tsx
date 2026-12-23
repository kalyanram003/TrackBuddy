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
  onComplete: (t: TaskDto) => void
  onOpen: (t: TaskDto) => void
  onTomorrow?: (t: TaskDto) => void
  hideTag?: boolean
}

export function TaskRow({ task, list, now, showTime, onComplete, onOpen, onTomorrow, hideTag }: Props) {
  const row = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLElement>(null)
  const play = useCompleteMotion()
  const x = useMotionValue(0)
  const hint = useTransform(x, [-120, -40, 0], [1, 0.4, 0])
  const busy = useRef(false)

  async function tick() {
    if (busy.current || !row.current || !title.current) return
    busy.current = true
    await play(row.current, title.current)
    onComplete(task)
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
