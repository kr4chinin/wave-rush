# Hosting Wave Rush

## Pick a mode

| Mode | What to run | Where scores live |
| --- | --- | --- |
| Offline or static website | Open or serve the root `index.html` | Browser storage |
| Local competition | `node server.mjs` | SQLite on your computer |
| Public competition | Cloudflare Pages and a Worker | SQLite storage in a Durable Object |

The game uses a relative URL for score requests. Each host has its own competition. The root HTML runs entirely on the device. The shared server and the Pages build add a `wave-board` meta tag to enable the network leaderboard.

## Deploy your own competition

Use Node.js 24 or newer and a signed-in [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/). Pick your own Pages project name. Replace `my-surf-club` below with that name.

1. In [pages/wrangler.jsonc](../pages/wrangler.jsonc), set `name` to your Pages project. In [src/page.html](../src/page.html), replace every occurrence of `https://wave-rush.pages.dev/` with your own HTTPS site URL, including its trailing slash. This updates the canonical URL and the preview image for Open Graph and X.
2. Choose a Worker name in [wrangler.jsonc](../wrangler.jsonc). Use the same name as the `SURF` service target in the Pages config. Keep the Worker private. The [Pages Function](../pages/functions/api/%5B%5Broute%5D%5D.js) forwards score requests over a [service binding](https://developers.cloudflare.com/pages/functions/bindings/#service-bindings).
3. From the project root, build the game, test it and deploy the score service before the client.

```sh
npm test
wrangler deploy
cd pages
wrangler pages project create my-surf-club --production-branch main
wrangler pages deploy ../dist --project-name my-surf-club --branch main
```

For updates, skip project creation. Keep the existing Worker name, Durable Object namespace and migration history to retain scores. The only public static files come from `dist/`. The game uses no GitHub credentials.

Visit `/?crew=practice` on your Pages domain to test the leaderboard in an isolated competition. Try a run, rename the rider and reload to verify that the score persists. Remove the query string to play on the main board. The built-in Node server uses one board per database file, so use a separate `SCORE_DB` for local practice.

## Optional private standings history

The [snapshot workflow](standings.yml) records changes to the top ten nicknames and scores. It is stored outside the active workflows in this source repository. Set up a **separate private repository** for snapshots.

1. Initialize it with a README and create a `rankings` branch from its default branch.
2. Set its Actions variable `STANDINGS_URL` to the HTTPS URL of your game’s `/api/standings`.
3. Copy the template to `.github/workflows/standings.yml` on the default branch. Allow the workflow to write repository contents.
4. Run **Archive Wave Rush standings** manually once and check `standings.json` on `rankings`. The scheduled run is at 18:37 UTC each day. Unchanged results produce no commit.

The snapshot omits personal IDs, inputs and ghost data. It cannot restore individual profiles. The live leaderboard works independently of GitHub Actions.
