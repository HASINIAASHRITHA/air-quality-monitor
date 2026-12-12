"use client";

import { OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { getAqiStatus, statusColor } from "@/lib/aqi";
import type { LiveNodeReading } from "@/lib/nodes";
import { useNodes } from "@/lib/useLiveData";

function Tower({ node }: { node: LiveNodeReading }) {
  const status = node.status ?? getAqiStatus(node.aqi ?? 0);
  const color = statusColor(status);
  const x = (node.x - 50) / 8;
  const z = (node.y - 50) / 8;
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.34, 0.42, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.65} />
      </mesh>
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.04, 0.09, 0.9, 8]} />
        <meshStandardMaterial color="#64748b" />
      </mesh>
    </group>
  );
}

function OverlayProjector({
  nodes,
  labelRefs,
}: {
  nodes: LiveNodeReading[];
  labelRefs: MutableRefObject<Record<number, HTMLDivElement | null>>;
}) {
  const { camera, size } = useThree();
  const vec = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    for (const node of nodes) {
      const el = labelRefs.current[node.id];
      if (!el) continue;
      vec.set((node.x - 50) / 8, 1.15, (node.y - 50) / 8);
      vec.project(camera);
      const x = (vec.x * 0.5 + 0.5) * size.width;
      const y = (-vec.y * 0.5 + 0.5) * size.height;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
      el.style.opacity = vec.z <= 1 ? "1" : "0";
    }
  });

  return null;
}

export default function CampusScene3D() {
  const { data } = useNodes();
  const nodes = data?.nodes ?? [];
  const labelRefs = useRef<Record<number, HTMLDivElement | null>>({});

  return (
    <div className="relative h-full w-full overflow-hidden rounded-[14px] bg-[#eef3f7]">
      <Canvas camera={{ position: [9, 9, 9], fov: 38 }} dpr={[1, 1.5]}>
        <ambientLight intensity={2.2} />
        <directionalLight position={[5, 10, 5]} intensity={1.5} />
        <mesh position={[0, -0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[18, 12]} />
          <meshStandardMaterial color="#edf2e9" />
        </mesh>
        {[-4, -2, 0, 2, 4].map((x) => (
          <mesh key={x} position={[x, 0, -2]}>
            <boxGeometry args={[1.8, 0.8, 1.2]} />
            <meshStandardMaterial color="#cbd5dc" />
          </mesh>
        ))}
        {nodes.map((node) => (
          <Tower key={node.id} node={node} />
        ))}
        <OverlayProjector nodes={nodes} labelRefs={labelRefs} />
        <OrbitControls
          makeDefault
          enablePan={false}
          minDistance={11}
          maxDistance={18}
          minPolarAngle={Math.PI / 4}
          maxPolarAngle={Math.PI / 2.1}
        />
      </Canvas>
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {nodes.map((node) => {
          const status = node.status ?? getAqiStatus(node.aqi ?? 0);
          const color = statusColor(status);
          return (
            <div
              key={node.id}
              ref={(el) => {
                labelRefs.current[node.id] = el;
              }}
              style={{ opacity: 0 }}
              className="absolute left-0 top-0 w-[108px] rounded-[9px] border border-[#e8ecf2] bg-white px-2 py-1.5 shadow-lg"
            >
              <div className="flex items-center gap-1 text-[10px] font-bold text-[#0f172a]">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ background: color }}
                />
                Node {node.id}
              </div>
              <div className="mt-0.5 text-[9px] text-[#64748b]">
                {node.location}
              </div>
              <div className="text-[10px] font-bold">
                {status === "Offline" ? "Offline" : `AQI ${node.aqi ?? "—"}`}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
