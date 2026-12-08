import { forwardRef, useImperativeHandle, useRef } from 'react'
import gsap from 'gsap'
import { config, genres, reduceMotion } from '../config'

export type WheelHandle = { spin: () => Promise<number> }

const N = genres.length
const SEG = 360 / N
const C = 100
const R = 94

const pt = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180
  return [C + r * Math.sin(a), C - r * Math.cos(a)]
}
const arc = (i: number) => {
  const [x1, y1] = pt(i * SEG, R)
  const [x2, y2] = pt((i + 1) * SEG, R)
  return `M${C},${C} L${x1},${y1} A${R},${R} 0 0 1 ${x2},${y2} Z`
}
// Readable label colour per segment fill (AA large-text against each brand fill)
const labelFor = (fill: string) => (fill.toUpperCase() === '#464858' ? '#D99B7F' : '#0F3040')

const Wheel = forwardRef<WheelHandle, { size?: string }>(function Wheel({ size = 'w-full' }, ref) {
  const disc = useRef<SVGGElement>(null)
  const pointer = useRef<SVGGElement>(null)
  const rot = useRef(0)

  useImperativeHandle(ref, () => ({
    spin: () =>
      new Promise<number>((resolve) => {
        const { spinDurationSeconds, minFullRotations, maxFullRotations } = config.wheel
        const idx = Math.floor(Math.random() * N) // uniform random genre
        const jitter = (Math.random() - 0.5) * SEG * 0.7
        const desired = (((360 - (idx * SEG + SEG / 2) + jitter) % 360) + 360) % 360
        const fulls = minFullRotations + Math.floor(Math.random() * (maxFullRotations - minFullRotations + 1))
        const cur = rot.current
        const delta = (((desired - (cur % 360)) % 360) + 360) % 360
        const target = cur + fulls * 360 + delta
        rot.current = target

        if (reduceMotion()) {
          gsap.set(disc.current, { rotation: target, svgOrigin: `${C} ${C}` })
          resolve(idx)
          return
        }
        let lastTick = Math.floor(cur / SEG)
        gsap.to(disc.current, {
          rotation: target,
          svgOrigin: `${C} ${C}`,
          duration: spinDurationSeconds,
          ease: 'power4.out',
          onUpdate() {
            const r = gsap.getProperty(disc.current, 'rotation') as number
            const tick = Math.floor(r / SEG)
            if (tick !== lastTick) {
              lastTick = tick
              gsap.fromTo(pointer.current, { rotation: -22 }, { rotation: 0, svgOrigin: `${C} 4`, duration: 0.12, ease: 'power2.out', overwrite: true })
            }
          },
          onComplete: () => resolve(idx),
        })
      }),
  }))

  return (
    <svg viewBox="-6 -6 212 212" className={`${size} aspect-square`} role="img" aria-label={`Genre wheel: ${genres.map((g) => g.label).join(', ')}`}>
      <circle cx={C} cy={C} r={R + 4} fill="#0F3040" stroke="#D99B7F" strokeWidth="4" />
      <g ref={disc}>
        {genres.map((g, i) => (
          <g key={g.key}>
            <path d={arc(i)} fill={g.color} stroke="#0F3040" strokeWidth="3" strokeLinejoin="round" />
            <text
              transform={`rotate(${i * SEG + SEG / 2 - 90} ${C} ${C})`}
              x={C + 54}
              y={C + 4}
              textAnchor="middle"
              fill={labelFor(g.color)}
              style={{ font: '400 11.5px "Archivo Black", sans-serif', textTransform: 'uppercase' }}
            >
              {g.label}
            </text>
          </g>
        ))}
      </g>
      <circle cx={C} cy={C} r="14" fill="#0F3040" stroke="#D99B7F" strokeWidth="4" />
      <g ref={pointer}>
        <path d={`M${C - 11},-4 L${C + 11},-4 L${C},20 Z`} fill="#D99B7F" stroke="#0F3040" strokeWidth="3" strokeLinejoin="round" />
      </g>
    </svg>
  )
})

export default Wheel
