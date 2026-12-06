import { describe, expect, it, beforeEach } from 'vitest'
import time from '../src/data/time.json'
import { lightingAt, darknessAt, sunPosition, moonPosition, clockAngles, formatClock, phaseOf } from '../src/world/timeOfDay'
import { timeStore } from '../src/world/timeStore'

beforeEach(() => {
  timeStore.setSpeed(1)
  timeStore.set(time.startHour)
})

const apart = (a, b) => Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b)

describe('the light through the day', () => {
  it('is bright at midday and has only moonlight at midnight', () => {
    const noon = lightingAt(13)
    const night = lightingAt(0)
    expect(noon.sun).toBeGreaterThan(1.5)
    expect(noon.stars).toBe(0)
    expect(night.sun).toBe(0)
    expect(night.moon).toBeGreaterThan(0.3)
    expect(night.stars).toBe(1)
    expect(darknessAt(0)).toBe(1)
    expect(darknessAt(13)).toBe(0)
  })

  it('changes smoothly, with no jump at any hour or at midnight', () => {
    let before = lightingAt(0)
    for (let hour = 0.05; hour <= 24.001; hour += 0.05) {
      const now = lightingAt(hour)
      expect(Math.abs(now.sun - before.sun)).toBeLessThan(0.25)
      expect(Math.abs(now.ambient - before.ambient)).toBeLessThan(0.2)
      expect(Math.abs(now.env - before.env)).toBeLessThan(0.1)
      expect(Math.abs(now.lights - before.lights)).toBeLessThan(0.25)
      expect(apart(now.skyBottom, before.skyBottom)).toBeLessThan(0.2)
      before = now
    }
    expect(apart(lightingAt(23.999).skyTop, lightingAt(0).skyTop)).toBeLessThan(0.01)
  })

  it('keeps the sun shining the whole time it is above the horizon', () => {
    for (let hour = time.sun.rise + 0.8; hour < time.sun.set - 0.5; hour += 0.25) {
      expect(lightingAt(hour).sun, `hour ${hour}`).toBeGreaterThan(0.8)
    }
  })

  it('always leaves enough light to see the room by', () => {
    for (let hour = 0; hour < 24; hour += 0.25) {
      const light = lightingAt(hour)
      expect(light.ambient + light.env + light.moon + light.sun, `hour ${hour}`).toBeGreaterThan(0.5)
    }
  })

  it('shows a dark sky with stars outside after dark, and a bright one by day', () => {
    const luminance = (c) => 0.3 * c.r + 0.59 * c.g + 0.11 * c.b
    expect(luminance(lightingAt(13).skyBottom)).toBeGreaterThan(luminance(lightingAt(0).skyBottom) * 4)
    expect(lightingAt(0).stars).toBeGreaterThan(0.9)
    expect(lightingAt(13).stars).toBe(0)
  })
})

describe('the ceiling lights', () => {
  it('are on for the working day and off through the night', () => {
    expect(lightingAt(3).lights).toBe(0)
    expect(lightingAt(12).lights).toBe(1)
    expect(lightingAt(16).lights).toBe(1)
    expect(lightingAt(22).lights).toBe(0)
  })

  it('come on as people arrive and go off as they leave', () => {
    expect(lightingAt(7.2).lights).toBeLessThan(0.1)
    expect(lightingAt(7.8).lights).toBeGreaterThan(0.9)
    expect(lightingAt(18.2).lights).toBeGreaterThan(0.9)
    expect(lightingAt(19).lights).toBeLessThan(0.1)
  })
})

describe('the sun and the moon', () => {
  it('move without a jump at any hour, round the clock and through sunrise and sunset', () => {
    let before = sunPosition(0)
    let moonBefore = moonPosition(0)
    for (let hour = 0.02; hour <= 24.001; hour += 0.02) {
      const sun = sunPosition(hour)
      const moon = moonPosition(hour)
      expect(sun.distanceTo(before), `sun at ${hour.toFixed(2)}`).toBeLessThan(0.2)
      expect(moon.distanceTo(moonBefore), `moon at ${hour.toFixed(2)}`).toBeLessThan(0.2)
      before = sun
      moonBefore = moon
    }
  })

  it('has the moon up by night, along the same arc half a turn on', () => {
    expect(moonPosition(23).y).toBeGreaterThan(2)
    expect(moonPosition(2).y).toBeGreaterThan(0)
    expect(moonPosition(13).y).toBeLessThan(0)
  })

  it('rises on the right, is highest at midday and sets on the left', () => {
    expect(sunPosition(time.sun.rise).x).toBeGreaterThan(3)
    expect(sunPosition((time.sun.rise + time.sun.set) / 2).y).toBeGreaterThan(4)
    expect(sunPosition(time.sun.set).x).toBeLessThan(-3)
  })
})

describe('the wall clock', () => {
  it('turns its hands like a real clock', () => {
    expect(clockAngles(3).hour).toBeCloseTo(Math.PI / 2)
    expect(clockAngles(15).hour).toBeCloseTo(Math.PI / 2)
    expect(clockAngles(12.5).minute).toBeCloseTo(Math.PI)
    expect(clockAngles(9).minute).toBeCloseTo(0)
    expect(clockAngles(6).hour).toBeCloseTo(Math.PI)
  })

  it('reads like a clock', () => {
    expect(formatClock(0)).toBe('00:00')
    expect(formatClock(14.5)).toBe('14:30')
    expect(formatClock(23.99)).toBe('23:59')
    expect(phaseOf(8)).toBe('Morning')
    expect(phaseOf(13)).toBe('Day')
    expect(phaseOf(19)).toBe('Evening')
    expect(phaseOf(2)).toBe('Night')
  })
})

describe('the time itself', () => {
  it('runs a whole day in the set time, faster when asked, and stops when paused', () => {
    const start = timeStore.hour
    timeStore.advance(time.dayMinutes * 30)
    expect(timeStore.hour).toBeCloseTo((start + 12) % 24)
    timeStore.set(start)
    timeStore.setSpeed(4)
    timeStore.advance(time.dayMinutes * 15)
    expect(timeStore.hour).toBeCloseTo((start + 24) % 24, 3)
    timeStore.setSpeed(1)
    timeStore.togglePause()
    const held = timeStore.hour
    timeStore.advance(100)
    expect(timeStore.hour).toBe(held)
    timeStore.togglePause()
  })

  it('tells the page when a minute has passed', () => {
    let calls = 0
    const stop = timeStore.subscribe(() => calls++)
    timeStore.advance(0.01)
    expect(calls).toBe(0)
    timeStore.advance((time.dayMinutes * 60) / 24 / 60 + 0.01)
    expect(calls).toBe(1)
    stop()
  })
})
