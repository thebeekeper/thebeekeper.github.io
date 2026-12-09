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

export const TEAMS = [
  {
    name: 'Hyperion Racing', when: 'Shell Eco-marathon, since Jan 2026',
    text: "Leadership role on the electrical side, running sub-teams that build the car's boards and electronics. Competing at Shell Eco-marathon Europe in Poland.",
    items: ["Driver Interface Node: the car's CAN driver-input board", 'Traction inverter research: FOC, current sensing, motor selection with sponsor maxon', 'Team-wide connector standard (Qwiic pin order) across every board'],
  },
  {
    name: 'Autonomy and sensing team', when: 'Nov 2026',
    text: 'Gesture-driven rover with lidar obstacle avoidance on ROS 2, heading for a Jetson Orin-based sensor stack (ZED X, Ouster OS1) on the team vehicle.',
    items: ['Lidar processing and ROS 2 structure', '48 V to 12–19 V power for the ZED Box sensor stack'],
  },
  {
    name: 'Research assistant', when: 'Add dates', placeholder: true,
    text: 'Add your RA role here: lab or supervisor, the question you worked on, and one result.',
    items: [],
  },
  {
    name: 'Engineering club', when: 'Workshops',
    text: 'Teaching hands-on skills to students who have never held an iron.',
    items: ['Soldering and desoldering workshop (Dec 2026)', 'MECC 2026: line-following robot workshop for high-school students, including LiPo charging safety'],
  },
];

export const LOG: [string, Field, string][] = [
  ['Dec 2026', 'pc', 'Every Hyperion board now uses one JST pin order: GND, power, then signals.'],
  ['24 Nov 2026', 'rb', 'Gesture rover demoed live. Lidar stop and avoid worked indoors.'],
  ['Nov 2026', 'em', 'Pulled the horn off the Driver Interface Node so it stays outside the joulemeter.'],
  ['Sep 2026', 'pc', 'SD board: 4-bit bus stable at 10 MHz after a reformat. CRC errors at 15 and 20 MHz.'],
  ['Sep 2026', 'rf', 'Bought a NanoVNA-H. First sweeps.'],
];

export const url = (p: string) => (import.meta.env.BASE_URL.replace(/\/$/, '') + p) || '/';
