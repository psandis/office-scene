# Changelog

Times are the author's local time (Central European Time).

## 2026-12-07

### 14:41 The page shows what the project is now, and the build on GitHub passes again

- The deployment to GitHub Pages of the last push failed, so the site still showed an older version: on the build machine one test of a whole day went past its limit of five seconds. That test now looks at every half second, and the tests have a limit of a minute (`test.testTimeout` in `vite.config.js`)
- The title and the description of the page tell what it is now (a living office building), and a link shared elsewhere shows a title, a description and the picture (`og:` and `twitter:` tags in `index.html`; the picture is `public/screenshot.png`)
- The picture of the README and of the page was taken again, with the new interface
- The turn signal of a car goes off after pulling out of its bay, and the README describes the traffic and the structure of the project as they are now

### 14:39 The turn signal goes off after pulling out of the bay

- A car that pulled out of its bay kept its turn signal blinking for the whole of its way along the street. The signal now blinks while the car waits and for the first four seconds of pulling out into the lane (`vehicles.signalSeconds`), and then goes off; a test checks it

### 14:37 Much lighter to run, and a picture quality setting (Light by default, Full)

- The page was slow. Measured in the browser, there was no leak (the memory stayed at 120 to 145 MB for minutes) but the picture was heavy: 42 real point lights that every pixel had to count (the lamps of the rooms and of the streets), about 1 700 draws a frame, about 2 000 things casting shadows, and a soft shadow of 18 samples. It ran at 11 frames a second. Now it runs at about 40 to 46
- Lamps no longer cast real light by default. The ceiling bars of the rooms glow themselves, a soft warm glow is added to the floor at night, and every street lamp puts a pool of light on the ground (flat soft shapes, as for the headlights of the cars). The glows are in `glow.js`
- Only large things, and the people, cast shadows; the small ones (cups, parts of cars, boxes) were drawn into the shadow for nothing. How small is set by the picture quality
- A new Settings drawer (the gear in the rail) has the picture quality. Light, the default, draws at up to 1.25 pixels per screen pixel, with simple shadows and glows for lamps. Full draws at up to 2, with soft shadows from small things too and real light from every lamp: 17 frames a second in the same test. The choice is kept in the browser. The levels and their numbers are in `src/data/quality.json`

### 14:29 All traffic is a function of the time of day, like the ducks, and the buttons of the clock land where something happens

- The cars of the street are no longer simulated. A plan of the traffic of the whole day is made once (`src/building/traffic/`): which cars drive along which lane at which time follows the hour (busy at the start and the end of the working day, quiet at night), and a car is only part of the plan if it has room. At every moment the cars are where the plan says, from the time of the day alone, so they are right when the clock is moved, run fast or stopped, and nothing hops. The same holds for the vehicles of the people (their cars and the bus), which no longer wait or give way as they go; the plan leaves room for them
- A car stops before the crossing while someone is on it and goes when it is clear, braking and starting at a rate a car can (at most 4 metres a second each second); at most one car waits at the line. The people's crossing times are taken from their own timelines, so a car and a person are never on the crossing together. Tests check this for the whole day, and that cars keep at least twelve metres between them, that the lanes are left alone while the vehicles of the people use them, that the vehicles of the people are never near anyone on foot, and that the same moment gives the same cars every time
- The dynamic checks that made vehicles wait for people and each other, and their tests, were removed
- The Arrive and Leave buttons land ten seconds before the first person comes to work and before the first goes home (workers only; the two visitors do not count); the times are worked out from the schedule. Checked in the browser: after Arrive, one person was walking in half a minute, and after Leave, one was walking out in less than a minute (the arrivals are spread over the morning, so at normal speed one comes at a time; at 10x they follow each other quickly)
- The button of the clock that is lit is now the one nearest to the time shown (within a quarter of an hour), not the one of the part of the day, which lit Day after a jump to Leave

### 14:20 The lamps of the parking lot are drawn, and its lines match its bays

- The lamps along the street and in the parking lot were in the configuration but the drawing still used an old fixed list of six, so the parking lot had no lamps. The drawing now takes every lamp from `lamps` in `surroundings.json` (five in the lot, behind its bays). Tests check that the lot has lamps spread along it, that every bay is within the reach of a lamp, and that the drawing reads the configuration instead of a list of its own
- The back line of the parking lot stood over the middle of the map instead of over the bays, so the lines ended in the wrong places at both ends. It is now centred on the bays; a test checks it

