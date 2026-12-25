import type { Outcome } from './model/verdict.ts';

/** Everything the verdict sentence needs, already formatted where units are involved. */
export interface Facts {
  was: boolean; shelf: number; pot: number; shelfPeak: string; potPeak: string; limit: number;
  gap: [string, string] | null;
}
export interface Sure { outcome: Outcome; best: number; worst: number; shelfWorst: number; measured: boolean }
export interface WorldFacts { month: string | null; year: number; limit: number; hot: number; all: number; works: number; fails: number; warm: number }

const num = (x: number) => Math.round(x).toLocaleString('en');
const fmt = (lang: string, o: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat(lang, { timeZone: 'UTC', ...o });
  return (d: Date) => f.format(d);
};
const hour24 = (h: number) => `${String(h).padStart(2, '0')}:00`;

const enHrs = (x: number) => `${num(x)} ${x === 1 ? 'hour' : 'hours'}`;
export const en = {
  day: fmt('en', { weekday: 'short' }),
  month: fmt('en', { month: 'short' }),
  hour: (h: number) => `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`,
  list: (a: string[]) => a.join(', ').replace(/, ([^,]*)$/, ' and $1'),
  verdict(o: Outcome, f: Facts): { head: string; body: string } {
    const shelf = `On the shelf, insulin ${f.was ? 'would have spent' : 'would spend'} ${enHrs(f.shelf)} of the week too hot, peaking at ${f.shelfPeak}.`;
    const gap = f.gap ? ` The longest stretch the pot can’t cover is ${f.gap[0]} to ${f.gap[1]}.` : '';
    switch (o) {
      case 'shelf-ok': return { head: f.was ? 'No pot was needed that week.' : 'No pot needed this week.', body: `An ordinary shelf peaks at ${f.shelfPeak}, safely under the ${f.limit}° limit. Keep insulin out of the sun and check again next week.` };
      case 'too-cold': return { head: 'Heat is not the problem here.', body: 'The room may come close to freezing. Insulin that has frozen has to be thrown away, so keep it near you and off the window sill.' };
      case 'pot-works': return { head: f.was ? 'Yes, all week.' : 'Yes. Use the pot.', body: `${shelf} In the pot, none: it peaks at ${f.potPeak}. Keep it in a sealed, dry bag.` };
      case 'pot-helps': return { head: 'It helps, but not enough.', body: `${shelf} The pot cuts that to ${enHrs(f.pot)}.${gap} Use it with a sealed, dry bag, and plan a fridge for those hours.` };
      case 'pot-fails': return { head: 'No. Find a fridge.', body: `${shelf} The pot only cuts that to ${enHrs(f.pot)}, because the air is too hot and damp for water to evaporate fast.${gap} Ask a clinic, pharmacy or neighbour about cold storage.` };
    }
  },
  sure(s: Sure): string {
    switch (s.outcome) {
      case 'too-cold': return '';
      case 'shelf-ok': return s.shelfWorst ? `If your room runs hotter than we assume, the shelf could be too hot for up to ${enHrs(s.shelfWorst)}.${s.measured ? '' : ' A thermometer reading settles it.'}` : 'Even in a hotter room than we assume, the shelf stays under the limit.';
      case 'pot-works': return s.worst ? `Not certain: with a patchy pot in a hotter room, up to ${enHrs(s.worst)} could be too hot.${s.measured ? '' : ' A thermometer reading narrows this.'}` : 'Even with a patchy pot in a hotter room, it stays under the limit.';
      default: return `Depending on your pot and room, the pot would be too hot for between ${num(s.best)} and ${enHrs(s.worst)}.`;
    }
  },
  weekTitle: 'The next 7 days',
  replay: (from: string, to: string, year: string) => `Replay: ${from} to ${to} ${year}`,
  weekSub: (was: boolean, place: string) => `${was ? 'Recorded' : 'Forecast'} weather for ${place}, run through the model.`,
  now: 'Now', hottest: 'Hottest hour',
  humid: (n: number) => `Air ${n}% humid`, indoorHumid: (n: number) => `Indoor air ${n}% humid`,
  onShelf: 'On the shelf', inPot: 'In the pot', inClayPot: 'In the clay pot',
  limitOf: (l: number) => `Limit ${l} °C`, shading: 'Shading: if your pot or room differs',
  chartAria: 'Hourly shelf and pot temperature. Use the arrow keys to read each hour.',
  tipShelf: (d: string) => `${d} on the shelf`, tipPot: (d: string) => `${d} in the pot`,
  span: (a: string, b: string) => `could be ${a} to ${b}`,
  waterAt: (times: string) => `Water it at ${times}.`,
  waterWhy: (l: string) => `The pot loses about ${l} litres a day in this air. Dry sand stops cooling. Never use a glazed jar with a closed lid: in the Thai study it gave no cooling at all.`,
  remind: 'Add watering reminders', print: 'Print the pot card',
  icsTitle: 'Water the clay pot', icsText: 'Pour water into the sand until it is wet. Dampen the cloth.',
  cardTitle: 'Clay pot for insulin', cardWhere: (p: string, l: number) => `${p}. Limit on the leaflet: ${l} °C`,
  cardSteps: (times: string) => ['Put a small unglazed pot inside a large one. Fill the gap with sand.', `Wet the sand at ${times}.`, 'Seal the insulin in a clean, dry plastic bag. Put it in the small pot.', 'Cover with a damp cloth. Do not use a closed lid.', 'Keep the pot in the shade where air moves.'],
  cardFoot: 'Throw away insulin that has frozen, changed colour or has lumps. If blood sugar is unexpectedly high, ask a nurse or pharmacist.',
  yearSub: (p: string, l: number, shelf: number, pot: number) => shelf === 0 ? `A shelf in ${p} never got too hot for a ${l}° leaflet.` : `A shelf in ${p} was too hot for ${num(shelf)} hours. In a clay pot, ${pot === 0 ? 'none' : num(pot)}.`,
  yearLoading: 'Loading a year of recorded weather…',
  monthsCaption: (part: boolean) => `Hours too hot, by month${part ? ' (* part of a month)' : ''}`,
  heatAria: 'Temperature for every hour of the past year. Left and right arrows choose a day, Enter replays that week.',
  midnight: 'Midnight', noon: 'Noon', under: '12° under', hotFrom: (d: number) => `Too hot from ${d}°`, over: '8° over', pickDay: 'Click any day to replay that week above.',
  noForecast: 'No forecast yet.', again: 'Try again',
  errOffline: 'You are offline and this place has not been saved yet.', errReach: 'Could not reach the weather service.',
  errBusy: 'The free weather service is busy. Wait a minute, then try again.', errStatus: (n: number) => `The weather service answered with an error (${n}).`,
  noPlace: 'No place by that name. Try the nearest town.', searchDown: 'Place search is not answering. Check your connection.',
  here: 'Use my location', finding: 'Finding you…', blocked: 'Location blocked. Type a town', noGeo: 'Not available here', myPlace: 'My location', thisPlace: 'This place',
  rooms: { thick: 'Brick or concrete', tin: 'Tin roof', shade: 'Shaded, open air' },
  kinds: { works: 'Pot rescues at least 90% of hot hours', helps: 'Pot rescues some', fails: 'Pot rescues under 40%', none: 'Shelf stays cool enough' },
  wholeYear: 'Whole year', play: 'Play the year', pause: 'Pause',
  world: (w: WorldFacts) => `${w.warm ? `If every hour of ${w.month ? `${w.month} ` : ''}${w.year} had been ${w.warm} °C warmer, a shelf would get` : `In ${w.month ? `${w.month} ` : ''}${w.year}, a shelf got`} too hot for a ${w.limit} °C limit in ${w.hot} of ${w.all} places. The pot ${w.warm ? 'would rescue' : 'rescued'} at least 90% of those hours in ${w.works}, and under 40% in ${w.fails}.`,
  warm: (d: number) => d === 0 ? 'Today' : `+${d} °C`, warmWorks: (n: number) => `${n} places`,
  cityHead: ['Place', 'Hot hours on shelf', 'Hot hours in pot', 'Result'],
  tipHotShelf: (n: number) => `${num(n)} hot hours on the shelf`, tipHotPot: (n: number) => `${num(n)} hot hours in the pot`, tipOpen: 'Click to see its forecast',
  studyHead: ['Where', 'Room', 'Humidity', 'Measured in pot', 'Model says', 'Notes'], fitted: 'Fitted.', blind: 'Blind test.', to: (a: string, b: string) => `${a} to ${b}`,
  potTitle: 'Cutaway of a clay pot inside a larger clay pot, with wet sand between them and insulin in a sealed bag inside',
};
export type Pack = typeof en;

