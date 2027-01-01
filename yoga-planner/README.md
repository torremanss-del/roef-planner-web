# Yoga Planner

A yoga practice dashboard with five pages: Today, Poses, Build, Plan and Progress.
It comes in two versions that look and work the same.

| Version | Where | Needs |
|---|---|---|
| Plain HTML, CSS and JavaScript | `html/` | Nothing. Open `html/index.html` in a browser. |
| Next.js and TypeScript | everything else | Node.js (tested with 22.24) |

## Use the plain version

Open `html/index.html`. To put it online, upload the `html` folder to any web host.

- Text, steps and care notes: `html/js/data.js`
- Colours, sizes and layout: `html/css/style.css`
- Page content and buttons: `html/js/app.js`

If you only use this version, edit any of these files directly.

## Use the Next.js version

```
npm install
npm run dev        # http://localhost:3000
npm run build      # writes a static site to out/
npm test
npm run typecheck
```

Upload `out/` to any static host. It expects to sit at the root of a domain. For a subfolder, set
`basePath` in `next.config.ts`, `PHOTO_BASE` in `lib/data.ts` and the two font addresses at the top
of `app/globals.css`.

| To change | Edit |
|---|---|
| Poses, feelings, breathing exercises | `lib/data.ts` |
| How a session is put together | `lib/engine.ts` |
| What is saved, and the sample history | `lib/store.ts` |
| Music and voice | `lib/audio.ts` |
| Colours and layout | `app/globals.css` |

### Keeping both versions the same

`npm run sync-html` rebuilds the shared files in `html/` (styles, pictures, fonts and every script
except `app.js`) from the Next.js version. **It overwrites changes you made to those files by hand.**
It never touches `html/index.html` or `html/js/app.js`.

## Good to know

- Everything a visitor does is saved in their own browser (localStorage). Nothing is sent anywhere,
  and clearing the browser's data erases it.
- The thirty days of history are made up. "Remove sample data" on Progress clears them.
- The music is generated in the browser, so there are no audio files. The voice is the one built
  into the visitor's device, so it sounds different on each.
- The calendar file is a one-time copy. Save it again after changing the plan.
- The poses, care notes and sore-spot swaps are general guidance, not medical advice. No yoga teacher
  or health professional has checked them. Have one do so before you publish.

## Photos and font

All photos are from Pexels, and were cropped, cut out and compressed. On 1 January 2027 the
[Pexels licence](https://www.pexels.com/license/) allowed free use and editing, including in a template
you sell, without credit. It does not allow selling unaltered copies, or suggesting the people shown
endorse your product. Check the current terms before you sell this.

| Pose | Photo | Pose | Photo |
|---|---|---|---|
| Mountain | [6453460](https://www.pexels.com/photo/6453460/) | Cobra | [4534585](https://www.pexels.com/photo/4534585/) |
| Cat and cow | [7500438](https://www.pexels.com/photo/7500438/) | Bridge | [4534632](https://www.pexels.com/photo/4534632/) |
| Child's pose | [4534597](https://www.pexels.com/photo/4534597/) | Seated forward fold | [3822191](https://www.pexels.com/photo/3822191/) |
| Downward dog | [4534578](https://www.pexels.com/photo/4534578/) | Pigeon | [4534658](https://www.pexels.com/photo/4534658/) |
| Low lunge | [11822577](https://www.pexels.com/photo/11822577/) | Lying twist | [7592444](https://www.pexels.com/photo/7592444/) |
| Warrior two | [4151454](https://www.pexels.com/photo/4151454/) | Legs up the wall | [6958394](https://www.pexels.com/photo/6958394/) |
| Triangle | [4534589](https://www.pexels.com/photo/4534589/) | Final rest | [6739089](https://www.pexels.com/photo/6739089/) |
| Tree | [6454197](https://www.pexels.com/photo/6454197/) | | |

The font is Hanken Grotesk, under the SIL Open Font License (`public/fonts/OFL.txt`).
