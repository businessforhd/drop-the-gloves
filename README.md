# Drop the Gloves

A single-player 3D hockey fighter with Quick Fight, Training and a four-opponent career. Career wins are saved in the current browser.

## Run locally

Use Node.js 22, then run `npm ci` and `npm run dev`. To test the production build, run `npm run build` and `npm run preview`. The production build caches its files, including Havok physics, after the first successful online load. Wait for the service worker to finish installing before disconnecting.

- **Keyboard** — WASD to skate, J to jab, K and I for left and right hooks, U for uppercut, G to grab and L to block.
- **Touch** — Skating is automatic. The left and right screen halves control their matching arms. Tap to jab, swipe sideways to hook, swipe up for an uppercut, and swipe down to evade. Hold both sides to block.
- **Audio** — Turn sound on from the main menu. The game synthesizes the bell and impact sounds in the browser.

Hold G on keyboard or tap Grab on touch to latch on. Tap Release to let go, or tap Break to peel off the other fighter. Skate while holding to tug them across the ice. Punch inputs use the free hand until you let go. Tap Pull or press Space while holding a jersey to yank the opponent off balance. Pulls work best when the other fighter is moving, punching, or already low on balance. A clinch takedown ends the bout.

## Punch combinations

Queue one follow-up while your current punch is moving. When a punch connects, a different punch can start during recovery. Try J, I, U for jab, right hook, and uppercut. Hold G or tap Grab to throw a quicker, shorter combination with the free hand. Career rivals use combinations suited to their style. Repeating the same sequence gives them a chance to read the follow-up and counter.

## Fight recap and highlights

After a competitive bout, open Fight Recap to compare strikes and defensive stats. Watch Highlight plays the strongest exchange or finishing fall in slow motion. Pause, scrub the timeline, jump to impact, or change the playback speed while studying the clip. The replay holds on its final frame until you replay it or return to the recap.

## Career rematches

Open Career Rivals to replay any opponent you've defeated. Rematches use the rival's original style and difficulty and do not advance the career. After winning the championship, the Career button opens the full roster. Each rival has a challenge based on their signature move. The roster shows your best objective progress or fastest successful clear.

## Signature drills

Open Training, select a rival, and choose Start Drill. Use the normal fight controls to answer their signature move. The feedback panel explains the timing and offers Replay or Change Drill. Free Training is available from the same menu. Turn on Advanced to hide the live hints and mix signature moves with regular attacks and feints. Advanced runs ten attempts automatically. Read the brief timing feedback between attacks, then check the end-of-session report for your timing, feint reads, and practice priorities. Missed attacks and feints get extra repetitions, and stronger recent scores widen the timing variation. Completed sessions are saved per rival in the current browser.

## Fight presentation references

The closer camera and on-ice equipment take inspiration from the [Hockey Fight Pro release article](https://www.hockeyfights.com/articles/ratrod-releases-hockey-fight-pro-for-ios). The NHL clips show the glove-drop and post-bout presentation. The game uses original procedural characters, poses and audio.

- [MacKinnon and Clarke drop the gloves](https://www.youtube.com/watch?v=tUagdP-lU6w)
- [Gudbranson and Deslauriers after the bout](https://www.youtube.com/watch?v=TUy3Zo1DjCY)