### 14:16 Car lights, turn signals, a street without convoys and waiting for room

- The cars have lights. At dusk, and by the same measure that lights the street lamps, the headlights of a moving car glow and put a pool of light on the road in front of it (a flat soft shape, not a real light, so that many cars cost nothing). The tail lights glow and are brighter when the car brakes. A parked car has its lights off
- The cars of the people who come to work use their turn signal: to the right while they turn into the bay, to the left while they wait in the lane to pull out. They wait at the edge of the lane until no vehicle is coming from behind within sixteen metres (`laneBusy` in `safety.js`, with its distances in `surroundings.json`); a test checks the rule
- The cars of the street no longer come in a bunch. At the start they are spread evenly along the lanes (`startPositions` in `trafficLayout.js`, tested with several random seeds to keep every gap within half to one and a half times the even one), and when the street wants more cars they come onto the map one at a time, some seconds apart. Up to twelve are out at once
- When the clock is moved by hand, the street is filled again for the new hour at once with the right number of cars (`clockJumped` in `trafficDensity.js`, tested not to mistake a running clock, even at 300x, for a moved one). A first version of this test was wrong and reset all cars on every frame; it was fixed before this entry
- The Arrive button is at 07:34 and the Leave button at 15:16, a minute before the first person comes and before the first leaves

### 14:11 A slider for the time, a crossing that does not flicker and brighter lamps

- The clock has a slider for the time of day, so that the clock can be moved to any minute, for example to watch the people come to work or go home. The buttons jump to Arrive (07:40, when the first people come), Day (12:00), Leave (16:10, when the first go home), Evening (19:30) and Night (23:30). Checked in the browser, on a wide and a narrow screen: the slider and the buttons set the clock (07:59, 16:29, 07:40, 16:10), nothing overlaps and there are no errors. On a narrow screen only the slider is shown
- The crossing flickered because its bars ran from the road toward the building, over the bike lane, the sidewalk and the forecourt at different heights, and shared planes with them. It now crosses the whole street, from the far sidewalk over the road and the bike lane to the near sidewalk, with every bar on the surface it crosses and a little clear of it
- The street lamps and the lamps of the parking lot are brighter and come on earlier, at dusk, and the head of a lamp glows more. How bright and from when is under `lamps.light` in `surroundings.json`

### 14:09 The traffic of the street follows the hour

- The street is busy by the hour: quiet at night, busy when people go to work and come home, calmer at midday. Ten cars drive at most; the number out is set from the hour (`traffic.density`, one value for each hour, in `surroundings.json`). The cars that are not wanted finish their way across the map and stay away until it is busy again. A test checks the numbers of the hours and that more cars are out at eight than at three
- The waiting of a car that stopped for someone is now at most two minutes and is forgotten when neither the car nor its owner is in sight. At high speeds the waits had grown so long that they moved the day of the owner and people vanished when the clock was moved

### 14:04 The day of the people follows the clock, in real minutes, and cars back out in a curve

- The clock of the world now runs in real time at 1x: a second of the world is a second of the clock. The speeds are 1x, 10x, 60x and 300x, and the clock bar still pauses and jumps to morning, day, evening and night. Checked in the browser: at 60x five seconds moved the clock five minutes, a pause stopped it, and Night jumped to 23:30
- The people no longer run a separate loop of their own. Where a person is, is decided by the hour of the clock, so everything stays in step when the clock is sped up, paused or moved. Each person has a time of coming (`from`, as HH:MM) in `schedule.json`, and their errands are in minutes: a few hours at a desk, a few minutes for a coffee. Tests check that everyone arrives between 07:00 and 11:00, leaves before 19:00, and that the building is empty at night. They had been arriving at 20:00 because their loop was not tied to the clock
- The walking of the people, the lift, the doors and the cars follow the pace of the clock, up to six times faster, so that they do not look wrong at the high speeds; the people themselves move as fast as the clock says
- A car backs out of its bay as a real car does: straight back until its nose is clear of the cars on both sides, then in a curve that turns it until the nose points along the lane, a short stop, and straight ahead. Tests check the turning, that the car does not touch the cars beside it and that it ends in the lane
- The long tests of the days look only where something moves

### 13:54 Cars with a door that opens

