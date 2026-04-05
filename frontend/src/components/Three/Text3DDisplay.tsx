import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Text3D, Center } from '@react-three/drei';

interface Text3DDisplayProps {
  text: string;
  position?: [number, number, number];
  size?: number;
  color?: string;
  animated?: boolean;
}

export default function Text3DDisplay({
  text,
  position = [0, 0, 0],
  size = 0.5,
  color = '#ffffff',
  animated = true
}: Text3DDisplayProps) {
  const textRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (textRef.current && animated) {
      textRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime) * 0.1;
    }
  });

  return (
    <Center position={position}>
      <Text3D
        ref={textRef}
        font="/fonts/helvetiker_bold.typeface.json"
        size={size}
        height={0.1}
        curveSegments={12}
        bevelEnabled
        bevelThickness={0.02}
        bevelSize={0.01}
        bevelOffset={0}
        bevelSegments={5}
      >
        {text}
        <meshStandardMaterial
          color={color}
          metalness={0.8}
          roughness={0.2}
        />
      </Text3D>
    </Center>
  );
}

interface GlowTextProps {
  text: string;
  position?: [number, number, number];
  fontSize?: number;
  color?: string;
}

export function GlowText({ 
  text, 
  position = [0, 0, 0], 
  fontSize = 1,
  color = '#00d4ff' 
}: GlowTextProps) {
  const textRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (textRef.current) {
      const material = textRef.current.material as THREE.MeshBasicMaterial;
      material.opacity = 0.8 + Math.sin(state.clock.elapsedTime * 2) * 0.2;
    }
  });

  return (
    <group position={position}>
      {/* Main text - using simple plane with canvas texture would be better */}
      <mesh ref={textRef}>
        <planeGeometry args={[text.length * fontSize * 0.6, fontSize * 1.2]} />
        <meshBasicMaterial color={color} transparent opacity={0.9} />
      </mesh>
    </group>
  );
}
