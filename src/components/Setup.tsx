import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { config, genres, reduceMotion } from '../config'
import ActionBar from './ActionBar'
import SortablePlayer from './SortablePlayer'
import {
  DndContext, closestCenter, KeyboardSensor, PointerSensor, TouchSensor, useSensor, useSensors, type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { restrictToVerticalAxis, restrictToParentElement } from '@dnd-kit/modifiers'

import ModeSwitch from './ModeSwitch'
import Stepper from './Stepper'
import CategoryPicker from './CategoryPicker'
import { impostor, maxImpostors, wordCategories, type Mode } from '../config'

type Props = {
  names: string[]
  setNames: (n: string[]) => void
  turns: number
  setTurns: (n: number) => void
  mode: Mode
  setMode: (m: Mode) => void
  impostors: number
  setImpostors: (n: number) => void
  cats: string[]
  setCats: (c: string[]) => void
  onStart: () => void
}

const { min: TMIN, max: TMAX } = config.players.turnsPerPlayer
const PMAX = config.players.max
let uid = 0
const newId = () => `p${++uid}`

export default function Setup({ names, setNames, turns, setTurns, mode, setMode, impostors, setImpostors, cats, setCats, onStart }: Props) {
  const isImp = mode === 'impostor'
  const minPlayers = isImp ? impostor.players.min : config.players.min
  const rmin = isImp ? impostor.rounds.min : TMIN
  const rmax = isImp ? impostor.rounds.max : TMAX
  const impMax = maxImpostors(names.length)
  const [draft, setDraft] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLOListElement>(null)
  const full = names.length >= PMAX
  // Stable ids so duplicate names still sort correctly
  const [ids, setIds] = useState(() => names.map(newId))
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const from = ids.indexOf(String(active.id))
    const to = ids.indexOf(String(over.id))
    setIds(arrayMove(ids, from, to))
    setNames(arrayMove(names, from, to))
  }

  const remove = (i: number) => {
    setIds(ids.filter((_, j) => j !== i))
    setNames(names.filter((_, j) => j !== i))
  }
  const nameOf = (id: string | number) => names[ids.indexOf(String(id))]
  const turnOf = (id: string | number) => ids.indexOf(String(id)) + 1

  useEffect(() => {
    if (reduceMotion()) return
    const ctx = gsap.context(() => {
      gsap.from('[data-enter]', { y: 24, opacity: 0, duration: 0.28, stagger: 0.06, ease: 'power3.out' })
    }, root)
    return () => ctx.revert()
  }, [])

  const add = () => {
    const n = draft.trim()
    if (!n || full) return
    setNames([...names, n])
    setIds([...ids, newId()])
    setDraft('')
    requestAnimationFrame(() => {
      const last = listRef.current?.lastElementChild
      if (last && !reduceMotion()) gsap.from(last, { x: -16, opacity: 0, duration: 0.2, ease: 'power2.out', clearProps: 'opacity,transform' })
    })
  }

  return (
    <div ref={root} className="grid grid-cols-[minmax(0,1fr)] gap-8 py-8 pb-32 md:grid-cols-[1.1fr_1fr] md:gap-16 md:py-16 md:pb-16">
      <section aria-labelledby="title" className="flex flex-col gap-6">
        <h1 id="title" data-enter className="font-display text-[clamp(56px,16vw,128px)] uppercase leading-[0.85] tracking-tight">
          Solo<br /><span className="text-clay">Sprint</span>
        </h1>
        <div data-enter><ModeSwitch mode={mode} setMode={setMode} /></div>
        <p data-enter className="max-w-[48ch] text-[20px]">
          {isImp
            ? 'Pass the phone around. Everyone sees the secret word except the impostor, who only gets a one-word hint. Say one clue each, then vote out the faker.'
            : 'Spin the wheel, get a genre, answer one question. Right answer, one point. Everyone takes turns until the rounds run out.'}
        </p>
        <ul data-enter className="flex flex-wrap gap-2" aria-label={isImp ? 'Word categories' : 'Genres on the wheel'}>
          {(isImp ? wordCategories : genres).map((g) => (
            <li key={g.key} className="label border-2 border-peach px-3 py-1">{g.label}</li>
          ))}
        </ul>
        <dl data-enter className="grid max-w-md grid-cols-3 border-[3px] border-peach">
          {(isImp
            ? [
                ['Players', `${impostor.players.min}–${impostor.players.max}`],
                ['Escape', `+${impostor.scoring.impostorEscapes} pts`],
                ['Catch', `+${impostor.scoring.crewCatchesImpostor} pt`],
              ]
            : [
                ['Players', `${config.players.min}–${PMAX}`],
                ['Correct', `+${config.scoring.correctAnswer} pt`],
                ['Podium', `Top ${config.results.podium}`],
              ]
          ).map(([k, v], i) => (
            <div key={k} className={`p-4 ${i ? 'border-l-[3px] border-peach' : ''}`}>
              <dt className="label">{k}</dt>
              <dd className="font-display text-[20px]">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="setup" data-enter className="panel flex flex-col gap-6 p-4 shadow-[8px_8px_0_0_#A56F63] md:p-8">
        <h2 id="setup" className="font-display text-[32px] uppercase leading-none">Who's playing?</h2>

        <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); add() }}>
          <label htmlFor="pname" className="label">Player name</label>
          <div className="flex gap-2">
            <input
              id="pname"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={20}
              autoComplete="off"
              disabled={full}
              placeholder={full ? 'Table is full' : 'e.g. Bea'}
              className="min-h-14 min-w-0 flex-1 border-[3px] border-peach bg-ink px-4 text-[16px] text-peach placeholder:text-peach/60 focus-visible:outline-offset-0"
            />
            <button type="submit" className="btn btn-ghost !px-4" disabled={!draft.trim() || full}>Add</button>
          </div>
          <p className="text-[14px]" aria-live="polite">
            {names.length}/{PMAX} players{full ? ' — that’s the max.' : ''}
          </p>
        </form>

        <div className="flex flex-col gap-2">
          {names.length > 1 && <p className="label">Drag the grip to change turn order</p>}
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            modifiers={[restrictToVerticalAxis, restrictToParentElement]}
            onDragEnd={onDragEnd}
            accessibility={{
              announcements: {
                onDragStart: ({ active }) => `Picked up ${nameOf(active.id)}.`,
                onDragOver: ({ active, over }) => (over ? `${nameOf(active.id)} moved to turn ${turnOf(over.id)}.` : ''),
                onDragEnd: ({ active, over }) => (over ? `${nameOf(active.id)} dropped at turn ${turnOf(over.id)}.` : 'Dropped.'),
                onDragCancel: () => 'Move cancelled.',
              },
            }}
          >
            <SortableContext items={ids} strategy={verticalListSortingStrategy}>
              <ol ref={listRef} className="flex flex-col border-t-[3px] border-peach" aria-label="Turn order">
                {names.length === 0 && <li className="py-4">No one yet. Add players in the order they’ll go.</li>}
                {names.map((n, i) => (
                  <SortablePlayer key={ids[i]} id={ids[i]} index={i} name={n} onRemove={() => remove(i)} />
                ))}
              </ol>
            </SortableContext>
          </DndContext>
        </div>

        <Stepper id="turns-label" label={isImp ? 'Rounds' : 'Turns each'} unit={isImp ? 'rounds' : 'turns'}
          value={turns} min={rmin} max={rmax} onChange={setTurns} />
        {isImp && <CategoryPicker cats={cats} setCats={setCats} />}
        {isImp && (
          <Stepper id="imp-label" label="Impostors" unit="impostors"
            value={Math.min(impostors, impMax)} min={1} max={impMax} onChange={setImpostors} />
        )}
        <p className="text-[14px]">
          {names.length < minPlayers
            ? `Add at least ${minPlayers === 1 ? 'one player' : `${minPlayers} players`} to start.`
            : isImp
              ? `${turns} round${turns > 1 ? 's' : ''}, ${Math.min(impostors, impMax)} impostor${Math.min(impostors, impMax) > 1 ? 's' : ''} each round.${names.length >= minPlayers ? ` Up to ${impMax} with ${names.length} players.` : ''}`
              : `${names.length * turns} questions total — ${turns} round${turns > 1 ? 's' : ''}.`}
        </p>

        <ActionBar>
          <button type="button" className="btn btn-primary md:w-full" disabled={names.length < minPlayers} onClick={onStart}>
            Start the game
          </button>
        </ActionBar>
      </section>
    </div>
  )
}
