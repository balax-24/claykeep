# Claykeep: project plan

**Hackathon:** GenHacks (Devpost), https://genhacks-open.devpost.com
**Registered:** 24 Dec 2026, solo
**Status:** submitted 25 Dec 2026. Winners announced 9 Jan 2027.
**Deadline:** 26 Dec 2026, 5:00 PM ET = **27 Dec 2026, 3:30 AM IST**
**Prize:** 1st place CAD 500 cash + credits. Track prize CAD 50.
**Track:** Healthcare & Environmental

## The idea
Many people keep insulin at home without a fridge, or with one that loses power. A wet clay pot
cools by evaporation, needs no electricity, and has been tested for insulin storage. But it only works
when the air is dry enough, and nobody tells you whether yours is.

**Correction after building the atlas (25 Dec):** I first assumed the pot would fail in humid cities like
Chennai. With a 30 degree limit it does not: over 2025 it rescues at least 90% of hot hours in 119 of 134
cities. It falls short on the Gulf, the Red Sea and the Indus plain in late summer. With a 25 degree
leaflet the picture is much worse, so the app covers both limits.

Claykeep answers one question: **will a clay pot keep insulin under its limit where you live, this week?**

## How it maps to the judging (25% each)
| Criterion | What earns the marks |
|---|---|
| Impact | A specific person, a specific decision, a cheap object they may already own |
| Technical | Heat-balance model in the browser, calibrated on one published study and tested on others; tests |
| Creativity | A forecast for a clay pot. No existing tool found that does this |
| Presentation | Type a city, get an answer. Watch a year of red hours disappear when the pot is switched on |

## Build
1. Model: humidity -> wet surface -> pot temperature, thermal lag, water use
2. Live 7-day forecast for any place (Open-Meteo, no key), verdict, refill times
3. Year view: every hour, shelf vs pot, click a week to replay it
4. World atlas: where the pot works, precomputed
5. Validation shown inside the app, including where it is weak
6. Works offline after first load; printable card; calendar reminders

7. Warming what-if on the atlas: +1, +2 and +3 °C
8. Range shading for a patchy pot or a different room
9. Tamil and Hindi, marked as not yet checked by a health worker

## Not doing
- No claim that heat-exposed insulin is safe to inject. The app compares temperature to the limit printed on the leaflet.
- No chatbot. It would not make the answer better.
- No accounts, no stored health data.

## Rules check
- Started after 1 Nov 2026: yes, new repository.
- AI tools must be listed in the project description: yes, see the README.
- Needs: project page, demo video up to 3 minutes on YouTube/Vimeo, public code link, track.
