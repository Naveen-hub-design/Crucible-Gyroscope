# Crucible Gyroscope

A 10-round 2D industrial-fantasy foundry platformer built with HTML5 Canvas, CSS, and modular Vanilla JavaScript. Stabilize molten-slag gyroscopes, steady tilting smelting bridges against external jolts, ride moving iron shuttles, outmaneuver spreading cooling slag crusts and erupting slag splashes, and master 3rd-activation conveyor reversals across the full 10-round campaign.

## Controls

| Action | Input |
| :--- | :--- |
| **Move Left / Right** | `A` / `D` or `←` / `→` |
| **Jump** | `Space`, `W`, or `↑` (single jump, variable height) |
| **Activate & Stabilize Gyroscope** | `E`, `F`, or **Left-Click** on a nearby gyroscope |
| **Reverse Gyroscope Spin Direction** | `Q` or **Right-Click** on a nearby gyroscope |
| **Restart Current Round** | `R` |
| **Pause / Resume** | `Esc` or `P` |
| **Mute / Unmute Audio** | `M` |

## 10-Round Campaign

1. **The First Spark** *(Beginner)* — Movement, jumping, and basic gyroscope tutorial.
2. **Ring of Balance** *(Beginner)* — Multiple tilting platforms and gimbal stabilization.
3. **Molten Crossing** *(Easy–Medium)* — Molten pools, erupting slag splashes, and elevated jumps.
4. **Reversal Foundry** *(Easy–Medium)* — Every 3rd gyroscope activation reverses adjacent conveyor belts.
5. **The Cooling Trap** *(Medium)* — Sequential spreading cooling slag crusts forcing rapid repositioning.
6. **Tremor Chamber** *(Medium)* — Stronger external jolts and steep unstable platforms.
7. **Twin Gyroscopes** *(Hard)* — Two connected gyroscopes (`Alpha` & `Beta`) governing separate alternating bridges.
8. **The Shifting Forge** *(Hard)* — Moving iron shuttle platforms, conveyor reversals, and cooling hazards.
9. **Inferno Protocol** *(Very Hard)* — Three gyroscopes, powerful jolts, timed crucibles, and slag plumes.
10. **The Crucible Core** *(Extreme)* — Final gauntlet combining every mechanic, followed by the Campaign Victory screen.

## Mechanics

- **Molten-Slag Gyroscopes**: Glowing molten core, counter-rotating bronze/copper gimbal rings, precession angle, `0–100%` stability meter, and conduit connections.
- **Tilting & Moving Platforms**: Unstable bridges tilt proportionally to instability and sway under jolts; moving iron shuttles carry the player smoothly along overhead guide rails.
- **Third-Activation Conveyor Reversal**: Every **3rd gyroscope activation** (`activationCount % 3 === 0`) reverses adjacent conveyor belts, tracked live in the HUD.
- **Cooling Slag Crusts & Slag Splashes**: Cooling crusts cycle sequentially through `clear`, `warning`, `active`, and `cooling` states; slag splashes bubble on pool surfaces before erupting upward.
- **Persistence**: Sequential round unlocking, best completion times, fewest deaths, campaign progress (`X / 10`), and audio/shake settings save automatically in `localStorage`.

## Setup & Running Locally

Serve the project over any local static HTTP server (no build step or external dependencies required):

```bash
# Using Python
python -m http.server 4173

# Or using Node.js
npx serve -l 4173
```

Open `http://127.0.0.1:4173` in a modern desktop browser.

## Testing

```bash
npm run check
npm test
```
