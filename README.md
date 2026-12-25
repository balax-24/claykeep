# Claykeep

**Will a clay pot keep insulin cool enough where you live, this week?**

Insulin loses strength in heat, and many people who need it have no fridge. Two unglazed clay pots with
wet sand between them cool by evaporation and need no electricity. How well that works depends on the
weather. Claykeep takes the forecast for any town, runs it through a physical model of the pot, and
gives a plain answer.

**Try it: https://balax-24.github.io/claykeep/** · [Watch the demo (2:19)](https://youtu.be/QGTJryuiulE)

Made for [GenHacks](https://genhacks-open.devpost.com), Healthcare & Environmental track.

## What it does

- **This week:** hour-by-hour shelf and pot temperature for the next 7 days, a verdict, and the hours the pot can't cover.
- **Watering:** litres lost per day, refill times, calendar reminders and a picture card to print.
- **The past year:** every hour, shelf against pot. Click a day to replay that week.
- **The world:** 134 cities over 2025, month by month, for 25 °C and 30 °C leaflets, and the same year made 1, 2 or 3 °C warmer.
- **How sure:** shading shows how far the answer moves if the pot is patchy or the room runs hotter or cooler.
- **English, Tamil and Hindi**, including the printed card and the reminders. The translations were made with AI and no health worker has checked them yet; the app says so.
- **Your room:** enter one thermometer reading to correct the indoor estimate.
- **Offline:** places you have opened still work without a connection.

## What we found

| Limit on the leaflet | Places where a shelf gets too hot | Pot rescues at least 90% of hot hours | Pot rescues under 40% |
|---|---|---|---|
| 30 °C | 127 of 134 | 119 | 0 |
| 25 °C | 133 of 134 | 29 | 64 |

We expected humidity to defeat the pot in cities like Chennai. At a 30 °C limit it doesn't. The hard places
are the Gulf, the Red Sea and the Indus plain in late summer. These are model results for a brick or
concrete room, not measurements.

**Warming takes this cheap tool away.** At a 30 °C limit:

| Every hour of 2025 made warmer by | Pot rescues at least 90% of hot hours | Hot hours left in the pot, all cities |
|---|---|---|
| 0 °C | 119 places | 11,321 |
| 1 °C | 110 | 26,770 |
| 2 °C | 94 | 65,895 |
| 3 °C | 61 | 159,677 |

This is a simple what-if, not a climate projection. It adds the same heat to every hour and keeps relative humidity the same.

## How the model works

Heat reaches the pot from the room by moving air and by radiation. Evaporation carries it away:

    C dT/dt = A (hc + hr)(T_room - T) - A f (hc / g)(e_sat(T) - e_air)

`f`, the share of the surface that is really evaporating, is the only fitted number. It comes from one
published study. The others are tests the model was not fitted to:

| Study | Room | Humidity | Measured in pot | Model |
|---|---|---|---|---|
| Narathiwat, Thailand ([2022](https://doi.org/10.1080/07853890.2022.2067355)) | 27.3 °C | 78.2% | 25.3 °C | 25.3 °C (fitted) |
| Samanko, Mali, average ([MIT D-Lab](https://d-lab.mit.edu/clay-pot-coolers)) | 26.9 °C | 45% | 22.2 °C | 21.7 °C |
| Samanko, Mali, hottest hour | 34.6 °C | 29% (assumed) | 25.8 °C | 25.7 °C |
| Khartoum, Sudan ([Ogle 2016](https://doi.org/10.1111/dme.13194)) | 31.0 °C | 32% | 22.7 to 28.3 °C, all devices | 23.4 °C |

Four data points from three studies is a small test. The indoor room model (how a building delays and adds
heat) uses assumptions, not fitted values. The shading in the app covers four cases:
a room 1.5 °C warmer or cooler that reacts faster or slower, with 75% or all of the pot wet (the Mali average implies 78%).
It is a spread of possibilities, not a probability. An hour counts as too hot from 1 °C below the limit.

## Limits that matter

- It compares temperature with the leaflet. It cannot tell whether insulin still works. It is not a medical device.
- The East Africa Diabetes Study Group advises **against** keeping insulin in clay pots because of contamination.
  The app says this, and tells people to use a clean, sealed, dry bag.
- Glazed or lidded jars gave no cooling in the Thai study. The model does not cover them.

## Run it

    npm install
    npm run dev      # local development
    npm test         # 44 tests
    npm run build    # static site in dist/
    npm run atlas    # rebuild the world atlas (network, rate limited, a few minutes)

No API keys. Weather and place search come from [Open-Meteo](https://open-meteo.com) (CC BY 4.0).

## Built with

TypeScript, Vite, Vitest, d3-geo, topojson-client, world-atlas (Natural Earth), Bricolage Grotesque and Public Sans
through Fontsource, Open-Meteo. Code, text and translations were written with Claude Code (Claude Opus 5.6). The demo video uses an AI-generated voice (ElevenLabs). MIT licence.
