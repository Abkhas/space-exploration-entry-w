# KHAMSIN

Captain Sef Amari flies the survey ship SV SCARAB through eight desert
systems, mapping water (ICE) for the colony at far world MARROW before
the DRY SEASON ends and THE DUST WALL eats the system. The survey's
prize is the desert giant KHAMSIN — warm amber, sand continents, basalt
seas, salt flats, one great storm eye — with FAULTMOUTH, a colossal
bone-pale canyon serpent, arcing across its face. ICE is both the cargo
and the fuel: collect it to deliver, or refine it to fly.

## Run

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No build step, no network requests.

## Controls

- **WASD** — thrust (with drift)
- **1–8** — select a system
- **ENTER** — fly the next leg of the chain
- **SPACE** — scan (at REDFOOT, finds the serpent's wake)
- **D** — dive the canyon (at SALTROW, jumps the long way)
- **F** — refine 1 ICE into +6 FUEL
- **R** — restart

## The loop

Legs cost FUEL; each leg flown costs 1 DAY and +8 HEAT. Surveying
systems adds SITES and ICE (SALTROW +5, VELD's field +4 on departure).
All four legs cost 51 FUEL against a tank of 44 — the serpent's wake
cuts one leg by 2, the canyon dive jumps another at hull + heat cost,
and refining ICE buys fuel at the cost of the delivery. Deliver ICE ≥ 8
to MARROW to win.

## make.fun

Built for the make.fun bounty "Make the best space exploration game"
($175 USDC): https://make.fun/bounty/best-space-exploration-game-20261204-1200
