import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Float } from '@react-three/drei';

interface NeuralNetworkProps {
  nodeCount?: number;
  spread?: number;
  animated?: boolean;
  position?: [number, number, number];
  scale?: number;
}

function NeuralNetwork({ 
  nodeCount = 30, 
  spread = 4,
  animated = true 
}: NeuralNetworkProps) {
  const groupRef = useRef<THREE.Group>(null);
  const linesRef = useRef<THREE.LineSegments>(null);

  const { nodes, connections, linePositions } = useMemo(() => {
    const nodes: THREE.Vector3[] = [];
    const connections: [number, number][] = [];
    
    // Create nodes in layers
    const layers = 4;
    const nodesPerLayer = Math.floor(nodeCount / layers);
    
    for (let layer = 0; layer < layers; layer++) {
      const x = (layer - (layers - 1) / 2) * (spread / 2);
      const layerNodes = layer === 0 || layer === layers - 1 
        ? Math.floor(nodesPerLayer * 0.6) 
        : nodesPerLayer;
      
      for (let i = 0; i < layerNodes; i++) {
        const y = (i - (layerNodes - 1) / 2) * 0.6;
        const z = (Math.random() - 0.5) * 0.5;
        nodes.push(new THREE.Vector3(x, y, z));
      }
    }
    
    // Create connections between adjacent layers
    let currentLayerStart = 0;
    let nodesInCurrentLayer = Math.floor(nodesPerLayer * 0.6);
    
    for (let layer = 0; layer < layers - 1; layer++) {
      const nextLayerNodes = layer === layers - 2 
        ? Math.floor(nodesPerLayer * 0.6)
        : nodesPerLayer;
      const nextLayerStart = currentLayerStart + nodesInCurrentLayer;
      
      for (let i = 0; i < nodesInCurrentLayer; i++) {
        // Connect to 2-3 nodes in next layer
        const connectCount = 2 + Math.floor(Math.random() * 2);
        for (let j = 0; j < connectCount; j++) {
          const targetIdx = nextLayerStart + Math.floor(Math.random() * nextLayerNodes);
          if (targetIdx < nodes.length) {
            connections.push([currentLayerStart + i, targetIdx]);
          }
        }
      }
      
      currentLayerStart = nextLayerStart;
      nodesInCurrentLayer = nextLayerNodes;
    }
    
    // Create line positions
    const linePositions = new Float32Array(connections.length * 6);
    connections.forEach((conn, i) => {
      const start = nodes[conn[0]];
      const end = nodes[conn[1]];
      linePositions[i * 6] = start.x;
      linePositions[i * 6 + 1] = start.y;
      linePositions[i * 6 + 2] = start.z;
      linePositions[i * 6 + 3] = end.x;
      linePositions[i * 6 + 4] = end.y;
      linePositions[i * 6 + 5] = end.z;
    });
    
    return { nodes, connections, linePositions };
  }, [nodeCount, spread]);

  useFrame((state) => {
    if (animated && groupRef.current) {
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.3) * 0.2;
      groupRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.2) * 0.1;
    }
    
    // Animate line opacity/color
    if (linesRef.current && animated) {
      const material = linesRef.current.material as THREE.LineBasicMaterial;
      material.opacity = 0.3 + Math.sin(state.clock.elapsedTime * 2) * 0.1;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Nodes */}
      {nodes.map((pos, i) => (
        <Float key={i} speed={2} rotationIntensity={0} floatIntensity={0.2}>
          <mesh position={pos}>
            <sphereGeometry args={[0.08, 16, 16]} />
            <meshStandardMaterial
              color={i < nodes.length / 3 ? '#00d4ff' : i < (nodes.length * 2) / 3 ? '#8b5cf6' : '#ff6b6b'}
              emissive={i < nodes.length / 3 ? '#00d4ff' : '#8b5cf6'}
              emissiveIntensity={0.5}
              metalness={0.8}
              roughness={0.2}
            />
          </mesh>
        </Float>
      ))}
      
      {/* Connections */}
      <lineSegments ref={linesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={connections.length * 2}
            array={linePositions}
            itemSize={3}
          />
        </bufferGeometry>
        <lineBasicMaterial 
          color="#00d4ff" 
          transparent 
          opacity={0.3}
          blending={THREE.AdditiveBlending}
        />
      </lineSegments>
    </group>
  );
}

interface AIBrainProps {
  scale?: number;
  position?: [number, number, number];
}

export function AIBrain({ scale = 1, position = [0, 0, 0] }: AIBrainProps) {
  const brainRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (brainRef.current) {
      brainRef.current.rotation.y = state.clock.elapsedTime * 0.2;
    }
  });

  return (
    <group ref={brainRef} scale={scale} position={position}>
      <NeuralNetwork nodeCount={40} spread={3} />
      
      {/* Outer glow sphere */}
      <mesh>
        <sphereGeometry args={[2.5, 32, 32]} />
        <meshBasicMaterial
          color="#00d4ff"
          transparent
          opacity={0.05}
          side={THREE.BackSide}
        />
      </mesh>
    </group>
  );
}

export default NeuralNetwork;
