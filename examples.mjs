// CHIS19. Mackay et al. (2026), https://doi.org/10.1594/PANGAEA.993067,
// CC BY 4.0. Converted to centimetres and 1950 minus signed calendar year.
export const examples = [
  {
    minRate: 5,
    maxRate: 70,
    hiatus: 1100,
    probe: 77.5,
    records: [
      { name: 'Birch A', depth: 20, lo: 317, hi: 543 },
      { name: 'Pollen A', depth: 37.5, lo: 1532, hi: 1688 },
      { name: 'Birch B', depth: 37.5, lo: 1058, hi: 1281 },
      { name: 'Plant', depth: 55, lo: 1390, hi: 1527 },
      { name: 'Lily', depth: 76.75, lo: 2010, hi: 2303 },
      { name: 'Herb', depth: 76.75, lo: 2153, hi: 2487 },
      { name: 'Pollen B', depth: 78, lo: 3167, hi: 3336 },
    ],
  },
  {
    minRate: 10,
    maxRate: 20,
    hiatus: 0,
    probe: 15,
    records: [
      { name: 'A', depth: 0, lo: 420, hi: 490 },
      { name: 'B', depth: 10, lo: 100, hi: 150 },
      { name: 'C', depth: 20, lo: 300, hi: 325 },
      { name: 'D', depth: 30, lo: 488, hi: 500 },
    ],
  },
]
