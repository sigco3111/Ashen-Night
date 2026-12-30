# The Korean upgrade (비공식 고도화판)

This fork adds a weekly challenge and a record of every battle to Ashen Night 1.0.0, and then content of its own: a new
machine, a new strike and a night after the seven. Everything the original does is unchanged; the licence (PolyForm
Noncommercial 1.0.0) and the credits of the original stay as they are.

## Done

- **The weekly challenge** (`src/config/missions/challenge.ts`, `src/core/campaign/challenge.ts`, `src/ui/screens/challenge.ts`,
  `src/ui/challenge.ts`). One battlefield, one mech, one loadout and one set of rules a week, the same for everybody: the
  week's number picks them from lists, and the seed comes from it too, so the map is the same. No shop: the mech's levels
  are written in the config. A run's score earns S, A, B or C (`CHALLENGE.grades`), and the best run of each of the last
  eight weeks is kept in `RECORDS.challengeKey`.
- **The record** (`src/ui/career.ts`, `src/ui/screens/career.ts`). Every battle booked (kills, seconds, strikes, wins,
  flawless nights, waves, extractions) in `RECORDS.careerKey`, and eleven badges over it (`BADGES`).

## To do

- **A new machine** (`src/config/combat/enemies.ts`, `src/models/swarm.ts`, `src/sim/enemies.ts` + a behaviour file,
  `src/text/*/world.ts`, `FOES` in `src/config/presentation/ui.ts`). A behaviour is a function in `BEHAVIOUR`; a body is a
  builder in `src/models/swarm/`; every number is in the config. Keep it to one role the swarm does not have yet.
- **A new strike** (`src/config/combat/strikes.ts`, `src/sim/calls.ts` + `src/sim/strikes/`, `src/text/*/world.ts`).
  A strike is a `kind` the switch in `calls.ts` knows; the code is three arrows, the colour says what it does.
- **The epilogue night** (a mission in `src/config/missions/campaign.ts` with its own recipe, `T.orders`, the story's
  brief, and a way in from the title once the story is finished). It should bring the new machine and the new strike, so
  they are met first where they belong.

## Checks

`npm run typecheck`, `npm test`, `node build.mjs && node test/dev-headless.mjs`, and a browser pass over the menus
(`node test/dev-ui.mjs`, `node test/layout.mjs`). The build refuses a text that one language lacks.