const taHrs = (x: number) => `${num(x)} மணிநேரம்`;
const ta: Pack = {
  day: fmt('ta', { weekday: 'short' }), month: fmt('ta', { month: 'short' }), hour: hour24,
  list: (a) => a.join(', '),
  verdict(o, f) {
    const shelf = `அலமாரியில் வைத்தால், வாரத்தில் ${taHrs(f.shelf)} இன்சுலின் அதிக வெப்பத்தில் ${f.was ? 'இருந்திருக்கும்' : 'இருக்கும்'}; உச்ச வெப்பம் ${f.shelfPeak}.`;
    const gap = f.gap ? ` பானையால் காக்க முடியாத மிக நீண்ட நேரம்: ${f.gap[0]} முதல் ${f.gap[1]} வரை.` : '';
    switch (o) {
      case 'shelf-ok': return { head: f.was ? 'அந்த வாரம் பானை தேவைப்படவில்லை.' : 'இந்த வாரம் பானை தேவையில்லை.', body: `சாதாரண அலமாரியில் உச்ச வெப்பம் ${f.shelfPeak}. இது ${f.limit}° வரம்புக்குக் கீழே உள்ளது. இன்சுலினை வெயில் படாமல் வைத்து, அடுத்த வாரம் மீண்டும் பாருங்கள்.` };
      case 'too-cold': return { head: 'இங்கே வெப்பம் பிரச்சினை அல்ல.', body: 'அறை உறைநிலைக்கு அருகில் செல்லலாம். உறைந்த இன்சுலினைப் பயன்படுத்தக் கூடாது; அதை அப்புறப்படுத்த வேண்டும். அதை உங்கள் அருகில் வையுங்கள், ஜன்னல் ஓரத்தில் வைக்காதீர்கள்.' };
      case 'pot-works': return { head: f.was ? 'ஆம், வாரம் முழுவதும்.' : 'ஆம். பானையைப் பயன்படுத்துங்கள்.', body: `${shelf} பானையில் அப்படி ஒரு மணிநேரமும் இல்லை; உச்ச வெப்பம் ${f.potPeak}. இன்சுலினை மூடிய, உலர்ந்த பையில் வையுங்கள்.` };
      case 'pot-helps': return { head: 'பானை உதவும், ஆனால் போதாது.', body: `${shelf} பானை அதை ${num(f.pot)} மணிநேரமாகக் குறைக்கிறது.${gap} மூடிய, உலர்ந்த பையில் வைத்துப் பயன்படுத்துங்கள். அந்த நேரங்களுக்குக் குளிர்சாதனப் பெட்டியை ஏற்பாடு செய்யுங்கள்.` };
      case 'pot-fails': return { head: 'இல்லை. குளிர்சாதனப் பெட்டி தேவை.', body: `${shelf} பானை அதை ${num(f.pot)} மணிநேரமாக மட்டுமே குறைக்கிறது. காற்று மிகவும் சூடாகவும் ஈரமாகவும் இருப்பதால் நீர் வேகமாக ஆவியாகாது.${gap} குளிர்ச்சியாக வைக்க மருத்துவமனை, மருந்தகம் அல்லது அண்டை வீட்டாரிடம் கேளுங்கள்.` };
    }
  },
  sure(s) {
    switch (s.outcome) {
      case 'too-cold': return '';
      case 'shelf-ok': return s.shelfWorst ? `உங்கள் அறை நாங்கள் கருதியதை விடச் சூடாக இருந்தால், அலமாரி ${taHrs(s.shelfWorst)} வரை அதிக வெப்பமாக இருக்கலாம்.${s.measured ? '' : ' ஒரு வெப்பமானி அளவு இதைத் தெளிவாக்கும்.'}` : 'அறை நாங்கள் கருதியதை விடச் சூடாக இருந்தாலும், அலமாரி வரம்புக்குக் கீழேயே இருக்கும்.';
      case 'pot-works': return s.worst ? `உறுதியில்லை: பானை முழுவதும் ஈரமாக இல்லாமல், அறையும் சூடாக இருந்தால், ${taHrs(s.worst)} வரை அதிக வெப்பமாக இருக்கலாம்.${s.measured ? '' : ' ஒரு வெப்பமானி அளவு இதைத் தெளிவாக்க உதவும்.'}` : 'பானை முழுவதும் ஈரமாக இல்லாமல், அறையும் சூடாக இருந்தாலும், வரம்புக்குக் கீழேயே இருக்கும்.';
      default: return `உங்கள் பானையையும் அறையையும் பொறுத்து, பானை ${num(s.best)} முதல் ${taHrs(s.worst)} வரை அதிக வெப்பமாக இருக்கும்.`;
    }
  },
  weekTitle: 'அடுத்த 7 நாட்கள்',
  replay: (a, b, y) => `மீள்பார்வை: ${a} முதல் ${b} வரை, ${y}`,
  weekSub: (was, p) => `${p}: ${was ? 'பதிவான வானிலை' : 'வானிலை முன்னறிவிப்பு'} அடிப்படையில் கணக்கிட்டது.`,
  now: 'இப்போது', hottest: 'மிகச் சூடான நேரம்',
  humid: (n) => `ஈரப்பதம் ${n}%`, indoorHumid: (n) => `அறை ஈரப்பதம் ${n}%`,
  onShelf: 'அலமாரியில்', inPot: 'பானையில்', inClayPot: 'மண்பானையில்',
  limitOf: (l) => `வரம்பு ${l} °C`, shading: 'நிழல் பகுதி: உங்கள் பானை அல்லது அறை மாறுபட்டால்',
  chartAria: 'ஒவ்வொரு மணிநேரமும் அலமாரி, பானை வெப்பநிலை. அம்புக்குறி விசைகளால் ஒவ்வொரு மணிநேரத்தையும் படிக்கலாம்.',
  tipShelf: (d) => `அலமாரியில் ${d}`, tipPot: (d) => `பானையில் ${d}`, span: (a, b) => `${a} முதல் ${b} வரை இருக்கலாம்`,
  waterAt: (t) => `தண்ணீர் ஊற்ற வேண்டிய நேரம்: ${t}.`,
  waterWhy: (l) => `இந்த வானிலையில் பானை ஒரு நாளைக்குச் சுமார் ${l} லிட்டர் நீரை இழக்கும். மணல் உலர்ந்தால் குளிர்ச்சி நின்றுவிடும். மெருகு பூசிய, இறுக மூடிய ஜாடியைப் பயன்படுத்தாதீர்கள்: தாய்லாந்து ஆய்வில் அது சிறிதும் குளிர்விக்கவில்லை.`,
  remind: 'தண்ணீர் ஊற்ற நினைவூட்டல்', print: 'பானை அட்டையை அச்சிடு',
  icsTitle: 'மண்பானைக்குத் தண்ணீர் ஊற்றவும்', icsText: 'மணல் ஈரமாகும் வரை தண்ணீர் ஊற்றவும். துணியை ஈரமாக்கவும்.',
  cardTitle: 'இன்சுலினுக்கான மண்பானை', cardWhere: (p, l) => `${p}. மருந்துக் குறிப்புத்தாளில் உள்ள வரம்பு: ${l} °C`,
  cardSteps: (t) => ['மெருகு பூசாத சிறிய பானையைப் பெரிய பானைக்குள் வைக்கவும். இடைவெளியை மணலால் நிரப்பவும்.', `மணலை ஈரமாக்கும் நேரம்: ${t}.`, 'இன்சுலினைச் சுத்தமான, உலர்ந்த பிளாஸ்டிக் பையில் இறுக மூடி, சிறிய பானைக்குள் வைக்கவும்.', 'ஈரத் துணியால் மூடவும். இறுக்கமான மூடி வேண்டாம்.', 'காற்றோட்டமுள்ள நிழலான இடத்தில் பானையை வைக்கவும்.'],
  cardFoot: 'உறைந்த, நிறம் மாறிய அல்லது கட்டிகள் உள்ள இன்சுலினை அப்புறப்படுத்துங்கள். இரத்தச் சர்க்கரை எதிர்பாராமல் அதிகமாக இருந்தால், செவிலியர் அல்லது மருந்தாளரிடம் கேளுங்கள்.',
  yearSub: (p, l, s, q) => s === 0 ? `${p}: ${l}° வரம்புக்கு அலமாரி ஒருபோதும் அதிக வெப்பமாகவில்லை.` : `${p}: அலமாரி ${taHrs(s)} அதிக வெப்பமாக இருந்தது. மண்பானையில், ${q === 0 ? 'ஒரு மணிநேரமும் இல்லை' : taHrs(q)}.`,
  yearLoading: 'ஓர் ஆண்டின் வானிலைப் பதிவு ஏற்றப்படுகிறது…',
  monthsCaption: (part) => `மாத வாரியாக அதிக வெப்பமான மணிநேரங்கள்${part ? ' (* மாதத்தின் ஒரு பகுதி)' : ''}`,
  heatAria: 'கடந்த ஆண்டின் ஒவ்வொரு மணிநேர வெப்பநிலை. இடது, வலது அம்புக்குறிகளால் நாளைத் தேர்வு செய்து, Enter அழுத்தினால் அந்த வாரத்தைக் காணலாம்.',
  midnight: 'நள்ளிரவு', noon: 'நண்பகல்', under: '12° குறைவு', hotFrom: (d) => `${d}° முதல் அதிக வெப்பம்`, over: '8° அதிகம்', pickDay: 'ஒரு நாளைத் தொட்டால் அந்த வாரம் மேலே தெரியும்.',
  noForecast: 'முன்னறிவிப்பு இன்னும் இல்லை.', again: 'மீண்டும் முயலவும்',
  errOffline: 'இணைய இணைப்பு இல்லை; இந்த இடம் இன்னும் சேமிக்கப்படவில்லை.', errReach: 'வானிலைச் சேவையை அணுக முடியவில்லை.',
  errBusy: 'இலவச வானிலைச் சேவை நெரிசலாக உள்ளது. ஒரு நிமிடம் கழித்து மீண்டும் முயலவும்.', errStatus: (n) => `வானிலைச் சேவையில் பிழை (${n}).`,
  noPlace: 'அந்தப் பெயரில் இடம் இல்லை. அருகிலுள்ள ஊரை முயலவும்.', searchDown: 'இடத் தேடல் வேலை செய்யவில்லை. இணைப்பைச் சரிபார்க்கவும்.',
  here: 'என் இருப்பிடம்', finding: 'தேடுகிறது…', blocked: 'இருப்பிட அனுமதி இல்லை. ஊரைத் தட்டச்சு செய்யவும்', noGeo: 'இங்கே கிடைக்காது', myPlace: 'என் இருப்பிடம்', thisPlace: 'இந்த இடம்',
  rooms: { thick: 'செங்கல் அல்லது கான்கிரீட்', tin: 'தகரக் கூரை', shade: 'நிழலான திறந்த இடம்' },
  kinds: { works: 'வெப்பமான நேரத்தில் 90% அல்லது அதற்கு மேல் பானை காக்கிறது', helps: 'பானை ஓரளவு காக்கிறது', fails: 'பானை 40%-க்கும் குறைவாகக் காக்கிறது', none: 'அலமாரியே போதுமான குளிர்ச்சி' },
  wholeYear: 'ஆண்டு முழுவதும்', play: 'ஆண்டை ஓட்டிப் பார்', pause: 'நிறுத்து',
  world: (w) => `${w.month ? `${w.month} ` : ''}${w.year}${w.warm ? `, ஒவ்வொரு மணிநேரமும் ${w.warm} °C கூடுதல் வெப்பமாக இருந்திருந்தால்` : ''}: ${w.all} இடங்களில் ${w.hot} இடங்களில் அலமாரி ${w.limit} °C வரம்புக்கு அதிக வெப்பம். அந்த நேரத்தில் 90% அல்லது அதற்கு மேல் பானை காக்கும் இடங்கள்: ${w.works}. 40%-க்கும் குறைவாகக் காக்கும் இடங்கள்: ${w.fails}.`,
  warm: (d) => d === 0 ? 'இன்று' : `+${d} °C`, warmWorks: (n) => `${n} இடங்கள்`,
  cityHead: ['இடம்', 'அலமாரியில் வெப்பமான மணிநேரம்', 'பானையில் வெப்பமான மணிநேரம்', 'முடிவு'],
  tipHotShelf: (n) => `அலமாரியில் ${num(n)} வெப்பமான மணிநேரம்`, tipHotPot: (n) => `பானையில் ${num(n)} வெப்பமான மணிநேரம்`, tipOpen: 'முன்னறிவிப்பைக் காணத் தொடவும்',
  studyHead: ['இடம்', 'அறை', 'ஈரப்பதம்', 'பானையில் அளந்தது', 'மாதிரி சொல்வது', 'குறிப்புகள்'], fitted: 'பொருத்தப்பட்டது.', blind: 'சோதனை.', to: (a, b) => `${a} முதல் ${b}`,
  potTitle: 'பெரிய மண்பானைக்குள் சிறிய மண்பானை; நடுவில் ஈர மணல்; உள்ளே மூடிய பையில் இன்சுலின்',
};

