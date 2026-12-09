import { projects, zones, type ZoneId } from '@/data/portfolio'

/** World palette. Colours are literal sRGB: the renderer runs without tone mapping. */
export const palette = {
  // terrain
  grass: '#8dbb55',
  grassDark: '#78a646',
  grassLight: '#a3cc63',
  bladeBase: '#5f9436',
  bladeTip: '#bfdd6c',
  sand: '#e9b982',
  sandDark: '#d9a66c',
  tile: '#dccbab',
  tileLight: '#e6d7ba',
  tileDark: '#cdb994',
  grout: '#bfa987',
  tileEdge: '#a98f6a',
  cliff: '#b7895a',
  waterDeep: '#3b9ac0',
  waterShallow: '#86d6dc',
  foam: '#eefbfb',
  // props
  coral: '#ff6b57',
  teal: '#2fa89a',
  mustard: '#f2b134',
  navy: '#1e2a44',
  cream: '#f7f3ec',
  slate: '#5d6577',
  ink: '#0d0f14',
  wood: '#c99a66',
  woodDark: '#8f6a45',
  trunk: '#8b6a4a',
  birchTrunk: '#e9e4d8',
  leafOak: '#5fae5a',
  leafOakLight: '#7cc46a',
  leafCherry: '#f3a3c2',
  leafCherryLight: '#f7bdd3',
  leafBirch: '#a9d16a',
  iron: '#4f4660',
  lamp: '#ffd85c',
  lavender: '#c4a6f2',
  lavenderDark: '#a98be0',
  paint: '#6f5236',
  // Hot Wheels
  track: '#ff7a1a',
  trackDark: '#d9600f',
  rail: '#2563eb',
  chevron: '#ffd600',
}

/** `?spawn=x,z` starts the car elsewhere (debugging the far corners of the island). */
const spawn = new URLSearchParams(window.location.search).get('spawn')?.split(',').map(Number)
export const START = spawn && spawn.length === 2 && spawn.every(Number.isFinite) ? { x: spawn[0], z: spawn[1], heading: 0 } : { x: 0, z: 8, heading: 0 }

/** Camera offset from the car. Fixed angle, never rotates. */
export const CAMERA_OFFSET = { x: -15, y: 22, z: 18 }
/** In-plane rotation that makes ground text read horizontally from the camera. */
export const GROUND_TEXT_ROT = -Math.atan2(-CAMERA_OFFSET.x, CAMERA_OFFSET.z)

/** The ground map covers a WORLD × WORLD metre square centred on the origin. */
export const WORLD = 200
export const HALF = WORLD / 2
/** Island: rounded square. Beyond it is water. */
export const ISLAND = { half: 100, radius: 34, beach: 5 }
/** Invisible walls so nobody drives into the sea. */
export const BOUNDS = 96

export const zoneById = Object.fromEntries(zones.map((z) => [z.id, z])) as Record<ZoneId, (typeof zones)[number]>

/** Tiled plaza radius per area, metres. */
export const PLAZA_RADIUS: Record<ZoneId, number> = {
  home: 17,
  about: 13,
  experience: 15,
  projects: 26,
  contact: 12,
  blog: 12,
  playground: 15,
}
export const PATH_WIDTH: Record<ZoneId, number> = {
  home: 0,
  about: 6.5,
  experience: 6.5,
  projects: 9,
  contact: 6.5,
  blog: 6,
  playground: 6,
}

/** Project billboards: a gentle arc at the far end of the world. */
export const billboards = projects.map((p, i) => {
  const n = projects.length
  const t = (i - (n - 1) / 2) / ((n - 1) / 2) // -1..1
  const cx = zoneById.projects.center[0]
  const cz = zoneById.projects.center[1]
  return {
    id: p.id,
    index: p.index,
    title: p.title,
    kicker: p.kicker,
    x: cx + t * 30,
    z: cz - 10 + Math.abs(t) * 8,
    /** Face the home side. */
    yaw: -t * 0.35,
  }
})

/** How close the car must be to a billboard to focus it. */
export const BILLBOARD_FOCUS_RADIUS = 7.5

/* ---------- Hot Wheels stunt park (inside the playground) ---------- */

const PG = zoneById.playground.center
/** Park-local offsets → world. +x east, +z south (toward the camera). Lanes run north. */
const at = (x: number, z: number): [number, number] => [PG[0] + x, PG[1] + z]

export const stuntPark = {
  /**
   * Loop in the YZ plane, entered from the south at `bottom`. It is a helix: over one turn the track
   * shifts `shift` metres east, so the descending side lands beside the entry lane instead of on it.
   */
  loop: { bottom: at(4, -4), radius: 5.5, width: 5, shift: 6 },
  /** Wedge rising northwards from `base` to `height` over `length`. */
  jump: { base: at(18, 8), length: 9, height: 2.8, width: 5 },
  /** Ring to fly through after the jump. */
  hoop: { center: at(18, -12), y: 5.2, radius: 2.8 },
  /** Quarter pipe along the south edge, facing north: drive south into it. */
  pipe: { edge: at(-12, 20), radius: 4.5, length: 24 },
  /** Orange pads that fling the car north. */
  boosters: [
    { center: at(4, 16), length: 6, width: 5 },
    { center: at(18, 18), length: 6, width: 5 },
  ],
  bowling: { lane: at(-19, 8), pins: at(-19, 14), ball: at(-19, 1) },
  bricks: at(-6, -22),
  /** Where the painted PLAYGROUND label goes (the default south-edge spot is under the pipe). */
  label: at(12, 24),
  /** Camera pulls back by this factor inside the playground so the loop and hoop stay in frame. */
  cameraZoom: 1.35,
  /** Trees and rocks stay out of this circle. */
  clearRadius: 36,
}
/** Speed a booster pad sets, m/s. Enough for the loop without holding Shift. */
export const BOOST_PAD_SPEED = 34
