import { useState } from 'react'
import { config, impostor, wordCategories, type Mode, type Player } from './config'
import Setup from './components/Setup'
import Play from './components/Play'
import ImpostorPlay from './components/ImpostorPlay'
import Results from './components/Results'

type Phase = 'setup' | 'play' | 'results'

export default function App() {
  const [phase, setPhase] = useState<Phase>('setup')
  const [mode, setModeState] = useState<Mode>('trivia')
  const [names, setNames] = useState<string[]>([])
  const [turns, setTurns] = useState(config.players.turnsPerPlayer.default)
  const [impostors, setImpostors] = useState(impostor.impostors.default)
  const [cats, setCats] = useState<string[]>(() => wordCategories.map((c) => c.key))
  const [final, setFinal] = useState<Player[]>([])
  const [gameId, setGameId] = useState(0)

  const setMode = (m: Mode) => {
    if (m === mode) return
    setModeState(m)
    setTurns(m === 'impostor' ? impostor.rounds.default : config.players.turnsPerPlayer.default)
  }
  const start = () => { setGameId((g) => g + 1); setPhase('play') }
  const finish = (p: Player[]) => { setFinal(p); setPhase('results') }

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 btn btn-primary">
        Skip to game
      </a>
      <header className="border-b-[3px] border-peach">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 md:px-8">
          <p className="font-display text-xl uppercase tracking-tight" aria-label="Solo Sprint">
            Solo<span className="text-clay">/</span>Sprint
          </p>
          {phase === 'play' && (
            <button
              type="button"
              className="label min-h-11 border-b-2 border-transparent px-1 hover:border-peach"
              onClick={() => { if (confirm('End this game and go back to setup? Scores will be lost.')) setPhase('setup') }}
            >
              Quit game
            </button>
          )}
        </div>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-4 md:px-8">
        {phase === 'setup' && (
          <Setup names={names} setNames={setNames} turns={turns} setTurns={setTurns}
            mode={mode} setMode={setMode} impostors={impostors} setImpostors={setImpostors} cats={cats} setCats={setCats} onStart={start} />
        )}
        {phase === 'play' && mode === 'trivia' && (
          <Play key={gameId} names={names} turns={turns} onFinish={finish} />
        )}
        {phase === 'play' && mode === 'impostor' && (
          <ImpostorPlay key={gameId} names={names} rounds={turns} impostors={impostors} cats={cats} onFinish={finish} />
        )}
        {phase === 'results' && (
          <Results players={final} onReplay={start} onNewPlayers={() => setPhase('setup')}
            note={mode === 'impostor' ? config.results.impostorNote : config.results.note}
            captains={mode === 'trivia'} />
        )}
      </main>
    </>
  )
}