- The cars are now the ones of the car door demo, built in code and in real sizes (four models: sedan, hatchback, SUV and van), in any colour. The driver's door is its own part on a hinge. The Kenney car models and their files were removed. The sizes, colours and the opening of the door are in `src/building/config/cars.json`
- The door opens while its owner stands by the car and closes when they have gone, and the owner stands behind the rear edge of the door, outside the side of the car. Tests check, at every angle of the swing, that the door never reaches the owner; that the owner stands beside the car and walks out along the gap without touching the neighbouring cars; and that the bays leave room for them
- Which car stands in which bay, in which model and colour, is set once, in `carSlots` in `navigation.json`

### 13:24 A new interface, street lamps at night, and people who stand at the door of their car

- The interface was redesigned in `src/hud/`. The three boxes in the corners are gone. At the top is the clock with the part of the day, pause, speed and a jump to morning, day, evening or night. On the left is a rail with Building, People, Chat, sound and a button that hides everything (the key H does the same); each opens a drawer. On the right is a quick choice of floor. The newest event shows for a few seconds at the bottom. Everything starts closed, so the scene is free
- The People drawer lists everyone with a colour, what they are doing now (for example "Sitting in Team A") and a button to follow them. The Chat drawer has the log and the switch for the speech bubbles; a mark on its button shows messages not yet read
- On a narrow screen the rail moves to the bottom and the drawer rises above it. Buttons were tested at 1200 by 750, 820 by 1180 and 390 by 844 pixels: none overlap, none are cut off, none are outside the screen
- The street lamps light up as it grows dark, and the parking lot has lamps of its own. A test checks that no lamp stands on a way people walk, in a lane of the street or on the route of a car or the bus
- The cut-out door of the cars was removed: it opened like a wing. The cars are smaller (scale 1.35 instead of 1.65) and the parking places wider, so there is room beside every car; the owner now stands at the side of the car, level with its door, and walks out along the gap between the cars. Tests check this. The car has no door that opens
- A car or bus that has to wait for someone makes its passenger wait too, so that they no longer step out before the bus has stopped
- Car and bus routes and the lots no longer repeat bay numbers: the bay of each car is set once, in `carSlots` in `navigation.json`

### 11:54 Cars that pull away, people who step into them, and a homier office

- Cars and buses now speed up and brake smoothly at the ends of their routes instead of sliding off at full speed or stopping at once. A test checks that they are nearly still when they stop and when they set off
- A person who comes by car or bus stands by it for a moment before walking to work, and at the end of the day stands by it for a moment before leaving. The cars have no door that opens: the person simply appears beside the car and disappears beside it
- The rooms are decorated from `src/building/config/decor.json`: rugs under the meeting tables and in the work rooms and lounges, paintings on the side walls and on the board of the meeting rooms, cups of coffee on the tables, mugs on the desks and in the kitchen, a flipchart in every meeting room and a standing lamp in the work rooms and lounges
- The time of year, taken from the date, changes what is in the lobby and the lounges: a Christmas tree in winter and a vase of flowers in the other seasons. Add `?season=summer` (or spring, autumn, winter) to the address to see another
- The look of the decoration has not been checked close up

### 01:06 A bus to the bus stop

- A city bus, built from solids because no free bus model was found, drives along the lane to the stop, waits with its doors on the sidewalk side and drives away. Mika comes to work by it, and at the end of the day a second bus brings him to the stop and takes him home. The bus stops for people and other cars like every other vehicle. Its size and colours, its speeds and the stop are under `bus` in `surroundings.json`
- Jari walks to work again, so that his talk with Aino at their desks takes place when both are there

### 01:04 Lights at night, named desks and the park settings in the configuration

- The building lights up as it grows dark: bars along the ceilings of the corridor and the rooms, and lamps that light the floors, so it glows through its glass at night. When they come on and how strong they are is under `lights` in `building.json`
- Each desk in the work rooms has a plate with the name of the person who works there, set in `workstations` in `navigation.json`. Where the plate sits on the desk has not been checked close up
- The colours of the trees, bushes and rocks, the shares and the clearances of the park and the seeds of its scatter moved from the code into `surroundings.json`

### 01:01 Cars stop for people and for each other, every parked car has an owner, four more workers

