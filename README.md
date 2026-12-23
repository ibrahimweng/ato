# Ato

A clickable prototype of a salvage car auction built for repair shops. A wrecked 2003 BMW M5 is captured on site, Ato turns the photos into a 360° view and a 3D model, pins and prices every bit of damage, and lets a buyer check their profit and bid without stress.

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

**Bidder** (the default view)

- **Photos, 360°, 3D and Video** in one viewer. Damage pins stay on the car in every view. Tap a pin to see the part, the fix, the parts cost and the labor hours.
- **Repair summary**, always visible: frame, airbags, engine and the total repair estimate. The full estimate, specs, history and pickup details fold away until you need them.
- **Engine and electronics**: a cold-start recording, the scanner codes in plain words, and an underside check.
- **The bid card** on the right holds everything about money: the live price and clock, your wallet and buying power, a profit check (fix and sell, or part it out), and the bid history. **Place a bid** opens the amount editor inside the card. You press and hold to confirm, so a stray tap never places a bid. On phones the bottom bar grows into the same editor.

**Capture** (the switch in the top bar)

The flow for the person who photographs the car at the yard: the job, a guided 360° walk-around, confirming the damage Ato spotted, recording the engine and reading codes, four underside photos, then Ato builds the 3D model. **See it as a bidder** opens the new listing.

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
| The car, damage, estimate, codes, underside, history | `src/data/lot.ts` |
| Fees, the 10% hold, bid steps, profit maths | `src/lib/money.ts` |
| The story: timings, rivals, the 20-second rule | `src/lib/auction.ts` |
| Sounds and vibration | `src/lib/sound.ts` |
| Colours, type and layout | `src/styles/global.css` |
| Photos, 360° frames, video, 3D model, engine sound | `public/lot/` |

Pin positions for the photos and the 360° frames are in `src/data/gen/`. They were worked out from the 3D scan, so they line up with the car in every frame.

## Credits

See [CREDITS.md](CREDITS.md). The car comes from a CC BY 4.0 scan, so keep the credit line in the footer.
