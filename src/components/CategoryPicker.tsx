import { wordCategories } from '../config'

type Props = { cats: string[]; setCats: (c: string[]) => void }

/** Pick one or more word categories. Each round draws from one of the picked ones at random. */
export default function CategoryPicker({ cats, setCats }: Props) {
  const all = cats.length === wordCategories.length
  const toggle = (key: string) => {
    if (cats.includes(key)) { if (cats.length > 1) setCats(cats.filter((c) => c !== key)) }
    else setCats([...cats, key])
  }
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-4">
        <p id="cat-label" className="label">Word categories</p>
        <button type="button" className="label min-h-11 border-b-2 border-peach px-1"
          onClick={() => setCats(all ? [wordCategories[0].key] : wordCategories.map((c) => c.key))}>
          {all ? 'Pick one' : 'Select all'}
        </button>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-labelledby="cat-label">
        {wordCategories.map((c) => {
          const on = cats.includes(c.key)
          return (
            <button key={c.key} type="button" aria-pressed={on} onClick={() => toggle(c.key)}
              className={`label min-h-11 border-2 border-peach px-3 transition-transform duration-150 active:translate-x-0.5 active:translate-y-0.5 ${
                on ? 'bg-peach text-ink' : 'bg-ink text-peach'}`}>
              {c.label}
            </button>
          )
        })}
      </div>
      <p className="text-[14px]">
        {cats.length === 1
          ? `Every word comes from ${wordCategories.find((c) => c.key === cats[0])?.label}.`
          : `${cats.length} picked — each round draws one at random.`}
      </p>
    </div>
  )
}