- Every car, the ones that drive along the street and the ones that bring people to work, stops while someone is close or in the way ahead, and keeps its distance to other cars. The rule is one function, `blocked` in `src/building/brain/safety.js`, with its distances in `surroundings.json`; a test checks it. Before this the cars of the people who come to work did not look at anyone
- The cars of the people who come to work turn in curves instead of pivoting at the corners of their route
- The cars that stood parked with no owner are gone; every car in a parking place now belongs to a person who drives in, walks to work and drives home
- Four more people work all day: Otto and Pekka in Team B on floor 2 and Liisa and Eero in the studio on floor 3, three of them by car and one on foot. The people are now nine, each with their own errands, desk and lines
- In every room the way to the seats runs along the side of the chairs, so rooms on the east side of the building are walkable too; tests check that no route goes through a table, a desk or a chair
- The cycle of the day is 450 seconds
- The bus stop has a shelter and a sign but no bus yet: the car kit has none

### 00:56 The day is already under way when the page opens

- The people no longer all start at the edge of the map when the page opens: the story starts 150 seconds into the day, so several are already in the building, in the lobby or at their desks. The setting is `startAt` in `src/building/config/schedule.json`
- The cycle of the day is 380 seconds instead of 480, so the building is empty for a shorter time between one round and the next

### 00:57 People with a day, and the world around the building

- Five people live by a schedule: two take the lift and the stairs to floor 2, one climbs to floor 3, and two wait in the lobby, one of whom visits the WC and one speaks to the reception. Each has their own rooms, seats, errands and lines
- A route graph of the whole building, with the stairs, the lift, the doors and a stand in front of every seat, decides how people walk. Tests check that every seat can be reached, that no route goes through furniture, that the stairs climb in steps no higher than a riser, that no one jumps or goes faster than a walk, and that lines meant for someone are said only when both are seated near each other
- To sit down the person stops beside the chair, pulls it out, steps into its place, sits back onto it and rolls in with it; standing up is the same backward. The hands go to the keyboard, the table or the lap
- Speech bubbles that can be switched off, a chat log of what is said and done, a clock of the world, and a camera that follows any person
- The floor view keeps every floor and fades the others to see-through instead of removing them. The lift cabin has a floor in the floor view, and the wall across from the lift on floors 2 and 3 is glass
- The end chairs of the meeting rooms and the kitchen chairs turn toward their tables, and sofas stand against the facade wall instead of in the middle of the room
- The sky, sun, moon, stars, clouds, shadows, fog and the clock come from the landing page, with a clock panel to pause, speed up and jump to morning, day, evening and night
- Around the building are a street with a bike lane and a crossing, a parking lot, parking in front of the building, a bus stop, lamps, a park with trees, bushes, rocks and meadow flowers, and a lake with lilies, reeds, ducks and waves, taken from the landing page. Cars from the Kenney Car Kit drive along the street and give way to walkers on the crossing. The edges of the map fade into fog
- People who come by car arrive from the edge of the map, park, walk across the crossing and in; when they leave they walk back to the car, which backs out and drives away. The others walk in from the edge of the map and back
- The intro texts describe the building
- Tests cover the timelines of the people and of their cars. The arrivals and departures by car have not yet been watched for a whole cycle on screen
- Known gaps: no bus yet, no lights in the building after dark, nobody has a named desk, and some colours and flower settings are still in the code instead of the configuration files

## 2026-12-06

### 21:31 One unbroken glass wall, a lift door that works, people who pause, a better WC

- The outside walls were rebuilt as one curtain of glass from corner to corner and from floor to ceiling on all four sides, with only the entrance as a gap. The old pieces differed in height and stopped short of the corners. Tests check that every side is covered with no gap, that the glass is as high as the walls, and that every corner has a post
- The lift floor no longer flickers: its floor lies a few millimetres above the carpet, and the carpet has an opening for the shaft on every floor above the ground
- The glass no longer uses the costly see-through pass that made shelves and sofas behind it shimmer
- The people walk at the pace of their steps, pause at the ends and turn smoothly instead of sliding; tests check their pace and pauses
- On floors 2 and 3 the WC is a small room with three stalls and washbasins and a door straight from the corridor, with a lounge by the lift beside it

### 21:20 An open lobby, a reception in the middle and people who walk in

