# My Little Robot Employee

A third-person 3D browser game. You are **Boltley**, a little bolt-shaped robot who can move metal with his mind, on his first day at a factory overrun by rogue work-bots.

**Play:** https://cascadeplace.github.io/my-little-robot-employee/

## Controls

| Key | Action |
| --- | --- |
| W A S D | Move |
| Mouse | Look around |
| Space | Jump |
| C | Crouch / crawl into vents |
| Left click | Punch (works on small Scrapbots) |
| Right click | Lift a metal object with telekinesis |
| Hold right click | Charge, release to throw (the only way to hurt the giant Mechabot) |
| Q | Drop the lifted object |
| F | Talk to people / read signs |
| Esc | Pause |

### Phones and tablets

Touch controls switch on automatically (add `?touch` to the URL to force them on a desktop). Landscape works best.

| Control | Action |
| --- | --- |
| Left side of screen | Floating joystick to move (push it partway to walk slowly; push up/down on a ladder to climb) |
| Drag on the right side | Look around |
| JUMP / CROUCH / PUNCH | Same as Space / C / left click |
| LIFT, then hold THROW | Lift metal, hold to charge, release to throw |
| DROP | Drop the lifted object |
| Yellow prompt | Tap to talk or read; tap anywhere to continue dialogue |
| ❚❚ | Pause |

## Goal

Scrap all 15 rogue Scrapbots (punch them three times) and finish the factory's challenges (side jobs listed in the top-right panel). Once everything is done, alarms go off and a **giant Mechabot boss** crashes through the roof onto the ground floor. It's too tough to punch: lift metal, charge your throw and hurl it at the boss (fully charged throws hit hardest), jump over its slam shockwaves, dodge its chainsaw and cannon, and watch out for crates its stomps shake loose from the ceiling. Scrap it, then report to Manager Gearhart in the Floor 3 office to win.

### Challenges

| Challenge | Where | What to do |
| --- | --- | --- |
| Bolt Bowling | Ground floor, east (talk to Bowling Barb) | Throw steel bowling balls down the lane: 15 pins in 3 frames, or one strike |
| Rush-Hour Sorting | Floor 2, west (Foreman Fizz) | Sort 10 coloured parcels into the right bins in 70 seconds |
| Gear Rush | Green start pad, ground floor west | Time trial through 11 rings across all three floors to the antenna tower |
| Scrap Slam Dunk | Floor 3 catwalk balcony (Coach Cogsworth) | Throw scrap basketballs through the hoops; the moving hoop is worth 2 |
| Power Surge | Fuse box, Floor 2 east (Sparky Sue) | Find 4 giant fuses (vent, racks, press code, crane) and plug them in |

Each challenge is its own file in `challenges/` and plugs into the game through `window.MLRE` (see the end of the main script in `index.html`).

Along the way, collect nuts and bolts, golden microchips (worth 20 bolts) and water bottles (restore power).

Built with [Three.js](https://threejs.org/) in `index.html` plus the challenge modules in `challenges/` — no build step.