const hiHrs = (x: number) => `${num(x)} घंटे`;
const hi: Pack = {
  day: fmt('hi', { weekday: 'short' }), month: fmt('hi', { month: 'short' }), hour: hour24,
  list: (a) => a.join(', ').replace(/, ([^,]*)$/, ' और $1'),
  verdict(o, f) {
    const shelf = `अलमारी में इंसुलिन हफ़्ते के ${hiHrs(f.shelf)} ज़्यादा गर्मी में ${f.was ? 'रहता' : 'रहेगा'}; सबसे ज़्यादा तापमान ${f.shelfPeak}।`;
    const gap = f.gap ? ` सबसे लंबा समय जब मटका काफ़ी नहीं है: ${f.gap[0]} से ${f.gap[1]} तक।` : '';
    switch (o) {
      case 'shelf-ok': return { head: f.was ? 'उस हफ़्ते मटके की ज़रूरत नहीं थी।' : 'इस हफ़्ते मटके की ज़रूरत नहीं।', body: `साधारण अलमारी में सबसे ज़्यादा तापमान ${f.shelfPeak} है, जो ${f.limit}° की सीमा से नीचे है। इंसुलिन को धूप से दूर रखें और अगले हफ़्ते फिर देखें।` };
      case 'too-cold': return { head: 'यहाँ गर्मी की समस्या नहीं है।', body: 'कमरा जमने के तापमान के करीब जा सकता है। जमा हुआ इंसुलिन फेंकना पड़ता है, इसलिए उसे अपने पास रखें, खिड़की पर नहीं।' };
      case 'pot-works': return { head: f.was ? 'हाँ, पूरे हफ़्ते।' : 'हाँ। मटका इस्तेमाल करें।', body: `${shelf} मटके में एक भी घंटा नहीं; सबसे ज़्यादा तापमान ${f.potPeak}। इंसुलिन को बंद, सूखी थैली में रखें।` };
      case 'pot-helps': return { head: 'मटका मदद करता है, पर काफ़ी नहीं।', body: `${shelf} मटका इसे घटाकर ${hiHrs(f.pot)} कर देता है।${gap} बंद, सूखी थैली में रखकर इस्तेमाल करें और उन घंटों के लिए फ्रिज का इंतज़ाम करें।` };
      case 'pot-fails': return { head: 'नहीं। फ्रिज ढूँढें।', body: `${shelf} मटका इसे केवल ${hiHrs(f.pot)} तक घटाता है, क्योंकि हवा इतनी गर्म और नम है कि पानी तेज़ी से नहीं उड़ता।${gap} ठंडी जगह के लिए क्लिनिक, दवा की दुकान या पड़ोसी से पूछें।` };
    }
  },
  sure(s) {
    switch (s.outcome) {
      case 'too-cold': return '';
      case 'shelf-ok': return s.shelfWorst ? `अगर आपका कमरा हमारे अनुमान से ज़्यादा गर्म है, तो अलमारी ${hiHrs(s.shelfWorst)} तक ज़्यादा गर्म रह सकती है।${s.measured ? '' : ' थर्मामीटर से नापकर यह साफ़ हो जाएगा।'}` : 'कमरा हमारे अनुमान से ज़्यादा गर्म हो, तब भी अलमारी सीमा से नीचे रहती है।';
      case 'pot-works': return s.worst ? `पक्का नहीं: अगर मटका पूरी तरह गीला न हो और कमरा ज़्यादा गर्म हो, तो ${hiHrs(s.worst)} तक ज़्यादा गर्मी हो सकती है।${s.measured ? '' : ' थर्मामीटर से नापने पर अनुमान बेहतर होगा।'}` : 'मटका पूरी तरह गीला न हो और कमरा ज़्यादा गर्म हो, तब भी तापमान सीमा से नीचे रहता है।';
      default: return `आपके मटके और कमरे के हिसाब से, मटका ${num(s.best)} से ${hiHrs(s.worst)} तक ज़्यादा गर्म रहेगा।`;
    }
  },
  weekTitle: 'अगले 7 दिन',
  replay: (a, b, y) => `दोबारा देखें: ${a} से ${b} ${y}`,
  weekSub: (was, p) => `${p}: ${was ? 'दर्ज मौसम' : 'मौसम के पूर्वानुमान'} के आधार पर हिसाब।`,
  now: 'अभी', hottest: 'सबसे गर्म घंटा',
  humid: (n) => `हवा में नमी ${n}%`, indoorHumid: (n) => `कमरे में नमी ${n}%`,
  onShelf: 'अलमारी में', inPot: 'मटके में', inClayPot: 'मिट्टी के मटके में',
  limitOf: (l) => `सीमा ${l} °C`, shading: 'हल्का रंग: अगर आपका मटका या कमरा अलग हो',
  chartAria: 'हर घंटे अलमारी और मटके का तापमान। हर घंटा पढ़ने के लिए तीर वाले बटन दबाएँ।',
  tipShelf: (d) => `अलमारी में ${d}`, tipPot: (d) => `मटके में ${d}`, span: (a, b) => `${a} से ${b} हो सकता है`,
  waterAt: (t) => `पानी डालने का समय: ${t}।`,
  waterWhy: (l) => `इस मौसम में मटका रोज़ लगभग ${l} लीटर पानी खोता है। रेत सूखने पर ठंडक बंद हो जाती है। चमकीली परत वाला बंद ढक्कन का मर्तबान कभी इस्तेमाल न करें: थाईलैंड के अध्ययन में उससे बिल्कुल ठंडक नहीं मिली।`,
  remind: 'पानी डालने की याद जोड़ें', print: 'मटके का कार्ड छापें',
  icsTitle: 'मटके में पानी डालें', icsText: 'रेत गीली होने तक पानी डालें। कपड़ा गीला करें।',
  cardTitle: 'इंसुलिन के लिए मटका', cardWhere: (p, l) => `${p}। दवा के पर्चे पर लिखी सीमा: ${l} °C`,
  cardSteps: (t) => ['बिना चमकीली परत वाला छोटा मटका बड़े मटके के अंदर रखें। बीच की जगह रेत से भरें।', `रेत गीली करने का समय: ${t}।`, 'इंसुलिन को साफ़, सूखी प्लास्टिक की थैली में अच्छी तरह बंद करके छोटे मटके में रखें।', 'गीले कपड़े से ढकें। बंद ढक्कन न लगाएँ।', 'मटके को छाया में रखें जहाँ हवा चलती हो।'],
  cardFoot: 'जमा हुआ, रंग बदला हुआ या गांठ वाला इंसुलिन फेंक दें। अगर ब्लड शुगर अचानक ज़्यादा हो, तो नर्स या फ़ार्मासिस्ट से पूछें।',
  yearSub: (p, l, s, q) => s === 0 ? `${p}: ${l}° की सीमा के लिए अलमारी कभी ज़्यादा गर्म नहीं हुई।` : `${p}: अलमारी ${hiHrs(s)} ज़्यादा गर्म रही। मटके में, ${q === 0 ? 'एक भी घंटा नहीं' : hiHrs(q)}।`,
  yearLoading: 'साल भर का दर्ज मौसम लोड हो रहा है…',
  monthsCaption: (part) => `महीने के हिसाब से ज़्यादा गर्म घंटे${part ? ' (* महीने का हिस्सा)' : ''}`,
  heatAria: 'पिछले साल के हर घंटे का तापमान। बाएँ और दाएँ तीर से दिन चुनें, Enter से वह हफ़्ता देखें।',
  midnight: 'आधी रात', noon: 'दोपहर', under: '12° कम', hotFrom: (d) => `${d}° से ज़्यादा गर्म`, over: '8° ज़्यादा', pickDay: 'वह हफ़्ता ऊपर देखने के लिए किसी दिन पर दबाएँ।',
  noForecast: 'अभी पूर्वानुमान नहीं है।', again: 'फिर कोशिश करें',
  errOffline: 'आप ऑफ़लाइन हैं और यह जगह अभी सहेजी नहीं गई है।', errReach: 'मौसम सेवा तक नहीं पहुँच सके।',
  errBusy: 'मुफ़्त मौसम सेवा व्यस्त है। एक मिनट रुककर फिर कोशिश करें।', errStatus: (n) => `मौसम सेवा में गड़बड़ी (${n})।`,
  noPlace: 'इस नाम की कोई जगह नहीं मिली। पास का शहर लिखें।', searchDown: 'जगह की खोज काम नहीं कर रही। अपना कनेक्शन जाँचें।',
  here: 'मेरी जगह', finding: 'ढूँढ रहे हैं…', blocked: 'जगह की अनुमति नहीं है। शहर लिखें', noGeo: 'यहाँ उपलब्ध नहीं', myPlace: 'मेरी जगह', thisPlace: 'यह जगह',
  rooms: { thick: 'ईंट या कंक्रीट', tin: 'टिन की छत', shade: 'छायादार खुली जगह' },
  kinds: { works: 'मटका कम से कम 90% गर्म घंटों से बचाता है', helps: 'मटका कुछ हद तक बचाता है', fails: 'मटका 40% से कम बचाता है', none: 'अलमारी ही काफ़ी ठंडी है' },
  wholeYear: 'पूरा साल', play: 'साल चलाकर देखें', pause: 'रोकें',
  world: (w) => `${w.month ? `${w.month} ` : ''}${w.year}${w.warm ? ` का हर घंटा ${w.warm} °C ज़्यादा गर्म होता, तो` : ':'} ${w.all} में से ${w.hot} जगहों पर अलमारी ${w.limit} °C की सीमा के लिए ज़्यादा गर्म। मटका उन घंटों में से कम से कम 90% से बचाता है: ${w.works} जगहें। 40% से कम: ${w.fails} जगहें।`,
  warm: (d) => d === 0 ? 'आज' : `+${d} °C`, warmWorks: (n) => `${n} जगहें`,
  cityHead: ['जगह', 'अलमारी में गर्म घंटे', 'मटके में गर्म घंटे', 'नतीजा'],
  tipHotShelf: (n) => `अलमारी में ${num(n)} गर्म घंटे`, tipHotPot: (n) => `मटके में ${num(n)} गर्म घंटे`, tipOpen: 'पूर्वानुमान देखने के लिए दबाएँ',
  studyHead: ['कहाँ', 'कमरा', 'नमी', 'मटके में नापा गया', 'मॉडल का अनुमान', 'टिप्पणी'], fitted: 'इसी से मिलाया गया।', blind: 'जाँच।', to: (a, b) => `${a} से ${b}`,
  potTitle: 'बड़े मटके के अंदर छोटा मटका, बीच में गीली रेत और अंदर बंद थैली में इंसुलिन',
};

