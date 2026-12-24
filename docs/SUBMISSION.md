# Devpost submission: copy and paste

**Deadline: Sun 27 Dec 2026, 3:30 AM IST.** Submit by the evening of 26 Dec.

**Project name:** Claykeep
**Tagline:** Will a clay pot keep insulin cool enough where you live, this week?
**Track** ("Sponsor / Special Prizes" dropdown on Additional Info): Healthcare & Environmental
**Built with:** typescript, vite, d3, vitest, open-meteo, canvas, svg, service-worker

## About the project

### Inspiration
Insulin loses strength in heat, and many people who depend on it have no fridge or one that loses power.
Two clay pots with wet sand between them cool by evaporation, for almost nothing, with no electricity.
Researchers have measured it. But whether it cools enough depends on the weather, and nobody tells you
if it will work in your town this week.

### What it does
Type a town. Claykeep takes the live forecast, works out how hot a shelf and a clay pot will get each hour,
and gives a plain answer: the shelf is fine, use the pot, or the pot isn't enough and here are the hours that
need a fridge. It says how much water the pot will lose and when to top it up, and prints a picture card.
You can also see every hour of the past year, and 134 cities around the world.

### How we built it
The core is a heat balance that runs in the browser: heat comes in from the room, evaporation takes it out.
Only one number is fitted, using a 2022 study from Thailand. We then tested it against studies it had never
seen. In Mali the pot measured 22.2 °C and the model says 21.7 °C. TypeScript, Vite, D3 for the map, a canvas
for the hour-by-hour year view, Open-Meteo for weather, and 28 automated tests. No server and no API keys.

### Challenges
Our first idea of the result was wrong. We assumed the pot would fail in humid cities. When we ran a full
year for 134 cities, it rescued at least 90% of hot hours in 119 of them at a 30 °C limit. At 25 °C, the
limit on some leaflets, that falls to 29. We rewrote the story to match the data.

### What we're proud of
The app shows its own evidence and its own limits, including that East African guidelines advise against
clay pots because of contamination.

### What we learned
How to calibrate on one study and test on another, and that the limit printed on the leaflet matters as
much as the climate.

### What's next
A pilot with real thermometers in real rooms, review by a diabetes nurse, and local languages.

### Tools and AI disclosure
Built with AI help: Claude Code (Claude Opus 5.6) wrote code, tests and text. Open-source: Vite, TypeScript, Vitest,
d3-geo, topojson-client, world-atlas, Fontsource fonts. Data: Open-Meteo, Natural Earth, and the published studies linked in the app.

## Checklist
- [ ] Public GitHub repository
- [ ] Live demo link
- [ ] Video on YouTube, public or unlisted, embedding on, under 3 minutes
- [ ] Track chosen
- [ ] Press Submit, then check that the project shows as submitted
