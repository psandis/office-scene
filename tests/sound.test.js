import { beforeEach, describe, expect, it, vi } from 'vitest'

// A stand-in for the browser's Audio, which records what it is asked to do.
class FakeAudio {
  constructor(src) {
    this.src = src
    this.volume = 1
    this.played = 0
    this.paused = 0
  }

  play() {
    this.played++
    return Promise.resolve()
  }

  pause() {
    this.paused++
  }
}

vi.stubGlobal('Audio', FakeAudio)

const { createEffect } = await import('../src/sound')
const { default: useStore } = await import('../src/store')

beforeEach(() => useStore.setState({ muted: false }))

describe('sound effects', () => {
  it('play with the volume asked for while sound is on', async () => {
    const effect = createEffect('bark.mp3', 0.4)
    await effect.play()
    expect(effect.played).toBe(1)
    expect(effect.volume).toBe(0.4)
  })

  it('stay quiet while sound is off, whichever object asks', async () => {
    const lamp = createEffect('lamp.wav')
    const dog = createEffect('dog.mp3')
    useStore.getState().toggleMuted()
    await lamp.play()
    await dog.play()
    expect(lamp.played + dog.played).toBe(0)
  })

  it('stop at once when sound is switched off, and come back when it is switched on', async () => {
    const typing = createEffect('typing.mp3')
    await typing.play()
    useStore.getState().toggleMuted()
    expect(typing.paused).toBe(1)
    useStore.getState().toggleMuted()
    await typing.play()
    expect(typing.played).toBe(2)
  })
})