/** Page text by data-t key. English lives in index.html, so the page reads without scripts. */
export const PAGE: Record<'ta' | 'hi', Record<string, string>> = {
  ta: {
    skip: 'பதிலுக்குச் செல்', navWeek: 'இந்த வாரம்', navYear: 'ஆண்டு', navWorld: 'உலகம்', navProof: 'எவ்வளவு உறுதி?',
    question: 'மண்பானை இன்சுலினைப் போதுமான குளிர்ச்சியாக வைக்குமா? உங்கள் ஊர்:', try: 'முயலவும்',
    note: 'AI மொழிபெயர்ப்பு. இன்னும் மருத்துவப் பணியாளர் சரிபார்க்கவில்லை.',
    back: 'இந்த வாரத்துக்குத் திரும்பு', limit: 'மருந்துக் குறிப்புத்தாளில் உள்ள வரம்பு', room: 'அறை', spot: 'பானை இருக்கும் இடம்', still: 'வீட்டுக்குள், காற்றோட்டம் குறைவு', breezy: 'காற்று வீசும் இடம்', thermo: 'இப்போது அறை வெப்பமானி அளவு (இருந்தால்)',
    yearTitle: 'கடந்த ஆண்டின் ஒவ்வொரு மணிநேரமும்', shelf: 'அலமாரியில்', pot: 'மண்பானையில்',
    worldTitle: 'பானை எங்கே உதவுகிறது', leaf30: '30 °C வரம்பு', leaf25: '25 °C வரம்பு', warmTitle: 'உலகம் வெப்பமானால்', warmWhy: 'ஆண்டு முழுவதையும் கணக்கிட்டால், பானை 90% அல்லது அதற்கு மேல் காக்கும் இடங்கள். இது ஓர் எளிய கற்பனைக் கணக்கு: ஒவ்வொரு மணிநேரத்துக்கும் அதே வெப்பம் கூட்டப்படுகிறது, ஈரப்பத விகிதம் மாறாது. இது காலநிலைக் கணிப்பு அல்ல.', table: 'வரைபடத்தை அட்டவணையாகக் காட்டு',
    proofTitle: 'எவ்வளவு உறுதி?', lead: 'பானை மாதிரியில் ஒரே ஓர் எண் மட்டுமே பொருத்தப்பட்டது; அது தாய்லாந்தில் ஓராண்டு அளவீடுகளில் இருந்து எடுக்கப்பட்டது. பிறகு, அது முன்பு பார்க்காத மற்ற ஆய்வுகளைக் கணிக்கச் சொன்னோம்.',
    offTitle: 'எது முடிவை மாற்றலாம்', off1: 'உங்கள் அறை. வானிலைத் தரவு வெளிப்புறத்துக்கானது; அறை வெப்பம் ஒரு மதிப்பீடே. வெப்பமானி அளவை உள்ளிட்டுத் திருத்தலாம்.', off2: 'உங்கள் பானை. மெருகு பூசிய பானை, இறுக்கமான மூடி, உலர்ந்த மணல் ஆகியவை மிகக் குறைவாகவே குளிர்விக்கும். மெருகு பூசாத இரண்டு பானைகள், நடுவில் ஈர மணல், மேலே ஈரத் துணி என்று மாதிரி கருதுகிறது.', off3: 'வெயில். பானை நிழலில் இருப்பதாக மாதிரி கருதுகிறது. நேரடி வெயிலின் வெப்பம் கணக்கில் இல்லை.', off4: 'நிழல் பகுதி நான்கு நிலைகளைக் காட்டுகிறது: அறை 1.5 °C சூடாக அல்லது குளிராக, பானையின் 75% அல்லது முழுவதும் ஈரமாக. இது வாய்ப்புகளின் வரம்பு, நிகழ்தகவு அல்ல.', margin: 'இதற்காக, வரம்புக்கு 1 °C கீழிருந்தே "அதிக வெப்பம்" என்று கணக்கிடுகிறோம்.',
    cantTitle: 'இது சொல்ல முடியாதவை', cant1: 'ஓர் இன்சுலின் குப்பி இன்னும் வேலை செய்யுமா என்பது. இது வெப்பநிலையைக் குறிப்புத்தாளின் வரம்புடன் மட்டுமே ஒப்பிடுகிறது.', cant2: 'உங்கள் மருந்தளவு. செவிலியர், மருத்துவர் அல்லது மருந்தாளரிடம் கேளுங்கள்.', unopened: 'திறக்காத இன்சுலினை 2 முதல் 8 °C வரை குளிர்சாதனப் பெட்டியில் வைக்க வேண்டும். குளிர்சாதனப் பெட்டி இல்லாதபோது, பயன்பாட்டில் உள்ள குப்பி அல்லது பேனாவுக்கு மட்டுமே பானை.', warn: '<strong>சில வழிகாட்டுதல்கள் மண்பானை வேண்டாம் என்கின்றன.</strong> இன்சுலின் மாசுபடக்கூடும் என்பதால் அவற்றைத் தவிர்க்குமாறு கிழக்கு ஆப்பிரிக்க நீரிழிவு ஆய்வுக் குழு (EADSG) கூறுகிறது. பானையே உங்கள் சிறந்த வழி என்றால், இன்சுலினைச் சுத்தமான, மூடிய, உலர்ந்த பையில் வையுங்கள். தண்ணீருக்குள் ஒருபோதும் வைக்காதீர்கள். உங்கள் செவிலியரிடம் சொல்லுங்கள்.',
    foot: 'GenHacks 2026-க்காக உருவாக்கப்பட்டது. இது மருத்துவச் சாதனம் அல்ல. கணக்கு தேவையில்லை; நீங்கள் தட்டச்சு செய்வது எங்கள் சேவையகத்தில் சேமிக்கப்படாது.',
  },
  hi: {
    skip: 'सीधे जवाब पर जाएँ', navWeek: 'यह हफ़्ता', navYear: 'साल', navWorld: 'दुनिया', navProof: 'कितना भरोसा?',
    question: 'क्या मिट्टी का मटका इंसुलिन को काफ़ी ठंडा रखेगा? आपका शहर:', try: 'आज़माएँ',
    note: 'AI से अनुवाद। अभी किसी स्वास्थ्यकर्मी ने जाँच नहीं की है।',
    back: 'इस हफ़्ते पर लौटें', limit: 'दवा के पर्चे पर लिखी सीमा', room: 'कमरा', spot: 'मटका कहाँ रखा है', still: 'घर के अंदर, हवा कम', breezy: 'जहाँ हवा चलती हो', thermo: 'कमरे के थर्मामीटर का तापमान (अगर हो)',
    yearTitle: 'पिछले साल का हर घंटा', shelf: 'अलमारी में', pot: 'मटके में',
    worldTitle: 'मटका कहाँ काम करता है', leaf30: '30 °C सीमा', leaf25: '25 °C सीमा', warmTitle: 'अगर दुनिया और गर्म हो', warmWhy: 'पूरे साल को मिलाकर, वे जगहें जहाँ मटका कम से कम 90% गर्म घंटों से बचाता है। यह एक सरल "अगर ऐसा हो" हिसाब है: हर घंटे में बराबर गर्मी जोड़ी गई है और सापेक्ष नमी वही रखी गई है। यह जलवायु का पूर्वानुमान नहीं है।', table: 'नक्शे को तालिका में दिखाएँ',
    proofTitle: 'कितना भरोसा?', lead: 'मटके के मॉडल में सिर्फ़ एक संख्या मिलाई गई है, जो थाईलैंड में साल भर की नाप से ली गई है। फिर हमने उससे उन अध्ययनों का अनुमान लगवाया जो उसने कभी नहीं देखे थे।',
    offTitle: 'किससे नतीजा बदल सकता है', off1: 'आपका कमरा। मौसम का डेटा बाहर का है, इसलिए कमरे की गर्मी एक अनुमान है। सुधारने के लिए थर्मामीटर का तापमान डालें।', off2: 'आपका मटका। चमकीली परत वाले मटके, बंद ढक्कन और सूखी रेत बहुत कम ठंडक देते हैं। मॉडल मानता है कि बिना परत वाले दो मटके हैं, बीच में गीली रेत और ऊपर गीला कपड़ा।', off3: 'धूप। मॉडल मानता है कि मटका छाया में है। सीधी धूप की गर्मी इसमें नहीं गिनी गई।', off4: 'हल्का रंग चार स्थितियाँ दिखाता है: कमरा 1.5 °C ज़्यादा गर्म या ठंडा, और मटके का 75% या पूरा हिस्सा गीला। यह संभावनाओं का दायरा है, प्रायिकता नहीं।', margin: 'इसी वजह से सीमा से 1 °C नीचे से ही घंटे को "ज़्यादा गर्म" गिना जाता है।',
    cantTitle: 'यह क्या नहीं बता सकता', cant1: 'इंसुलिन की शीशी अब भी असर करती है या नहीं। यह सिर्फ़ तापमान की तुलना पर्चे की सीमा से करता है।', cant2: 'आपकी खुराक के बारे में। अपनी नर्स, डॉक्टर या फ़ार्मासिस्ट से पूछें।', unopened: 'बिना खुला इंसुलिन 2 से 8 °C पर फ्रिज में रखना चाहिए। मटका सिर्फ़ इस्तेमाल हो रही शीशी या पेन के लिए है, जब फ्रिज न हो।', warn: '<strong>कुछ दिशानिर्देश मिट्टी के मटके से मना करते हैं।</strong> ईस्ट अफ़्रीका डायबिटीज़ स्टडी ग्रुप कहता है कि इनसे बचें, क्योंकि इंसुलिन दूषित हो सकता है। अगर मटका ही आपका सबसे अच्छा विकल्प है, तो इंसुलिन को साफ़, बंद, सूखी थैली में रखें, पानी में कभी नहीं, और अपनी नर्स को बताएँ।',
    foot: 'GenHacks 2026 के लिए बनाया गया। यह चिकित्सा उपकरण नहीं है। खाते की ज़रूरत नहीं, और आप जो लिखते हैं वह हमारे किसी सर्वर पर नहीं रखा जाता।',
  },
};

const PACKS = { en, ta, hi };
export type Lang = keyof typeof PACKS;
export const LANGS: Record<Lang, string> = { en: 'English', ta: 'தமிழ்', hi: 'हिन्दी' };
export const packs: Record<Lang, Pack> = PACKS;

/** The words in use. Importers always see the current language. */
export let t: Pack = en;
export function setLang(l: Lang) { t = PACKS[l]; }

/** A link may ask for a language, then the last choice, then the browser's own. */
export function firstLang(query: string, saved: string | null, browser: readonly string[]): Lang {
  const asked = [new URLSearchParams(query).get('lang'), saved, ...browser.map((b) => b.slice(0, 2))];
  return (asked.find((l) => l && Object.hasOwn(PACKS, l)) as Lang) ?? 'en';
}
