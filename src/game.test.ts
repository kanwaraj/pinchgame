import { describe, expect, it } from 'vitest'
import { clamp, cycleLevel, difficulties, distance, evaluateFit, getTolerance, levels } from './game'

describe('game helpers', () => {
  it('clamps values within the provided range', () => {
    expect(clamp(0.2, 0.4, 2.4)).toBe(0.4)
    expect(clamp(2.5, 0.4, 2.4)).toBe(2.4)
    expect(clamp(1.5, 0.4, 2.4)).toBe(1.5)
  })

  it('computes euclidean distance between points', () => {
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5)
  })

  it('evaluates fit against a tolerance window', () => {
    const perfect = evaluateFit(1.0, 1.0, 0.05)
    expect(perfect.didFit).toBe(true)
    expect(perfect.difference).toBe(0)
    expect(perfect.closeness).toBe(1)

    const almost = evaluateFit(1.02, 1.0, 0.05)
    expect(almost.didFit).toBe(true)
    expect(almost.difference).toBeCloseTo(0.02)

    const miss = evaluateFit(0.8, 1.0, 0.05)
    expect(miss.didFit).toBe(false)
    expect(miss.closeness).toBe(0)
  })

  it('cycles through levels safely', () => {
    const total = levels.length
    expect(cycleLevel(0, -1, total)).toBe(total - 1)
    expect(cycleLevel(total - 1, 1, total)).toBe(0)
  })

  it('adjusts tolerance based on difficulty presets', () => {
    const level = levels[0]
    const calm = difficulties[0]
    const expert = difficulties[difficulties.length - 1]
    expect(getTolerance(level, calm)).toBeGreaterThan(level.tolerance)
    expect(getTolerance(level, expert)).toBeLessThan(level.tolerance)
  })
})
