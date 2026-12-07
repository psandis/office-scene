import { create } from 'zustand'
import quality from './data/quality.json'

const useStore = create((set) => ({
  // Camera
  cameraTarget: null,
  setCameraTarget: (target) => set({ cameraTarget: target }),
  clearCameraTarget: () => set({ cameraTarget: null }),

  // Focused object
  focusedObject: null,
  setFocusedObject: (id) => set({ focusedObject: id }),
  clearFocusedObject: () => set({ focusedObject: null, cameraTarget: null }),

  // Hovered object
  hoveredObject: null,
  setHoveredObject: (id) => set({ hoveredObject: id }),
  clearHoveredObject: () => set({ hoveredObject: null }),

  // Audio: muted silences everything, audioEnabled is the radio's music
  muted: false,
  toggleMuted: () => set((state) => ({ muted: !state.muted })),
  audioEnabled: false,
  toggleAudio: () => set((state) => ({ audioEnabled: !state.audioEnabled })),

  // The building: which floor is looked at, and the lift
  buildingFloor: null,
  setBuildingFloor: (floor) => set({ buildingFloor: floor }),
  elevatorFloor: 0,
  elevatorStatus: 'Lift at floor 1',
  callElevator: (floor) => set({ elevatorFloor: floor, elevatorStatus: `Lift on its way to floor ${floor + 1}` }),
  elevatorArrived: (floor) => set({ elevatorStatus: `Lift at floor ${floor + 1}` }),

  // How fine the picture is: 'light' (the default) or 'full'. The choice is kept in the browser.
  quality: (() => {
    try { return localStorage.getItem(quality.storageKey) ?? quality.default } catch { return quality.default }
  })(),
  setQuality: (level) => {
    try { localStorage.setItem(quality.storageKey, level) } catch { /* no storage: the choice lasts for this visit */ }
    set({ quality: level })
  },

  // The interface: the drawer that is open (building, people or chat) and whether the whole thing is shown
  drawer: null,
  setDrawer: (name) => set((state) => ({ drawer: state.drawer === name ? null : name, unread: name === 'chat' ? 0 : state.unread })),
  unread: 0,
  // The running time of the story in seconds, updated about once a second, for what people are doing now
  elapsed: 0,
  setElapsed: (seconds) => set({ elapsed: seconds }),
  hud: true,
  toggleHud: () => set((state) => ({ hud: !state.hud })),

  // The story: what people say, the chat log, and whom the camera follows
  bubbles: true,
  setBubbles: (on) => set({ bubbles: on }),
  chatOpen: true,
  setChatOpen: (open) => set({ chatOpen: open }),
  speaking: {},
  chat: [],
  say: (entry) => set((state) => ({
    chat: [...state.chat, entry].slice(-80),
    unread: state.drawer === 'chat' ? 0 : state.unread + 1,
    speaking: entry.kind === 'say' ? { ...state.speaking, [entry.who]: entry.text } : state.speaking,
  })),
  hush: (who) => set((state) => {
    const speaking = { ...state.speaking }
    delete speaking[who]
    return { speaking }
  }),
  followId: null,
  follow: (id) => set({ followId: id }),

  // Poster
  posterMode: 'video',
  posterText: null,
  setPosterMode: (mode) => set({ posterMode: mode }),
  setPosterText: (text) => set({ posterText: text }),

  // Intro: 'loading', then 'welcome', then the 'flight', then 'explore'
  introStage: 'loading',
  introComplete: false,
  setIntroStage: (stage) => set(stage === 'explore' ? { introStage: stage, introComplete: true } : { introStage: stage }),
  setIntroComplete: () => set({ introStage: 'explore', introComplete: true }),
}))

export default useStore
