type Props = { id: string; label: string; value: number; min: number; max: number; onChange: (n: number) => void; unit: string }

export default function Stepper({ id, label, value, min, max, onChange, unit }: Props) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span id={id} className="label">{label}</span>
      <div className="flex items-center" role="group" aria-labelledby={id}>
        <button type="button" className="btn btn-ghost !min-h-12 !w-12 !px-0 !shadow-none" aria-label={`Fewer ${unit}`}
          disabled={value <= min} onClick={() => onChange(value - 1)}>−</button>
        <output className="font-display w-14 text-center text-[32px]" aria-live="polite">{value}</output>
        <button type="button" className="btn btn-ghost !min-h-12 !w-12 !px-0 !shadow-none" aria-label={`More ${unit}`}
          disabled={value >= max} onClick={() => onChange(value + 1)}>+</button>
      </div>
    </div>
  )
}
