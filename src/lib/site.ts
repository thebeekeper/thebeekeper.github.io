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

// Timeline lanes for 2026. from/to are months (0 = start of Jan, 12 = end of Dec); leave them out when there is no known period.
export const LANES: { name: string; role: string; tags: string[]; from?: number; to?: number; placeholder?: boolean }[] = [
  { name: 'Hyperion Racing', role: 'Leadership role, electrical side. Shell Eco-marathon Europe, Poland.', tags: ['Traction inverter research', 'Motor selection with maxon'], from: 0, to: 12 },
  { name: 'Autonomy and sensing team', role: 'Gesture rover, then a Jetson Orin sensor stack.', tags: ['ROS 2 and lidar', '48 V to 12–19 V power'], from: 10, to: 11 },
  { name: 'Own bench', role: 'Personal projects.', tags: [] },
  { name: 'Research assistant', role: '', tags: [], placeholder: true }, // PLACEHOLDER: add role, tags and from/to, then drop `placeholder`
];

// Oldest first. `at` is the position in months, `lane` an index into LANES, `to` a project id.
export const EVENTS: { when: string; at: number; lane: number; f: Field; t: string; to?: string }[] = [
  { when: 'Sep', at: 8.5, lane: 2, f: 'pc', t: 'SD board: 4-bit bus stable at 10 MHz', to: 'esp32-sd-board' },
  { when: 'Nov', at: 10.3, lane: 0, f: 'em', t: 'Horn moved outside the joulemeter', to: 'driver-interface-node' },
  { when: '24 Nov', at: 10.77, lane: 1, f: 'rb', t: 'Gesture rover demoed live', to: 'gesture-rover' },
  { when: 'Dec', at: 11.1, lane: 0, f: 'pw', t: 'Soldering and desoldering workshop' },
  { when: 'Dec', at: 11.85, lane: 0, f: 'pc', t: 'One JST pin order on every Hyperion board' },
];

export const url = (p: string) => (import.meta.env.BASE_URL.replace(/\/$/, '') + p) || '/';
