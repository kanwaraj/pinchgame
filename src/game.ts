export type Shape =
  | 'circle'
  | 'squircle'
  | 'square'
  | 'triangle'
  | 'diamond'
  | 'hexagon'
  | 'star'
  | 'capsule'

export interface Level {
  id: string
  label: string
  description: string
  targetScale: number
  tolerance: number
  shape: Shape
  accent: string
  outline: string
  startScale?: number
  hint?: string
  rotation?: number
}

export type DifficultyId = 'week1' | 'week2' | 'week3' | 'week4'

export interface Difficulty {
  id: DifficultyId
  label: string
  description: string
  toleranceMultiplier: number
  accent: string
}

export interface Point {
  x: number
  y: number
}

export interface FitEvaluation {
  difference: number
  didFit: boolean
  closeness: number
}

export const MIN_SCALE = 0.4
export const MAX_SCALE = 2.4

export const difficulties: Difficulty[] = [
  {
    id: 'week1',
    label: 'Week 1',
    description: 'Big, forgiving outline — perfect for first tries.',
    toleranceMultiplier: 1.8,
    accent: '#22d3ee',
  },
  {
    id: 'week2',
    label: 'Week 2',
    description: 'A little tighter — you are getting the feel of it.',
    toleranceMultiplier: 1.2,
    accent: '#a855f7',
  },
  {
    id: 'week3',
    label: 'Week 3',
    description: 'Narrow band — steady pinches pay off.',
    toleranceMultiplier: 0.75,
    accent: '#fb7185',
  },
  {
    id: 'week4',
    label: 'Week 4',
    description: 'Hairline target — precision mode.',
    toleranceMultiplier: 0.4,
    accent: '#f97316',
  },
]

export const levels: Level[] = [
  {
    id: 'bubble-ring',
    label: 'Bubble Ring',
    description: 'Pinch the floating bubble until it sits perfectly inside the glowing ring.',
    targetScale: 1.05,
    tolerance: 0.045,
    shape: 'circle',
    accent: 'linear-gradient(135deg, #8ed1fc, #d66efd)',
    outline: 'rgba(255, 255, 255, 0.9)',
    startScale: 0.65,
    hint: 'Stop when the bubble just kisses the ring.',
  },
  {
    id: 'marshmallow-square',
    label: 'Marshmallow Square',
    description: 'Stretch the soft square so that each side lines up with the outline.',
    targetScale: 0.9,
    tolerance: 0.035,
    shape: 'squircle',
    accent: 'linear-gradient(135deg, #ffd97d, #ff8a5c)',
    outline: 'rgba(255, 255, 255, 0.85)',
    startScale: 1.3,
    hint: 'If it looks too puffy, pinch in a little more.',
  },
  {
    id: 'kite-fit',
    label: 'Kite Glow',
    description: 'Grow the bright diamond until it fills the teal path edge to edge.',
    targetScale: 1.25,
    tolerance: 0.05,
    shape: 'square',
    accent: 'linear-gradient(135deg, #5efce8, #736efe)',
    outline: 'rgba(180, 242, 255, 0.9)',
    startScale: 0.8,
    hint: 'Give it tiny pushes instead of one big pinch.',
  },
  {
    id: 'mountain-peak',
    label: 'Mountain Peak',
    description: 'Pinch to grow the triangle until every point reaches the outline.',
    targetScale: 1.15,
    tolerance: 0.04,
    shape: 'triangle',
    accent: 'linear-gradient(135deg, #ff9a9e, #fad0c4)',
    outline: 'rgba(255, 255, 255, 0.9)',
    startScale: 0.7,
    hint: 'Watch the very top point—it should touch the peak.',
  },
  {
    id: 'prism-diamond',
    label: 'Prism Diamond',
    description: 'Rotate and stretch the crystal until every edge kisses the outline.',
    targetScale: 1.1,
    tolerance: 0.035,
    shape: 'diamond',
    accent: 'linear-gradient(135deg, #f6d365, #fda085)',
    outline: 'rgba(255, 255, 255, 0.85)',
    startScale: 0.85,
    hint: 'Make sure the long axis matches before fine-tuning.',
  },
  {
    id: 'honeycomb-hex',
    label: 'Honeycomb Hex',
    description: 'Grow the neon hexagon to fill the amber comb frame.',
    targetScale: 1.2,
    tolerance: 0.04,
    shape: 'hexagon',
    accent: 'linear-gradient(135deg, #facc15, #f97316)',
    outline: 'rgba(255, 255, 255, 0.82)',
    startScale: 0.9,
    hint: 'Count the six edges—keep them evenly spaced.',
  },
  {
    id: 'shooting-star',
    label: 'Shooting Star',
    description: 'Pinch the starburst until each point lands on the outline glow.',
    targetScale: 1.05,
    tolerance: 0.03,
    shape: 'star',
    accent: 'linear-gradient(135deg, #c084fc, #7c3aed)',
    outline: 'rgba(255, 255, 255, 0.9)',
    startScale: 0.75,
    hint: 'Tap the points lightly—the center should stay calm.',
  },
  {
    id: 'comet-capsule',
    label: 'Comet Capsule',
    description: 'Stretch the capsule pod to perfectly match the runway.',
    targetScale: 0.95,
    tolerance: 0.025,
    shape: 'capsule',
    accent: 'linear-gradient(135deg, #34d399, #10b981)',
    outline: 'rgba(255, 255, 255, 0.78)',
    startScale: 1.4,
    hint: 'Slide just a little at a time for the long edges.',
  },
]

export function getTolerance(level: Level, difficulty: Difficulty): number {
  return Number((level.tolerance * difficulty.toleranceMultiplier).toFixed(3))
}

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min
  return Math.min(Math.max(value, min), max)
}

export function distance(a: Point, b: Point): number {
  const dx = a.x - b.x
  const dy = a.y - b.y
  return Math.sqrt(dx * dx + dy * dy)
}

export function evaluateFit(scale: number, targetScale: number, tolerance: number): FitEvaluation {
  const difference = Math.abs(scale - targetScale)
  if (tolerance <= 0) {
    return { difference, didFit: difference === 0, closeness: difference === 0 ? 1 : 0 }
  }

  const closeness = Number(Math.max(0, 1 - difference / tolerance).toFixed(3))
  return {
    difference,
    didFit: difference <= tolerance,
    closeness,
  }
}

export function cycleLevel(currentIndex: number, delta: number, total = levels.length): number {
  if (total === 0) return 0
  return (currentIndex + delta + total) % total
}
