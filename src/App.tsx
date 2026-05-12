import { useEffect, useMemo, useRef, useState } from 'react'
import type {
  CSSProperties,
  PointerEvent as ReactPointerEvent,
} from 'react'
import './App.css'
import {
  MAX_SCALE,
  MIN_SCALE,
  clamp,
  cycleLevel,
  distance,
  evaluateFit,
  getTolerance,
  levels,
  difficulties,
  type FitEvaluation,
  type Point,
} from './game'

type AttemptResult = FitEvaluation & { timeMs: number }

const formatMs = (ms: number) => (ms / 1000).toFixed(2)
const diffLabel = (value: number) => (value < 0.001 ? '< 0.001' : value.toFixed(3))
const now = () => (typeof performance === 'undefined' ? Date.now() : performance.now())

// SVG strokes for each shape, rendered inside the outline ring so the
// outline follows the exact silhouette (clip-path on a div doesn't render a
// border and box-shadow gets clipped away — SVG strokes work for everything).
function ShapeOutline({ shape, strokeWidth }: { shape: string; strokeWidth: number }) {
  const common = { className: 'outline-stroke', strokeWidth }
  switch (shape) {
    case 'circle':
      return (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <circle cx="50" cy="50" r="48" {...common} />
        </svg>
      )
    case 'squircle':
      return (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <rect x="2" y="2" width="96" height="96" rx="27" ry="27" {...common} />
        </svg>
      )
    case 'square':
      return (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <rect x="2" y="2" width="96" height="96" rx="8" ry="8" {...common} />
        </svg>
      )
    case 'triangle':
      return (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <polygon points="50,3 3,97 97,97" {...common} />
        </svg>
      )
    case 'diamond':
      return (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <polygon points="50,3 97,50 50,97 3,50" {...common} />
        </svg>
      )
    case 'hexagon':
      return (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <polygon points="25,6 75,6 97,50 75,94 25,94 3,50" {...common} />
        </svg>
      )
    case 'star':
      return (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <polygon
            points="50,3 61,36 96,36 68,57 79,92 50,71 21,92 32,57 4,36 39,36"
            {...common}
          />
        </svg>
      )
    case 'capsule':
      return (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <rect x="2" y="20" width="96" height="60" rx="30" ry="30" {...common} />
        </svg>
      )
    default:
      return null
  }
}

