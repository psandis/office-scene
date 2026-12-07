# office-scene

![A living office building with its street and park](assets/screenshot.png)

**[Open the live demo](https://psandis.github.io/office-scene/)** in your browser.

A living three-storey office building in the browser. Glass walls let one look in: people arrive by car or on foot, take the lift or the stairs, sit down at desks with their names on, talk, fetch coffee, wait in the lobby and go home. Around it are a street with a bike lane, a crossing, a parking lot, a bus stop, a park with a lake, and a sky that follows the clock from morning to night. Follow any person with the camera.

## Live Features

- **Office Building** - Three floors, a central lift, escape stairs at both ends and rooms on both sides of a long corridor. The ground floor is an open lobby with a reception and a clerk, sliding glass entrance doors, four meeting rooms, a WC and a room of shelves. Look at the whole building or at one floor: the other floors fade to see-through instead of disappearing
- **People With a Day** - Nine people live by a schedule in `src/building/config/schedule.json`, in real minutes and by the clock of the world: they come in the morning, sit for hours and go home before evening, and the building is empty at night. A route graph of the whole building, with the stairs, the lift, the doors and a stand in front of every seat, decides how they walk; nobody walks through furniture. They come from the edge of the map by car (the owner's door opens), by bus or on foot, cross the street at the crossing, enter through the doors, ride the lift or climb the stairs, sit down and go home the same way. Everyone has their own errands, rooms and seats
- **Sitting Down** - To sit at a table the person stops beside the chair, pulls it out, steps into its place, sits back onto it and rolls in with it to the table; standing up is the same backward. Hands go to the keyboard, the table or the lap
- **Story, Bubbles and Chat** - What people say and do shows as speech bubbles that can be switched off, and as a chat log with the time of the world's clock. A line meant for someone is said only when both are seated near each other, or on a phone
- **Picture Quality** - Light (the default) is easy on the computer; Full adds real light from every lamp, soft shadows from small things and the finest picture, and needs a good graphics card. It is chosen in Settings and kept in the browser; the numbers are in `src/data/quality.json`
- **Interface** - A clock at the top, a rail on the left that opens a drawer for the building and the lift, for the people, or for the chat, and a quick choice of floor on the right. The People drawer shows what each person is doing now and has a button to follow them with the camera. H hides the whole interface. It works on a narrow screen too, where the rail moves to the bottom
- **Clock and Sky** - The sky, sun, moon, stars, clouds, shadows and fog follow the clock of the world, and the building lights up when it grows dark. The clock runs in real time at 1x and speeds up to 10x, 60x and 300x, with everything, the people included, keeping step; it pauses, has a slider for any time of day and buttons that jump to the arrival of the people, midday, their leaving, evening or night
- **A Homier Office** - Rugs, paintings, cups of coffee, mugs, flipcharts and standing lamps in the rooms, and something for the time of year, taken from the date: a Christmas tree in winter, a vase of flowers in the other seasons. Add `?season=summer` (spring, autumn or winter) to the address to see another. It is all in `src/building/config/decor.json`
- **Surroundings** - A street with a bike lane, a crossing, a parking lot and parking in front of the building, a bus stop with a bus that brings and takes people, street lamps, a park with spruces, birches, bushes, rocks and meadow flowers, and a lake with lilies, reeds, ducks and waves. The traffic is planned for the whole day from the hour, like the ducks: busy at the start and the end of the working day, almost none at night, and right whenever the clock is moved, run fast or stopped. A car stops before the crossing while someone is on it, cars keep their distance, the cars have lights at night, brake lights and turn signals, and the cars of the people back out of their bays in a curve. The edges of the map fade into fog

## The Earlier Room

The single room that came first is kept in the source, ready to be moved into the building's rooms. It is not shown now.

- **Interactive Terminal** - Click the laptop to zoom in and type commands. Supports ls, cat, whoami, neofetch, echo, clear, and poster commands that change the wall art in real time
- **A Working Day** - A developer arrives in the morning, sits down and types with both hands on the laptop, stretches his legs, feeds the dog, goes out through the door in the right wall for lunch and goes home in the evening, so the room is empty at night. The chair is rolled out for him to sit down and in again once he sits. He stands up, walks and sits down again with real leg and arm movement. Click him to hear typing. Moving the clock puts him straight where the new hour wants him
- **Radio with Music** - Plays office lounge music. Visual speaker cone animation and floating musical notes when active
- **Shiba** - A dog that trots at the developer's heel while he walks, lies down by the bowl while he works, and barks when clicked
- **Draggable Android Bot** - Grab and slide the robot figurine along the shelf. Plays robot sound and shows animated tone indicators
- **Desk Lamp** - Click for a lamp click sound effect
- **Interactive Wall Poster** - A video plays on the wall by default. Change it from the laptop terminal: `poster <text>`, `poster quote` (a Linus Torvalds quote), `poster video`, `poster reset`
- **Cinematic Opening** - The room sways slowly behind the title while it is built, with a loading bar. Entering starts a calm flight past the window, the shelf, the puppy and the desk, with titles, and it can be skipped. Objects pop in one after another as the room is ready
- **Post-Processing** - Bloom with luminance threshold, vignette
- **Time of Day** - A clock drives a whole day in six minutes: the sun crosses the sky behind the window, casting moving shadows, the moon and stars take over at night, and the ceiling lights come on for the working day. The time panel pauses, speeds up or jumps to any hour
- **Wall Clock and Window** - A round clock on the wall shows the time, and the sky outside the window follows it, with stars after dark
- **Soft Shadows** - Sunlight through the window makes everything in the room cast and catch shadows, and a soft patch under the room lets it rest on its backdrop
- **Hover Glow** - Emissive glow shader on interactive objects with smooth lerp transitions
- **Sound Design** - Typing, lamp click, robot beep, dog bark, bowl clink, and background music
- **Office Environment** - 4m x 3m x 2.7m room with procedural carpet texture, window with glass transmission, ceiling lights, baseboards

## Scene Objects of the Earlier Room

| Object | Model | Details |
|--------|-------|---------|
| Developer | worker.glb | Walks, sits and types by the clock, click for typing sound |
| Shiba | shiba.glb | Follows the developer, lies down at rest, click for bark |
| Dog Bowl | dog-bowl.glb | Bowl with clink sound |
| Radio | kenney/radio.glb | Plays lounge music, speaker animation |
| Desk | kenney/desk.glb | Office desk |
| Chair | kenney/chairDesk.glb | Office chair |
| Laptop | kenney/laptop.glb | Canvas texture terminal with camera zoom |
| Mouse | kenney/computerMouse.glb | Desktop mouse |
| Desk Lamp | kenney/lampRoundTable.glb | Click for lamp sound |
| Shelf | kenney/bookcaseOpen.glb | Bookcase against the wall |
| Plant, Trash can | kenney/pottedPlant.glb, kenney/trashcan.glb | Decoration |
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
| 3D Models | Kenney Furniture Kit, Quaternius characters (GLB); the cars and the bus are built in code |

## Project Structure

```
office-scene/
├── assets/
│   └── screenshot.png                Picture for this README
├── public/
│   ├── models/                       GLB models (kenney/ holds the furniture)
│   ├── sounds/                       Audio files (music, effects)
│   └── video/                        Poster video content
├── src/
│   ├── building/                     The office building
│   │   ├── brain/                    Route graph, timelines, schedule planning, the story and the clock of the day
│   │   ├── traffic/                  The plan of the traffic of the whole day, from the hour, and when the crossing is busy
│   │   ├── scene/                    Floors, furniture, people, cars, street, park, sky, lift and stairs
│   │   ├── world/                    Plants, water, sky and clock taken from the landing page
│   │   └── config/                   Building, floors, navigation, schedule, cars, decor, surroundings, lake, sky and light as data
│   ├── App.jsx                       Canvas, Leva (debug only), intro overlay, the interface
│   ├── Experience.jsx                Scene composition with Leva controls
│   ├── AudioManager.jsx              Background music manager
│   ├── hud/                          The interface: clock, rail, drawers (building, people, chat, settings), floor choice
│   ├── data/quality.json             The picture quality levels, Light and Full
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
│   │   ├── Worker.jsx                The developer: walks, sits and types by the clock
│   │   ├── Shiba.jsx                 The dog: follows, lies down, barks
│   │   ├── Furniture.jsx             A piece from the furniture kit at the shared scale
│   │   ├── Laptop.jsx                Terminal emulator with camera zoom
│   │   ├── Radio.jsx                 Music player with speaker animation
│   │   ├── DogBowl.jsx              Dog food bowl
│   │   ├── AndroidBot.jsx           Draggable robot with sound
│   │   ├── LightDesk.jsx            Lamp with click sound
│   │   ├── WallPoster.jsx           Dynamic poster (text/video)
│   │   ├── Sudo.jsx                 Spring-animated head figurine
│   │   ├── CameraObj.jsx            Animated camera decoration
│   │   ├── Cactus.jsx               Wobble material cactus
│   │   ├── Level.jsx                Room geometry
│   │   ├── CeilingLights.jsx        Overhead lighting
│   │   └── ...
│   ├── systems/
│   │   ├── CameraRig.jsx            Orbit camera with exported ref and reset
│   │   ├── cameraView.js            Opening view, fitted to the screen's shape
│   │   ├── flight.js                The welcome sway and the opening flight path
│   │   ├── IntroCamera.jsx          Moves the camera until the visitor takes over
│   │   └── PostProcessing.jsx       Bloom + vignette
│   └── world/
│       ├── crew.js                  Where the developer and the dog are, from the hour
│       ├── sitPose.js, armPose.js   Seats the legs and reaches the hands, without a sitting clip
│       ├── gait.js, walk.js         Blends standing, walking and running by speed
│       ├── Atmosphere.jsx           Studio lighting from light panels
│       ├── DayLight.jsx             Sun, moon and ambient light by the clock
│       ├── timeOfDay.js             Light, sun and moon paths and clock hands by the hour
│       ├── timeStore.js             The clock itself
│       ├── TimeKeeper.jsx           Lets the day pass
│       ├── skyState.js              What the light tells the window and lamps each frame
│       ├── GroundShadow.jsx         Soft shadow under the room
│   ├── data/people.json             The developer's day, places and limits, and the dog
│   ├── data/layout.json             Where every piece of furniture stands
│   ├── data/light.json              Shadow settings, the shadow under the room, the window
│   ├── objects/WindowSky.jsx        The sky outside the window, with stars
│   ├── objects/WallClock.jsx        The wall clock
│       └── Particles.jsx            Floating particles
├── tools/
│   └── convert-furniture.mjs        Turns furniture kit OBJ models into GLB
├── tests/                            Camera view, sound, flight, light, time, the layout, the stairs, the walkable network, the schedule and the day by the clock, sitting, the cars and the traffic, the lamps and the decoration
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

The camera's opening view and limits, and the texts of the dock, are in `src/data/ui.json`. The welcome texts, the flight path and its titles are in `src/data/intro.json`. The shadows and the window are in `src/data/light.json`. The length of the day, the sun's and moon's paths and the light at each hour are in `src/data/time.json`. The developer's day, the places he walks between, his speed and the dog's habits are in `src/data/people.json`. Where each piece of furniture stands is in `src/data/layout.json`; in `?debug` mode each piece has a panel whose **Copy values** button prints the line to paste there. The building's size, floors and rooms are in `src/building/config/building.json` and `floors.json`. Who lives where and what they do is in `schedule.json`; the walkable network of the building, the stairs, the lift, the seats and the lobby is in `navigation.json`. The decoration of the rooms and the seasons are in `decor.json`. The picture quality levels are in `src/data/quality.json`. The cars, their sizes and colours and the opening of the door are in `cars.json`. The street, the parking, the park, the bus and the lamps are in `surroundings.json`, the lake in `lake.json` and `pond.json`, and the sky, light and clock in `time.json` and `light.json`, all in `src/building/config/`. Colours and bloom are in `src/theme.js`.

## Storage

The site stores nothing. It has no accounts, cookies or server.

## Build

```bash
npm run build
npm run preview
```

## Credits

The furniture is the [Kenney Furniture Kit](https://kenney.nl/assets/furniture-kit) by Kenney, released as CC0. The kit comes as OBJ files, which `tools/convert-furniture.mjs` turns into GLB:

```bash
node tools/convert-furniture.mjs <kit>/Models public/models/kenney desk chairDesk laptop
```

The cars are built in code (the sizes are in `src/building/config/cars.json`). The trees, bushes, flowers, lake and sky come from the landing page of the same author.

The developer and the dog are by [Quaternius](https://quaternius.com/), released as CC0 and downloaded from [Poly Pizza](https://poly.pizza/bundle/Ultimate-Modular-Men-Pack-ZiH8muWqwQ).

## License

[MIT](LICENSE)

---

© 2026 Petri Sandholm
