// components/three/NetworkOrb.jsx
// 3D hero scene built with @react-three/fiber v8 and Three.js.
// - Central glowing phone node
// - Single InstancedMesh of <= 200 orbiting website nodes (<= 110 on smaller viewports)
// - LineSegments linking websites to the phone; scrollProgress retracts links one by one
// - Damped mouse parallax + frameloop="demand" when scrolled off-screen

import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function OrbContents({ scrollProgressRef }) {
  const groupRef = useRef(null);
  const instancedRef = useRef(null);
  const linesRef = useRef(null);

  const count = typeof window !== 'undefined' && window.innerWidth < 1024 ? 110 : 200;

  const { basePositions, seeds, linePositions, lineGeometry } = useMemo(() => {
    const pos = [];
    const rnd = [];
    const lPos = new Float32Array(count * 2 * 3);

    // Distribute nodes cleanly on a Fibonacci sphere around the phone core
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const radiusAtY = Math.sqrt(1 - y * y);
      const theta = goldenAngle * i;
      const radius = 2.5 + (i % 5) * 0.28;

      const x = Math.cos(theta) * radiusAtY * radius;
      const py = y * radius * 0.85;
      const z = Math.sin(theta) * radiusAtY * radius;

      pos.push(new THREE.Vector3(x, py, z));
      rnd.push((i * 17) % 100 / 100);

      const base = i * 6;
      lPos[base] = 0;
      lPos[base + 1] = 0;
      lPos[base + 2] = 0;
      lPos[base + 3] = x;
      lPos[base + 4] = py;
      lPos[base + 5] = z;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(lPos, 3));
    return { basePositions: pos, seeds: rnd, linePositions: lPos, lineGeometry: geo };
  }, [count]);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const progress = Math.min(Math.max(scrollProgressRef?.current || 0, 0), 1);

    if (groupRef.current) {
      // Gentle idle spin + damped mouse parallax
      const targetRx = state.pointer.y * 0.22;
      const targetRy = state.pointer.x * 0.32 + t * 0.08;
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetRx, Math.min(delta * 4, 1));
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRy, Math.min(delta * 3, 1));
    }

    if (instancedRef.current && linesRef.current) {
      const posAttr = linesRef.current.geometry.attributes.position;

      for (let i = 0; i < count; i++) {
        const bp = basePositions[i];
        const drift = 1 + progress * 0.45;
        const bob = Math.sin(t * 0.9 + seeds[i] * 6.28) * 0.06;

        const nx = bp.x * drift;
        const ny = bp.y * drift + bob;
        const nz = bp.z * drift;

        dummy.position.set(nx, ny, nz);
        const s = 0.032 + (i % 3 === 0 ? 0.015 : 0);
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        instancedRef.current.setMatrixAt(i, dummy.matrix);

        // Retract connection lines sequentially as scrollProgress rises (0 -> 1)
        const threshold = seeds[i];
        const retract = Math.min(Math.max((progress - threshold * 0.7) / 0.3, 0), 1);
        const base = i * 6;
        // Start endpoint moves from phone (0,0,0) outward to the node (nx,ny,nz) until line disappears
        linePositions[base] = nx * retract;
        linePositions[base + 1] = ny * retract;
        linePositions[base + 2] = nz * retract;
        linePositions[base + 3] = nx;
        linePositions[base + 4] = ny;
        linePositions[base + 5] = nz;
      }

      instancedRef.current.instanceMatrix.needsUpdate = true;
      posAttr.needsUpdate = true;
      linesRef.current.material.opacity = 0.26 * (1 - progress * 0.85);
    }
  });

  return (
    <group ref={groupRef}>
      {/* Central phone-shaped emissive node */}
      <mesh>
        <boxGeometry args={[0.48, 0.88, 0.07]} />
        <meshStandardMaterial
          color="#0D1017"
          emissive="#7CF5C8"
          emissiveIntensity={0.28}
          roughness={0.35}
          metalness={0.6}
        />
      </mesh>
      <mesh position={[0, 0, 0.04]}>
        <planeGeometry args={[0.38, 0.74]} />
        <meshBasicMaterial color="#5CC8FF" transparent opacity={0.16} />
      </mesh>

      {/* Instanced website nodes */}
      <instancedMesh ref={instancedRef} args={[undefined, undefined, count]}>
        <sphereGeometry args={[1, 10, 10]} />
        <meshBasicMaterial color="#7CF5C8" />
      </instancedMesh>

      {/* Connection lines */}
      <lineSegments ref={linesRef} geometry={lineGeometry}>
        <lineBasicMaterial color="#5CC8FF" transparent opacity={0.26} />
      </lineSegments>
    </group>
  );
}

export default function NetworkOrb({ inView = true, scrollProgressRef }) {
  return (
    <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
      <Canvas
        dpr={[1, 1.75]}
        frameloop={inView ? 'always' : 'demand'}
        camera={{ position: [0, 0, 6.2], fov: 46 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <ambientLight intensity={0.6} />
        <pointLight position={[4, 5, 5]} intensity={1.8} color="#5CC8FF" />
        <pointLight position={[-4, -3, 3]} intensity={1.2} color="#7CF5C8" />
        <OrbContents scrollProgressRef={scrollProgressRef} />
      </Canvas>
    </div>
  );
}
