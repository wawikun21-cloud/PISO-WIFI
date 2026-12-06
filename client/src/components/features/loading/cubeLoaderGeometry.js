// Pure geometry for the cube loader. No React, no DOM: numbers in, SVG path
// strings out, so it can be tested and reasoned about on its own.
//
// The shape is a 3x3x3 block of cells with the 8 corner cells removed. That is
// the same as three square plates crossing at right angles, and every face of
// the block then shows a "plus" outline.
//
// Two numbers morph it:
//   arm     - how far the left/right/front/back arms stick out of the core
//   stretch - how far the top/bottom arms stick out of the core
// arm = 0 and stretch = 0 is a small cube, arm = 0 and stretch > 0 is a tall
// bar, and arm = 1 and stretch = 1 is the full lattice.

const CORE_HALF_WIDTH = 0.5
// Cells thinner than this are treated as missing so they cannot flicker as
// hairline slivers while the arms retract to nothing.
const MIN_CELL_WIDTH = 0.03
const CELLS_PER_AXIS = 3
const CENTER_CELL = 1

// Edge e of a face runs from corner e to corner e + 1. These are the in-plane
// directions that point away from the face across each edge.
const EDGE_DIRECTIONS = [
  { axisOffset: 2, step: -1 },
  { axisOffset: 1, step: 1 },
  { axisOffset: 2, step: 1 },
  { axisOffset: 1, step: -1 },
]

function buildGridLines(arm) {
  return [
    -(CORE_HALF_WIDTH + arm),
    -CORE_HALF_WIDTH,
    CORE_HALF_WIDTH,
    CORE_HALF_WIDTH + arm,
  ]
}

function shiftCell(cell, axis, step) {
  const shifted = [...cell]
  shifted[axis] += step
  return shifted
}

function createPresenceCheck(grids) {
  // A cell exists when it is inside the 3x3x3 block, is not a corner (at least
  // one index is the center) and has real thickness on every axis.
  return (cell) => {
    if (!cell.every((index) => index >= 0 && index < CELLS_PER_AXIS)) {
      return false
    }
    if (!cell.some((index) => index === CENTER_CELL)) {
      return false
    }
    return cell.every(
      (index, axis) =>
        grids[axis][index + 1] - grids[axis][index] > MIN_CELL_WIDTH
    )
  }
}

function buildFaceCorners(grids, cell, axis, sign) {
  const axisB = (axis + 1) % 3
  const axisC = (axis + 2) % 3
  const facePosition = grids[axis][cell[axis] + (sign > 0 ? 1 : 0)]
  const b = [grids[axisB][cell[axisB]], grids[axisB][cell[axisB] + 1]]
  const c = [grids[axisC][cell[axisC]], grids[axisC][cell[axisC] + 1]]

  return [
    [b[0], c[0]],
    [b[1], c[0]],
    [b[1], c[1]],
    [b[0], c[1]],
  ].map(([bValue, cValue]) => {
    const point = [0, 0, 0]
    point[axis] = facePosition
    point[axisB] = bValue
    point[axisC] = cValue
    return point
  })
}

// An edge is drawn only where the surface really bends or ends. An edge
// between two flat faces that continue each other is just a seam: skip it.
function isVisibleEdge(cell, axis, sign, edgeIndex, isPresent) {
  const { axisOffset, step } = EDGE_DIRECTIONS[edgeIndex]
  const neighbor = shiftCell(cell, (axis + axisOffset) % 3, step)

  if (isPresent(shiftCell(neighbor, axis, sign))) {
    return true // inner corner
  }
  return !isPresent(neighbor) // outer corner, otherwise a flat seam
}

export function buildFaces({ arm, stretch }) {
  const grids = [
    buildGridLines(arm),
    buildGridLines(arm),
    buildGridLines(stretch),
  ]
  const isPresent = createPresenceCheck(grids)
  const faces = []

  for (let i = 0; i < CELLS_PER_AXIS; i += 1) {
    for (let j = 0; j < CELLS_PER_AXIS; j += 1) {
      for (let k = 0; k < CELLS_PER_AXIS; k += 1) {
        const cell = [i, j, k]
        if (!isPresent(cell)) {
          continue
        }
        for (let axis = 0; axis < 3; axis += 1) {
          for (const sign of [-1, 1]) {
            if (isPresent(shiftCell(cell, axis, sign))) {
              continue // hidden inside the shape
            }
            const normal = [0, 0, 0]
            normal[axis] = sign
            faces.push({
              normal,
              corners: buildFaceCorners(grids, cell, axis, sign),
              visibleEdges: [0, 1, 2, 3].map((edgeIndex) =>
                isVisibleEdge(cell, axis, sign, edgeIndex, isPresent)
              ),
            })
          }
        }
      }
    }
  }

  return faces
}

function formatPoint([x, y]) {
  return `${x.toFixed(3)} ${y.toFixed(3)}`
}

// Orthographic camera that spins around the vertical (z) axis and looks down
// at `elevation` radians. Returns faces ordered back to front so that drawing
// them in order lets nearer faces cover farther ones (painter's algorithm).
export function projectFaces(faces, { angle, elevation, scale }) {
  const cosAngle = Math.cos(angle)
  const sinAngle = Math.sin(angle)
  const cosElevation = Math.cos(elevation)
  const sinElevation = Math.sin(elevation)

  const projected = []
  for (const face of faces) {
    const [nx, ny, nz] = face.normal
    const turnedNormalY = nx * sinAngle + ny * cosAngle
    const facingCamera = -turnedNormalY * cosElevation + nz * sinElevation
    if (facingCamera <= 1e-6) {
      continue // back faces are always hidden behind front faces
    }

    let depthSum = 0
    const points = face.corners.map(([x, y, z]) => {
      const turnedX = x * cosAngle - y * sinAngle
      const turnedY = x * sinAngle + y * cosAngle
      depthSum += turnedY * cosElevation - z * sinElevation
      return [
        turnedX * scale,
        -(turnedY * sinElevation + z * cosElevation) * scale,
      ]
    })

    projected.push({ points, depth: depthSum / points.length, face })
  }

  return projected
    .sort((a, b) => b.depth - a.depth)
    .map(({ points, face }) => ({
      fillPath: `M${points.map(formatPoint).join("L")}Z`,
      edgePath: points
        .map((point, index) =>
          face.visibleEdges[index]
            ? `M${formatPoint(point)}L${formatPoint(points[(index + 1) % 4])}`
            : ""
        )
        .join(""),
    }))
}
