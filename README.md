# Crucible Gyroscope

A 10-round 2D industrial-fantasy foundry platformer built with HTML5 Canvas, CSS, and modular Vanilla JavaScript. Stabilize molten-slag gyroscopes, steady tilting smelting bridges against external jolts, ride moving iron shuttles, collect Forge Relics, outmaneuver spreading cooling slag crusts and erupting slag splashes, and master 3rd-activation conveyor reversals across the full 10-round campaign.

## Controls

| Action | Input |
| :--- | :--- |
| **Move Left / Right** | `A` / `D` or `←` / `→` |
| **Jump** | `Space`, `W`, or `↑` (single jump, variable height, coyote time & jump buffer) |
| **Activate & Stabilize Gyroscope** | `E`, `F`, or **Left-Click** on a nearby gyroscope |
| **Reverse Gyroscope Spin Direction** | `Q` or **Right-Click** on a nearby gyroscope |
| **Restart Current Round** | `R` |
| **Pause / Resume** | `Esc` or `P` |
| **Mute / Unmute Audio** | `M` |
| **Back from Submenus** | `Esc` |

## 10-Round Campaign

1. **The First Spark** *(Beginner)* — Movement, jumping, and basic gyroscope tutorial.
2. **Ring of Balance** *(Beginner)* — Multiple tilting platforms and dual-node gimbal stabilization.
3. **Molten Crossing** *(Easy–Medium)* — Molten pools, erupting slag splashes, and elevated jumps.
4. **Reversal Foundry** *(Easy–Medium)* — Every 3rd gyroscope activation reverses adjacent conveyor belts.
5. **The Cooling Trap** *(Medium)* — Sequential spreading cooling slag crusts forcing rapid repositioning.
6. **Tremor Chamber** *(Medium)* — Stronger external jolts and steep unstable platforms.
7. **Twin Gyroscopes** *(Hard)* — Paired gyroscopes (`Alpha` & `Beta`) governing separate alternating bridges.
8. **The Shifting Forge** *(Hard)* — Moving iron shuttle platforms, conveyor reversals, and cooling hazards.
9. **Inferno Protocol** *(Very Hard)* — Three gyroscopes, powerful jolts, timed crucibles, and slag plumes.
10. **The Crucible Core** *(Extreme)* — Final gauntlet combining every mechanic, followed by the Campaign Victory screen.

## Mechanics & Polish

- **Molten-Slag Gyroscopes**: Glowing molten core, counter-rotating bronze/copper gimbal rings, angular spin inertia, damped precession spring, `0–100%` stability meter, hover/proximity tooltip, and animated conduit energy pulses.
- **Multi-Gyro Harmonic Lock**: Keeping all gyroscopes in a multi-node round at `>= 80%` stability engages Harmonic Lock (`0.6×` slower stability decay) with audio/HUD feedback.
- **Tilting & Moving Platforms**: Unstable bridges tilt proportionally to instability, feature hydraulic struts and warning lamps, dip slightly under landing impact, and moving iron shuttles carry the player smoothly along overhead rails.
- **Third-Activation Conveyor Reversal**: Every **3rd gyroscope activation** (`activationCount % 3 === 0`) reverses adjacent conveyor belts, with `2/3 NEXT: REV!` telegraphing in the HUD and belt sign.
- **Cooling Slag Crusts & Slag Splashes**: Cooling crusts cycle sequentially through `clear`, `warning` (steam puffs + countdown bar), `active` (magma plates + embers), and `cooling` (fractured basalt); slag splashes bubble on pool surfaces before erupting molten jets.
- **Forge Relics & Star Ratings**: 3 optional Forge Relics per round (`30` total) and 1–3 Star Ratings based on deaths and completion time.
- **Accessibility & Persistence**: `localStorage` persistence for sequential round unlocking, best times/deaths/stars/relics, audio volume/mute, camera shake, and a **Reduced Motion** accessibility toggle, plus two-step progress reset protection.

## Setup & Running Locally

Serve the project over any local static HTTP server (no build step or external dependencies required):

```bash
# Using Python
python -m http.server 4173

# Or using Node.js
npx serve -l 4173
```

Open `http://127.0.0.1:4173` in a modern desktop browser.

## Testing & Validation

```bash
# Syntax, DOM ID, and local asset integrity checks
npm run check

# Geometric reachability, checkpoint, spawn, and relic validation across all 10 rounds
npm run validate

# Full unit & automated 10-round campaign playthrough test suite
npm test
```