- The ground floor is one open lobby with the reception in the middle, a wide counter facing the entrance with the clerk behind it. The walled rooms that stood in the middle are gone
- The WC and the room of shelves moved to the north side of the ground floor, each with a door from the corridor. The WC rooms of the other floors have toilets and washbasins too
- Sofas now fit their room and stay toward the facade, so the way from the door to the corridor is free
- The camera starts on the entrance side, so the doors face the visitor
- The entrance doors open for anyone who walks near them and close again
- Three people walk up the ramp, through the doors and into the lobby, and back; the route is set by waypoints in `src/building/config/people.json`

### 21:08 Three floors, rooms to the ends, a real ground floor and a lift in glass

- The building has three floors, as planned, not four
- The rooms next to the stairwells now reach the end of the building, and the rooms next to the lift reach the glass of its shaft, so the empty spaces around them are gone
- The outside walls are slightly tinted glass that one can see through and still see as glass; the ends of the building are glass too
- The lift shaft and the lift cabin are glass that darkens a little toward the top of each floor. The lift now stops level with the floor, and the floors have an opening where it passes, so it no longer cuts through them
- The ground floor is different: four meeting rooms in the ends, a large open lobby in the middle, and a reception with a clerk behind the counter
- In the middle of the ground floor, opposite the lift, are one WC and one room of shelves, each with a door from the corridor
- The entrance has two large glass doors that slide apart and close again, a podium level with the lobby floor and a ramp up to it
- Everyone's walking is unchanged: the people still do not come inside

### 20:55 New stairwells at both ends

- Both ends of the building have a real stairwell: a switchback stair with a landing, from the ground floor up to the top floor and back down, with a glass end wall and a slab opening on every floor
- The stairs are plain numbers in `src/building/stairsGeometry.js`, so the drawing and the tests share them. Tests check that every step is 17 cm high with a 26 cm tread, that the flights climb exactly one floor, that one can walk from every floor to every other floor in both ends, up and down, that both ends are mirror images, and that there is head room above every tread

### 20:51 Furniture stands on the carpet

- The furniture in every room was 16 cm inside the floor; it now stands on the carpet, so sofas and bookcases are no longer partly under it
- The two round tables of the meeting rooms overlapped and flickered where their tops met; they are now apart

### 20:47 The building replaces the single room

- The site now opens on the office building, and Enter goes straight to it. The single room is no longer shown, and the Time, Reset camera and Room buttons are gone from the dock
- The room's furniture, the developer who works by the clock, the dog and the time of day are still in the source, ready to move into the building's rooms

### 20:39 The office building

- A **Building** button in the dock shows the whole office building: four floors, a long corridor on every floor, rooms on both sides, a lift in the middle and escape stairs at both ends. The **Room** button returns to the room
- Floor buttons look into one floor at a time, and the lift buttons send the lift to a floor, with its doors and travel animated
- The building comes from the separate building prototype and is built from data: its size, rooms and people are in `src/building/config`
- The people around the entrance are the same character as the developer in the room
- Tests check the floor plan against the room grid, that the lift and stairs fit inside the footprint, and the people's routes

### 18:05 A developer who really works, a dog that follows, and furniture that fits

- The developer is now a character who walks to the desk in the morning, sits down with his legs bent onto the chair and both hands on the laptop, stands up for a stretch, feeds the dog, goes out for lunch and goes home at 17:30, so the room is empty at night
- The dog trots at his heel while he walks and lies down by its bowl while he works
- Moving the clock puts both straight where the new hour wants them; while time runs faster, they hurry along
- The desk faces the room, so he sits where the legs fit. He walks in from the side, the chair is rolled out, he sits down and the chair rolls in under the desk; leaving is the same in reverse, and he never passes through the chair
- There is a door in the right wall with a corridor behind it. The door opens as he comes near and closes after him, and he walks out through it, so he leaves the room instead of vanishing
- His hands lie flat on the keyboard, palms down, and tap in short bursts
- The video plays on the wall poster from the start; the quote is still there with `poster quote`
- The terminal no longer carries the company name
- The robot stays on top of the bookcase when dragged
- All the furniture is replaced by the Kenney Furniture Kit, which shares one scale, so the desk, chair, laptop and the person now fit each other: desk 77 cm, seat 45 cm, person 1.75 m. A plant and a waste bin were added
- Where each piece stands is now in `src/data/layout.json` and the placing panel starts from it
- The old character, puppy, desk, chair and other models are removed
- Tests check the routes, that he never walks through the desk, never moves faster than his limit, stands up and sits down smoothly, that the dog follows and stays in the room, and that every model in the layout exists. A jump of about 10 cm when sitting down, found by these tests, was fixed

