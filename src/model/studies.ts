import { CALIBRATION, SPOT, steadyPot } from './pot.ts';
import { vapour } from './psychro.ts';

export interface Study {
  place: string;
  source: string;
  url: string;
  room: number;
  rh: number;
  /** Measured pot temperature, or the measured range across devices. */
  measured: [number, number];
  role: 'calibration' | 'test';
  note: string;
}

const DLAB = 'https://d-lab.mit.edu/sites/default/files/inline-files/MIT%20D-Lab%20Clay%20Pot%20Cooler%20Report%202016-2021%2020230113.pdf';

export const STUDIES: Study[] = [
  {
    place: 'Narathiwat, Thailand', source: 'Taerahkun & Sriphrapradang 2022', url: 'https://doi.org/10.1080/07853890.2022.2067355',
    room: CALIBRATION.room, rh: CALIBRATION.rh, measured: [CALIBRATION.pot, CALIBRATION.pot], role: 'calibration',
    note: 'Year average. Sets the one fitted number.',
  },
  {
    place: 'Samanko, Mali', source: 'MIT D-Lab 2021', url: DLAB,
    room: 26.9, rh: 45, measured: [22.2, 22.2], role: 'test',
    note: 'Average, pot-in-pot.',
  },
  {
    place: 'Samanko, Mali, hottest hour', source: 'MIT D-Lab 2021', url: DLAB,
    room: 34.6, rh: 29, measured: [25.8, 25.8], role: 'test',
    note: 'Humidity at the peak was not published. 29% assumes the day’s average moisture.',
  },
  {
    place: 'Khartoum, Sudan', source: 'Ogle et al. 2016', url: 'https://doi.org/10.1111/dme.13194',
    room: 31, rh: 32, measured: [31 - 8.3, 31 - 2.7], role: 'test',
    note: 'Range over every device tested, clay pots and others.',
  },
];

export const predict = (s: Study) => steadyPot(s.room, vapour(s.room, s.rh), 1000, SPOT.still);
