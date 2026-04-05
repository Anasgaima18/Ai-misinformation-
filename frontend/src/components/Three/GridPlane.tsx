import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface GridPlaneProps {
  size?: number;
  divisions?: number;
  color?: string;
  fadeDistance?: number;
}

export default function GridPlane({
  size = 20,
  divisions = 20,
  color = '#00d4ff'
}: GridPlaneProps) {
  const gridRef = useRef<THREE.GridHelper>(null);

  useFrame((state) => {
    if (gridRef.current) {
      // Subtle wave animation
      gridRef.current.position.y = -2 + Math.sin(state.clock.elapsedTime * 0.5) * 0.1;
    }
  });

  return (
    <group>
      <gridHelper
        ref={gridRef}
        args={[size, divisions, color, color]}
        position={[0, -2, 0]}
        rotation={[0, 0, 0]}
      />
      {/* Fog plane for fade effect */}
      <mesh position={[0, -2.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[size, size]} />
        <meshBasicMaterial
          color="#0a0a1a"
          transparent
          opacity={0}
        />
      </mesh>
    </group>
  );
}

interface HexagonGridProps {
  radius?: number;
  count?: number;
  color?: string;
}

export function HexagonGrid({ radius = 0.5, count = 7, color = '#00d4ff' }: HexagonGridProps) {
  const groupRef = useRef<THREE.Group>(null);

  const hexagons = useMemo(() => {
    const positions: [number, number][] = [];
    const hexWidth = radius * 2;
    const hexHeight = radius * Math.sqrt(3);
    
    for (let q = -count; q <= count; q++) {
      for (let r = -count; r <= count; r++) {
        if (Math.abs(q + r) <= count) {
          const x = hexWidth * (q + r / 2) * 0.75;
          const y = hexHeight * r * 0.5;
          positions.push([x, y]);
        }
      }
    }
    return positions;
  }, [radius, count]);

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.children.forEach((child, i) => {
        const mesh = child as THREE.Mesh;
        const material = mesh.material as THREE.MeshBasicMaterial;
        const wave = Math.sin(state.clock.elapsedTime * 2 + i * 0.1);
        material.opacity = 0.1 + wave * 0.05;
      });
    }
  });

  return (
    <group ref={groupRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -2, 0]}>
      {hexagons.map(([x, y], i) => (
        <mesh key={i} position={[x, y, 0]}>
          <circleGeometry args={[radius * 0.95, 6]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={0.1}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}
    </group>
  );
}