### 14:35 Time of day, a wall clock and a living window

- A clock runs a whole day in six minutes. The time shows at the top, and a **Time** button opens a panel that pauses the day, runs it 4 or 12 times faster, or jumps to any hour
- The sun crosses the sky behind the window and casts moving shadows; at night the moon takes over with a cool light
- The sky outside the window follows the clock: blue by day, red at sunset, dark with stars at night
- The ceiling lights come on at 07:30 and go off after 18:00
- A round clock on the wall shows the time; its hands were checked against known times
- Tests check that the sun and moon never jump anywhere round the clock, that the lights follow the working day, and that the clock hands turn like a real clock

### 14:16 Shadows

- Low sunlight through the window makes the desk, chair, character, puppy, shelf and everything else cast and catch soft shadows; until now the room had none and looked flat
- A soft patch under the room fades out in every direction, so the room rests on its backdrop
- The sun and the shadows are set in `src/data/light.json`, and tests check that the sun comes in through the window wall and that the shadow map covers the whole room

### 14:04 A new opening

- The room sways slowly behind the title while it loads, with a loading bar instead of the default one
- Entering starts a calm 22 second flight that pans across the window, the shelf, the puppy and the desk, ending exactly at the everyday view, with titles and a **Skip intro** button
- Skipping part of the way glides the camera to the everyday view
- The objects pop in one after another as soon as the room is ready
- The flight is held within gentle limits for speed and turning, and tests check them from every starting point on three screen shapes
- The room is lit by a studio built from light panels in code, so no picture is fetched from another address
- A deep gradient backdrop replaces the grey one, and the window glows a little brighter

### 13:56 Sound switch, camera reset and a calmer first view

- A dock at the bottom has a **Sound** switch that silences the music and all five sound effects at once, and a **Reset camera** button that glides back to the opening view
- The camera can no longer go under the floor or very far away, and the opening view is closer
- On a phone held upright the camera backs off until the whole room fits
- The tuning panel (Leva) is hidden from visitors and shows only with `?debug` in the address
- The intro screen uses the device's own fonts instead of the browser's default serif
- All sound effects go through one helper, `src/sound.js`
- Tests for the opening view and for the sound switch, run with `npm test`
- README has Requirements, Test, Configuration and Storage sections

### 13:19 Dependencies updated

- Thirteen packages moved to their latest releases, among them `vite`, `react` and `@react-three/fiber`
- All nine known security advisories are gone, one of them critical
- `three` stays at 0.183 for now

### 12:03 Renamed to office-scene

- The project was called office-3d-exp and is now office-scene: the repository, the address https://psandis.github.io/office-scene/, the page title and the README
- The screenshot moved to `assets/screenshot.png`
- The early vision document was removed

## 2026-04-09

### 20:12 Deployment fix

- The build runs on Node 24 with the latest action versions, and `package.json` states the Node version it needs

### 20:06 Puppy, radio and sounds

- A puppy sits by its bowl and barks when clicked
- A radio plays lounge music with a moving speaker cone and floating notes
- Sound effects for typing, the lamp, the robot and the bowl
- An intro screen, objects that pop in one after another, hover glow, and a draggable robot
- Every dependency updated to its latest version

### 19:59 License and README

- MIT license added
- README rewritten with the full project description

### 19:54 Live demo link

- The README links to the live demo

### 19:52 Hosting under a subpath

- Deployment with GitHub Pages, and asset paths that work when the site lives under `/office-3d-exp/`

## 2026-03-20

### 15:06 Screenshot

- A screenshot in the README

## 2026-03-13

### 18:58 README description

- The README describes what the project is

### 18:04 First README

- A README with the project title

### 12:21 Character, shelf and robot

- An animated character at the desk, a wall shelf, an android robot and a desk lamp
- The project was renamed

## 2026-03-12

### 20:22 Walls, lights and poster

- Exterior walls, ceiling lights, a wall poster and a glass window

### 19:15 Laptop terminal

- An interactive laptop with a terminal, a carpet floor and a window, plus small interface changes

### 18:25 Furniture

- A desk, a chair, a laptop and a mouse, with Leva controls for placing them

## 2026-03-11

### 11:56 First version

- A modular 3D office scene
