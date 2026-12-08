import type { Player } from '../config'

type Props = { players: Player[]; current: number; bumpRef: (i: number, el: HTMLLIElement | null) => void }

export default function Scoreboard({ players, current, bumpRef }: Props) {
  return (
    <section aria-labelledby="board" className="flex flex-col gap-4">
      <h2 id="board" className="font-display text-[20px] uppercase">Scoreboard</h2>
      <ol className="flex flex-col border-[3px] border-peach">
        {players.map((p, i) => {
          const on = i === current
          return (
            <li
              key={i}
              ref={(el) => bumpRef(i, el)}
              aria-current={on ? 'true' : undefined}
              className={`relative flex items-center gap-4 px-4 py-2 ${i ? 'border-t-2 border-slate' : ''} ${on ? 'bg-peach text-ink' : ''}`}
            >
              <span className={`font-display w-8 text-[16px] ${on ? '' : 'text-clay'}`}>{String(i + 1).padStart(2, '0')}</span>
              <span className="flex-1 truncate font-semibold">
                {p.name}
                {on && <span className="sr-only"> (up now)</span>}
              </span>
              <span data-score className="font-display min-w-8 text-right text-[20px] tabular-nums">{p.score}</span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
