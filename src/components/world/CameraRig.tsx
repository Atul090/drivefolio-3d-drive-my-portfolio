import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { carState, useAppStore } from '@/store/useAppStore'
import { CAMERA_OFFSET, stuntPark } from './layout'

/**
 * Fixed-angle follow camera, Bruno style: the camera never rotates, it
 * glides to keep the car in frame. Pulls back a little with speed. The
 * directional light rides along so shadows stay sharp near the car.
 */
const OFFSET = new THREE.Vector3(CAMERA_OFFSET.x, CAMERA_OFFSET.y, CAMERA_OFFSET.z)

export function CameraRig({ light }: { light: React.RefObject<THREE.DirectionalLight | null> }) {
  const target = useMemo(() => new THREE.Vector3(), [])
  const look = useRef(new THREE.Vector3(carState.x, 0, carState.z))
  const pos = useRef<THREE.Vector3 | null>(null)
  const zoom = useRef(1)
  const started = useAppStore((s) => s.started)

  useFrame(({ camera, size }, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30)
    const speedPull = Math.min(1, Math.abs(carState.speed) / 22)
    // Portrait screens see less of the world; pull the camera back to compensate.
    const aspect = size.width / size.height
    const fit = aspect < 0.8 ? 1.45 : aspect < 1.2 ? 1.2 : 1
    // Follow jumps part of the way up so the car stays in frame over the loop.
    target.set(carState.x, Math.max(0, (carState.y - 0.75) * 0.6), carState.z)

    const k = 1 - Math.exp(-dt * (started ? 4 : 2.5))
    look.current.lerp(target, k)

    // Wider framing in the stunt park, eased so entering it feels like a slow zoom-out.
    const wantZoom = useAppStore.getState().activeZone === 'playground' ? stuntPark.cameraZoom : 1
    zoom.current += (wantZoom - zoom.current) * Math.min(1, dt * 1.5)
    const desired = look.current.clone().addScaledVector(OFFSET, (1 + speedPull * 0.25) * fit * zoom.current)
    if (!pos.current) pos.current = desired.clone()
    pos.current.lerp(desired, k)

    camera.position.copy(pos.current)
    camera.lookAt(look.current.x, look.current.y + 0.4, look.current.z)

    const l = light.current
    if (l) {
      l.position.set(look.current.x + 12, 24, look.current.z + 8)
      l.target.position.set(look.current.x, 0, look.current.z)
      l.target.updateMatrixWorld()
    }
  })

  return null
}
