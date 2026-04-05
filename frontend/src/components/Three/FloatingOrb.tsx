import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Float, MeshDistortMaterial } from '@react-three/drei';

interface FloatingOrbProps {
  position?: [number, number, number];
  scale?: number;
  color?: string;
  distort?: number;
  speed?: number;
}

export default function FloatingOrb({
  position = [0, 0, 0],
  scale = 1,
  color = '#00d4ff',
  distort = 0.4,
  speed = 2
}: FloatingOrbProps) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = state.clock.elapsedTime * 0.2;
      meshRef.current.rotation.y = state.clock.elapsedTime * 0.3;
    }
  });

  return (
    <Float speed={speed} rotationIntensity={0.5} floatIntensity={1}>
      <mesh ref={meshRef} position={position} scale={scale}>
        <icosahedronGeometry args={[1, 4]} />
        <MeshDistortMaterial
          color={color}
          attach="material"
          distort={distort}
          speed={3}
          roughness={0.2}
          metalness={0.8}
          transparent
          opacity={0.9}
        />
      </mesh>
    </Float>
  );
}

interface GlowingRingProps {
  position?: [number, number, number];
  radius?: number;
  color?: string;
  rotationSpeed?: number;
}

export function GlowingRing({
  position = [0, 0, 0],
  radius = 2,
  color = '#8b5cf6',
  rotationSpeed = 0.5
}: GlowingRingProps) {
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (ringRef.current) {
      ringRef.current.rotation.x = state.clock.elapsedTime * rotationSpeed;
      ringRef.current.rotation.z = state.clock.elapsedTime * rotationSpeed * 0.5;
    }
  });

  return (
    <mesh ref={ringRef} position={position}>
      <torusGeometry args={[radius, 0.02, 16, 100]} />
      <meshBasicMaterial color={color} transparent opacity={0.6} />
    </mesh>
  );
}

interface DataStreamProps {
  count?: number;
  radius?: number;
  speed?: number;
}

export function DataStream({ count = 50, radius = 3, speed = 1 }: DataStreamProps) {
  const groupRef = useRef<THREE.Group>(null);

  const particles = useMemo(() => {
    const temp = [];
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      temp.push({
        angle,
        y: (Math.random() - 0.5) * 4,
        speed: 0.5 + Math.random() * 0.5,
        size: 0.02 + Math.random() * 0.03
      });
    }
    return temp;
  }, [count]);

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.children.forEach((child, i) => {
        const particle = particles[i];
        const time = state.clock.elapsedTime * speed * particle.speed;
        const angle = particle.angle + time;
        
        child.position.x = Math.cos(angle) * radius;
        child.position.z = Math.sin(angle) * radius;
        child.position.y = particle.y + Math.sin(time * 2) * 0.5;
      });
    }
  });

  return (
    <group ref={groupRef}>
      {particles.map((p, i) => (
        <mesh key={i} position={[0, p.y, 0]}>
          <sphereGeometry args={[p.size, 8, 8]} />
          <meshBasicMaterial color="#00d4ff" transparent opacity={0.8} />
        </mesh>
      ))}
    </group>
  );
}
