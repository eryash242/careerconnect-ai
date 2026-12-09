import { useMemo, useRef, Component, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

class CanvasErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: ReactNode; children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function NeuralConstellation() {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  const { points, linePositions } = useMemo(() => {
    const nodeCount = 34;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < nodeCount; i++) {
      // Fibonacci sphere distribution for balanced spatial aesthetics
      const phi = Math.acos(1 - (2 * (i + 0.5)) / nodeCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const radius = 1.65 + (i % 3) * 0.22;
      pts.push(
        new THREE.Vector3(
          radius * Math.sin(phi) * Math.cos(theta),
          radius * Math.sin(phi) * Math.sin(theta),
          radius * Math.cos(phi)
        )
      );
    }

    const segments: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        if (pts[i].distanceTo(pts[j]) < 1.55) {
          segments.push(pts[i].x, pts[i].y, pts[i].z, pts[j].x, pts[j].y, pts[j].z);
        }
      }
    }

    return {
      points: pts,
      linePositions: new Float32Array(segments),
    };
  }, []);

  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.14;
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        state.pointer.y * 0.22,
        0.04
      );
    }
    if (ringRef.current) {
      ringRef.current.rotation.z -= delta * 0.18;
    }
  });

  return (
    <group ref={groupRef}>
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={linePositions.length / 3}
            array={linePositions}
            itemSize={3}
          />
        </bufferGeometry>
        <lineBasicMaterial color="#6366f1" transparent opacity={0.34} />
      </lineSegments>

      {points.map((pt, idx) => (
        <mesh key={idx} position={pt}>
          <sphereGeometry args={[idx % 5 === 0 ? 0.068 : 0.042, 16, 16]} />
          <meshStandardMaterial
            color={idx % 3 === 0 ? "#22d3ee" : idx % 3 === 1 ? "#a78bfa" : "#e879f9"}
            emissive={idx % 3 === 0 ? "#0891b2" : "#7c3aed"}
            emissiveIntensity={1.35}
            roughness={0.2}
          />
        </mesh>
      ))}

      {/* Glowing core */}
      <mesh>
        <icosahedronGeometry args={[0.62, 1]} />
        <meshStandardMaterial
          color="#8b5cf6"
          emissive="#4f46e5"
          emissiveIntensity={0.8}
          wireframe
          transparent
          opacity={0.5}
        />
      </mesh>

      <mesh ref={ringRef} rotation={[Math.PI / 3, 0.2, 0]}>
        <torusGeometry args={[2.35, 0.014, 16, 96]} />
        <meshBasicMaterial color="#22d3ee" transparent opacity={0.28} />
      </mesh>
    </group>
  );
}

function StaticFallbackOrb() {
  return (
    <div className="relative flex h-full w-full items-center justify-center">
      <div className="h-56 w-56 rounded-full bg-gradient-to-tr from-violet-600/35 via-cyan-400/25 to-fuchsia-500/30 blur-2xl" />
      <div className="absolute h-44 w-44 rounded-full border border-violet-400/30 bg-slate-900/40 backdrop-blur-md" />
      <div className="absolute h-64 w-64 rounded-full border border-cyan-400/20" />
    </div>
  );
}

export function CareerNetwork3D() {
  const prefersReducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  if (prefersReducedMotion) {
    return <StaticFallbackOrb />;
  }

  return (
    <div className="relative h-full w-full">
      <div className="pointer-events-none absolute inset-0 rounded-full bg-radial from-violet-500/15 via-transparent to-transparent blur-3xl" />
      <CanvasErrorBoundary fallback={<StaticFallbackOrb />}>
        <Canvas
          dpr={[1, 1.75]}
          camera={{ position: [0, 0, 5.4], fov: 45 }}
          gl={{ antialias: true, alpha: true }}
        >
          <ambientLight intensity={0.75} />
          <pointLight position={[5, 5, 5]} intensity={1.8} color="#a78bfa" />
          <pointLight position={[-5, -4, 3]} intensity={1.4} color="#22d3ee" />
          <NeuralConstellation />
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
}
