import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { config, genres, questionBank, reduceMotion, type Genre, type Player, type Question } from '../config'
import Wheel, { type WheelHandle } from './Wheel'
import Scoreboard from './Scoreboard'
import ActionBar from './ActionBar'

type Stage = 'spin' | 'spinning' | 'genre' | 'question' | 'answered'
type Props = { names: string[]; turns: number; onFinish: (p: Player[]) => void }

const btnLabel = (stage: string) => config.flow.find((f) => f.stage === stage)?.primaryButton ?? ''

export default function Play({ names, turns, onFinish }: Props) {
  const n = names.length
  const total = n * turns
  const [players, setPlayers] = useState<Player[]>(() => names.map((name) => ({ name, score: 0 })))
  const [turn, setTurn] = useState(0)
  const [stage, setStage] = useState<Stage>('spin')
  const [genre, setGenre] = useState<Genre | null>(null)
  const [question, setQuestion] = useState<Question | null>(null)
  const used = useRef(new Set<string>())
  const wheel = useRef<WheelHandle>(null)
  const rows = useRef<(HTMLLIElement | null)[]>([])
  const stageRef = useRef<HTMLDivElement>(null)
  const primary = useRef<HTMLButtonElement>(null)

  const current = turn % n
  const round = Math.floor(turn / n) + 1
  const player = players[current]

  // Entrance per stage change: short, purposeful (<300ms)
  useLayoutEffect(() => {
    if (reduceMotion() || !stageRef.current) return
    const ctx = gsap.context(() => {
      if (stage === 'genre') gsap.from('[data-slam]', { scale: 1.6, opacity: 0, duration: 0.24, ease: 'back.out(2)' })
      if (stage === 'question') gsap.from('[data-card]', { y: 24, opacity: 0, duration: 0.24, ease: 'power3.out' })
      if (stage === 'answered') gsap.from('[data-answer]', { clipPath: 'inset(0 100% 0 0)', duration: 0.26, ease: 'power2.out' })
      if (stage === 'spin') gsap.from('[data-up]', { x: -20, opacity: 0, duration: 0.22, ease: 'power2.out' })
    }, stageRef)
    return () => ctx.revert()
  }, [stage, turn])

  // Keep keyboard flow: focus the primary action whenever the stage changes
  useEffect(() => { if (stage !== 'spinning') primary.current?.focus({ preventScroll: true }) }, [stage])

  const spin = async () => {
    setStage('spinning')
    const idx = await wheel.current!.spin()
    setGenre(genres[idx])
    setStage('genre')
  }

  const showQuestion = () => {
    if (!genre) return
    const bank = questionBank[genre.key] ?? []
    let pool = bank.filter((q) => !used.current.has(q.id))
    if (pool.length === 0) { bank.forEach((q) => used.current.delete(q.id)); pool = bank }
    const q = pool[Math.floor(Math.random() * pool.length)]
    used.current.add(q.id)
    setQuestion(q)
    setStage('question')
  }

  const mark = (correct: boolean) => {
    const pts = correct ? config.scoring.correctAnswer : config.scoring.incorrectAnswer
    const next = players.map((p, i) => (i === current ? { ...p, score: p.score + pts } : p))
    setPlayers(next)

    const row = rows.current[current]
    if (row && correct && !reduceMotion()) {
      const fly = document.createElement('span')
      fly.textContent = `+${pts}`
      fly.setAttribute('aria-hidden', 'true')
      fly.className = 'font-display absolute right-12 top-1 text-[20px] text-clay pointer-events-none'
      row.appendChild(fly)
      gsap.timeline({ onComplete: () => fly.remove() })
        .fromTo(row.querySelector('[data-score]'), { scale: 1.8 }, { scale: 1, duration: 0.28, ease: 'back.out(3)' }, 0)
        .fromTo(fly, { y: 8, opacity: 1 }, { y: -20, opacity: 0, duration: 0.6, ease: 'power1.out' }, 0)
    }
    if (!correct && stageRef.current && !reduceMotion()) {
      gsap.fromTo(stageRef.current, { x: -8 }, { x: 0, duration: 0.24, ease: 'elastic.out(1.2, 0.3)' })
    }

    if (turn + 1 >= total) { setTimeout(() => onFinish(next), reduceMotion() ? 0 : 300); return }
    setTurn(turn + 1)
    setGenre(null)
    setQuestion(null)
    setStage('spin')
  }

  const showWheel = stage === 'spin' || stage === 'spinning' || stage === 'genre'

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 py-8 pb-32 md:grid-cols-[1fr_320px] md:gap-16 md:py-12 md:pb-12">
      <div className="flex flex-col gap-6">
        {/* Turn status */}
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-4">
            <p className="label">Round {round} of {turns}</p>
            <p className="label tabular-nums">Turn {turn + 1}/{total}</p>
          </div>
          <div className="h-3 border-2 border-peach" role="progressbar" aria-label="Game progress" aria-valuemin={0} aria-valuemax={total} aria-valuenow={turn}>
            <div className="h-full bg-clay transition-[width] duration-300" style={{ width: `${(turn / total) * 100}%` }} />
          </div>
        </div>

        <div ref={stageRef} className="flex flex-col gap-6" aria-live="polite">
          <h1 data-up className="font-display text-[clamp(40px,11vw,80px)] uppercase leading-[0.9] break-words">
            <span className="block text-[20px] tracking-normal text-clay">Up now</span>
            {player.name}
          </h1>

          {showWheel && (
            <div className="grid items-center gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <Wheel ref={wheel} size="w-full max-w-[360px] mx-auto sm:mx-0" />
              <div className="min-h-24">
                {stage === 'genre' && genre ? (
                  <div data-slam className="inline-flex flex-col gap-2 border-[3px] border-peach p-4 shadow-[6px_6px_0_0_#A56F63]">
                    <span className="label">Your genre</span>
                    <span className="font-display text-[clamp(40px,10vw,64px)] uppercase leading-none">{genre.label}</span>
                  </div>
                ) : (
                  <p className="max-w-[40ch] text-[20px]">
                    {stage === 'spinning' ? 'Spinning…' : `${player.name}, hit spin. Wherever it lands, that’s your category.`}
                  </p>
                )}
              </div>
            </div>
          )}

          {!showWheel && question && genre && (
            <article data-card className="panel flex flex-col gap-6 p-4 shadow-[8px_8px_0_0_#A56F63] md:p-8">
              <p className="label flex flex-wrap gap-2">
                <span className="bg-peach px-2 py-1 text-ink">{genre.label}</span>
                {question.subcategory && <span className="border-2 border-peach px-2 py-0.5">{question.subcategory}</span>}
              </p>
              <h2 className="font-display max-w-[30ch] text-[clamp(24px,5vw,32px)] leading-tight">{question.q}</h2>
              <div className="border-t-[3px] border-dashed border-slate pt-4">
                <p className="label mb-2">Answer</p>
                {stage === 'answered' ? (
                  <p data-answer className="font-display text-[clamp(24px,5vw,32px)] text-peach">{question.a}</p>
                ) : (
                  <p className="text-[16px]">Hidden. Let {player.name} answer out loud first.</p>
                )}
              </div>
            </article>
          )}
        </div>

        <ActionBar>
          {(stage === 'spin' || stage === 'spinning') && (
            <button ref={primary} type="button" className="btn btn-primary md:min-w-72" onClick={spin} disabled={stage === 'spinning'}>
              {stage === 'spinning' ? 'Spinning…' : btnLabel('spin')}
            </button>
          )}
          {stage === 'genre' && (
            <button ref={primary} type="button" className="btn btn-primary md:min-w-72" onClick={showQuestion}>{btnLabel('genre')}</button>
          )}
          {stage === 'question' && (
            <button ref={primary} type="button" className="btn btn-primary md:min-w-72" onClick={() => setStage('answered')}>{btnLabel('question')}</button>
          )}
          {stage === 'answered' && (
            <>
              <button ref={primary} type="button" className="btn btn-primary md:min-w-48" onClick={() => mark(true)}>Correct</button>
              <button type="button" className="btn btn-ghost md:min-w-48" onClick={() => mark(false)}>Incorrect</button>
            </>
          )}
        </ActionBar>
      </div>

      <aside className="md:pt-8">
        <Scoreboard players={players} current={current} bumpRef={(i, el) => { rows.current[i] = el }} />
      </aside>
    </div>
  )
}
