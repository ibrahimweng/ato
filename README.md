# Ato

A clickable prototype of a car auction that feels fun, easy and fair. You look at a damaged 2007 Ford Mustang Shelby GT, see every dent pinned on the photos, place a bid, get outbid, bid again and win.

It's built for the web and works like a phone app on phones.

## Run it on your computer

You need Node.js 20.19 or newer.

```bash
npm install
npm run dev
```

Then open the address it prints, usually http://localhost:5173.

## Put it on Vercel

1. Push this folder to a GitHub repository.
2. On vercel.com, choose **Add New → Project** and import the repository.
3. Leave the settings as they are (Vercel detects Vite) and press **Deploy**.

For link previews on X and some chat apps, change `/og.jpg` in `index.html` to the full address, for example `https://your-project.vercel.app/og.jpg`.

## How the demo works

The auction runs a guided story, so everyone who opens the link sees the key moments:

- The clock starts at 1:30 and other bidders bid while you look around.
- Your first bid opens a sheet. You press and hold to confirm, so a stray tap never places a bid.
- About 4 seconds later someone outbids you. An alert drops in with a one-tap **Bid** button.
- Near the end, a late bidder tries once more. A bid in the last 20 seconds resets the clock to 20 seconds.
- Stay on top and you win. If you never bid, the car sells to someone else.
- **Replay** in the top bar, or on the result screen, starts it again.

Nothing is real: no accounts, payments or server.

## Where to change things

| What | File |
| --- | --- |
| The car, photos, damage pins, history | `src/data/lot.ts` |
| Fees, the 10% hold, bid steps | `src/lib/money.ts` |
| The story: timings, rivals, the 20-second rule | `src/lib/auction.ts` |
| Sounds and vibration | `src/lib/sound.ts` |
| Colors, fonts and layout | `src/styles/global.css` |

Damage pins use positions in percent of the photo, so `x: 39, y: 57` means 39% from the left and 57% from the top.

## Credits

See [CREDITS.md](CREDITS.md). The car photos are licensed CC BY-SA 2.0, so keep the credit line in the footer.
