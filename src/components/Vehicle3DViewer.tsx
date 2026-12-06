import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { Html, OrbitControls, useGLTF } from '@react-three/drei'
import * as THREE from 'three'

export type ShowroomView = 'Exterior' | 'Front' | 'Rear' | 'Left' | 'Right' | 'Interior'

type Props = {
  modelUrl: string
  view: ShowroomView
  zoom: number
  autoRotate: boolean
  loadingLabel: string
  errorLabel: string
}

const cameraPositions: Record<ShowroomView, THREE.Vector3> = {
  Exterior: new THREE.Vector3(5, 2, 7),
  Front: new THREE.Vector3(0, 1.2, 7),
  Rear: new THREE.Vector3(0, 1.2, -7),
  Left: new THREE.Vector3(-7, 1.2, 0),
  Right: new THREE.Vector3(7, 1.2, 0),
  Interior: new THREE.Vector3(0, 1.4, 1.2),
}

function CameraRig({ view, zoom }: { view: ShowroomView; zoom: number }) {
  const { camera } = useThree()
  const target = cameraPositions[view].clone()
  target.multiplyScalar(100 / zoom)

  useEffect(() => {
    camera.position.copy(target)
    camera.lookAt(0, 0.8, 0)
  }, [camera, target.x, target.y, target.z])
  return null
}

function Model({ modelUrl }: { modelUrl: string }) {
  const { scene } = useGLTF(modelUrl)
  const clone = useRef<THREE.Object3D>(null)

  useEffect(() => {
    scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true
        object.receiveShadow = true
      }
    })
  }, [scene])

  return <primitive ref={clone} object={scene.clone()} position={[0, -0.9, 0]} />
}

function Loader({ label }: { label: string }) {
  return <Html center><div className="showroom-loader">{label}</div></Html>
}

class ShowroomErrorBoundary extends Component<{ children: ReactNode; label: string }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (this.state.failed) return <div className="showroom-error">{this.props.label}</div>
    return this.props.children
  }
}

export default function Vehicle3DViewer({ modelUrl, view, zoom, autoRotate, loadingLabel, errorLabel }: Props) {
  const [webglAvailable] = useState(() => {
    try {
      const canvas = document.createElement('canvas')
      return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
    } catch {
      return false
    }
  })

  if (!webglAvailable) return <div className="showroom-error">{errorLabel}</div>

  return (
    <ShowroomErrorBoundary label={errorLabel}>
      <Canvas
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        camera={{ position: [5, 2, 7], fov: 35, near: 0.1, far: 100 }}
        onCreated={({ gl }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1
        }}
      >
        <ambientLight intensity={1.2} />
        <directionalLight position={[5, 8, 5]} intensity={2} castShadow />
        <directionalLight position={[-5, 4, -3]} intensity={0.8} />
        <Suspense fallback={<Loader label={loadingLabel} />}>
          <Model modelUrl={modelUrl} />
        </Suspense>
        <CameraRig view={view} zoom={zoom} />
        <OrbitControls
          makeDefault
          enablePan={false}
          enableDamping
          dampingFactor={0.08}
          minDistance={3}
          maxDistance={14}
          autoRotate={autoRotate}
          autoRotateSpeed={0.8}
          rotateSpeed={0.7}
          zoomSpeed={0.7}
          target={[0, 0.8, 0]}
        />
      </Canvas>
    </ShowroomErrorBoundary>
  )
}
