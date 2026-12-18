# Twenty Billion Lego

[Play the game](https://short-matthew-f.github.io/twenty-billion-lego/)

Clear a storage unit with 20 billion bricks. Hold or drag to gather bricks, chase sparkles for short pickup boosts, then sort and sell your tray. Find 45 collector sets across three editions. Improve your pickup, tray and sorter to unlock the next tool. The Brick scoop (tool 3) includes a second tray and an automatic sorter. Keep holding to fill one tray while the other sorts. If both fill up, the next tray queues and collecting resumes automatically when the first one sells. From the sixth tool on, the vacuum also collects while the game is open.

Keep picking in the same spot to carve a hollow. A few loose pieces tumble back, but the hollow stays after a sale and is saved with your run. Sweep across the pile to cut a wider path. As the whole pile drops, loose bricks soften older marks. The first broad change comes after roughly 230 pieces sold.

## Walking around the storage unit

The game opens on the warehouse floor on devices with WebGL 2. Use your left thumb on the stick or drag from the lower left to walk, strafe or climb the pile. Push farther to walk faster. Swipe with your right thumb to look in the direction of the swipe, even while walking. Tap bricks to pick them up or hold still on the pile to dig. The showroom uses the same movement controls. The map shows your position and facing direction. **Find** turns you toward the current buried discovery. **Pile** turns you back toward the heap between discoveries.

Tap **Map** and choose a destination. Follow the arrow and walk to the colored pad. Tapping the arrow turns you back toward the pad.

- The green **Sorter** is on your left when you start. Walk onto its pad to sell your tray, then head back while it sorts. A full tray points the way. From the Brick scoop onward, full trays sell automatically anywhere.
- The blue **Upgrades** workbench is on the right. Approach it and tap **Use workbench** to spend your earnings.
- The purple **Sets** entrance is behind you. Approach the trophy stands and tap **View collector sets** for the album, showroom and Lost & found.

**Overhead** keeps the original controls and is also available on devices without WebGL 2. Both views share the same tray, equipment, dig marks and discoveries. The game remembers which view you used last.

On a keyboard, press V to switch views. Walk with WASD, turn and look with the arrows, face your target with F, hold Space to collect, open the map with M and use a nearby station with E.

## Buried collector sets

Look for a piece of a model peeking out beneath a gold arrow. Hold over it or dig around its edges to uncover more. The first set is near the centre of the pile. Each later set is deeper and has its own position. Check Sets for your current discovery and the distance to the next layer.

A freed model lifts above the pile. The sale of the tray that freed it pays the bonus and adds the model to your album. Digging elsewhere can expose the first glimpse, but you have to clear the model itself to earn the bonus. Sell trays as needed during the hunt. The game saves which parts you uncovered between sales, screen rotations and sessions.

The hands-free vacuum steers toward reachable sets when you release it. Holding Space also targets them. Finish each set before looking for the next one. You can clear the unit with an incomplete album. Older saves keep all sets already paid for.

## Tools and exploration

Tool 5 is a push roller. Drag it across the pile to sweep a strip into the bin. It replaces the rake at the same price and level. Its rotating paddles are inspired by the [1991 Brick Vac](https://www.brickeconomy.com/set/1666-1/lego-brick-vac). Hold under a steep patch of bricks to trigger a landslide. The slide can uncover more of a buried item without counting extra pieces.

Tool 6 adds three vacuum modes.

- **Wide** covers a broad path at full speed.
- **Deep** concentrates on a narrower spot, cuts twice as many sections per grab and triggers landslides sooner. Its pickup interval is 4% longer.
- **Scan** detects a signal 8% earlier, reaches farther and guides hands-free collection toward lost objects. Its pickup interval is 8% longer.

Blue arrows mark ten lost objects. Check **Sets → Lost & found** for clues, warehouse changes and the next search depth. Recover all ten and sell 12 billion pieces to open Bay 20. Check the journal to revisit it. After the last sale you can keep digging for any missed objects or sets. The final sweep pays each missing collector bonus once and preserves the sold count.

**Sets → Walk showroom** opens the 3D collection. Tap an unlocked album card to go straight to its display. Drag to look, use the thumbstick or WASD to walk, and use the previous and next buttons to jump between exhibits. The walk needs WebGL 2. The album works without it.

## Upgrades

- **Gear** increases pickup size, carrying capacity and sorting speed. Bigger trays also reduce handling time. Max out these three to move to the next tool.
- **Sales** raises the price per piece, adds a premium for full trays and improves collector bonuses.
- **Boosts** improves manual pickup speed, the power, duration and reach of sparkles, and the hands-free vacuum speed.
- **Extras** offers three one-time purchases. LEGO-proof shoes reduce tray handling time by 10%. The box inspector cat adds 15% of each collector set’s base bonus, stacking with Appraisal. Emergency pizza reduces the wait between sparkle activations from 24 seconds to 22.

Sales, Boosts and Extras carry over to the next tool. The time shown for your gear estimates how long it would take to clear the remaining inventory without buying anything else, assuming continuous input, immediate full-tray sales and no sparkles. Each new gear purchase shows how much it cuts from that estimate. The estimate excludes free upgrades.

After 30 seconds of work without an upgrade, the game can show the next affordable purchase or how much more you need. After three minutes it counts down to a free upgrade. At four minutes, the next sale automatically improves one of your lowest gear levels, or moves you to the next tool if all three are maxed. On a fully upgraded Quantum vacuum, each free Overdrive level adds 15% of base speed to pickup and sorting. Sales pay out normally and you keep the cash.

Any paid or free upgrade restarts the four-minute timer. It counts pickup, sorting, short pauses of up to five seconds between grabs and hands-free vacuum operation. It pauses in menus and hidden tabs and saves with your progress.

In the overhead view, hold Space with the play area focused and press S to sell. Progress saves in this browser on this device. Menus and background tabs pause the game.

## Install

Open the game online once to cache the assets. On iPhone, use Safari’s Share menu and choose Add to Home Screen. On Android or desktop, use your browser’s install option. Install before starting a long run because browser and standalone storage may be separate.

## Development

Use Node.js 22 or newer and Python 3.

```sh
npm ci
npm run build
npm start
```

Open http://localhost:4173/. GitHub Pages publishes the generated `docs/` directory on `main`. Rebuild after changes and commit the generated files with the source.

- `npm test` checks sales, progression, final counts and collector milestones.
- `npm run balance` simulates different input, shopping and boost frequencies. It reports sets recovered and the median and longest stretches between upgrades, counting time to the first purchase and from the last upgrade to the finish. Only actual upgrades count. The 4–6 hour target assumes regular shopping. Runs without purchases are included to test long gaps.
- `npx playwright install chromium` and `node test/browser.js` exercise the game with an isolated local server, including an offline reload and a late-game save. Set `WEBKIT=1` for WebKit with the corresponding browser installed.
- `node test/stations.js` checks the station routes, sale and upgrade actions, gallery access, view choice and automatic sorter.
- `node test/thumbs.js` checks both touch orders, swipe directions, strafing, cancellation and repeated digging with Chromium touch events.
- `node test/walk.js` exercises walking, turning, collecting, returning from the showroom, a late-game vacuum, rotation and idle rendering. It also supports `WEBKIT=1`.
- `node test/explore.js` checks the roller, landslides, scanner, showroom, Bay 20, train and final sweep with isolated saves. It supports `WEBKIT=1` as well.
- `node test/dig.js` checks local changes to the pile with motion disabled, older saves, sale and reload, screen rotation, all three Extras and resetting.
- `node test/performance.js` instruments WebGL and game animation callbacks in a 390 × 844 Chromium viewport at 2× density. Set `DPR=3` for a higher density. It checks geometry per frame during collection, verifies that digging marks remain when bricks settle and checks that the game sleeps when idle, in a menu or after a simulated visibility change. Frame counts depend on the machine and graphics driver.
- `node pile.js` regenerates the 10,920 foreground poses with Rapier. Three.js uses a depth grid to separate the loose surface bricks from the cached interior. Grabs lift individual bricks from that surface, and loose pieces roll into the gaps. The suction stream follows the vacuum nozzle. The displayed pile represents the remaining inventory at a changing scale. Devices without WebGL 2 get a static render with shaded digging marks and simplified pickup effects.

## Phone rendering

The renderer builds the room at startup, when the view changes at 40 inventory milestones, and when a new warehouse area opens. It caches the resting surface, the bricks underneath and a deeper layer near the floor. A sparse map stores digging depth in fixed pile coordinates so that the marks stay in place after rotation. An extra rendering pass records which pixels belong to each brick. That lets a grab uncover the exact patch underneath a piece. A grid finds nearby visible bricks. Only moving pieces and active tools need new 3D frames. A slide checks nearby cells and moves at most 32 bricks. The showroom renders on entry, resize, movement and brief train rides, and releases its renderer on exit. The vacuum can reduce its visible stream on slower devices without affecting the number of pieces collected or sold. The current collector model is built from the album design and rendered once at display size. A 15-section mask and the silhouettes of surrounding bricks control what you see as you dig.

Walking uses the same settled brick positions, a height grid for footing and a separate perspective camera. The game batches the walls and racks, culls covered bricks and limits fully modelled studs to the closest 480 visible bricks. Movement targets 60 frames per second with a 490,000-pixel budget. The view rests between movement and digging events.

The overhead 3D layer has a 1.1 megapixel budget. Text and controls keep the browser’s native resolution. The game wakes for pickup, sorting and countdown events. The browser handles small idle animations such as the sparkle glints.

An independent fan game. LEGO is a trademark of the LEGO Group, which does not sponsor, authorize or endorse this game. Third-party licenses are included in [licenses.txt](docs/licenses.txt).
