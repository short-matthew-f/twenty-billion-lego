# Twenty Billion Lego

[Play the game](https://short-matthew-f.github.io/twenty-billion-lego/)

Clear a storage unit with 20 billion bricks. Hold or drag to gather bricks, chase sparkles for short pickup boosts, then sort and sell your tray. Find 45 collector sets across three editions. Improve your pickup, tray and sorter to unlock the next tool. The third tool sorts automatically. From the sixth tool on, the vacuum also collects while the game is open.

## Upgrades

- **Gear** increases pickup size, carrying capacity and sorting speed. Bigger trays also reduce handling time. Max out these three to move to the next tool.
- **Sales** raises the price per piece, adds a premium for full trays and improves collector bonuses.
- **Boosts** improves manual pickup speed, the power, duration and reach of sparkles, and the hands-free vacuum speed.

Sales and Boosts carry over to the next tool. The time shown for your gear estimates how long it would take to clear the remaining inventory without buying anything else, assuming continuous input, immediate full-tray sales and no sparkles. Each new gear purchase shows how much it cuts from that estimate. The estimate excludes free upgrades.

After 30 seconds of work without an upgrade, the game can show the next affordable purchase or how much more you need. After three minutes it counts down to a free upgrade. At four minutes, the next sale automatically improves one of your lowest gear levels, or moves you to the next tool if all three are maxed. On a fully upgraded Quantum vacuum, each free Overdrive level adds 15% of base speed to pickup and sorting. Sales pay out normally and you keep the cash.

Any paid or free upgrade restarts the four-minute timer. It counts pickup, sorting, short pauses of up to five seconds between grabs and hands-free vacuum operation. It pauses in menus and hidden tabs and saves with your progress.

On a keyboard, hold Space with the play area focused and press S to sell. Progress saves in this browser on this device. Menus and background tabs pause the game.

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
- `npm run balance` simulates different input, shopping and boost frequencies. It reports median and longest stretches between upgrades, counting time to the first purchase and from the last upgrade to the finish. Only actual upgrades count. The 4–6 hour target assumes regular shopping. Runs without purchases are included to test long gaps.
- `npx playwright install chromium` and `node test/browser.js` exercise the game with an isolated local server, including an offline reload and a late-game save. Set `WEBKIT=1` for WebKit with the corresponding browser installed.
- `node pile.js` regenerates the 10,920 foreground poses with Rapier. Three.js uses a depth grid to separate the loose surface bricks from the cached interior. Grabs lift individual bricks from that surface, and loose pieces roll into the gaps. The suction stream follows the vacuum nozzle. The displayed pile represents the remaining inventory at a changing scale. Devices without WebGL 2 get a static render with simplified pickup effects.

An independent fan game. LEGO is a trademark of the LEGO Group, which does not sponsor, authorize or endorse this game. Third-party licenses are included in [licenses.txt](docs/licenses.txt).
