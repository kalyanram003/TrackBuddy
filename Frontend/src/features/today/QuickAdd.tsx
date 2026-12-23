import { useState } from 'react'
import { localDate } from '../../lib/dates'
import { useToday } from './useToday'

export function QuickAdd() {
  const { data, create } = useToday()
  const [text, setText] = useState('')
  return (
    <input
      className="dock-input"
      placeholder="Add a task or a thought"
      aria-label="Add a task for today"
      value={text}
      maxLength={500}
      onChange={(e) => setText(e.target.value)}
      onKeyDown={(e) => {
        if (e.key !== 'Enter' || !text.trim()) return
        const typed = text
        create({ title: typed.trim(), dueDate: data?.date ?? localDate() }, { onError: () => setText((t) => t || typed) })
        setText('')
      }}
    />
  )
}
