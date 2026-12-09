import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { RigidBody, RoundCuboidCollider, useBeforePhysicsStep, useRapier, type RapierRigidBody } from '@react-three/rapier'
import { CoefficientCombineRule } from '@dimforge/rapier3d-compat'
import { input } from '@/lib/input'
import { audio } from '@/lib/audio'
import { carState, useAppStore } from '@/store/useAppStore'
import { BOOST_PAD_SPEED, START, palette, stuntPark } from './layout'
import { themeState } from './theme'

/**
 * Arcade car. One dynamic body, free to rotate, kept upright by hand:
 * every physics step a ray from the centre along the body's own "down" finds
 * the surface under the wheels. Throttle pushes along that surface, grip
 * removes sideways velocity, and the angular velocity is set directly to
 * (steering about the body's up) + (a torque that turns the body's up toward
 * the surface normal, or world up when airborne). That is what lets it climb
 * ramps, ride the loop upside down and land on its wheels. Wheels are visual.
 */

const ACCEL = 48 // N, against a ~4 kg chassis
const BOOST = 1.5
const REVERSE = 0.6
const MAX_SPEED = 21 // m/s
const STEER_RATE = 2.6 // rad/s at low speed
const GRIP = 0.88 // fraction of lateral velocity removed per step
const DRAG = 0.99
const AIR_DRAG = 0.999
const AIR_STEER = 0.35
const AIR_CONTROL = 0.12
const PAD_BOOST_MS = 2600 // after a booster pad the car keeps boost-level speed this long
const PAD_COOLDOWN_MS = 600
const STEP = 1 / 60

const BODY = { w: 1.7, h: 0.6, l: 2.8 }
const WHEEL = { r: 0.42, w: 0.4, x: 0.9, zFront: 0.9, zBack: -0.92 }
/** Collider half height; the box reaches down to the wheel contact so there is no wheel physics. */
const HALF_H = BODY.h / 2 + 0.42
/** Ground probe length from the centre along the body's down. */
const PROBE = HALF_H + 0.6
const WORLD_UP = new THREE.Vector3(0, 1, 0)

