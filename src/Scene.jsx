import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Sparkles } from '@react-three/drei';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import * as THREE from 'three';

function Helix({ reduced }) {
  const group = useRef();
  const beads = useMemo(() => Array.from({ length: 22 }, (_, i) => {
    const t = (i / 21) * Math.PI * 3.3 - Math.PI * 1.65;
    return { y: i * 0.235 - 2.45, x: Math.cos(t) * 0.78, z: Math.sin(t) * 0.46, x2: Math.cos(t + Math.PI) * 0.78, z2: Math.sin(t + Math.PI) * 0.46, rung: i % 2 === 0 };
  }), []);
  const rodGeometry = useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 240; i++) {
      const t = (i / 240) * Math.PI * 3.3 - Math.PI * 1.65;
      pts.push(new THREE.Vector3(Math.cos(t) * 0.78, (i / 240) * 5 - 2.5, Math.sin(t) * 0.46));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 240, 0.032, 8, false);
  }, []);

  useFrame((state, delta) => {
    if (reduced) return;
    if (group.current) {
      const heroHeight = document.querySelector('.hero')?.offsetHeight || window.innerHeight;
      const scrollProgress = THREE.MathUtils.clamp(window.scrollY / (heroHeight * 0.72), 0, 1);
      group.current.rotation.y = state.clock.elapsedTime * 0.22 + scrollProgress * 1.35;
      group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, state.pointer.y * 0.12 + scrollProgress * 0.07, 2, delta);
      group.current.rotation.z = THREE.MathUtils.damp(group.current.rotation.z, state.pointer.x * -0.1, 2, delta);
      const cameraScale = 1 - scrollProgress * 0.12;
      group.current.scale.setScalar(cameraScale);
    }
  });

  return (
    <group ref={group} rotation={[0.06, 0, -0.11]}>
      <mesh geometry={rodGeometry}>
        <meshPhysicalMaterial
          color="#D5360C"
          roughness={0.14}
          metalness={0.08}
          transmission={0.5}
          thickness={0.42}
          ior={1.45}
          clearcoat={1}
          clearcoatRoughness={0.1}
          emissive="#D5360C"
          emissiveIntensity={0.22}
        />
      </mesh>
      <mesh geometry={rodGeometry} scale={[-1, 1, 1]}>
        <meshPhysicalMaterial
          color="#E6D5BD"
          roughness={0.14}
          metalness={0.05}
          transmission={0.55}
          thickness={0.4}
          ior={1.45}
          clearcoat={1}
          clearcoatRoughness={0.1}
          emissive="#E6D5BD"
          emissiveIntensity={0.14}
        />
      </mesh>
      {beads.map((b, i) => (
        <group key={i}>
          <mesh position={[b.x, b.y, b.z]}>
            <sphereGeometry args={[0.078, 14, 12]} />
            <meshPhysicalMaterial color="#D5360C" roughness={0.12} transmission={0.45} thickness={0.3} ior={1.45} clearcoat={1} />
          </mesh>
          <mesh position={[b.x2, b.y, b.z2]}>
            <sphereGeometry args={[0.078, 14, 12]} />
            <meshPhysicalMaterial color="#E6D5BD" roughness={0.12} transmission={0.55} thickness={0.3} ior={1.45} clearcoat={1} />
          </mesh>
          {b.rung && (
            <mesh position={[0, b.y, 0]} rotation={[0, 0, Math.atan2(b.x2 - b.x, b.z2 - b.z)]}>
              <cylinderGeometry args={[0.018, 0.018, 0.87, 6]} />
              <meshPhysicalMaterial color="#E05C36" roughness={0.22} transmission={0.35} thickness={0.2} clearcoat={0.8} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

function Cells({ reduced }) {
  return (
    <>
      <Float speed={reduced ? 0 : 1.3} rotationIntensity={reduced ? 0 : 0.2} floatIntensity={reduced ? 0 : 0.55}>
        <mesh position={[-1.55, 1.3, 0.3]}>
          <icosahedronGeometry args={[0.36, 2]} />
          <meshPhysicalMaterial color="#E6D5BD" roughness={0.12} metalness={0.04} transmission={0.7} thickness={0.65} ior={1.48} clearcoat={1} />
        </mesh>
        <mesh position={[-1.55, 1.3, 0.3]} scale={1.04}>
          <icosahedronGeometry args={[0.36, 2]} />
          <meshBasicMaterial color="#D5360C" wireframe transparent opacity={0.32} />
        </mesh>
        <mesh position={[-1.45, 1.26, 0.62]}>
          <sphereGeometry args={[0.1, 14, 12]} />
          <meshPhysicalMaterial color="#D5360C" roughness={0.15} clearcoat={1} />
        </mesh>
      </Float>
      <Float speed={reduced ? 0 : 1.05} rotationIntensity={reduced ? 0 : 0.28} floatIntensity={reduced ? 0 : 0.7}>
        <mesh position={[1.55, -0.85, 0.15]}>
          <sphereGeometry args={[0.34, 20, 18]} />
          <meshPhysicalMaterial color="#E86E4A" roughness={0.1} transmission={0.7} thickness={0.7} ior={1.48} clearcoat={1} />
        </mesh>
        <mesh position={[1.55, -0.85, 0.3]} scale={[1, 0.75, 0.5]}>
          <sphereGeometry args={[0.13, 14, 12]} />
          <meshPhysicalMaterial color="#101010" roughness={0.2} clearcoat={0.9} />
        </mesh>
      </Float>
      <Float speed={reduced ? 0 : 1.4} rotationIntensity={reduced ? 0 : 0.2} floatIntensity={reduced ? 0 : 0.38}>
        <mesh position={[1.65, 1.4, -0.2]}>
          <sphereGeometry args={[0.14, 16, 12]} />
          <meshPhysicalMaterial color="#E6D5BD" roughness={0.12} transmission={0.58} thickness={0.35} ior={1.45} clearcoat={1} emissive="#D5360C" emissiveIntensity={0.16} />
        </mesh>
      </Float>
    </>
  );
}

export default function LabScene({ reduced = false }) {
  const [failed, setFailed] = useState(false);
  const [visible, setVisible] = useState(true);
  const wrapper = useRef(null);

  useEffect(() => {
    const element = wrapper.current;
    if (!element || !('IntersectionObserver' in window)) return undefined;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '80px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const mobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 760px)').matches;
  if (failed) {
    return (
      <div ref={wrapper} className="scene-canvas-wrap">
        <div className="scene-fallback" aria-hidden="true">
          <span className="fallback-helix">⌁<br />⌁<br />⌁<br />⌁</span>
          <span className="fallback-cell">✳</span>
        </div>
      </div>
    );
  }

  return (
    <div ref={wrapper} className="scene-canvas-wrap">
      <Canvas
        frameloop={visible && !reduced ? 'always' : 'demand'}
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 8], fov: 40 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
          gl.domElement.addEventListener('webglcontextlost', () => setFailed(true), { once: true });
        }}
        fallback={
          <div className="scene-fallback" aria-hidden="true">
            <span className="fallback-helix">⌁<br />⌁<br />⌁<br />⌁</span>
          </div>
        }
      >
        <ambientLight intensity={1.45} />
        <directionalLight position={[2, 4, 5]} intensity={2.2} color="#E6D5BD" />
        <pointLight position={[-3, 0, 3]} intensity={9} color="#D5360C" />
        <pointLight position={[3, 1, -2]} intensity={7} color="#E6D5BD" />
        <Helix reduced={reduced} />
        <Cells reduced={reduced} />
        {!reduced && <Sparkles count={mobile ? 6 : 18} scale={[4.2, 5.2, 2]} size={2} speed={0.25} opacity={0.4} color="#D5360C" />}
        {!reduced && (
          <EffectComposer multisampling={0}>
            <Bloom intensity={0.36} luminanceThreshold={0.8} luminanceSmoothing={0.3} mipmapBlur />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
}
