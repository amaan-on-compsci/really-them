# Really them?

## What already exists, and why families don't use it
1. Official advice (FTC, FBI, Canadian Anti-Fraud Centre) is right and clear, but it is an article. You read it alone and nothing is agreed.
2. Safe-word campaigns (Starling Bank, National Cybersecurity Alliance) give a family one job, but it rests on memory and on nobody leaking the word. One 2026 Malwarebytes survey found 18% had one.
3. Practice tools (TechBuddy, ScamGym, ScamDrill) test one person on spotting tricks. That is a course with a score, and the tricks change.
4. Printable kits are sold by individuals, or sit in PDFs, and start with a list of dangers.
5. None we found lets a family feel the one habit once, then leave with who to ring. That is the gap. We may have missed some.

## How we will judge it (written before building)
- A stranger can say what to do after the first minute: hang up, ring back on the number you had.
- Start to finish in under five minutes on a phone, with nothing typed except names.
- Usable at 200% text, by keyboard, with motion reduced, and without WebGL.
- No request leaves the page after it loads. Checked in the browser, and blocked by the page's own policy.
- Every number and link matches its official source on the day checked.
- Nothing on it helps someone run the scam.

## The idea
Anyone can ring you. When you ring them, you choose where it goes. Everything on the page serves that: a call comes down a wire out of the fog, you hang up, and as you ring back the fog lifts along the wire until you can see their house. A flag goes up when somebody is home. While the caller talks, the fog takes everyone else and the colour drains out of your own house. It comes back when you hang up.

On a slow phone the picture gets softer, then stands still. The words and buttons never wait for it.

## What the advice rests on (read at the source, 23 and 24 December 2026)
| We say | Source |
|---|---|
| Hang up and ring back on a number you already have | Canadian Anti-Fraud Centre, FTC, UK Stop! Think Fraud |
| No answer? Ring another relative or friend | FTC alert, November 2026 |
| Can't hang up? Ask what only the real person would know | FTC |
| On a landline, use another phone. Only that one? Ring someone you know first, or wait 15 minutes | Age UK. Official advice on the wait differs: Report Fraud 5 minutes, Age UK 10 to 15, nidirect 20 |
| Restart the device, then ring the bank | California Attorney General, for computers. We found no official page that says it for phones, so the page says "should" |
| A secret word is allowed but comes second | FBI, UK Stop! Think Fraud and Starling Bank recommend one. We found no study showing it works. In a 2015 Google study 40% of English-speaking US users couldn't recall their secret answers |
| Warnings carry over to other scams, at least for a while | Scheibe and others, 2014. Past fraud victims got a mock scam call two or four weeks after a warning. After a warning about a different scam, fewer accepted outright at four weeks (p = .005; two weeks only a trend, p = .064), though they hedged rather than refused. The same-scam warning beat no warning at two weeks but not at four. Comparing two weeks with four directly showed no significant difference for either (p = .383 and .138), so "wears off" is not firm. It tested warnings. Teaching one habit is our judgement, not their finding |
| Practise it, and come back to it | Trial with over 4,000 US adults, 2022: training raised detection without lowering trust in real messages, but faded. The effect showed for email, not clearly for letters or SMS. No voice calls |
| Paid by wire, app, cryptocurrency or cash in the post? Tell the company that moved the money too, and in Canada the local police | Canadian Anti-Fraud Centre, page for victims |
| Someone coming to collect cash or a card? Don't open the door | Take Five, UK, courier fraud. "Ring the police" at that moment is our wording |
| Gave a password? Change it everywhere it is used | National Cyber Security Centre, UK. "On a device the caller can't see" is our wording, for people who shared their screen |
| Don't take the company's number from a search | FBI, PSA221221 (2022): search adverts bought by scammers |
| An offer to get the money back for a fee is a scam too | Canadian Anti-Fraud Centre, same page |

Asking about "last time we were together" is our own idea. It follows from the memory problem. Nobody has tested it, and a posted photo could give the answer away.

## Numbers and links
- Canada 1-888-495-8501 and hours: on the Centre's own page.
- UK 0300 123 2040: GOV.UK. Its hours, Monday to Friday, 8 am to 8 pm: Report Fraud's own guide. The 24-hour line is only for organisations under a live cyber attack. 159: Stop Scams UK. 101: Stop! Think Fraud.
- India 1930 and the portal: Press Information Bureau, 21 July 2026.
- US: 833-372-8311, the Justice Department's National Elder Fraud Hotline, free, for fraud against anyone 60 or older, Monday to Friday, 10 am to 6 pm Eastern: on its [own page](https://ovc.ojp.gov/program/stop-elder-fraud/providing-help-restoring-hope), read 24 December 2026. Under 60 there is no number: the FTC gives a website. The same page has a fraud alert, read 25 December 2026: scammers use the hotline's name and number, threaten to sue, and ask for personal details or money.
- No emergency numbers. We couldn't open an official page for 911, so the page says "your local emergency number".

## Weak points
- No real family has used it. Whether anyone rings back weeks later is unknown.
- Tried in Chrome, Firefox and Playwright's WebKit on a computer. That isn't Safari on an iPhone, and no phone, screen reader or printer has been used yet.
- Ringing back fails if the real phone is stolen or its number has been taken over. That's why there is a second person.
- iPhones can clear the plan after seven days of Safari use without a visit. The page says so and pushes paper.
- English only. All the words are in `src/words.js`, and the layout is written to flip for right-to-left.

## Working on it
`npm install`, then `node build.mjs` makes `site/`, which is plain files. `node check.mjs` uses it like a person would, in your own Chrome.

The host lets browsers keep each file for ten minutes. So that nobody gets a new page with old code, `index.html` carries its own styles and code, and the scenery's file is named after its contents. `site/app.js`, `site/style.css` and `site/scene.js` are from the release before the page became one file. They stay for people who still have that page open, and can go a release later. The same goes for older `scene.*.js` files.
Fonts: Averia Serif Libre and Atkinson Hyperlegible Next, both SIL Open Font License. 3D: three.js, MIT. The lettering and the tidal flats are drawn in code.
