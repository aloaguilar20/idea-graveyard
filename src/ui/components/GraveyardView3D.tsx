import React, { useRef, useState, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text, Box } from '@react-three/drei';
import * as THREE from 'three';

interface Peer {
  id: string;
  name: string;
  status: 'active' | 'inactive' | 'acquired';
  yearsAlive: number;
  url: string;
}

interface TombstoneProps {
  peer: Peer;
  position: [number, number, number];
  onClick: () => void;
}

const Tombstone: React.FC<TombstoneProps> = ({ peer, position, onClick }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  
  useFrame((state) => {
    if (meshRef.current && hovered) {
      meshRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 2) * 0.1;
    }
  });
  
  const isActive = peer.status === 'active';
  const color = isActive ? '#10b981' : peer.status === 'acquired' ? '#f59e0b' : '#6b7280';
  const height = Math.min(peer.yearsAlive * 0.5, 4);
  
  return (
    <group position={position}>
      {/* Base */}
      <Box args={[0.8, 0.2, 0.6]} position={[0, 0.1, 0]}>
        <meshStandardMaterial color="#374151" />
      </Box>
      
      {/* Tombstone or Building */}
      <Box 
        ref={meshRef}
        args={isActive ? [0.6, height, 0.4] : [0.5, height, 0.3]}
        position={[0, height / 2 + 0.2, 0]}
        onClick={onClick}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <meshStandardMaterial 
          color={color} 
          emissive={isActive ? color : '#000000'}
          emissiveIntensity={isActive ? 0.3 : 0}
        />
      </Box>
      
      {/* Label */}
      {hovered && (
        <Text
          position={[0, height + 1, 0]}
          fontSize={0.3}
          color="white"
          anchorX="center"
          anchorY="middle"
        >
          {peer.name}
        </Text>
      )}
      
      {/* Status icon above */}
      <Text
        position={[0, height + 0.5, 0]}
        fontSize={0.4}
        color="white"
        anchorX="center"
      >
        {isActive ? '✅' : peer.status === 'acquired' ? '💰' : '💀'}
      </Text>
    </group>
  );
};

interface GraveyardView3DProps {
  peers: Peer[];
  onPeerClick: (peer: Peer) => void;
}

export const GraveyardView3D: React.FC<GraveyardView3DProps> = ({ peers, onPeerClick }) => {
  // Arrange peers in a grid
  const positions = peers.map((_, index) => {
    const row = Math.floor(index / 5);
    const col = index % 5;
    return [col * 3 - 6, 0, row * 3 - 6] as [number, number, number];
  });
  
  return (
    <div className="w-full h-[600px] bg-gray-900 rounded-lg overflow-hidden">
      <Canvas camera={{ position: [0, 15, 15], fov: 50 }}>
        <Suspense fallback={null}>
          {/* Lighting */}
          <ambientLight intensity={0.3} />
          <pointLight position={[10, 10, 10]} intensity={0.8} />
          <pointLight position={[-10, 10, -10]} intensity={0.5} />
          <hemisphereLight groundColor="#1f2937" skyColor="#374151" intensity={0.5} />
          
          {/* Ground */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
            <planeGeometry args={[50, 50]} />
            <meshStandardMaterial color="#111827" />
          </mesh>
          
          {/* Grid lines */}
          <gridHelper args={[50, 50, '#374151', '#1f2937']} />
          
          {/* Tombstones */}
          {peers.map((peer, index) => (
            <Tombstone
              key={peer.id}
              peer={peer}
              position={positions[index]}
              onClick={() => onPeerClick(peer)}
            />
          ))}
          
          {/* Title */}
          <Text
            position={[0, 8, -15]}
            fontSize={1.5}
            color="#f3f4f6"
            anchorX="center"
            font="/fonts/playfair-display.woff"
          >
            🪦 The Graveyard
          </Text>
          
          <OrbitControls 
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
            maxPolarAngle={Math.PI / 2.2}
            minDistance={5}
            maxDistance={30}
          />
        </Suspense>
      </Canvas>
      
      <div className="absolute bottom-4 left-4 bg-black/70 px-4 py-2 rounded text-white text-sm">
        <div className="flex gap-4">
          <span>✅ Active: {peers.filter(p => p.status === 'active').length}</span>
          <span>💀 Inactive: {peers.filter(p => p.status === 'inactive').length}</span>
          <span>💰 Acquired: {peers.filter(p => p.status === 'acquired').length}</span>
        </div>
      </div>
    </div>
  );
};
