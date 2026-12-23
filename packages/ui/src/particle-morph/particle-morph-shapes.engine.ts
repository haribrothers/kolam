// The two shapes Kolam's particles know by themselves: a lotus and an oil lamp, each drawn for this
// as one flat silhouette with gaps where its parts meet, so it reads at once in dots alone.

const svg = (inside: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">${inside}</svg>`;

/** One petal from its foot to its tip, leaning `turn` degrees. */
const petal = (turn: number, long: number, wide: number) => {
  const tip = 92 - long;
  return `<path transform="rotate(${turn} 60 92)" d="M60 92C${60 - wide * 1.15} ${92 - long * 0.3} ${60 - wide} ${tip + long * 0.26} 60 ${tip}C${60 + wide} ${tip + long * 0.26} ${60 + wide * 1.15} ${92 - long * 0.3} 60 92Z"/>`;
};
/** The petals from the front one back, each pair a little lower and further out. */
const rows = [
  petal(0, 70, 17),
  petal(-31, 66, 15) + petal(31, 66, 15),
  petal(-58, 60, 13) + petal(58, 60, 13),
  petal(-82, 53, 9) + petal(82, 53, 9),
];
const cut = (row: number) =>
  `<mask id="m${row}"><path fill="#fff" d="M-20-20h160v160H-20z"/><g stroke="#000" stroke-width="4.5">${rows.slice(0, row).join("")}</g></mask>`;

export const lotusShape = svg(
  `${rows.map((row, i) => `${i ? cut(i) : ""}<g${i ? ` mask="url(#m${i})"` : ""}>${row}</g>`).join("")}<path d="M26 101C44 107 76 107 94 101L90 105C74 111 46 111 30 105ZM42 112C54 115 66 115 78 112L74 115C66 117.500 54 117.500 46 115Z"/>`,
);

export const lampShape = svg(
  // The flame with a brighter heart, the dish, the turned stem and the foot.
  `<path fill-rule="evenodd" d="M60 3C66 14 73 21 73 30A13 13 0 0 1 47 30C47 21 54 14 60 3ZM60 20C57 25 55 28 55 32A5 5 0 0 0 65 32C65 28 63 25 60 20Z"/><path d="M20 47H100C98 60 84 68 69 70H51C36 68 22 60 20 47Z"/><path d="M51 73H69L66 79H54Z"/><path d="M55 82H65C64 86 69 87 69 91C69 95 64 96 65 100H55C56 96 51 95 51 91C51 87 56 86 55 82Z"/><path d="M53 103H67C70 108 84 109 90 116H30C36 109 50 108 53 103Z"/>`,
);
