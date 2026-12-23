# khuelay-app

Tell it the foundation shades that suit you, and it finds the closest shades in other brands.
This is an early prototype.

## Folders

- `core/`: matching rules, types and the shade catalogue. Plain TypeScript with no browser code, so any platform can use it.
- `web/`: the website, built with Astro, React (for the matcher only) and CSS Modules.

`web` can import from `core`, but `core` never imports from `web`.

## Commands

You need Node 22.23.4 or later. Run these from this folder.

| Command | What it does |
| --- | --- |
| `npm install` | Installs everything |
| `npm run dev` | Starts the website locally |
| `npm run build` | Builds the website into `web/dist` |
| `npm run check` | Checks types in both folders |
| `npm test` | Tests the matching rules and the catalogue |
| `npm run accuracy` | Measures how often swatch colour finds the right shade |
| `npm run catalogue` | Rebuilds `core/data/catalogue.json` from the source data |

## Rules to keep

- **Never rename or reuse a shade ID.** Saved profiles and rating totals point to them.
- **Profiles stay on the device.** Only `web/src/storage/profile.ts` knows where they are saved.

## Shade data

The catalogue comes from [The Pudding's 2021 foundation data](https://github.com/the-pudding/data/tree/master/foundation-names), used under the MIT licence in `core/data/PUDDING-LICENSE.txt`. They collected it from the US websites of Sephora and Ulta in January 2021, so check their rights before a public launch.
