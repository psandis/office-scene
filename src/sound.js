// One place for every sound effect, so that a single switch can silence them all.
import useStore from './store'

const effects = new Set()

// Works like new Audio(), but stays quiet while the visitor has sound switched off.
export function createEffect(src, volume = 0.5) {
  const audio = new Audio(src)
  audio.volume = volume
  const play = audio.play.bind(audio)
  audio.play = () => (useStore.getState().muted ? Promise.resolve() : play())
  effects.add(audio)
  return audio
}

// Switching sound off stops anything that is playing at that moment.
useStore.subscribe((state, before) => {
  if (state.muted && !before.muted) effects.forEach((audio) => audio.pause())
})
