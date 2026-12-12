# Wave Rush

[**Play in your browser**](https://wave-rush.pages.dev/) · [Download the offline game](https://github.com/kr4chinin/wave-rush/releases/latest/download/index.html) · [MIT license](LICENSE)

[![Wave Rush — a pixel surfer riding a breaking wave](assets/share.png)](https://wave-rush.pages.dev/)

A one-button surf arcade for phones and desktops. Carve down the face of a wave, launch off the golden lip and race the ghost of the top rider. The game runs on Canvas and Web Audio, with a fixed-step simulation shared by the browser and the leaderboard.

## Quick start

**Just play.** Download [index.html](https://github.com/kr4chinin/wave-rush/releases/latest/download/index.html) and open it in a browser. The file includes the art, music, announcer and a local leaderboard. No installation or internet connection is required.

**Host a leaderboard.** With Node.js 24 or newer, run the following commands. No npm packages are required.

```sh
git clone https://github.com/kr4chinin/wave-rush.git
cd wave-rush
node build.mjs
node --test test.mjs
node server.mjs
```

Open [localhost:8787](http://localhost:8787). Scores persist in `data/scores.db`. To play with friends on the same trusted network, run `HOST=0.0.0.0 node server.mjs` or launch [Start Wave Rush.command](Start%20Wave%20Rush.command) on macOS. The server prints the LAN address. Set `PORT` or `SCORE_DB` to change the port or the database file.

## Ride the wave

- On the first ride, Surf School pauses at the crest, then again in midair. Follow the three prompts or skip straight to the game. Practice moves do not count toward the leaderboard. Select **?** on the home screen to review the controls anytime.
- In portrait mode, use the large button next to the speed gauge or touch anywhere on the water. The button turns gold when it’s time to release and changes to **Tap to flip** in the air.
- Tap, click or press Space to jump. Tap again in the air to flip. Clear a hazard and land to earn 25 points.
- Hold to carve. Riding down the wave builds speed. Release at the gold crest for a higher launch and 30 points times your combo, up to five times. Landing against the slope breaks your combo.
- Hold in midair to dive onto the downhill face for 20 points and a speed boost.
- Gold rings add momentum and 50 points. Reach 24 knots for double points. Collect six coins or rings without a hit for five seconds of turbo, a coin magnet and the ability to smash through hazards. Combine turbo and speed for triple points.
- Each hit costs one heart and clears the combo and charge. Later waves introduce taller reefs and tighter gaps.
- Escape or P pauses the ride. M toggles sound. On touchscreens use the buttons in the top right.

## Challenge friends

Share the [play link](https://wave-rush.pages.dev/). Choose a nickname under **Leaderboard** or tap **Edit** after your ride. You can rename your rider without losing your best. The next target appears during the ride, and **Race the #1 ghost** plays back the leader’s path. Use **Share** after a wipeout to send a challenge.

The live game uses a random browser-local rider ID. Switching browsers or clearing site data creates a new rider. Choose a nickname you are comfortable sharing. The public standings show the top ten names and scores. Earlier rides win ties.

## How it works

| Source | What to change |
| --- | --- |
| [Physics](src/physics.js) | Wave geometry, momentum, jumps, collisions and scoring at 120 steps per second |
| [Game](src/game.js), [page](src/page.html), [styles](src/style.css) | Touch and keyboard input, Surf School and menus |
| [Phone layout](src/layout.js) | Safe areas, playfield and touch control spacing |
| [Scenery](src/scenery.js), [reefs](src/reef.js), [pixels](src/pixels.js), [art](art/README.md) | Canvas scenes, basalt formations, sprites, lettering, original images and generation prompts |
| [Audio](src/audio.js), [announcer](tools/voices.py) | Synthesized music, sound effects and ten English calls |
| [Client](src/board.js), [leaderboard](leaderboard.mjs) | Sync, ranking, replay verification and ghost playback |
| [Local server](server.mjs), [Worker](worker.mjs), [Pages](pages/) | SQLite and Cloudflare hosts for the same scoring logic |

Edit the source files and run `node build.mjs` to refresh the offline file and the hosted build in `dist/`. Run `npm test` before opening a pull request. Include a replay test when changing the physics. For a new scoring ruleset, preserve the previous verifier and increment the rules version sent by the client. The [first edition](legacy-physics.mjs) still handles outstanding runs from older copies.

## Self-hosting and data

See [Hosting Wave Rush](docs/hosting.md) for Cloudflare Pages, the private score service, the practice board and optional GitHub snapshots. The repository includes the full service code. Your deployment starts with its own standings.

A new best sends a nickname, rider ID, score, simulation length and input timings to the host. The server replays the ride before saving the score. It keeps each rider’s best and its timestamp, plus a sampled path for the leader. The public ghost contains positions and angles. The browser retries interrupted submissions when it has local storage. A replay can last up to an hour and contain up to 48,000 input events.

## Art, audio and license

[MIT](LICENSE) covers the game code, documentation and bundled game assets to the extent rights are held by the contributors. Keep the license notice when redistributing the game. The standalone HTML includes it.

The three [original images](art/README.md) were generated with OpenAI ImageGen. The social card is a capture of the game’s title scene. The announcer clips were rendered with [Piper](https://github.com/OHF-Voice/piper1-gpl) using the [LJ Speech medium voice](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/ljspeech/medium/MODEL_CARD), trained on the [public-domain LJ Speech dataset](https://keithito.com/LJ-Speech-Dataset/).

To customize the voice lines, edit [tools/voices.py](tools/voices.py) and run `uv run --python 3.12 tools/voices.py` followed by `node build.mjs`. This optional step needs uv, curl and FFmpeg with libmp3lame. It downloads a pinned model into `.artifacts/` and verifies both files. The speech engine and its model are external build tools and retain their own licenses.
