# Ato

Damaged cars for people who fix things. A clickable prototype of a salvage car auction: a wrecked 2003 BMW M5 is photographed on site, Ato turns the photos into a 3D model, pins and prices every bit of damage, and lets a buyer bid without stress.

It's built for the web and works like a phone app on phones.

## Run it on your computer

You need Node.js 20.19 or newer.

```bash
npm install
```

```bash
npm run dev
```

Then open the address it prints, usually http://localhost:5173.

## Put it on Vercel

1. Push this folder to a GitHub repository.
2. On vercel.com, choose **Add New → Project** and import the repository.
3. Leave the settings as they are (Vercel detects Vite) and press **Deploy**.

For link previews on X and some chat apps, change `/og.jpg` in `index.html` to the full address, for example `https://your-project.vercel.app/og.jpg`.

## What's in it

- **The cold start**, at the top of the page. A mechanic hears a lot in how an engine starts.
- **The ring.** One curved, looping row of cards. The 3D model comes first: drag to turn it, pinch to zoom. Swipe on for the capturer's photos, then the video when there is one. The cards beside the middle one lean in and fade, so you can tell there's more.
- **Damage pins** on the 3D car and on every photo. Point at one (tap on a phone) to see the part, the fix, the parts cost, the labor and the total. The pins hide once you scroll down.
- **Live bids**, small and always on screen beside the car on wide screens: the last three bids with their times counting up, new bids sliding in, and how many people are watching. On smaller screens the latest bid sits in the buy bar.
- **The buy bar** at the bottom: price, clock and button side by side. **Place a bid** grows the bar into the bid editor. You press and hold to confirm, so a stray tap never places a bid. If someone bids first while you hold, nothing is placed and the editor says so.
- **Three short summaries** with filters: the repair estimate (tap a job to see it on the car), engine and electronics, and the underside. Specs, history, part-out values and pickup fold away below.
- **The wallet**, a quiet drop-down in the top bar: what's available, what's held for your bids, and recent activity, including holds as they're taken and returned.
- **Capture**, from the link in the footer: the flow for the person who photographs the car. The job, a guided walk-around, confirming the damage Ato spotted, recording the engine and reading codes, four underside photos, then Ato builds the 3D model.

## How the demo auction works

The auction runs a guided story, so everyone who opens the link sees the key moments:

- The clock starts at 1:30 and other bidders bid while you look around.
- About 4 seconds after your first bid, someone outbids you. An alert appears with a one-tap **Bid** button.
- Near the end, a late bidder tries once more. A bid in the last 20 seconds resets the clock to 20 seconds.
- Stay on top and you win. If you never bid, the car sells to someone else.
- The circular arrow in the top bar starts it again.

Nothing is real: no accounts, payments or server.

## Where to change things

| What | File |
| --- | --- |
| The car, damage, estimate, codes, underside, history, photo pins | `src/data/lot.ts` |
| Fees, the 10% hold, bid steps | `src/lib/money.ts` |
| The story: timings, rivals, the 20-second rule | `src/lib/auction.ts` |
| Sounds and vibration | `src/lib/sound.ts` |
| Colours, type and layout | `src/styles/global.css` |
| The ring | `src/components/Ring.tsx` |
| Photos, 3D model, engine sound | `public/lot/` |

Photo pins are placed by percent in `PHOTOS` in `src/data/lot.ts`. Pins on the 3D model are in `src/data/gen/pins3d.json`. To add a video, set `LOT.video` to `{ src, poster }`; it becomes the last card in the ring.

## Credits

See [CREDITS.md](CREDITS.md). Keep the credit lines in the footer: the 3D model is CC BY 4.0 and the photos are CC BY-SA 2.0.
