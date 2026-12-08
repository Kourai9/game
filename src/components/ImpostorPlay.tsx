import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { impostor, maxImpostors, reduceMotion, wordCategories, type Player, type SecretWord, type WordCategory } from '../config'
import Scoreboard from './Scoreboard'
import ActionBar from './ActionBar'

type Stage = 'category' | 'pass' | 'peek' | 'clues' | 'vote' | 'guess' | 'result'
type Props = { names: string[]; rounds: number; impostors: number; cats: string[]; onFinish: (p: Player[]) => void }
type Summary = { crewWins: boolean; deltas: number[] }

const label = (stage: string) => impostor.flow.find((f) => f.stage === stage)?.primaryButton ?? ''
const S = impostor.scoring

function pickRandom<T>(list: T[], k: number): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a.slice(0, k)
}

export default function ImpostorPlay({ names, rounds, impostors, cats, onFinish }: Props) {
  const pool = wordCategories.filter((c) => cats.includes(c.key))
  const drawCategory = () => pool[Math.floor(Math.random() * pool.length)] ?? wordCategories[0]
  const n = names.length
  const k = Math.min(impostors, maxImpostors(n))
  const [players, setPlayers] = useState<Player[]>(() => names.map((name) => ({ name, score: 0 })))
  const [round, setRound] = useState(0)
  const [stage, setStage] = useState<Stage>('category')
  const [genre, setGenre] = useState<WordCategory>(drawCategory)
  const [secret, setSecret] = useState<SecretWord | null>(null)
  const [imps, setImps] = useState<number[]>([])
  const [seat, setSeat] = useState(0)
  const [starter, setStarter] = useState(0)
  const [votes, setVotes] = useState<number[]>([])
  const [caught, setCaught] = useState<number[]>([])
  const [guesses, setGuesses] = useState<boolean[]>([])
  const [summary, setSummary] = useState<Summary | null>(null)
  const used = useRef(new Set<string>())
  const stageRef = useRef<HTMLDivElement>(null)
  const primary = useRef<HTMLButtonElement>(null)
  const rows = useRef<(HTMLLIElement | null)[]>([])

  useLayoutEffect(() => {
    if (reduceMotion() || !stageRef.current) return
    const ctx = gsap.context(() => {
      gsap.from('[data-in]', { y: 20, opacity: 0, duration: 0.22, stagger: 0.04, ease: 'power3.out' })
      if (stage === 'peek') gsap.from('[data-flip]', { rotateY: 90, duration: 0.26, ease: 'back.out(1.6)', transformPerspective: 800 })
      if (stage === 'result' || stage === 'category') gsap.from('[data-slam]', { scale: 1.5, opacity: 0, duration: 0.24, ease: 'back.out(2)' })
    }, stageRef)
    return () => ctx.revert()
  }, [stage, seat])

  useEffect(() => { primary.current?.focus({ preventScroll: true }) }, [stage, seat])

  const deal = () => {
    const g = genre
    const bank = g.words
    let left = bank.filter((w) => !used.current.has(`${g.key}:${w.word}`))
    if (!left.length) { bank.forEach((w) => used.current.delete(`${g.key}:${w.word}`)); left = bank }
    const w = left[Math.floor(Math.random() * left.length)]
    used.current.add(`${g.key}:${w.word}`)
    setSecret(w)
    setImps(pickRandom([...Array(n).keys()], k))
    setSeat(0)
    setVotes([])
    setCaught([])
    setGuesses([])
    setSummary(null)
    setStage('pass')
  }

  const hideAndPass = () => {
    if (seat + 1 < n) { setSeat(seat + 1); setStage('pass') }
    else { setStarter(Math.floor(Math.random() * n)); setStage('clues') }
  }

  const toggleVote = (i: number) =>
    setVotes((v) => (v.includes(i) ? v.filter((x) => x !== i) : v.length < k ? [...v, i] : [...v.slice(1), i]))

  const lockVote = () => {
    const c = votes.filter((v) => imps.includes(v))
    setCaught(c)
    if (c.length) setStage('guess')
    else score(c, [])
  }

  const markGuess = (ok: boolean) => {
    const g = [...guesses, ok]
    setGuesses(g)
    if (g.length < caught.length) return
    score(caught, g)
  }

  const score = (c: number[], g: boolean[]) => {
    const deltas = Array(n).fill(0)
    const anyGuessed = g.some(Boolean)
    imps.forEach((i) => {
      const at = c.indexOf(i)
      if (at === -1) deltas[i] += S.impostorEscapes
      else if (g[at]) deltas[i] += S.impostorGuessesWord
    })
    const crewWins = c.length === imps.length && !anyGuessed
    if (crewWins) for (let i = 0; i < n; i++) if (!imps.includes(i)) deltas[i] += S.crewCatchesImpostor
    setPlayers((ps) => ps.map((p, i) => ({ ...p, score: p.score + deltas[i] })))
    setSummary({ crewWins, deltas })
    setStage('result')
    if (!reduceMotion()) requestAnimationFrame(() => {
      deltas.forEach((d, i) => {
        const el = rows.current[i]?.querySelector('[data-score]')
        if (d && el) gsap.fromTo(el, { scale: 1.8 }, { scale: 1, duration: 0.28, ease: 'back.out(3)' })
      })
    })
  }

  const next = () => {
    if (round + 1 < rounds) { setRound(round + 1); setStage('category'); setGenre(drawCategory()); setSecret(null) }
    else onFinish(players)
  }

  const order = [...Array(n).keys()].map((i) => (starter + i) % n)
  const impNames = imps.map((i) => names[i]).join(' & ')
  const isImp = imps.includes(seat)
  const guessing = caught[guesses.length]

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 py-8 pb-32 md:grid-cols-[1fr_320px] md:gap-16 md:py-12 md:pb-12">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-4">
            <p className="label">Impostor · Round {round + 1} of {rounds}</p>
            {stage !== 'category' && <p className="label">Category: {genre.label}</p>}
          </div>
          <div className="h-3 border-2 border-peach" role="progressbar" aria-label="Game progress" aria-valuemin={0} aria-valuemax={rounds} aria-valuenow={round}>
            <div className="h-full bg-clay transition-[width] duration-300" style={{ width: `${(round / rounds) * 100}%` }} />
          </div>
        </div>

        <div ref={stageRef} className="flex flex-col gap-6" aria-live="polite">
          {stage === 'category' && (
            <div className="flex flex-col gap-6">
              <h1 data-in className="font-display text-[clamp(40px,11vw,80px)] uppercase leading-[0.9]">
                <span className="block text-[20px] text-clay">Round {round + 1}</span>Category
              </h1>
              <div data-slam className="inline-flex flex-col gap-2 self-start border-[3px] border-peach bg-peach p-4 text-ink shadow-[6px_6px_0_0_#A56F63]">
                <span className="label">The word is from</span>
                <span className="font-display break-words text-[clamp(36px,10vw,64px)] uppercase leading-none">{genre.label}</span>
              </div>
              <p data-in className="max-w-[44ch] text-[16px]">
                Everyone can see this. Once roles are dealt, pass the phone to {names[0]} first.
              </p>
            </div>
          )}

          {stage === 'pass' && (
            <div className="flex flex-col gap-6">
              <p data-in className="label">Player {seat + 1} of {n}</p>
              <h1 data-in className="font-display text-[clamp(40px,11vw,80px)] uppercase leading-[0.9] break-words">
                <span className="block text-[20px] text-clay">Pass the phone to</span>{names[seat]}
              </h1>
              <p data-in className="max-w-[44ch] border-l-[6px] border-clay pl-4 text-[16px]">
                Only {names[seat]} looks. Everyone else, eyes off the screen.
              </p>
            </div>
          )}

          {stage === 'peek' && secret && genre && (
            <article data-flip className={`flex flex-col gap-4 border-[3px] border-peach p-6 shadow-[8px_8px_0_0_#A56F63] md:p-8 ${isImp ? 'bg-peach text-ink' : 'bg-ink'}`}>
              <p className="label">{names[seat]} · {genre.label}</p>
              {isImp ? (
                <>
                  <h1 className="font-display text-[clamp(40px,12vw,72px)] uppercase leading-[0.9]">You’re the impostor</h1>
                  <p className="text-[16px]">You don’t know the word. Your hint:</p>
                  <p className="font-display text-[clamp(32px,9vw,56px)] uppercase leading-none">{secret.hint}</p>
                  <p className="text-[16px]">Blend in. Give a clue that sounds like you know it.</p>
                </>
              ) : (
                <>
                  <p className="text-[16px]">You’re crew. The secret word is:</p>
                  <h1 className="font-display break-words text-[clamp(40px,12vw,72px)] uppercase leading-[0.9]">{secret.word}</h1>
                  <p className="text-[16px]">Give a clue that proves you know it, without making it easy for the impostor.</p>
                </>
              )}
            </article>
          )}

          {stage === 'clues' && (
            <div className="flex flex-col gap-6">
              <h1 data-in className="font-display text-[clamp(40px,11vw,80px)] uppercase leading-[0.9]">
                <span className="block text-[20px] text-clay">Clue round</span>{names[starter]} starts
              </h1>
              <p data-in className="max-w-[48ch] text-[16px]">
                Go round in this order. Each person says <strong>one word</strong> about the secret word — never the word itself.
                Then talk it out and get ready to vote.
              </p>
              <ol data-in className="flex flex-wrap gap-2" aria-label="Clue order">
                {order.map((i, j) => (
                  <li key={i} className={`label border-2 border-peach px-3 py-2 ${j === 0 ? 'bg-peach text-ink' : ''}`}>
                    {j + 1}. {names[i]}
                  </li>
                ))}
              </ol>
            </div>
          )}

          {stage === 'vote' && (
            <div className="flex flex-col gap-6">
              <h1 data-in className="font-display text-[clamp(40px,11vw,80px)] uppercase leading-[0.9]">
                <span className="block text-[20px] text-clay">Vote</span>Who’s faking?
              </h1>
              <p data-in className="text-[16px]">
                Count hands, then tap the {k > 1 ? `${k} players` : 'player'} the group voted out.
                {k > 1 ? ` (${votes.length}/${k} picked)` : ''} Tied? Re-vote between the tied players.
              </p>
              <div data-in className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-label="Players">
                {names.map((nm, i) => {
                  const on = votes.includes(i)
                  return (
                    <button key={i} type="button" aria-pressed={on} onClick={() => toggleVote(i)}
                      className={`min-h-14 truncate border-[3px] border-peach px-4 text-left font-semibold transition-transform duration-150 active:translate-x-1 active:translate-y-1 ${on ? 'bg-peach text-ink' : 'bg-ink'}`}>
                      {on ? '✕ ' : ''}{nm}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {stage === 'guess' && guessing !== undefined && (
            <div className="flex flex-col gap-6">
              <h1 data-in className="font-display text-[clamp(40px,11vw,80px)] uppercase leading-[0.9]">
                <span className="block text-[20px] text-clay">Caught!</span>{names[guessing]} was an impostor
              </h1>
              <p data-in className="max-w-[48ch] border-l-[6px] border-clay pl-4 text-[16px]">
                One last chance: {names[guessing]}, guess the secret word out loud. Crew, tell the phone if they got it.
              </p>
            </div>
          )}

          {stage === 'result' && summary && secret && (
            <div className="flex flex-col gap-6">
              <div data-slam className={`inline-flex flex-col gap-2 self-start border-[3px] border-peach p-4 shadow-[6px_6px_0_0_#A56F63] ${summary.crewWins ? 'bg-peach text-ink' : ''}`}>
                <span className="label">Round {round + 1} result</span>
                <span className="font-display text-[clamp(36px,10vw,64px)] uppercase leading-none">
                  {summary.crewWins ? 'Crew wins' : k > 1 ? 'Impostors score' : 'Impostor wins'}
                </span>
              </div>
              <dl data-in className="grid max-w-lg grid-cols-2 border-[3px] border-peach">
                <div className="p-4"><dt className="label">Secret word</dt><dd className="font-display text-[20px] uppercase">{secret.word}</dd></div>
                <div className="border-l-[3px] border-peach p-4"><dt className="label">Hint was</dt><dd className="font-display text-[20px] uppercase">{secret.hint}</dd></div>
                <div className="col-span-2 border-t-[3px] border-peach p-4"><dt className="label">Impostor{k > 1 ? 's' : ''}</dt><dd className="font-display text-[20px]">{impNames}</dd></div>
              </dl>
              <ul data-in className="flex flex-wrap gap-2" aria-label="Points this round">
                {summary.deltas.map((d, i) => d ? (
                  <li key={i} className="label border-2 border-peach px-3 py-1">{names[i]} +{d}</li>
                ) : null)}
                {summary.deltas.every((d) => !d) && <li className="text-[16px]">No points this round.</li>}
              </ul>
            </div>
          )}
        </div>

        <ActionBar>
          {stage === 'category' && (
            <button ref={primary} type="button" className="btn btn-primary md:min-w-72" onClick={deal}>{label('category')}</button>
          )}
          {stage === 'pass' && (
            <button ref={primary} type="button" className="btn btn-primary md:min-w-72" onClick={() => setStage('peek')}>
              {label('pass')}
            </button>
          )}
          {stage === 'peek' && (
            <button ref={primary} type="button" className="btn btn-primary md:min-w-72" onClick={hideAndPass}>
              {seat + 1 < n ? label('peek') : 'Hide & Start Clues'}
            </button>
          )}
          {stage === 'clues' && (
            <button ref={primary} type="button" className="btn btn-primary md:min-w-72" onClick={() => setStage('vote')}>{label('clues')}</button>
          )}
          {stage === 'vote' && (
            <button ref={primary} type="button" className="btn btn-primary md:min-w-72" disabled={votes.length !== k} onClick={lockVote}>
              {label('vote')}
            </button>
          )}
          {stage === 'guess' && (
            <>
              <button ref={primary} type="button" className="btn btn-primary md:min-w-48" onClick={() => markGuess(true)}>Guessed It</button>
              <button type="button" className="btn btn-ghost md:min-w-48" onClick={() => markGuess(false)}>Wrong Guess</button>
            </>
          )}
          {stage === 'result' && (
            <button ref={primary} type="button" className="btn btn-primary md:min-w-72" onClick={next}>
              {round + 1 < rounds ? label('result') : 'See Final Scores'}
            </button>
          )}
        </ActionBar>
      </div>

      <aside className="md:pt-8">
        <Scoreboard players={players} current={stage === 'pass' || stage === 'peek' ? seat : -1} bumpRef={(i, el) => { rows.current[i] = el }} />
      </aside>
    </div>
  )
}
