import { Environment, Stars } from '@react-three/drei';

interface SceneEnvironmentProps {
  preset?: 'sunset' | 'dawn' | 'night' | 'warehouse' | 'forest' | 'apartment' | 'studio' | 'city' | 'park' | 'lobby';
  showStars?: boolean;
  ambientIntensity?: number;
}

export default function SceneEnvironment({
  preset = 'night',
  showStars = true,
  ambientIntensity = 0.3
}: SceneEnvironmentProps) {
  return (
    <>
      <ambientLight intensity={ambientIntensity} />
      <pointLight position={[10, 10, 10]} intensity={0.5} color="#00d4ff" />
      <pointLight position={[-10, -10, -10]} intensity={0.3} color="#8b5cf6" />
      <spotLight
        position={[0, 10, 0]}
        angle={0.3}
        penumbra={1}
        intensity={0.5}
        castShadow
        color="#ffffff"
      />
      
      {showStars && (
        <Stars
          radius={100}
          depth={50}
          count={5000}
          factor={4}
          saturation={0}
          fade
          speed={1}
        />
      )}
      
      {/* Subtle fog for depth */}
      <fog attach="fog" args={['#0a0a1a', 5, 30]} />
      
      <Environment preset={preset} />
    </>
  );
}

export function CyberEnvironment() {
  return (
    <>
      <ambientLight intensity={0.2} />
      <pointLight position={[5, 5, 5]} intensity={1} color="#00d4ff" />
      <pointLight position={[-5, -5, 5]} intensity={0.5} color="#8b5cf6" />
      <pointLight position={[0, -5, -5]} intensity={0.3} color="#ff6b6b" />
      
      <Stars
        radius={50}
        depth={50}
        count={3000}
        factor={4}
        saturation={0.5}
        fade
        speed={0.5}
      />
      
      <fog attach="fog" args={['#050510', 8, 40]} />
    </>
  );
}
