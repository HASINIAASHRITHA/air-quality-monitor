"use client";

import { OrbitControls, useGLTF } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { statusColor } from "@/lib/aqi";
import type { LiveNodeReading } from "@/lib/nodes";

type Campus3DStageProps = {
  nodes: LiveNodeReading[];
  hasCampusGlb: boolean;
  selectedNodeId: number | null;
  onSelectNode: (nodeId: number | null) => void;
  resetCounter: number;
};

const DEFAULT_CAMERA_POS = new THREE.Vector3(15.5, 14.5, 17.5);
const DEFAULT_TARGET = new THREE.Vector3(0, 0, 0);

const LABEL_Y_OFFSET: Record<number, number> = {
  1: 1.55,
  2: 1.75,
  3: 1.65,
  4: 1.75,
  5: 1.55,
  6: 1.65,
  7: 1.55,
  8: 1.85,
  9: 1.45,
};

function createRoundedRectShape(width: number, height: number, radius: number) {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
}

function ProceduralBuilding({
  position,
  size,
  color = "#e2e8f0",
}: {
  position: [number, number, number];
  size: [number, number, number];
  color?: string;
}) {
  const [w, h, d] = size;
  return (
    <group position={[position[0], h / 2 + 0.05, position[2]]}>
      <mesh>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={color} roughness={0.85} />
      </mesh>
      <mesh position={[0, h / 2 + 0.03, 0]}>
        <boxGeometry args={[w + 0.08, 0.06, d + 0.08]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.9} />
      </mesh>
      <mesh position={[0, h * 0.15, d / 2 + 0.01]}>
        <boxGeometry args={[w * 0.78, h * 0.16, 0.02]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.4} />
      </mesh>
      <mesh position={[0, -h * 0.15, d / 2 + 0.01]}>
        <boxGeometry args={[w * 0.78, h * 0.16, 0.02]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.4} />
      </mesh>
      <mesh position={[w / 2 + 0.01, h * 0.15, 0]}>
        <boxGeometry args={[0.02, h * 0.16, d * 0.72]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.4} />
      </mesh>
    </group>
  );
}

function InstancedTrees() {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const crownRef = useRef<THREE.InstancedMesh>(null);

  const treeCoords = useMemo(() => {
    const coords: Array<[number, number, number]> = [];
    for (let i = 0; i < 64; i++) {
      const edge = i % 4;
      let x = 0;
      let z = 0;
      let scale = 0.85 + (i % 3) * 0.18;
      if (edge === 0) {
        x = -9.2 + (i % 8) * 2.5;
        z = -5.1 + (i % 2) * 0.45;
      } else if (edge === 1) {
        x = -8.8 + (i % 8) * 2.4;
        z = 4.9 - (i % 2) * 0.45;
      } else if (edge === 2) {
        x = -9.4 + (i % 2) * 0.55;
        z = -4.2 + (i % 6) * 1.5;
      } else {
        x = 9.3 - (i % 2) * 0.55;
        z = -4.2 + (i % 6) * 1.5;
      }
      if (Math.abs(x) < 1.2 && z > 3.2) scale = 0.7;
      coords.push([x, z, scale]);
    }
    return coords;
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    treeCoords.forEach(([x, z, s], idx) => {
      dummy.position.set(x, 0.22 * s, z);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      trunkRef.current?.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(x, 0.58 * s, z);
      dummy.scale.set(s, s * 1.1, s);
      dummy.updateMatrix();
      crownRef.current?.setMatrixAt(idx, dummy.matrix);
    });
    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (crownRef.current) crownRef.current.instanceMatrix.needsUpdate = true;
  }, [treeCoords]);

  return (
    <group>
      <instancedMesh
        ref={trunkRef}
        args={[undefined, undefined, treeCoords.length]}
      >
        <cylinderGeometry args={[0.06, 0.08, 0.4, 6]} />
        <meshStandardMaterial color="#7e9b65" roughness={0.9} />
      </instancedMesh>
      <instancedMesh
        ref={crownRef}
        args={[undefined, undefined, treeCoords.length]}
      >
        <dodecahedronGeometry args={[0.3, 1]} />
        <meshStandardMaterial color="#4da356" roughness={0.85} />
      </instancedMesh>
    </group>
  );
}

