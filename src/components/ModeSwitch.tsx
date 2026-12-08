import type { Mode } from '../config'

const MODES: { key: Mode; label: string; sub: string }[] = [
  { key: 'trivia', label: 'Trivia', sub: 'Spin & answer' },
  { key: 'impostor', label: 'Impostor', sub: 'Find the faker' },
]

export default function ModeSwitch({ mode, setMode }: { mode: Mode; setMode: (m: Mode) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <p id="mode-label" className="label">Game mode</p>
      <div className="grid grid-cols-2 border-[3px] border-peach" role="group" aria-labelledby="mode-label">
        {MODES.map((m, i) => {
          const on = m.key === mode
          return (
            <button
              key={m.key}
              type="button"
              data-mode={m.key}
              aria-pressed={on}
              onClick={() => setMode(m.key)}
              className={`flex min-h-14 cursor-pointer flex-col items-start justify-center px-4 py-2 text-left transition-colors duration-150 active:translate-y-0.5 ${
                i ? 'border-l-[3px] border-peach' : ''
              } ${on ? 'bg-peach text-ink' : 'bg-ink text-peach'}`}
            >
              <span className="font-display text-[20px] uppercase leading-tight">{m.label}</span>
              <span className="text-[14px]">{m.sub}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
