import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface DataVisualization3DProps {
  data: { value: number; label: string; color: string }[];
  type?: 'bars' | 'pie' | 'rings';
  scale?: number;
}

export default function DataVisualization3D({
  data,
  type = 'bars',
  scale = 1
}: DataVisualization3DProps) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = state.clock.elapsedTime * 0.2;
    }
  });

  if (type === 'bars') {
    return <BarChart3D data={data} scale={scale} />;
  }

  if (type === 'rings') {
    return <RingChart3D data={data} scale={scale} />;
  }

  return <PieChart3D data={data} scale={scale} />;
}

interface BarChart3DProps {
  data: { value: number; label: string; color: string }[];
  scale?: number;
}

function BarChart3D({ data, scale = 1 }: BarChart3DProps) {
  const groupRef = useRef<THREE.Group>(null);
  const maxValue = Math.max(...data.map(d => d.value));

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.children.forEach((child, i) => {
        const targetScale = (data[i].value / maxValue) * 2;
        const mesh = child as THREE.Mesh;
        mesh.scale.y = THREE.MathUtils.lerp(
          mesh.scale.y,
          targetScale + Math.sin(state.clock.elapsedTime * 2 + i) * 0.1,
          0.1
        );
      });
    }
  });

  const barWidth = 0.3;
  const spacing = 0.5;
  const totalWidth = data.length * spacing;

  return (
    <group ref={groupRef} scale={scale} position={[0, 0, 0]}>
      {data.map((item, i) => (
        <mesh
          key={i}
          position={[i * spacing - totalWidth / 2 + spacing / 2, 0.5, 0]}
        >
          <boxGeometry args={[barWidth, 1, barWidth]} />
          <meshStandardMaterial
            color={item.color}
            metalness={0.6}
            roughness={0.3}
            emissive={item.color}
            emissiveIntensity={0.2}
          />
        </mesh>
      ))}
      
      {/* Base platform */}
      <mesh position={[0, -0.05, 0]}>
        <boxGeometry args={[totalWidth + 0.5, 0.1, 1]} />
        <meshStandardMaterial color="#1a1a2e" metalness={0.5} roughness={0.5} />
      </mesh>
    </group>
  );
}

interface RingChart3DProps {
  data: { value: number; label: string; color: string }[];
  scale?: number;
}

function RingChart3D({ data, scale = 1 }: RingChart3DProps) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = state.clock.elapsedTime * 0.3;
      groupRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.5) * 0.1;
    }
  });

  return (
    <group ref={groupRef} scale={scale}>
      {data.map((item, i) => (
        <mesh key={i} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.8 + i * 0.4, 0.08, 16, 100, (item.value / 100) * Math.PI * 2]} />
          <meshStandardMaterial
            color={item.color}
            metalness={0.8}
            roughness={0.2}
            emissive={item.color}
            emissiveIntensity={0.3}
          />
        </mesh>
      ))}
    </group>
  );
}

interface PieChart3DProps {
  data: { value: number; label: string; color: string }[];
  scale?: number;
}

function PieChart3D({ data, scale = 1 }: PieChart3DProps) {
  const groupRef = useRef<THREE.Group>(null);
  const total = data.reduce((sum, d) => sum + d.value, 0);

  const segments = useMemo(() => {
    let startAngle = 0;
    return data.map(item => {
      const angle = (item.value / total) * Math.PI * 2;
      const segment = {
        startAngle,
        endAngle: startAngle + angle,
        color: item.color,
        label: item.label
      };
      startAngle += angle;
      return segment;
    });
  }, [data, total]);

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = state.clock.elapsedTime * 0.2;
    }
  });

  return (
    <group ref={groupRef} scale={scale}>
      {segments.map((seg, i) => {
        return (
          <mesh
            key={i}
            rotation={[Math.PI / 2, 0, seg.startAngle]}
            position={[0, i * 0.02, 0]}
          >
            <cylinderGeometry
              args={[1, 1, 0.3, 32, 1, false, 0, seg.endAngle - seg.startAngle]}
            />
            <meshStandardMaterial
              color={seg.color}
              metalness={0.6}
              roughness={0.3}
              side={THREE.DoubleSide}
            />
          </mesh>
        );
      })}
    </group>
  );
}