export function Car() {
  const body = useRef<RapierRigidBody>(null)
  const chassis = useRef<THREE.Group>(null)
  const wheels = useRef<(THREE.Mesh | null)[]>([])
  const frontPivots = useRef<(THREE.Group | null)[]>([])
  const resetCount = useAppStore((s) => s.resetCount)
  const { world, rapier } = useRapier()
  // Dev only: lets headless tests cast rays and read physics state.
  useEffect(() => {
    if (import.meta.env.DEV) Object.assign(window, { __world: world, __rapier: rapier })
  }, [world, rapier])

  const fwd = useMemo(() => new THREE.Vector3(), [])
  const right = useMemo(() => new THREE.Vector3(), [])
  const up = useMemo(() => new THREE.Vector3(), [])
  const normal = useMemo(() => new THREE.Vector3(), [])
  const tangent = useMemo(() => new THREE.Vector3(), [])
  const axis = useMemo(() => new THREE.Vector3(), [])
  const angvel = useMemo(() => new THREE.Vector3(), [])
  const surfRate = useMemo(() => new THREE.Vector3(), [])
  const fwdT = useMemo(() => new THREE.Vector3(), [])
  /** Feed-forward angular velocity: how fast the surface under the car is turning. Persists across steps. */
  const ff = useMemo(() => new THREE.Vector3(), [])
  const prevNormal = useRef(new THREE.Vector3(0, 1, 0))
  const prevGrounded = useRef(false)
  /** Velocity we set last step; the difference to what the solver returns is the collision impulse. */
  const expected = useRef(new THREE.Vector3())
  const hadExpected = useRef(false)
  const trackT = useMemo(() => new THREE.Vector3(), [])
  const vel = useMemo(() => new THREE.Vector3(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const ray = useMemo(() => new rapier.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }), [rapier])

  const steer = useRef(0)
  const yawRate = useRef(0)
  const wheelSpin = useRef(0)
  const padBoostUntil = useRef(0)
  const padCooldownUntil = useRef(0)
  const airTime = useRef(0)
  const takeoff = useRef(new THREE.Vector3())
  const inverted = useRef(false)
  const prevHoopDz = useRef(1)
  const stunts = useRef({ jumps: 0, bestAir: 0, longest: 0, loops: 0, hoops: 0 })

  const headMats = useRef<(THREE.MeshStandardMaterial | null)[]>([])
  const spot = useRef<THREE.SpotLight>(null)
  const spotTarget = useMemo(() => new THREE.Object3D(), [])

  // Teleport back to the start on reset.
  useEffect(() => {
    const b = body.current
    if (!b) return
    b.setTranslation({ x: START.x, y: 0.9, z: START.z }, true)
    b.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true)
    b.setLinvel({ x: 0, y: 0, z: 0 }, true)
    b.setAngvel({ x: 0, y: 0, z: 0 }, true)
    airTime.current = 0
    inverted.current = false
    padBoostUntil.current = 0
    hadExpected.current = false
  }, [resetCount])

  useBeforePhysicsStep(() => {
    const b = body.current
    if (!b) return
    const store = useAppStore.getState()

    const rot = b.rotation()
    q.set(rot.x, rot.y, rot.z, rot.w)
    fwd.set(0, 0, -1).applyQuaternion(q)
    right.set(1, 0, 0).applyQuaternion(q)
    up.set(0, 1, 0).applyQuaternion(q)
    const t = b.translation()

    // --- ground probe, along the body's own down so it also works upside down in the loop ---
    ray.origin.x = t.x
    ray.origin.y = t.y
    ray.origin.z = t.z
    ray.dir.x = -up.x
    ray.dir.y = -up.y
    ray.dir.z = -up.z
    const hit = world.castRayAndGetNormal(ray, PROBE, true, undefined, undefined, undefined, b)
    const grounded = hit !== null
    if (hit) normal.set(hit.normal.x, hit.normal.y, hit.normal.z)
    else normal.copy(WORLD_UP)
    // A probe that starts inside geometry reports a zero normal: treat the surface as level under the car.
    if (normal.lengthSq() < 0.5) normal.copy(up)
    if (normal.dot(up) < 0) normal.negate()

    const now = performance.now()
    const padBoost = now < padBoostUntil.current
    const boosting = input.boost || padBoost
    const drive = store.started ? input.forward : 0
    const turn = store.started ? input.turn : 0

    // --- velocities ---
    const lv = b.linvel()
    vel.set(lv.x, lv.y, lv.z)
    // Collision sound: a big jump between the velocity we set and what came back means the solver hit something.
    if (hadExpected.current) {
      const dvx = vel.x - expected.current.x
      const dvz = vel.z - expected.current.z
      const dvy = Math.max(0, vel.y - expected.current.y) // upward pushes only; gravity is expected
      const dv = Math.hypot(dvx, dvz) + dvy * 0.5
      if (dv > 2.5) audio.impact((dv - 2.5) / 14)
    }
    const forwardSpeed = vel.dot(fwd)
    const lateral = vel.dot(right)
    const speed = vel.length()

    // On walls and ceilings (the loop is a helix) the rails steer the car; grip would fight them.
    const steep = Math.abs(normal.y) < 0.6
    if (grounded) {
      // Grip, then drag and braking on the part of the velocity that runs along the surface.
      vel.addScaledVector(right, -lateral * (steep ? 0.12 : GRIP))
      let vn = vel.dot(normal)
      if (steep && vn > 0) vn = 0
      tangent.copy(vel).addScaledVector(normal, -vn)
      tangent.multiplyScalar(input.brake ? 0.9 : padBoost ? 0.998 : DRAG)
      vel.copy(tangent).addScaledVector(normal, vn)
    } else {
      vel.x *= AIR_DRAG
      vel.z *= AIR_DRAG
    }

    // --- loop assist: a Hot Wheels track holds the car in its channel; this does the same for the helix.
    // theta runs 0 → 2π from the entry at the bottom; the centreline shifts east with it.
    const L = stuntPark.loop
    const bx = L.bottom[0]
    const bz = L.bottom[1]
    let onLoop = false
    let theta = 0
    if (grounded && t.y > 1 && Math.abs(t.z - bz) < L.radius + 1 && t.x > bx - L.width / 2 - 1 && t.x < bx + L.shift + L.width / 2 + 1) {
      theta = Math.atan2(-(t.z - bz), L.radius - t.y)
      if (theta < 0) theta += Math.PI * 2
      onLoop = true
      const xc = bx + (L.shift * theta) / (Math.PI * 2)
      const along = Math.hypot(vel.y, vel.z)
      const vxDesired = (L.shift * along) / (Math.PI * 2 * L.radius)
      vel.x += ((xc - t.x) * 3 + (vxDesired - vel.x)) * 0.25
    }

    // --- booster pads: fling the car north at pad speed ---
    if (grounded && now > padCooldownUntil.current && fwd.z < -0.5) {
      for (const pad of stuntPark.boosters) {
        if (Math.abs(t.x - pad.center[0]) < pad.width / 2 && Math.abs(t.z - pad.center[1]) < pad.length / 2) {
          tangent.copy(fwd).addScaledVector(normal, -fwd.dot(normal))
          if (tangent.lengthSq() < 1e-6) tangent.copy(fwd)
          tangent.normalize()
          vel.copy(tangent).multiplyScalar(Math.max(BOOST_PAD_SPEED, forwardSpeed))
          padBoostUntil.current = now + PAD_BOOST_MS
          padCooldownUntil.current = now + PAD_COOLDOWN_MS
          store.showToast('BOOST')
          audio.chime('boost')
          break
        }
      }
    }
    b.setLinvel({ x: vel.x, y: vel.y, z: vel.z }, true)
    expected.current.copy(vel)
    expected.current.y -= 22 * STEP // gravity over one step
    hadExpected.current = true

    // --- throttle, along the surface when grounded, a little air control otherwise ---
    if (drive !== 0 && !input.brake) {
      const limit = drive > 0 ? MAX_SPEED * (boosting ? BOOST : 1) : MAX_SPEED * REVERSE
      if (Math.abs(forwardSpeed) < limit || Math.sign(forwardSpeed) !== Math.sign(drive)) {
        if (grounded) tangent.copy(fwd).addScaledVector(normal, -fwd.dot(normal))
        else tangent.set(fwd.x, 0, fwd.z)
        if (tangent.lengthSq() > 1e-6) {
          tangent.normalize()
          const f = ACCEL * drive * (drive > 0 && boosting ? BOOST : 1) * (drive < 0 ? REVERSE : 1) * (grounded ? 1 : AIR_CONTROL)
          b.applyImpulse({ x: tangent.x * f * STEP, y: tangent.y * f * STEP, z: tangent.z * f * STEP }, true)
          expected.current.addScaledVector(tangent, (f * STEP) / b.mass())
        }
      }
    }

    // --- steering about the body's up, plus righting toward the surface normal (world up in the air) ---
    const speedFactor = Math.min(1, speed / 4) * (1 - Math.min(0.55, speed / 40))
    const dir = forwardSpeed < -0.5 ? -1 : 1
    let targetYaw = -turn * STEER_RATE * speedFactor * dir * (grounded ? 1 : AIR_STEER)
    if (onLoop) {
      // Nose along the helix tangent: d/dθ of (shift·θ/2π, r − r cos θ, −r sin θ).
      trackT.set(L.shift / (Math.PI * 2), L.radius * Math.sin(theta), -L.radius * Math.cos(theta)).normalize()
      fwdT.copy(fwd).addScaledVector(normal, -fwd.dot(normal)).normalize()
      const signed = Math.atan2(axis.crossVectors(fwdT, trackT).dot(normal), fwdT.dot(trackT))
      targetYaw = signed * 6
    } else if (grounded && steep && speed > 4) {
      // Where the rails push the car sideways, turn the nose toward the direction of travel.
      tangent.copy(vel).addScaledVector(normal, -vel.dot(normal))
      if (tangent.lengthSq() > 1) {
        tangent.normalize()
        fwdT.copy(fwd).addScaledVector(normal, -fwd.dot(normal)).normalize()
        const signed = Math.atan2(axis.crossVectors(fwdT, tangent).dot(normal), fwdT.dot(tangent))
        targetYaw += signed * 4
      }
    }
    yawRate.current += (targetYaw - yawRate.current) * 0.35

    const targetUp = grounded ? normal : WORLD_UP
    axis.crossVectors(up, targetUp)
    const sinA = axis.length()
    const angle = Math.atan2(sinA, up.dot(targetUp))
    const rightRate = sinA > 1e-5 ? Math.min(angle * (grounded ? 20 : 3.5), 12) / sinA : 0
    // Feed-forward: how fast the surface normal itself is turning (a loop turns it at v / r).
    // Following that rate directly keeps the body on the track instead of chasing it.
    if (grounded && prevGrounded.current) {
      surfRate.crossVectors(prevNormal.current, normal)
      const a = surfRate.length()
      if (a > 1e-6 && a < 0.5) ff.lerp(surfRate.multiplyScalar(Math.asin(a) / a / STEP), 0.35)
      else ff.multiplyScalar(0.8)
    } else ff.multiplyScalar(0.8)
    if (ff.length() > 12) ff.setLength(12)
    prevNormal.current.copy(normal)
    prevGrounded.current = grounded
    angvel.copy(up).multiplyScalar(yawRate.current).addScaledVector(axis, rightRate).add(ff)
    b.setAngvel({ x: angvel.x, y: angvel.y, z: angvel.z }, true)

    steer.current += (-turn * 0.45 - steer.current) * 0.2
    wheelSpin.current += forwardSpeed / WHEEL.r / 60

    // --- stunts ---
    if (grounded) {
      if (airTime.current > 0.35) {
        const st = stunts.current
        const dist = Math.hypot(t.x - takeoff.current.x, t.z - takeoff.current.z)
        st.jumps++
        st.bestAir = Math.max(st.bestAir, airTime.current)
        st.longest = Math.max(st.longest, dist)
        store.recordStunt({ jumps: st.jumps, bestAir: st.bestAir, longest: st.longest })
        if (airTime.current > 0.9) {
          store.showToast(`${airTime.current.toFixed(1)} s in the air · ${Math.round(dist)} m`)
          audio.chime('air')
        }
        audio.land(Math.min(1, airTime.current / 1.2))
      }
      airTime.current = 0
      takeoff.current.set(t.x, t.y, t.z)
      // Upside down high up = on the loop ceiling. Back on wheels near the ground = loop done.
      if (up.y < -0.5 && t.y > stuntPark.loop.radius) inverted.current = true
      if (inverted.current && up.y > 0.8 && t.y < 2) {
        inverted.current = false
        stunts.current.loops++
        store.recordStunt({ loops: stunts.current.loops })
        store.showToast('LOOP!')
        audio.chime('loop')
      }
    } else {
      airTime.current += STEP
    }
    // Hoop: crossing its plane heading north while inside the ring.
    const h = stuntPark.hoop
    const dz = t.z - h.center[1]
    if (prevHoopDz.current > 0 && dz <= 0 && Math.hypot(t.x - h.center[0], t.y - h.y) < h.radius) {
      stunts.current.hoops++
      store.recordStunt({ hoops: stunts.current.hoops })
      store.showToast('Through the hoop!')
      audio.chime('hoop')
    }
    prevHoopDz.current = dz

    // Publish for camera, minimap, zones.
    carState.x = t.x
    carState.y = t.y
    carState.z = t.z
    carState.heading = Math.atan2(fwd.x, -fwd.z)
    carState.speed = forwardSpeed
    carState.grounded = grounded
    carState.upY = up.y

    audio.update({ speed: forwardSpeed, throttle: drive !== 0, boost: boosting, grounded })
    audio.setHorn(store.started && input.horn)

    // Fell off the island or got flung: put it back.
    if (t.y < -5 || t.y > 40) store.resetCar()
  })

  useFrame(() => {
    for (const p of frontPivots.current) if (p) p.rotation.y = steer.current
    for (const w of wheels.current) if (w) w.rotation.x = wheelSpin.current
    // Headlights come on at dusk.
    const lamp = themeState.current.lamp
    for (const m of headMats.current) if (m) m.emissiveIntensity = 0.7 + lamp * 1.8
    if (spot.current) spot.current.intensity = lamp * 70
  })

  return (
    <RigidBody ref={body} colliders={false} position={[START.x, 0.9, START.z]} linearDamping={0} angularDamping={2} restitution={0.05} canSleep={false} ccd name="car">
      {/* Frictionless rounded chassis: grip, drag and braking are applied by hand in the step above; the rounding glides over track seams. The box reaches down to where the wheels touch. */}
      <RoundCuboidCollider args={[BODY.w / 2 - 0.2, HALF_H - 0.2, BODY.l / 2 - 0.2, 0.2]} density={1} friction={0} frictionCombineRule={CoefficientCombineRule.Min} />
      <group ref={chassis}>
        {/* body */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[BODY.w, BODY.h, BODY.l]} />
          <meshStandardMaterial color={palette.coral} roughness={0.7} />
        </mesh>
        {/* cabin */}
        <mesh castShadow position={[0, 0.55, 0.05]}>
          <boxGeometry args={[1.45, 0.55, 1.5]} />
          <meshStandardMaterial color={palette.coral} roughness={0.7} />
        </mesh>
        {/* windows */}
        <mesh position={[0, 0.58, -0.71]}>
          <boxGeometry args={[1.25, 0.36, 0.06]} />
          <meshStandardMaterial color={palette.navy} roughness={0.25} metalness={0.3} />
        </mesh>
        {[-0.74, 0.74].map((x) => (
          <mesh key={x} position={[x, 0.58, 0.05]}>
            <boxGeometry args={[0.06, 0.34, 1.1]} />
            <meshStandardMaterial color={palette.navy} roughness={0.25} metalness={0.3} />
          </mesh>
        ))}
        {/* roof rack with lamps */}
        <mesh castShadow position={[0, 0.9, -0.35]}>
          <boxGeometry args={[1.3, 0.12, 0.18]} />
          <meshStandardMaterial color={palette.ink} roughness={0.9} />
        </mesh>
        {[-0.4, 0, 0.4].map((x) => (
          <mesh key={x} position={[x, 0.9, -0.46]}>
            <boxGeometry args={[0.22, 0.14, 0.06]} />
            <meshStandardMaterial color={palette.lamp} emissive={palette.lamp} emissiveIntensity={1} />
          </mesh>
        ))}
        {/* bumpers */}
        {[-1.42, 1.42].map((z) => (
          <mesh key={z} castShadow position={[0, -0.16, z]}>
            <boxGeometry args={[1.76, 0.22, 0.14]} />
            <meshStandardMaterial color={palette.ink} roughness={0.9} />
          </mesh>
        ))}
        {/* wheel arches */}
        {[
          [-WHEEL.x, -WHEEL.zFront],
          [WHEEL.x, -WHEEL.zFront],
          [-WHEEL.x, -WHEEL.zBack],
          [WHEEL.x, -WHEEL.zBack],
        ].map(([x, z], i) => (
          <mesh key={i} castShadow position={[x, -0.05, z]}>
            <boxGeometry args={[0.5, 0.3, 1.0]} />
            <meshStandardMaterial color={palette.ink} roughness={0.9} />
          </mesh>
        ))}
        {/* headlights */}
        {[-0.55, 0.55].map((x, i) => (
          <mesh key={x} position={[x, 0.08, -1.41]}>
            <boxGeometry args={[0.3, 0.18, 0.05]} />
            <meshStandardMaterial
              ref={(el) => {
                headMats.current[i] = el
              }}
              color="#fff6d6"
              emissive="#fff0b8"
              emissiveIntensity={0.9}
            />
          </mesh>
        ))}
        {/* headlight beam, only at night */}
        <spotLight ref={spot} position={[0, 0.4, -1.2]} target={spotTarget} angle={0.6} penumbra={0.55} distance={34} decay={2} intensity={0} color="#ffe9b0" />
        <primitive object={spotTarget} position={[0, -1.6, -10]} />
        {/* tail lights */}
        {[-0.55, 0.55].map((x) => (
          <mesh key={x} position={[x, 0.08, 1.41]}>
            <boxGeometry args={[0.3, 0.14, 0.05]} />
            <meshStandardMaterial color="#b3261e" emissive="#ff3b2e" emissiveIntensity={0.6} />
          </mesh>
        ))}
        {/* wheels */}
        {[
          { x: -WHEEL.x, z: WHEEL.zFront, front: true },
          { x: WHEEL.x, z: WHEEL.zFront, front: true },
          { x: -WHEEL.x, z: WHEEL.zBack, front: false },
          { x: WHEEL.x, z: WHEEL.zBack, front: false },
        ].map((w, i) => (
          <group
            key={i}
            position={[w.x, -0.3, -w.z]}
            ref={(el) => {
              if (w.front) frontPivots.current[i] = el
            }}
          >
            <mesh
              castShadow
              rotation={[0, 0, Math.PI / 2]}
              ref={(el) => {
                wheels.current[i] = el
              }}
            >
              <cylinderGeometry args={[WHEEL.r, WHEEL.r, WHEEL.w, 14]} />
              <meshStandardMaterial color={palette.ink} roughness={0.9} />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[WHEEL.r * 0.5, WHEEL.r * 0.5, WHEEL.w + 0.02, 10]} />
              <meshStandardMaterial color={palette.cream} roughness={0.8} />
            </mesh>
          </group>
        ))}
      </group>
    </RigidBody>
  )
}