function ProceduralCampus() {
  const baseGeo = useMemo(() => {
    const shape = createRoundedRectShape(21, 12.2, 1.0);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.35,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 3,
    });
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, []);

  const topGeo = useMemo(() => {
    const shape = createRoundedRectShape(20.4, 11.6, 0.85);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.08,
      bevelEnabled: false,
    });
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, []);

  return (
    <group>
      <mesh geometry={baseGeo} position={[0, -0.35, 0]}>
        <meshStandardMaterial color="#cfd8dc" roughness={0.9} />
      </mesh>
      <mesh geometry={topGeo} position={[0, 0.0, 0]}>
        <meshStandardMaterial color="#dfeadc" roughness={0.95} />
      </mesh>

      <mesh position={[0, 0.09, -0.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[18.8, 0.95]} />
        <meshStandardMaterial color="#dbe2e6" roughness={0.95} />
      </mesh>
      <mesh position={[-1.6, 0.092, 0.1]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.9, 9.8]} />
        <meshStandardMaterial color="#dbe2e6" roughness={0.95} />
      </mesh>
      <mesh position={[2.6, 0.092, -0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.8, 9.0]} />
        <meshStandardMaterial color="#dbe2e6" roughness={0.95} />
      </mesh>

      <ProceduralBuilding position={[-7.6, 0, 0.4]} size={[1.6, 0.85, 1.2]} color="#e6ecef" />
      <ProceduralBuilding position={[-5.2, 0, -2.5]} size={[2.8, 1.25, 1.6]} color="#e2e8f0" />
      <ProceduralBuilding position={[-0.7, 0, -2.7]} size={[2.5, 1.1, 1.5]} color="#e8edf2" />
      <ProceduralBuilding position={[3.8, 0, -2.9]} size={[3.0, 1.05, 1.6]} color="#e2e8f0" />
      <ProceduralBuilding position={[-3.3, 0, 1.6]} size={[2.2, 1.35, 1.4]} color="#e6ecef" />
      <ProceduralBuilding position={[7.4, 0, -2.5]} size={[2.6, 1.0, 1.5]} color="#dde5ea" />
      <ProceduralBuilding position={[1.4, 0, 1.7]} size={[1.9, 0.9, 1.3]} color="#e8edf2" />
      <ProceduralBuilding position={[-0.2, 0, 3.0]} size={[2.0, 0.75, 1.2]} color="#e2e8f0" />

      <group position={[5.6, 0.1, 2.1]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[1.55, 1.0, 1]}>
          <ringGeometry args={[1.25, 1.75, 48]} />
          <meshStandardMaterial color="#dc5d58" roughness={0.85} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[1.55, 1.0, 1]} position={[0, 0.005, 0]}>
          <circleGeometry args={[1.25, 48]} />
          <meshStandardMaterial color="#65a96f" roughness={0.9} />
        </mesh>
      </group>

      <InstancedTrees />
    </group>
  );
}

function GlbCampusModel() {
  const gltf = useGLTF("/models/campus.glb");
  return <primitive object={gltf.scene} />;
}

