import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { config, rank, reduceMotion, type Player } from '../config'
import ActionBar from './ActionBar'

type Props = { players: Player[]; onReplay: () => void; onNewPlayers: () => void; note: string; captains: boolean }

const HEIGHT: Record<number, string> = { 1: 'h-40 md:h-56', 2: 'h-28 md:h-40', 3: 'h-20 md:h-28' }

export default function Results({ players, onReplay, onNewPlayers, note, captains }: Props) {
  const ranked = rank(players)
  const podium = ranked.slice(0, config.results.podium)
  // Classic podium order on wide screens: 2nd, 1st, 3rd
  const visual = podium.length === 3 ? [podium[1], podium[0], podium[2]] : podium
  const root = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (reduceMotion()) return
    const ctx = gsap.context(() => {
      gsap.timeline()
        .from('[data-block]', { scaleY: 0, transformOrigin: 'bottom', duration: 0.26, stagger: 0.12, ease: 'power3.out' })
        .from('[data-name]', { y: 12, opacity: 0, duration: 0.2, stagger: 0.08 }, '-=0.1')
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <div ref={root} className="grid grid-cols-[minmax(0,1fr)] gap-8 py-8 pb-32 md:grid-cols-[1.2fr_1fr] md:gap-16 md:py-12 md:pb-12">
      <section aria-labelledby="final" className="flex flex-col gap-6">
        <h1 id="final" className="font-display text-[clamp(48px,13vw,96px)] uppercase leading-[0.85]">
          Final<br /><span className="text-clay">scores</span>
        </h1>
        <ol className="flex items-end gap-2 border-b-[3px] border-peach" aria-label="Podium">
          {visual.map((p) => (
            <li key={p.order} className="flex min-w-0 flex-1 flex-col items-stretch gap-2">
              <div data-name className="min-w-0 text-center">
                <p className="truncate font-semibold">{p.name}</p>
                <p className="font-display text-[20px] tabular-nums">{p.score} pt{p.score === 1 ? '' : 's'}</p>
              </div>
              <div data-block className={`${HEIGHT[p.place] ?? HEIGHT[3]} flex items-start justify-center border-[3px] border-b-0 border-peach pt-2 ${p.place === 1 ? 'bg-peach text-ink' : p.place === 2 ? 'bg-clay text-ink' : 'bg-slate text-peach'}`}>
                <span className="font-display text-[32px] leading-none">{p.place}</span>
              </div>
            </li>
          ))}
        </ol>
        <p className="max-w-[52ch] border-l-[6px] border-clay pl-4 text-[16px]">
          {note}
        </p>
      </section>

      <section aria-labelledby="full" className="flex flex-col gap-4">
        <h2 id="full" className="font-display text-[20px] uppercase">Full ranking</h2>
        <ol className="flex flex-col border-[3px] border-peach">
          {ranked.map((p, i) => (
            <li key={p.order} className={`flex items-center gap-4 px-4 py-2 ${i ? 'border-t-2 border-slate' : ''} ${p.place <= config.results.podium ? 'font-semibold' : ''}`}>
              <span className="font-display w-8 text-[16px] text-clay">{String(p.place).padStart(2, '0')}</span>
              <span className="flex-1 truncate">{p.name}{captains && p.place <= config.results.podium ? ' — captain pick' : ''}</span>
              <span className="font-display text-[20px] tabular-nums">{p.score}</span>
            </li>
          ))}
        </ol>
        <ActionBar>
          <button type="button" className="btn btn-primary" onClick={onReplay}>Play again</button>
          <button type="button" className="btn btn-ghost" onClick={onNewPlayers}>Change players</button>
        </ActionBar>
      </section>
    </div>
  )
}
