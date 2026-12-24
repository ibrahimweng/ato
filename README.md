# Ato

Cars worth fixing. A clickable prototype of a salvage car auction for people who buy damaged cars and fix them themselves. Every car is photographed on site, the damage is pinned and priced, and bidding takes a tap.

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

`vercel.json` sends every address to the app, so links like `/lot/bmw-m5-2003` open directly.

For link previews on X and some chat apps, change `/og.jpg` in `index.html` to the full address, for example `https://your-project.vercel.app/og.jpg`.

## What's in it

**The car list** (the home page)

- 12 damaged cars, each with real photos. Make, model and price lead every card. Under them: the damage, whether it runs, the mileage, the yard and the rough repair cost.
- Tabs for All, Live now, Ending soon and Watching. Search by make, model or lot number. Sort by end time, newest, lowest bid, cheapest to fix or most watched.
- Filters for make, damage, condition, title, current bid, year, miles, keys and 3D model. On a laptop they sit in a sidebar; on a phone they open as a sheet.
- Grid or list view, and a slider for the photo size (one or two columns on a phone). The choice is remembered.
- Each card shows its clock, a watch button and a live price. On a laptop, moving the pointer across a photo flips through that car's photos.
- Tap a card and its photo glides into the car page, landing exactly on the first photo. Back returns you to the same spot in the list.

**The car page**

- **The top of the page.** On a laptop it fills exactly one screen, edge to edge, laid out like the 1440 Figma frame (20px edges, photos on the left, live bids on the right) and growing in proportion on bigger screens. The car's name sits centred above a big 3D car that turns on the page itself, with no box behind it (drag to turn any way, pinch to zoom; its damage pins only show while they're on the car). Along the bottom of the screen is one row: the price, the clock and **Place a bid**. These are the darkest things on the page.
- **3D for every car.** Only the BMW has its own scan for now. The other cars show the BMW's model, marked "Sample 3D model", until their own scans are made.
- **The photos.** A carousel of the capturer's real photos, then the video, big enough to see the damage. Only the slivers of the photos before and after fade out at the sides. Swipe or drag to move, tap the middle photo for full screen, and use the thumbnails below.
- **Full screen** for any photo, with zoom, arrow keys and thumbnails.
- **Damage pins** on the 3D car and the photos. Point at one (tap on a phone) to see the part, the fix, the parts cost, the labor and the total.
- **The live bids** on a laptop: every bid on the car, in a column you scroll on its own while it keeps counting. A new bid opens its own space and then fades in. If you're scrolled down the list, it stays exactly where you are and a small "1 new bid" pill appears; tap it to glide back to the newest.
- **The bid editor** grows up out of the bid row, over the car, so nothing on the page moves: your amount on the left, then what you pay, what's held and the hold button on the right. On a phone the same thing is a bar at the bottom, and the latest bid opens the full bid history.
- You press and hold to confirm a bid, so a stray tap never places one. If someone bids first while you hold, nothing is placed and the editor says so.
- **Pills under the bid row:** Full detail · Repair · Engine · Underside · Car & pickup. None is chosen at first, so the car and the bid button stay the focus. Tap one and its part rises gently into place under the pills; scroll down to read it. Nothing on the page moves or jumps when you tap, switch or close a pill (the scrollbar's space is always kept, too). **Full detail** shows every part in full, one after another: every repair job (tap one to see it on the car) and part-out values, every fault code, the underside, then specs, history and pickup. Tap the same pill again to close it.
- **The cold start** at the top of the BMW's page. A mechanic hears a lot in how an engine starts.

**Around it**

- **The wallet**, a drop-down in the top bar, never a page. Two tabs at the top: **Transactions** (money in and out) and **Processing** (money held for your bids, and money on its way). **Add money** and **Withdraw** work in the demo: type an amount, it sits in Processing for a few seconds, then lands in Transactions and the balance changes. You can't withdraw money that's held for a bid. If a bid is more than your wallet covers, the bid editor's **Add money** link opens the wallet.
- **Watching**, in the top bar: the cars you saved.
- Photo and 3D credits are folded into the footer.
- **Capture**, from the link in the footer: the flow for the person who photographs the car. A guided walk-around, confirming the damage Ato spotted, recording the engine and reading codes, four underside photos, then Ato builds the 3D model.

## How the demo auction works

Every car has its own live auction. The 2003 BMW M5 runs a guided story, so everyone who opens the link sees the key moments:

- Its clock starts at 4:30 and other bidders bid while you look around.
- A few seconds after your first bid, someone outbids you. An alert appears with a one-tap **Bid** button, on whatever page you are on.
- Near the end, a late bidder tries once more. A bid in the last 20 seconds resets the clock to 20 seconds.
- Stay on top and you win. If you never bid, the car sells to someone else.
- The circular arrow in the top bar starts everything again.

The other cars end later (from 11 minutes to about a day) and get bids now and then, so the list keeps moving.

Nothing is real: no accounts, payments or server.

## Where to change things

| What | File |
| --- | --- |
| The BMW: damage, estimate, codes, underside, history, photo pins | `src/data/bmw.ts` |
| The other 11 cars | `src/data/lots.ts` |
| Fees, the 10% hold, bid steps | `src/lib/money.ts` |
| The auctions: timings, rivals, the 20-second rule, wallet transfers | `src/lib/auction.ts` |
| The top bar and the wallet drop-down | `src/components/Chrome.tsx` |
| Sounds and vibration | `src/lib/sound.ts` |
| Colours, type, corners and layout | `src/styles/global.css` |
| The car list | `src/pages/ListPage.tsx` |
| The car page | `src/pages/LotPage.tsx` |
| The pills and the full parts | `src/components/Details.tsx` |
| The 3D car, photo carousel and full-screen viewer | `src/components/Gallery.tsx` |
| The bid row, buy bar and bid editor | `src/components/Bid.tsx` |
| Photos, 3D model, engine sound | `public/lot/` (BMW) and `public/lots/` (the rest) |

Photo pins are placed by percent on each photo in the car's data. Pins on the 3D model are in `src/data/gen/pins3d.json`. To add a video, set the car's `video` to `{ src, poster }`; it becomes the last slide in the photo carousel.

## Credits

See [CREDITS.md](CREDITS.md). Keep the credit lines on each car page: the 3D model is CC BY 4.0 and the photos are CC BY 2.0 or CC BY-SA 2.0.
