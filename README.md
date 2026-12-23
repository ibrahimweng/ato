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
- Tap a card and its photo glides into the car page. Back returns you to the same spot in the list.

**The car page**

- **The gallery.** Centred at the top of the page. The 3D model comes first when there is one (drag to turn, pinch to zoom), then the capturer's real photos, then the video. The photos beside the current one sit soft and blurred at the sides and fade out before the edge of the page, so you can tell there's more. Thumbnails below are grouped into 3D, outside, damage, inside and underside.
- **Full screen** for any photo, with zoom, arrow keys and thumbnails.
- **Damage pins** on the 3D car and the photos. Point at one (tap on a phone) to see the part, the fix, the parts cost, the labor and the total. The pins hide once you scroll down.
- **The bid column.** On a laptop it sits beside the details and stays in view as you scroll: the live bids on top, always moving, then the car, price, clock and **Place a bid**, which opens the bid editor in place. When the editor makes the column taller than the window, the column settles so the bid button stays on screen. On a phone the same thing is a bar at the bottom, and the latest bid opens the full bid history.
- You press and hold to confirm a bid, so a stray tap never places one. If someone bids first while you hold, nothing is placed and the editor says so.
- **Pills under the photos:** All · Repair · Engine · Underside · Car & pickup. **All** (the default) shows four short cards, each one answer and one picture: the repair cost with its parts and labor split and the biggest jobs; whether it runs, with the systems checked; how much of the underside is straight; and the miles, title and the three pickup steps. Tap a pill, or a card's **See all**, and only that part shows, in full, sliding down into place: every repair job (tap one to see it on the car) and part-out values; every fault code; every underside point; specs, history and pickup.
- **The cold start** at the top of the BMW's page. A mechanic hears a lot in how an engine starts.

**Around it**

- **The wallet**, a quiet drop-down in the top bar: what's available, what's held for your bids, and recent activity.
- **Watching**, in the top bar: the cars you saved.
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
| The auctions: timings, rivals, the 20-second rule | `src/lib/auction.ts` |
| Sounds and vibration | `src/lib/sound.ts` |
| Colours, type, corners and layout | `src/styles/global.css` |
| The car list | `src/pages/ListPage.tsx` |
| The car page | `src/pages/LotPage.tsx` |
| The pills, short cards and full parts | `src/components/Details.tsx` |
| The gallery and full-screen viewer | `src/components/Gallery.tsx` |
| The bid panel, buy bar and bid editor | `src/components/Bid.tsx` |
| Photos, 3D model, engine sound | `public/lot/` (BMW) and `public/lots/` (the rest) |

Photo pins are placed by percent on each photo in the car's data. Pins on the 3D model are in `src/data/gen/pins3d.json`. To add a video, set the car's `video` to `{ src, poster }`; it becomes the last slide in the gallery.

## Credits

See [CREDITS.md](CREDITS.md). Keep the credit lines on each car page: the 3D model is CC BY 4.0 and the photos are CC BY 2.0 or CC BY-SA 2.0.
