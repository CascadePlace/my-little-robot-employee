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

## Game structure

The game is split into levels (regions):

1. **Tutorial — the Boltworks Factory.** A short, guided Robot Basics course on Boltley's first day (see below). It ends with the giant Mechabot fight and a rift that leads to Level 1.
2. **Level 1 — Afterlight.** A twilight hub world with side missions. You come back here after the main story levels.
3. **Level 2 — the Clockwork Rift.** Reached through Afterlight's gate once its main missions are done.

Progress is saved in the browser. The title screen shows **CONTINUE** when there is a save (NEW GAME clears it), and **Skip tutorial** goes straight to Afterlight.

## Tutorial: the Boltworks Factory

Rivet Rick runs you through the basics. The top-right panel shows the current step (*Tutorial n / 12*) and a glowing beacon marks where to go:

1. Talk to Rivet Rick
2. Walk to the beacon
3. Jump up onto the crate stack
4. Crouch and crawl through the press-machine duct
5. Punch three Scrapbots (three whacks each)
6. Lift a metal crate with your mind
7. Power-throw it at the target dummy (charge it at least halfway)
8. Ride the freight lift to Floor 2
9. Take the stairs to Floor 3 and meet Manager Gearhart in his office
10. **Finale:** the giant Mechabot crashes through the roof onto the ground floor. It's too tough to punch: lift metal, charge your throw and hurl it at the boss, jump over its slam shockwaves, dodge its chainsaw and cannon, and watch out for crates its stomps shake loose from the ceiling.
11. Gearhart promotes Boltley to *Senior* Little Robot Employee
12. Step into the glowing rift to travel to Afterlight

Janitor Sal (ground floor) and Engineer Priya (Floor 2) have optional tips, and the factory still hides golden microchips in its ducts and stash room.

Along the way, collect nuts and bolts, golden microchips (worth 20 bolts) and water bottles (restore power).

Built with [Three.js](https://threejs.org/) in `index.html` plus the level, mission and challenge modules (`levels/`, `missions/`, `challenges/`), which plug into the game through `window.MLRE` — no build step.