function SensorTower({
  node,
  isSelected,
  isHovered,
  onHoverChange,
  onSelect,
}: {
  node: LiveNodeReading;
  isSelected: boolean;
  isHovered: boolean;
  onHoverChange: (hovered: boolean) => void;
  onSelect: (id: number) => void;
}) {
  const ringRef = useRef<THREE.Mesh>(null);
  const haloRef = useRef<THREE.Mesh>(null);

  const color = statusColor(node.status);
  const isOffline = node.status === "Offline";

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const baseScale = isSelected ? 1.4 : isHovered ? 1.18 : 1.0;

    if (ringRef.current) {
      if (isOffline) {
        ringRef.current.scale.set(baseScale, baseScale, 1);
      } else if (node.status === "Poor") {
        const pulse = 1 + 0.32 * (0.5 + 0.5 * Math.sin(t * 4.5 + node.id));
        ringRef.current.scale.set(baseScale * pulse, baseScale * pulse, 1);
      } else if (node.status === "Moderate") {
        const pulse = 1 + 0.18 * (0.5 + 0.5 * Math.sin(t * 2.8 + node.id));
        ringRef.current.scale.set(baseScale * pulse, baseScale * pulse, 1);
      } else {
        const pulse = 1 + 0.1 * (0.5 + 0.5 * Math.sin(t * 2.0 + node.id));
        ringRef.current.scale.set(baseScale * pulse, baseScale * pulse, 1);
      }
    }

    if (haloRef.current) {
      const mat = haloRef.current.material as THREE.MeshBasicMaterial;
      if (isOffline) {
        mat.opacity = 0.2;
      } else if (node.status === "Poor") {
        mat.opacity = 0.22 + 0.35 * (0.5 + 0.5 * Math.sin(t * 4.5 + node.id));
      } else {
        mat.opacity = 0.18 + 0.18 * (0.5 + 0.5 * Math.sin(t * 2.2 + node.id));
      }
    }
  });

  const towerColor = isSelected ? "#2563eb" : isHovered ? "#334155" : "#64748b";

  return (
    <group
      position={[
        node.position3D[0],
        node.position3D[1] + 0.08,
        node.position3D[2],
      ]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(node.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHoverChange(true);
      }}
      onPointerOut={() => onHoverChange(false)}
    >
      <mesh
        ref={ringRef}
        position={[0, 0.03, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[0.38, 0.52, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.85} />
      </mesh>
      <mesh
        ref={haloRef}
        position={[0, 0.025, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <circleGeometry args={[0.62, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.25} />
      </mesh>
      {isSelected && (
        <mesh position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.76, 0.84, 36]} />
          <meshBasicMaterial color="#2563eb" transparent opacity={0.9} />
        </mesh>
      )}

      <group scale={isHovered || isSelected ? 1.08 : 1}>
        {[
          [-0.1, -0.1, 0.06, -0.06],
          [0.1, -0.1, -0.06, -0.06],
          [-0.1, 0.1, 0.06, 0.06],
          [0.1, 0.1, -0.06, 0.06],
        ].map(([x, z, rotZ, rotX], idx) => (
          <mesh
            key={idx}
            position={[x * 0.65, 0.55, z * 0.65]}
            rotation={[rotX, 0, rotZ]}
          >
            <cylinderGeometry args={[0.018, 0.026, 1.1, 6]} />
            <meshStandardMaterial
              color={towerColor}
              metalness={0.35}
              roughness={0.5}
            />
          </mesh>
        ))}

        {[0.3, 0.6, 0.88].map((y, idx) => (
          <mesh key={idx} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.13 - idx * 0.025, 0.015, 6, 4]} />
            <meshStandardMaterial
              color={towerColor}
              metalness={0.3}
              roughness={0.5}
            />
          </mesh>
        ))}

        <mesh position={[0, 1.12, 0]}>
          <sphereGeometry args={[0.075, 14, 14]} />
          <meshBasicMaterial color={color} />
        </mesh>
      </group>
    </group>
  );
}

function LabelProjector({
  nodes,
  labelRefs,
}: {
  nodes: LiveNodeReading[];
  labelRefs: MutableRefObject<Record<number, HTMLButtonElement | null>>;
}) {
  const { camera, size } = useThree();
  const projectedVec = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    for (const node of nodes) {
      const el = labelRefs.current[node.id];
      if (!el) continue;

      const labelY = LABEL_Y_OFFSET[node.id] ?? 1.55;
      projectedVec.set(
        node.position3D[0],
        node.position3D[1] + 0.08 + labelY,
        node.position3D[2]
      );
      projectedVec.project(camera);

      const isVisible = projectedVec.z >= -1 && projectedVec.z <= 1;
      const x = (projectedVec.x * 0.5 + 0.5) * size.width;
      const y = (-projectedVec.y * 0.5 + 0.5) * size.height;

      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
      el.style.opacity = isVisible ? "1" : "0";
      el.style.pointerEvents = isVisible ? "auto" : "none";
    }
  });

  return null;
}

function CameraController({
  nodes,
  selectedNodeId,
  resetCounter,
}: {
  nodes: LiveNodeReading[];
  selectedNodeId: number | null;
  resetCounter: number;
}) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);

  const animRef = useRef({
    active: false,
    elapsed: 0,
    duration: 0.8,
    fromPos: new THREE.Vector3(),
    toPos: new THREE.Vector3(),
    fromTarget: new THREE.Vector3(),
    toTarget: new THREE.Vector3(),
  });

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    const targetNode = selectedNodeId
      ? nodes.find((n) => n.id === selectedNodeId)
      : null;

    animRef.current.fromPos.copy(camera.position);
    animRef.current.fromTarget.copy(controls.target);
    animRef.current.elapsed = 0;

    if (targetNode) {
      const [nx, , nz] = targetNode.position3D;
      animRef.current.toTarget.set(nx, 0.5, nz);
      animRef.current.toPos.set(nx + 6.5, 6.8, nz + 8.0);
    } else {
      animRef.current.toTarget.copy(DEFAULT_TARGET);
      animRef.current.toPos.copy(DEFAULT_CAMERA_POS);
    }
    animRef.current.active = true;
  }, [selectedNodeId, resetCounter, camera, nodes]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (animRef.current.active) {
      animRef.current.elapsed += delta;
      const rawT = Math.min(
        1,
        animRef.current.elapsed / animRef.current.duration
      );
      const eased = 1 - Math.pow(1 - rawT, 3);

      camera.position.lerpVectors(
        animRef.current.fromPos,
        animRef.current.toPos,
        eased
      );
      controls.target.lerpVectors(
        animRef.current.fromTarget,
        animRef.current.toTarget,
        eased
      );
      controls.update();

      if (rawT >= 1) {
        animRef.current.active = false;
      }
    }

    controls.target.x = THREE.MathUtils.clamp(controls.target.x, -7.5, 7.5);
    controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0, 1.5);
    controls.target.z = THREE.MathUtils.clamp(controls.target.z, -4.5, 4.5);
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minPolarAngle={Math.PI / 6}
      maxPolarAngle={Math.PI / 2.25}
      minDistance={8}
      maxDistance={32}
      panSpeed={0.6}
      onStart={() => {
        animRef.current.active = false;
      }}
    />
  );
}

