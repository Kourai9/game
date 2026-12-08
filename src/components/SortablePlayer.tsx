import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

type Props = { id: string; index: number; name: string; onRemove: () => void }

/** One row in the turn order. Drag by the grip (mouse, touch) or focus it and use arrow keys + Space. */
export default function SortablePlayer({ id, index, name, onRemove }: Props) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id })

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`relative flex items-center gap-2 border-b-2 border-slate bg-ink py-2 ${
        isDragging ? 'z-10 border-[3px] border-peach shadow-[6px_6px_0_0_#A56F63]' : ''
      }`}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Move ${name}, currently turn ${index + 1}. Press Space to pick up, arrow keys to move.`}
        className={`flex min-h-11 min-w-11 touch-none items-center justify-center ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
      >
        <svg width="16" height="20" viewBox="0 0 16 20" aria-hidden="true" fill="currentColor">
          {[2, 9, 16].map((y) => [3, 13].map((x) => <rect key={`${x}-${y}`} x={x - 2} y={y - 2} width="4" height="4" />))}
        </svg>
      </button>
      <span className="font-display w-8 text-[20px] text-clay">{String(index + 1).padStart(2, '0')}</span>
      <span className="flex-1 truncate text-[16px] font-semibold">{name}</span>
      <button
        type="button"
        className="label min-h-11 min-w-11 border-2 border-transparent px-2 hover:border-peach"
        aria-label={`Remove ${name}`}
        onClick={onRemove}
      >
        ✕
      </button>
    </li>
  )
}