function App() {
  const [levelIndex, setLevelIndex] = useState(0)
  const [difficultyIndex, setDifficultyIndex] = useState(1)
  const level = levels[levelIndex]
  const difficulty = difficulties[difficultyIndex]
  const levelCount = levels.length
  const levelHint = level.hint ?? 'Keep pinching gently until the colors overlap.'
  const [scale, setScale] = useState(level.startScale ?? 1)
  const [attemptResult, setAttemptResult] = useState<AttemptResult | null>(null)
  const [bestResult, setBestResult] = useState<AttemptResult | null>(null)
  const [completedResults, setCompletedResults] = useState<(AttemptResult | null)[]>(
    () => levels.map(() => null),
  )
  const [showScorecard, setShowScorecard] = useState(false)
  const touchesRef = useRef<Map<number, Point>>(new Map())
  const pinchRef = useRef<{ startDistance: number | null; startScale: number }>({
    startDistance: null,
    startScale: level.startScale ?? 1,
  })
  const timerRef = useRef(0)
  const scaleRef = useRef(scale)
  const attemptResultRef = useRef<AttemptResult | null>(null)
  const playPanelRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    scaleRef.current = scale
  }, [scale])

  useEffect(() => {
    attemptResultRef.current = attemptResult
  }, [attemptResult])

  useEffect(() => {
    timerRef.current = now()
  }, [])

  const loadLevel = (nextIndex: number) => {
    const nextLevel = levels[nextIndex]
    const resetScale = nextLevel.startScale ?? 1
    setLevelIndex(nextIndex)
    setScale(resetScale)
    scaleRef.current = resetScale
    setAttemptResult(null)
    setBestResult(null)
    touchesRef.current.clear()
    pinchRef.current = { startDistance: null, startScale: resetScale }
    timerRef.current = now()
  }

  const tolerance = useMemo(() => getTolerance(level, difficulty), [level, difficulty])

  const fitPreview = useMemo(
    () => evaluateFit(scale, level.targetScale, tolerance),
    [scale, level.targetScale, tolerance],
  )

  useEffect(() => {
    if (!fitPreview.didFit) {
      return
    }
    // The very moment scale crosses into the tolerance band, difference is
    // ~tolerance and closeness ~0 → only 1 star. So as long as the player
    // stays inside the band, keep refining the recorded result with the
    // tighter (lower difference / higher closeness) measurement. The match
    // time is locked to the first crossing so the player isn't penalised
    // for spending time fine-tuning.
    const elapsed = attemptResult?.timeMs ?? now() - timerRef.current
    const candidate: AttemptResult = {
      ...fitPreview,
      timeMs: elapsed,
    }
    if (attemptResult && candidate.difference >= attemptResult.difference - 0.0005) {
      // Not meaningfully better — skip the state churn.
      return
    }
    const result = candidate
    setAttemptResult(result)
    setBestResult((previous) => {
      if (!previous) {
        return result
      }
      if (result.difference < previous.difference - 0.0005) {
        return result
      }
      if (Math.abs(result.difference - previous.difference) < 0.0005 && result.timeMs < previous.timeMs) {
        return result
      }
      return previous
    })
    // Record the level result for the scorecard. Keep the best attempt per
    // level (smaller difference wins; ties broken by faster time).
    setCompletedResults((previous) => {
      const existing = previous[levelIndex]
      const isBetter =
        !existing ||
        result.difference < existing.difference - 0.0005 ||
        (Math.abs(result.difference - existing.difference) < 0.0005 &&
          result.timeMs < existing.timeMs)
      if (!isBetter) return previous
      const next = previous.slice()
      next[levelIndex] = result
      return next
    })
  }, [attemptResult, fitPreview, levelIndex])

  const resetAttemptTimer = () => {
    timerRef.current = now()
  }

  const beginNewAttempt = () => {
    // Only reset the timer when we are actually starting a fresh attempt
    // (i.e. the previous attempt was already resolved). Otherwise repeated
    // wheel/pointer events would keep stomping the start time and the
    // resulting match time would always be ~0.
    if (attemptResultRef.current) {
      setAttemptResult(null)
      attemptResultRef.current = null
      resetAttemptTimer()
    }
  }

  const updatePinchScale = () => {
    const touchPoints = Array.from(touchesRef.current.values())
    if (touchPoints.length < 2) {
      return
    }
    const latestDistance = distance(touchPoints[0], touchPoints[1])
    if (!latestDistance) {
      return
    }
    if (!pinchRef.current.startDistance) {
      pinchRef.current.startDistance = latestDistance
      pinchRef.current.startScale = scaleRef.current
    }
    const ratio = latestDistance / (pinchRef.current.startDistance || latestDistance)
    const nextScale = clamp(pinchRef.current.startScale * ratio, MIN_SCALE, MAX_SCALE)
    setScale(Number(nextScale.toFixed(3)))
  }

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'touch') {
      return
    }
    if (touchesRef.current.size === 0) {
      beginNewAttempt()
    }
    touchesRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (touchesRef.current.size >= 2) {
      pinchRef.current.startDistance = null
      updatePinchScale()
    }
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'touch') {
      return
    }
    if (!touchesRef.current.has(event.pointerId)) {
      return
    }
    touchesRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    updatePinchScale()
  }

  const releasePointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'touch' || !touchesRef.current.has(event.pointerId)) {
      return
    }
    touchesRef.current.delete(event.pointerId)
    if (touchesRef.current.size < 2) {
      pinchRef.current.startDistance = null
      pinchRef.current.startScale = scaleRef.current
    }
  }

  // Attach the wheel listener manually so we can pass { passive: false }.
  // React attaches onWheel as a passive listener, which makes preventDefault()
  // a no-op (and floods the console with warnings) — so the browser would
  // still zoom the page on Ctrl+wheel.
  useEffect(() => {
    const node = playPanelRef.current
    if (!node) return
    const handler = (event: WheelEvent) => {
      if (!event.ctrlKey) return
      event.preventDefault()
      const delta = Math.exp(-event.deltaY * 0.0015)
      const next = Number(
        clamp(scaleRef.current * delta, MIN_SCALE, MAX_SCALE).toFixed(3),
      )
      scaleRef.current = next
      setScale(next)
    }
    node.addEventListener('wheel', handler, { passive: false })
    return () => node.removeEventListener('wheel', handler)
  }, [])

  // Clear the locked attempt result if the player drifts back outside the
  // tolerance band, and restart the attempt timer for the new approach.
  useEffect(() => {
    if (!fitPreview.didFit && attemptResultRef.current) {
      setAttemptResult(null)
      attemptResultRef.current = null
      timerRef.current = now()
    }
  }, [fitPreview.didFit])

  const handleRetry = () => {
    const resetScale = level.startScale ?? 1
    setScale(resetScale)
    scaleRef.current = resetScale
    touchesRef.current.clear()
    pinchRef.current = { startDistance: null, startScale: resetScale }
    setAttemptResult(null)
    attemptResultRef.current = null
    timerRef.current = now()
  }

  const handleDifficultyChange = (nextIndex: number) => {
    if (nextIndex === difficultyIndex) return
    setDifficultyIndex(nextIndex)
    // Reset the shape too, otherwise switching to a tighter tolerance while
    // already inside the loose one can immediately re-trigger a match with
    // a near-zero time.
    const resetScale = level.startScale ?? 1
    setScale(resetScale)
    scaleRef.current = resetScale
    touchesRef.current.clear()
    pinchRef.current = { startDistance: null, startScale: resetScale }
    setAttemptResult(null)
    attemptResultRef.current = null
    setBestResult(null)
    // Difficulty change invalidates prior results (different tolerance)
    setCompletedResults(levels.map(() => null))
    setShowScorecard(false)
    resetAttemptTimer()
  }

  const handlePlayAgain = () => {
    setShowScorecard(false)
    setCompletedResults(levels.map(() => null))
    setBestResult(null)
    setAttemptResult(null)
    attemptResultRef.current = null
    loadLevel(0)
  }

  const completedCount = completedResults.filter(Boolean).length
  const allCompleted = completedCount === levelCount
  const isLastLevel = levelIndex === levelCount - 1
  const canFinish = allCompleted && Boolean(attemptResult) && isLastLevel

  const differenceValue = Math.abs(scale - level.targetScale)
  const closenessPercent = Math.round(fitPreview.closeness * 100)
  const withinTolerance = fitPreview.didFit

  // Outline stroke thickness reflects the tolerance band so each Week looks
  // visibly different. The SVG viewBox is 100x100 with non-scaling-stroke, so
  // stroke-width is in screen pixels. We use a wide range and a non-linear
  // curve so the easy weeks feel generously thick and hard weeks hairline.
  const outlineStrokeWidth = Math.max(2, Math.min(28, Math.pow(tolerance, 0.75) * 130))

  return (
    <div className="app">
      <header className="hero">
        <p className="eyebrow">PinchFit Lab</p>
        <h1>
          Challenge {levelIndex + 1} / {levelCount} · <span>{level.label}</span>
        </h1>
        <p>{level.description}</p>
        <div
          className="progress-dots"
          role="list"
          aria-label={`Progress: ${completedCount} of ${levelCount} complete`}
        >
          {levels.map((lv, idx) => {
            const done = Boolean(completedResults[idx])
            const current = idx === levelIndex
            return (
              <button
                key={lv.id}
                type="button"
                role="listitem"
                className={`progress-dot${done ? ' is-done' : ''}${current ? ' is-current' : ''}`}
                onClick={() => loadLevel(idx)}
                aria-label={`Go to challenge ${idx + 1}: ${lv.label}${done ? ' (completed)' : ''}`}
              >
                {done ? '✓' : idx + 1}
              </button>
            )
          })}
        </div>
      </header>

      <main className="play-grid">
        <section
          className="play-panel"
          ref={playPanelRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={releasePointer}
          onPointerLeave={releasePointer}
          onPointerCancel={releasePointer}
        >
          <div className="play-area">
            <div className={`fit-indicator${withinTolerance ? ' is-active' : ''}`} aria-live="polite">
              {withinTolerance ? 'Inside outline ✓' : 'Keep adjusting'}
            </div>
            <div
              className="outline-ring"
              data-shape={level.shape}
              style={{
                '--outline-scale': level.targetScale,
                '--outline-color': level.outline,
                '--outline-rotation': `${level.rotation ?? 0}deg`,
              } as CSSProperties}
            >
              <ShapeOutline shape={level.shape} strokeWidth={outlineStrokeWidth} />
            </div>
            <div
              className={`play-shape${attemptResult ? ' play-shape--success' : ''}`}
              data-shape={level.shape}
              style={{
                '--shape-scale': scale,
                '--shape-gradient': level.accent,
                '--shape-rotation': `${level.rotation ?? 0}deg`,
              } as CSSProperties}
            />
            <span className="scale-chip">{scale.toFixed(3)}x</span>

            <div className="closeness-meter" aria-live="polite">
              <div className="meter-bar">
                <div className="meter-fill" style={{ width: `${Math.min(100, closenessPercent)}%` }} />
              </div>
              <div className="meter-caption">
                <span>Δ scale</span>
                <strong>{diffLabel(differenceValue)}</strong>
              </div>
            </div>
          </div>
          <p className="touch-hint">
            Use two fingers to pinch. On a trackpad, hold <kbd>Ctrl</kbd> while you scroll.
          </p>
        </section>

        <section className="info-panel">
          <div className="stat-card">
            <small>Target scale</small>
            <p>
              {level.targetScale.toFixed(2)}x <span>± {tolerance.toFixed(3)}</span>
            </p>
            <small>Current difference</small>
            <p className={withinTolerance ? 'stat-highlight' : ''}>{diffLabel(differenceValue)}</p>
            <small>Closeness</small>
            <p>{closenessPercent}%</p>
          </div>

          <div className={`stat-card ${attemptResult ? 'stat-card--success' : ''}`}>
            <small>Status</small>
            <p>{attemptResult ? 'Matched! 🎉' : 'Pinch to match the outline'}</p>
            {attemptResult ? (
              <>
                <small>Match time</small>
                <p>{formatMs(attemptResult.timeMs)}s</p>
                {bestResult && (
                  <>
                    <small>Best difference · time</small>
                    <p>
                      {diffLabel(bestResult.difference)} · {formatMs(bestResult.timeMs)}s
                    </p>
                  </>
                )}
              </>
            ) : (
              <small>{levelHint}</small>
            )}
          </div>

          <div className="controls">
            <button type="button" onClick={handleRetry} className="ghost">
              Reset shape
            </button>
            <button type="button" onClick={() => loadLevel(cycleLevel(levelIndex, -1))}>
              Previous
            </button>
            {canFinish ? (
              <button
                type="button"
                className="primary"
                onClick={() => setShowScorecard(true)}
              >
                Finish · View scorecard
              </button>
            ) : (
              <button
                type="button"
                className="primary"
                onClick={() => loadLevel(cycleLevel(levelIndex, 1))}
              >
                {isLastLevel
                  ? allCompleted
                    ? 'Match to finish'
                    : 'Loop to level 1'
                  : 'Next challenge'}
              </button>
            )}
          </div>

          <div className="difficulty-panel">
            <p className="difficulty-label">Difficulty</p>
            <div className="difficulty-buttons">
              {difficulties.map((option, index) => (
                <button
                  key={option.id}
                  type="button"
                  className={`difficulty-chip${index === difficultyIndex ? ' is-active' : ''}`}
                  style={{
                    '--chip-accent': option.accent,
                  } as CSSProperties}
                  onClick={() => handleDifficultyChange(index)}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <p className="difficulty-description">{difficulty.description}</p>
          </div>
        </section>
      </main>

      {showScorecard && (
        <Scorecard
          results={completedResults}
          difficultyLabel={difficulty.label}
          onClose={() => setShowScorecard(false)}
          onPlayAgain={handlePlayAgain}
        />
      )}
    </div>
  )
}

interface ScorecardProps {
  results: (AttemptResult | null)[]
  difficultyLabel: string
  onClose: () => void
  onPlayAgain: () => void
}

function Scorecard({ results, difficultyLabel, onClose, onPlayAgain }: ScorecardProps) {
  const valid = results.filter((r): r is AttemptResult => r != null)
  const totalTimeMs = valid.reduce((sum, r) => sum + r.timeMs, 0)
  const avgDifference = valid.length
    ? valid.reduce((sum, r) => sum + r.difference, 0) / valid.length
    : 0
  // Award 1–4 stars per level based on closeness (1 - Δ/tolerance):
  //   >=0.85 -> 4, >=0.6 -> 3, >=0.35 -> 2, else 1.
  const stars = (closeness: number) =>
    closeness >= 0.85 ? 4 : closeness >= 0.6 ? 3 : closeness >= 0.35 ? 2 : 1
  const totalStars = valid.reduce((sum, r) => sum + stars(r.closeness), 0)
  const maxStars = results.length * 4

  // Motion category: if the level's startScale is smaller than its target,
  // the player needs to grow the shape (Expand). Otherwise they shrink it (Pinch).
  const motionFor = (lv: typeof levels[number]) => {
    const start = lv.startScale ?? 1
    return start < lv.targetScale ? 'Expand' : 'Pinch'
  }

  return (
    <div className="scorecard-overlay" role="dialog" aria-modal="true" aria-label="Scorecard">
      <div className="scorecard">
        <header className="scorecard-header">
          <p className="eyebrow">Run complete</p>
          <h2>Your scorecard</h2>
          <p className="scorecard-summary">
            Difficulty: <strong>{difficultyLabel}</strong> · Stars:{' '}
            <strong>
              {totalStars} / {maxStars}
            </strong>{' '}
            · Total time: <strong>{formatMs(totalTimeMs)}s</strong> · Avg Δ:{' '}
            <strong>{diffLabel(avgDifference)}</strong>
          </p>
        </header>

        <ol className="scorecard-list">
          {levels.map((lv, idx) => {
            const r = results[idx]
            const s = r ? stars(r.closeness) : 0
            const motion = motionFor(lv)
            return (
              <li key={lv.id} className="scorecard-row">
                <span className="scorecard-index">{idx + 1}</span>
                <span className="scorecard-label">{lv.label}</span>
                <span
                  className={`scorecard-motion scorecard-motion--${motion.toLowerCase()}`}
                  title={
                    motion === 'Pinch'
                      ? 'Shrink the shape to fit the outline'
                      : 'Grow the shape to fit the outline'
                  }
                >
                  {motion === 'Pinch' ? '→ ← Pinch' : '← → Expand'}
                </span>
                <span className="scorecard-stars" aria-label={`${s} of 4 stars`}>
                  {'★'.repeat(s)}
                  <span className="scorecard-stars-empty">{'★'.repeat(4 - s)}</span>
                </span>
                <span className="scorecard-metric">
                  Δ {r ? diffLabel(r.difference) : '—'}
                </span>
                <span className="scorecard-metric">
                  {r ? `${formatMs(r.timeMs)}s` : '—'}
                </span>
              </li>
            )
          })}
        </ol>

        <div className="scorecard-actions">
          <button type="button" className="ghost" onClick={onClose}>
            Keep practicing
          </button>
          <button type="button" className="primary" onClick={onPlayAgain}>
            Play again
          </button>
        </div>
      </div>
    </div>
  )
}

export default App
