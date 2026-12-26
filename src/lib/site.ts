// Field order follows the resistor code digit: brown 1, red 2, orange 3, yellow 4, green 5, blue 6, violet 7.
export const FIELDS = {
  pc: { n: 'PCB', sig: 'A TDR trace across impedance steps' },
  pw: { n: 'Power', sig: 'Three-phase motor currents' },
  em: { n: 'Embedded', sig: 'A CAN frame on the bus' },
  dg: { n: 'Digital', sig: 'Clock and data on a bus' },
  rf: { n: 'RF', sig: 'A frequency sweep' },
  rb: { n: 'Robotics', sig: 'A lidar range scan' },
  sw: { n: 'Software', sig: 'A build loop' },
} as const;
export type Field = keyof typeof FIELDS;
export const FIELD_KEYS = Object.keys(FIELDS) as Field[];

export const LINKS = {
  linkedin: 'https://www.linkedin.com/in/anas-tamer-006906342',
  github: 'https://github.com/thebeekeper',
  cv: '', // PLACEHOLDER: put the PDF in public/ and set e.g. '/anas-tamer-cv.pdf'
  email: '', // PLACEHOLDER: set the address to show the click-to-copy email
};

export const url = (p: string) => (import.meta.env.BASE_URL.replace(/\/$/, '') + p) || '/';
