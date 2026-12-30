# Ashen Night · upgraded build

A first-person mech shooter about holding a valley through the night against machines that climb out of the ground. It runs in the browser, and the single downloaded HTML file runs on its own.
This is an unofficial upgraded build of **Ashen Night 1.0.0** by s1974565, adding systems and content on top of the original under the same noncommercial, credit-required license (PolyForm Noncommercial 1.0.0). The interface is Korean by default, with an English toggle.

- Play: https://sigco3111.github.io/Ashen-Night/play/ashen-night.html
- Original: https://github.com/s1974565/Ashen-Night
- What this build changes: [docs/UPGRADE.md](docs/UPGRADE.md)

![Title screen](docs/screenshots/01-title.png)

## Added in this build

### Weekly challenge
Every Monday at 00:00 the battlefield, difficulty, mech and strike loadout change. Everyone playing that week gets the same fight with the same gear, and no shop stands in the way. Runs are graded S / A / B / C by score, and each week keeps its best record for eight weeks. Open from the first launch, no story progress needed.

![Weekly challenge](docs/screenshots/02-weekly-challenge.png)

### Record and achievements
Battles fought, nights won, total kills, time in combat and strikes called are summed across every run, with 11 achievements on top (first night, seven nights, 100 / 1,000 / 10,000 kills, orbital strike, untouched, tenth wave, extraction, S grade, five battlefields). Open `Record` on the title screen.

![Record and achievements](docs/screenshots/03-record.png)

### Eggback
A support enemy whose back sacs burst into three leapers when it dies. Hit it in the back and it goes down before it splits. Appears from wave 6 in free play, and alongside the swarm on the eighth night.

### Quake strike
Shakes the ground under your feet and stuns everything around you. Code ↓↓←↑, radius 620, 3.2 s stun, 620 knockback, 85 s cooldown, cost 50. Unlocked by the eighth night, usable in every mode afterwards.

### Eighth night
The morning after the seven nights: the fortress of the first night again at first light, an endless defence that ends when the extraction ship arrives or you fall. Opens on the title screen once the story is finished.

## How to play

1. Pick `이야기 시작` (start the story) and a difficulty. Easy is a fair first night.
2. The first night is a defence of the reed-fortress. Keep the inside of the wall and follow the on-screen objectives.
3. Call strikes by entering their codes with the arrow keys. Codes are listed under `조작법` (controls) and on the strike screen.
4. Between nights, spend the reward on the mech and on strikes. The next night comes harder.
5. Finishing the story opens the eighth night and free play. The weekly challenge is open from the start.

![Night briefing](docs/screenshots/04-briefing.png)

![In the cockpit](docs/screenshots/05-cockpit.png)

## Controls

| Action | Key |
| --- | --- |
| Move | `W` `A` `S` `D` |
| Look | mouse |
| Main gun | left click |
| Rockets | right click |
| Dash | `Shift` |
| Jump | `Space` |
| Strike code | arrow keys |
| Cancel strike | `X` |
| Map | `Tab` |
| Pause | `Esc` |

## Systems in detail

### Nights and combat
- A night is a mission defined by a recipe in `src/config/missions/campaign.ts`: arena size, time limit, objective kind (`defence`, `breach`, `finale`, `endless`), an event table and rewards.
- Events are written as a time (`t`) plus a wave size (`assault`), a mix ratio (`mix`) or a specific spawn. The eighth night is built from this table alone.
- Enemies are data: health, armour, speed, mass and weak spots, where a weak spot names the side of the body and the band along it.
- Strikes are data too: code, cooldown, delay, cost, damage, blast radius and friendly-fire fraction. The build ships 15, one of them new.

### Weekly challenge
- The epoch is Monday 2025-12-29 00:00 KST, the period one week. The week number picks the battlefield, difficulty, weapon, strike loadout and swarm multiplier from fixed lists, so the same week is the same fight for everyone.
- Eight battlefields rotate; difficulty cycles over four weeks (normal, normal, hard, story).
- Mech upgrades and strike levels are fixed for the week. No shop, no carried progression.
- Grades: 10,000 points and up S, 6,000 A, 3,000 B, anything lower C. The best record per week is kept for eight weeks.

### Record and achievements
- Five totals (battles, nights won, kills, time, strikes) summed across runs, plus 11 achievements judged when a run ends and stored with the save.

### Eggback and splitting
- The eggback has 460 health, 2 armour and 74 speed, and a weak spot on the sacs of its back. When it dies its `splits` entry spawns three leapers. The entry is data, so any other enemy can be given it.

### Eighth night
- Objective `endless`, no time limit, the first night's fortress again in predawn weather. Waves of 700 at 10 s, 1,200 at 80 s and 1,600 at 170 s, with 3 and then 5 eggbacks at 40 s and 130 s.

## Technical detail

- TypeScript across 804 files in `src/`, about 96,000 lines, split into `render/`, `sim/`, `config/`, `story/`, `text/` and `ui/`.
- 3D is three.js 0.187 on WebGL2, with custom GLSL for terrain, fog and ground.
- The story is ink, compiled with inkjs 2.4.0. Korean and English stories are compiled to the same shape and checked, so a save carries across languages.
- Audio is bundled as a worker and inlined into the page. Saves are JSON in `localStorage`, and a page that cannot use storage simply remembers nothing.
- `build.mjs` compiles the stories, bundles `src/app/main.ts` with esbuild 0.28.2 and inlines scripts, styles and the audio worker into one HTML file of about 4.5 MB (`dist/index.html`, copied to `play/ashen-night.html` for Pages).
- Balance lives in `src/config/`, so tuning is a data change, not a code change.
- Verification: 122 test files under `node --test` (strikes, splitting, weekly challenge, record, save format, story shape), plus `tsc --noEmit`, plus opening the built page in a browser before every deploy.

## Build and run

```
npm ci
npm run typecheck
npm test
node build.mjs --min
cp dist/index.html play/ashen-night.html
```

The built file opens directly in a browser or sits on any static host. No server needed.

## License and credits

- Original code, story and art: Jinyoung Jeong, PolyForm Noncommercial License 1.0.0 (see `LICENSE.md`).
- Libraries, fonts and recordings: `THIRD_PARTY_NOTICES.md`.
- This is an unofficial build, unaffiliated with the original author, and it comes down on request.
