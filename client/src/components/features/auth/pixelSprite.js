// Pixel-art sprite data for the login character.
//
// The body is a 32x32 character map (one letter per pixel, "." = transparent).
// The eyes are NOT part of the map: they are drawn separately so the pupils
// can move. Everything here is plain data, so the art can be edited without
// touching any component code.

export const GRID = 32

export const PALETTE = {
  K: "#17131d", // hair + hoodie
  H: "#332c3d", // hair / hoodie highlight
  O: "#2a2433", // hoodie folds + drawstrings
  S: "#e7a679", // skin
  D: "#c9855c", // skin shadow
  E: "#eef0f6", // earring
  M: "#5a2e2a", // mouth
  B: "#17131d", // brows + upper lids
}

const BODY = [
  "..........KKKKKKKKKKKK..........", // 0
  "........KKKKKHKKKKKKHKKKK.......", // 1
  "......KKKKKKKKKKKKKKKKKKKKK.....", // 2
  ".....KKKHKKKKKKKKKKKKKKHKKKK....", // 3
  "....KKKKKKKKKKKKKKKKKKKKKKKKK...", // 4
  "....KKKKKKKKKKKKKKKKKKKKKKKKKK..", // 5
  "...KKKKKKKKKKKKKKKKKKKKKKKKKKK..", // 6
  "...KKKKKKKKKKKKKKKKKKKKKKKKKKK..", // 7
  "...KKKKKKKKKKKKKKKKKKKKKKKKKKKK.", // 8
  "...KKKKKKKKKKKKKKKKKKKKKKKKKKK..", // 9
  "....KKKKKSSKKKKKSSSKKKKSSKKKK...", // 10
  "....KKKKSSSSSKKSSSSSSKSSSSKKK...", // 11
  ".....KKKSSSSSSSSSSSSSSSSKKK.....", // 12
  ".....KKKSSSSSSSSSSSSSSSSKKK.....", // 13
  "......SSSSSSSSSSSSSSSSSSSS......", // 14
  "......SDSSSSSSSSSSSSSSSSDS......", // 15
  "......SDSSSSSSSSSSSSSSSSDS......", // 16
  ".......SSSSSSSSSSSSSSSSSS.......", // 17
  ".......ESSSSSSSSSSSSSSSS........", // 18
  "........SSSSSSSSSSSSSSSS........", // 19
  "........DSSSSSSSSSSSSSSD........", // 20
  ".........DSSSSSSSSSSSSD.........", // 21
  "..........DSSSSSSSSSSD..........", // 22
  "...........DDSSSSSSDD...........", // 23
  "..........KKDDSSSSDDKK..........", // 24
  "........KKKKKDDSSDDKKKKK........", // 25
  ".....KKKKKKKKKKKKKKKKKKKKKK.....", // 26
  "...KKKKKKKKKKKKKKKKKKKKKKKKKK...", // 27
  "..KKKKKKKKKKKKKKKKKKKKKKKKKKKK..", // 28
  ".KKKKKKKKKKKKKKKKKKKKKKKKKKKKKK.", // 29
  "KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK", // 30
  "KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK", // 31
]

// Small hand-placed details painted on top of the map: [x, y, w, letter].
const DETAILS = [
  // brows: one flat row each, leaving a skin row above the lids
  [9, 12, 6, "B"],
  [17, 12, 6, "B"],
  // upper lids
  [9, 14, 6, "B"],
  [17, 14, 6, "B"],
  // nose + mouth
  [15, 18, 2, "D"],
  [14, 21, 4, "M"],
  // hood folds and drawstrings
  [9, 26, 1, "O"],
  [22, 26, 1, "O"],
  [7, 27, 2, "H"],
  [23, 27, 2, "H"],
  [13, 27, 1, "O"],
  [13, 28, 1, "O"],
  [13, 29, 1, "O"],
  [13, 30, 1, "O"],
  [18, 27, 1, "O"],
  [18, 28, 1, "O"],
  [18, 29, 1, "O"],
  [18, 30, 1, "O"],
]

// Merges each row into horizontal runs of one colour, so the SVG has a few
// dozen <rect>s instead of a thousand.
function buildRuns() {
  const grid = BODY.map((row, y) => {
    if (row.length !== GRID) {
      throw new Error(`pixelSprite: row ${y} is ${row.length} wide, expected ${GRID}`)
    }
    return row.split("")
  })
  for (const [x, y, w, letter] of DETAILS) {
    for (let i = 0; i < w; i += 1) grid[y][x + i] = letter
  }

  const runs = []
  grid.forEach((cells, y) => {
    let start = 0
    for (let x = 1; x <= GRID; x += 1) {
      if (x === GRID || cells[x] !== cells[start]) {
        const letter = cells[start]
        if (letter !== ".") {
          runs.push({ x: start, y, w: x - start, fill: PALETTE[letter] })
        }
        start = x
      }
    }
  })
  return runs
}

export const SPRITE_RUNS = buildRuns()

// Eye sockets: 6 wide x 3 tall, one pixel of sclera margin on every side.
// `left` is the socket's first column; the pupil is 2 pixels wide.
export const EYES = {
  top: 15,
  width: 6,
  height: 3,
  pupilWidth: 2,
  sclera: "#f6f3f8",
  pupil: "#0e0b12",
  lids: "#e7a679", // skin colour, painted over the eye while blinking
  left: { x: 9 },
  right: { x: 17 },
}
