import { useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { useDock } from '../../app/DockContext'
import { PageHeader } from '../../app/PageHeader'
import { ApiError } from '../../lib/api'
import type { ListDto } from '../../lib/types'
import { colorOf, palette } from '../today/listColor'
import { useLists } from './useLists'
import './lists.css'

type Sheet = { kind: 'new' } | { kind: 'rename'; list: ListDto } | { kind: 'delete'; list: ListDto } | null

export function ListsPage() {
  const lists = useLists()
  const dock = useDock()
  const [sheet, setSheet] = useState<Sheet>(null)
  const [error, setError] = useState('')
  const close = () => { setSheet(null); setError('') }

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const req = { name: String(f.get('name')).trim(), color: String(f.get('color')) }
    if (!req.name) return
    try {
      if (sheet?.kind === 'rename') await lists.update(sheet.list.id, req)
      else await lists.create(req)
      close()
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Could not save the list. Try again.')
    }
  }

  async function remove(l: ListDto) {
    try {
      await lists.remove(l.id)
      close()
      dock.toast(`Deleted ${l.name}. Its tasks are in Inbox now.`)
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Could not delete the list. Try again.')
    }
  }

  return (
    <>
      <PageHeader><h1 className="page-title">Lists</h1></PageHeader>
      <div className="lgrid">
        {lists.isPending && [0, 1, 2].map((i) => <div key={i} className="lcard skel-card" />)}
        {lists.isError && <p className="empty" role="alert">Lists didn't load. Check your connection and pull to refresh.</p>}
        {lists.data?.map((l) => (
          <article key={l.id} className="lcard" style={{ ['--c' as string]: colorOf(l.color) }}>
            <Link to={`/lists/${l.id}`} className="lcard-main">
              <h2>{l.name}</h2>
              <p><strong>{l.openCount}</strong> open</p>
            </Link>
            <div className="lcard-actions">
              <button onClick={() => setSheet({ kind: 'rename', list: l })} aria-label={`Rename ${l.name}`}>Rename</button>
              {!l.inbox && <button onClick={() => setSheet({ kind: 'delete', list: l })} aria-label={`Delete ${l.name}`}>Delete</button>}
            </div>
          </article>
        ))}
        {lists.data && (
          <button className="lcard lnew" onClick={() => setSheet({ kind: 'new' })}>New list</button>
        )}
      </div>

      <AnimatePresence>
        {sheet && (
          <>
            <motion.div key="veil" className="veil" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close} />
            <motion.section key="sheet" className="upsheet" aria-label={sheet.kind === 'delete' ? 'Delete list' : 'List'} initial={{ y: '105%' }} animate={{ y: 0 }} exit={{ y: '105%' }}
              transition={{ type: 'spring', damping: 32, stiffness: 320 }}>
              <div className="grab" />
              {sheet.kind === 'delete' ? (
                <div className="lform">
                  <h2 className="lform-title">Delete {sheet.list.name}?</h2>
                  <p className="lede">{sheet.list.openCount > 0 ? `Its ${sheet.list.openCount} open ${sheet.list.openCount === 1 ? 'task moves' : 'tasks move'} to Inbox.` : 'It has no open tasks.'} Done tasks move too.</p>
                  {error && <p className="error" role="alert">{error}</p>}
                  <div className="ts-actions"><button className="quiet" onClick={close}>Keep it</button><button className="primary danger-fill" onClick={() => remove(sheet.list)}>Delete list</button></div>
                </div>
              ) : (
                <form className="lform" onSubmit={save}>
                  <label className="vh" htmlFor="lname">List name</label>
                  <input id="lname" name="name" className="ts-title" placeholder="List name" maxLength={60} required autoFocus
                    defaultValue={sheet.kind === 'rename' ? sheet.list.name : ''} />
                  <fieldset className="swatches">
                    <legend>Colour</legend>
                    {palette.map((p, i) => (
                      <label key={p.hex} style={{ ['--c' as string]: colorOf(p.hex) }}>
                        <input type="radio" name="color" value={p.hex}
                          defaultChecked={sheet.kind === 'rename' ? colorOf(sheet.list.color) === colorOf(p.hex) : i === 1} />
                        <span>{p.name}</span>
                      </label>
                    ))}
                  </fieldset>
                  {error && <p className="error" role="alert">{error}</p>}
                  <button className="primary">{sheet.kind === 'rename' ? 'Save changes' : 'Create list'}</button>
                </form>
              )}
            </motion.section>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
