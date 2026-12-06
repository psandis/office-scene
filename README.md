# office-scene

![An interactive 3D office scene](assets/screenshot.png)

**[Open the live demo](https://psandis.github.io/office-scene/)** in your browser.

An interactive 3D office scene rendered in the browser. A developer character sits at a desk typing on a laptop with a working terminal emulator. A puppy sits on the floor next to its bowl. A radio plays lounge music. Every object has sound, glow, and spring-based animations. Click around, drag the android bot, type commands in the terminal, and change the wall poster from the command line.

## Live Features

- **Dock** - Sound switch (silences the music and every effect) and a button that returns the camera to its opening view

- **Interactive Terminal** - Click the laptop to zoom in and type commands. Supports ls, cat, whoami, neofetch, echo, clear, and poster commands that change the wall art in real time
- **Animated Character** - Mixamo-rigged developer with sitting, typing, and walking animations. Click to trigger typing sounds. Custom blue eyes with positioned iris discs
- **Radio with Music** - Plays office lounge music. Visual speaker cone animation and floating musical notes when active
- **Puppy** - Animated dog sitting on the office floor with a food bowl and bark sound effect
- **Draggable Android Bot** - Grab and slide the robot figurine along the shelf. Plays robot sound and shows animated tone indicators
- **Desk Lamp** - Click for a lamp click sound effect
- **Interactive Wall Poster** - Default Linus Torvalds quote. Change it from the laptop terminal: `poster <text>`, `poster video`, `poster reset`
- **Cinematic Opening** - The room sways slowly behind the title while it is built, with a loading bar. Entering starts a calm flight past the window, the shelf, the puppy and the desk, with titles, and it can be skipped. Objects pop in one after another as the room is ready
- **Post-Processing** - Bloom with luminance threshold, vignette
- **Time of Day** - A clock drives a whole day in six minutes: the sun crosses the sky behind the window, casting moving shadows, the moon and stars take over at night, and the ceiling lights come on for the working day. The time panel pauses, speeds up or jumps to any hour
- **Wall Clock and Window** - A round clock on the wall shows the time, and the sky outside the window follows it, with stars after dark
- **Soft Shadows** - Sunlight through the window makes everything in the room cast and catch shadows, and a soft patch under the room lets it rest on its backdrop
- **Hover Glow** - Emissive glow shader on interactive objects with smooth lerp transitions
- **Sound Design** - Typing, lamp click, robot beep, dog bark, bowl clink, and background music
- **Office Environment** - 4m x 3m x 2.7m room with procedural carpet texture, window with glass transmission, ceiling lights, baseboards

## Scene Objects

| Object | Model | Details |
|--------|-------|---------|
| Developer | guy.glb + FBX animations | Typing animation, click for sound |
| Puppy | puppy-idle.glb | Animated dog with bark sound |
| Dog Bowl | dog-bowl.glb | Bowl with clink sound |
| Radio | radio.glb | Plays lounge music, speaker animation |
| Desk | sitting-desk.glb | Office desk |
| Chair | desk-chair.glb | Office chair |
| Laptop | laptop.glb | Canvas texture terminal with camera zoom |
| Mouse | mouse.glb | Desktop mouse |
| Desk Lamp | light-desk.glb | Click for lamp sound |
| Shelf | shelf.glb | Wall-mounted shelf |
| Android Bot | android-bot.glb | Draggable, plays robot sound |
| Sudo | level-react-draco.glb | Spring-animated head figurine |
| Camera | level-react-draco.glb | Animated rotation |
| Cactus | level-react-draco.glb | Wobble material |
| Wall Poster | Procedural canvas / video | Changeable from terminal |

## Tech Stack

| Component | Technology |
|-----------|-----------|
| 3D Engine | React Three Fiber |
| Scene Helpers | @react-three/drei |
| Animation | @react-spring/three |
| Post-Processing | @react-three/postprocessing |
| State | Zustand |
| Debug GUI | Leva (shown only with `?debug` in the address) |
| Tests | Vitest |
| Build | Vite |
| 3D Models | Blender, Mixamo (GLB/FBX) |

## Project Structure

```
office-scene/
├── assets/
│   └── screenshot.png                Picture for this README
├── public/
│   ├── models/                       GLB models and FBX animations
│   ├── sounds/                       Audio files (music, effects)
│   └── video/                        Poster video content
├── src/
│   ├── App.jsx                       Canvas, Leva (debug only), intro overlay, dock
│   ├── Experience.jsx                Scene composition with Leva controls
│   ├── AudioManager.jsx              Background music manager
│   ├── Dock.jsx, Dock.css            Time, sound switch and camera reset at the bottom
│   ├── Clock.jsx, TimePanel.jsx      The time of day on screen, and its controls
│   ├── data/time.json                Day length, sun and moon paths, light by the hour
│   ├── sound.js                      Every sound effect, with one master mute
│   ├── data/ui.json                  Camera view and limits, button texts and icons
│   ├── IntroOverlay.jsx              Welcome screen with loading bar, and the flight titles
│   ├── IntroOverlay.css              Their styles
│   ├── data/intro.json               Welcome texts, flight path and titles
│   ├── store.js                      Zustand state
│   ├── theme.js                      Shared color and effect constants
│   ├── styles.css                    Global styles
│   ├── objects/
│   │   ├── SceneObject.jsx           Base wrapper (hover glow, drag, intro)
│   │   ├── Guy.jsx                   Animated character
│   │   ├── Laptop.jsx                Terminal emulator with camera zoom
│   │   ├── Radio.jsx                 Music player with speaker animation
│   │   ├── Puppy.jsx                 Animated dog
│   │   ├── DogBowl.jsx              Dog food bowl
│   │   ├── AndroidBot.jsx           Draggable robot with sound
│   │   ├── LightDesk.jsx            Lamp with click sound
│   │   ├── WallPoster.jsx           Dynamic poster (text/video)
│   │   ├── Sudo.jsx                 Spring-animated head figurine
│   │   ├── CameraObj.jsx            Animated camera decoration
│   │   ├── Cactus.jsx               Wobble material cactus
│   │   ├── Level.jsx                Room geometry
│   │   ├── CeilingLights.jsx        Overhead lighting
│   │   └── ...                      Desk, Chair, Mouse, Shelf
│   ├── systems/
│   │   ├── CameraRig.jsx            Orbit camera with exported ref and reset
│   │   ├── cameraView.js            Opening view, fitted to the screen's shape
│   │   ├── flight.js                The welcome sway and the opening flight path
│   │   ├── IntroCamera.jsx          Moves the camera until the visitor takes over
│   │   └── PostProcessing.jsx       Bloom + vignette
│   └── world/
│       ├── Atmosphere.jsx           Studio lighting from light panels
│       ├── DayLight.jsx             Sun, moon and ambient light by the clock
│       ├── timeOfDay.js             Light, sun and moon paths and clock hands by the hour
│       ├── timeStore.js             The clock itself
│       ├── TimeKeeper.jsx           Lets the day pass
│       ├── skyState.js              What the light tells the window and lamps each frame
│       ├── GroundShadow.jsx         Soft shadow under the room
│   ├── data/light.json              Shadow settings, the shadow under the room, the window
│   ├── objects/WindowSky.jsx        The sky outside the window, with stars
│   ├── objects/WallClock.jsx        The wall clock
│       └── Particles.jsx            Floating particles
├── tests/                            Camera view, sound, opening flight, light and time
├── CHANGELOG.md                      What changed, with dates and times
├── package.json
└── vite.config.js
```

## Requirements

Node.js 22 or newer and a browser with WebGL 2.

## Getting Started

The same commands work on macOS, Linux and Windows.

```bash
npm install
npm run dev
```

Opens at http://localhost:4444. Add `?debug` to the address to show the Leva panel for moving objects around.

## Test

```bash
npm test
```

## Configuration

The camera's opening view and limits, and the texts of the dock, are in `src/data/ui.json`. The welcome texts, the flight path and its titles are in `src/data/intro.json`. The shadows and the window are in `src/data/light.json`. The length of the day, the sun's and moon's paths and the light at each hour are in `src/data/time.json`. Colours and bloom are in `src/theme.js`.

## Storage

The site stores nothing. It has no accounts, cookies or server.

## Build

```bash
npm run build
npm run preview
```

## License

[MIT](LICENSE)

---

© 2026 Petri Sandholm
