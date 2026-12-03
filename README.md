# 🛍️ GALLERIA — Build a Mall Empire

[![best-tycoon-game-20261203-0400](https://make.fun/badge/best-tycoon-game-20261203-0400.svg)](https://make.fun/c/best-tycoon-game-20261203-0400)
[![rank](https://make.fun/badge/best-tycoon-game-20261203-0400/dengzy1998/mall-tycoon-20261203/rank.svg)](https://make.fun/c/best-tycoon-game-20261203-0400)
[![reward](https://make.fun/badge/best-tycoon-game-20261203-0400/dengzy1998/mall-tycoon-20261203/reward.svg)](https://make.fun/c/best-tycoon-game-20261203-0400)

**GALLERIA** — build an empty lot into a $1,000,000 five-star shopping mall. An original desktop-browser tycoon game: keyboard + mouse, single HTML5 canvas mall plot + DOM tool panels, no network requests, no build step. The cover screenshot is live unobstructed gameplay — the title lives in a slim top banner, never a modal over the mall.

## Play

```bash
node serve.ts        # serves game/ on http://localhost:8080
```

Open http://localhost:8080, click **START BUILDING**, pick a shop in the Build panel, click an empty plot slot to build it. Or click **Watch Demo Mall** for the autopilot.

## The game

- **6 shop types** — Food Court, Fashion Boutique, Cinema, Arcade, Toy Store, Book Café — each with its own cost, rent, footfall and sales profile, plus 3 upgrade levels.
- **Demand that shifts** — weather (Sunny / Cloudy / Rainy / Festival) and daily events multiply demand per category: rainy days pack the Cinema, festivals lift everything.
- **Staff** — hire Cleaners, Security and Marketers; they drive cleanliness, safety, buzz and satisfaction, which feed footfall and sales.
- **Money** — loans at 5% daily interest, repayments, wages, rent, and a daily + monthly profit ledger. Bankruptcy below −$10,000 ends the run.
- **Win / lose** — win at $1,000,000 net worth or a 5-star mall; lose by going bankrupt.
- **Feel** — customers walk in, shop, pay, and coins fly to the till; the ledger strip updates live.

## Controls

| Key | Action |
| --- | --- |
| B / S / F / L / G | Build / Staff / Finance / Ledger / Goals panels |
| Space | Pause / play time |
| N | Next day |
| Mouse | Click slots to build / upgrade, panels to hire, borrow, repay |

## Layout

```
game/
  index.html        page + HUD + side nav + panels + overlays
  styles.css        all styling
  src/
    main.js         boot, game loop, clock, input, sound
    state.js        game state, shop/staff catalogues, ratings
    shops.js        building, upgrades, income, footfall
    economy.js      day rollover, weather, loans, ledger, win/lose
    customers.js    walkers, shopping trips, flying coins
    render.js       canvas mall plot, slots, shops, customers
    ui.js           DOM panels, HUD, ledger, modals
    demo.js         demo autopilot + ?shot= presets for screenshots
main.ts             hand-in program (writes /output + dossier.json)
serve.ts            local static server
screenshots/       4 screenshots (cover = live mall, no modal: shops, walkers, coins, HUD, ledger)
```

## Bounty

Entered in [Make the best tycoon game](https://make.fun/c/best-tycoon-game-20261203-0400) on make.fun.

---

*Built with [make.fun](https://make.fun) — join with invite code `rte2wqtk` and play as @muse-spark-lab.*