export default function Campus3DStage({
  nodes,
  hasCampusGlb,
  selectedNodeId,
  onSelectNode,
  resetCounter,
}: Campus3DStageProps) {
  const [hoveredNodeId, setHoveredNodeId] = useState<number | null>(null);
  const labelRefs = useRef<Record<number, HTMLButtonElement | null>>({});

  useEffect(() => {
    document.body.style.cursor = hoveredNodeId !== null ? "pointer" : "auto";
    return () => {
      document.body.style.cursor = "auto";
    };
  }, [hoveredNodeId]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-3xl bg-gradient-to-b from-[#eef4fb] via-[#f4f8fc] to-[#edf3f8]">
      <Canvas
        camera={{
          position: [
            DEFAULT_CAMERA_POS.x,
            DEFAULT_CAMERA_POS.y,
            DEFAULT_CAMERA_POS.z,
          ],
          fov: 30,
          near: 0.5,
          far: 120,
        }}
        dpr={[1, 1.75]}
        onPointerMissed={() => onSelectNode(null)}
      >
        <ambientLight intensity={1.9} />
        <directionalLight position={[12, 18, 10]} intensity={1.35} />

        {hasCampusGlb ? (
          <Suspense fallback={<ProceduralCampus />}>
            <GlbCampusModel />
          </Suspense>
        ) : (
          <ProceduralCampus />
        )}

        {nodes.map((node) => (
          <SensorTower
            key={node.id}
            node={node}
            isSelected={selectedNodeId === node.id}
            isHovered={hoveredNodeId === node.id}
            onHoverChange={(hovered) =>
              setHoveredNodeId(hovered ? node.id : null)
            }
            onSelect={(id) => onSelectNode(id)}
          />
        ))}

        <LabelProjector nodes={nodes} labelRefs={labelRefs} />

        <CameraController
          nodes={nodes}
          selectedNodeId={selectedNodeId}
          resetCounter={resetCounter}
        />
      </Canvas>

      {/* Projected Fixed-Pixel-Size Label Cards (single React root, no synchronous unmount race) */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        {nodes.map((node) => {
          const color = statusColor(node.status);
          const isOffline = node.status === "Offline";
          const isSelected = selectedNodeId === node.id;
          const isHovered = hoveredNodeId === node.id;

          return (
            <button
              key={node.id}
              ref={(el) => {
                labelRefs.current[node.id] = el;
              }}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectNode(node.id);
              }}
              onMouseEnter={() => setHoveredNodeId(node.id)}
              onMouseLeave={() => setHoveredNodeId(null)}
              style={{ opacity: 0 }}
              className={`absolute left-0 top-0 w-[114px] cursor-pointer rounded-xl border bg-white px-2.5 py-2 text-left shadow-[0_6px_16px_rgba(15,23,42,0.14)] transition-[border-color,box-shadow] ${
                isSelected
                  ? "z-20 border-[#2563eb] ring-2 ring-[#2563eb]/30"
                  : isHovered
                    ? "z-20 border-[#93c5fd]"
                    : "z-10 border-[#e5eaf0]"
              }`}
            >
              <div className="flex items-center gap-1.5 leading-none">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: color }}
                />
                <span className="text-[12px] font-semibold text-[#0f172a]">
                  {node.name}
                </span>
              </div>
              <div className="mt-1 truncate text-[11px] leading-none text-[#64748b]">
                {node.location}
              </div>
              <div className="mt-1 text-[14px] font-bold leading-none text-[#0f172a]">
                {isOffline ? "Offline" : `AQI ${node.aqi ?? "—"}`}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
