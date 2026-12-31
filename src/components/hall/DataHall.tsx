import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * A generic data centre, in metres: the hall on the left, the plant yard on the right. Sizes follow common US practice: 600 mm wide
 * 42U cabinets for 19-inch equipment, on a 600 mm raised-floor grid.
 */
const RACK = { w: 0.6, d: 1.1, h: 2.0 };
const PER_ROW = 10;
const UNITS = 13;
const TRAY_Y = 2.45;
// z of each row, and which way its doors face: backs share a hot aisle, fronts a cold one
const ROWS: [number, 1 | -1][] = [[-3.4, -1], [-1.5, 1], [1.5, -1], [3.4, 1]];
const LENGTH = PER_ROW * RACK.w;
const rackX = (i: number) => -LENGTH / 2 + RACK.w * (i + 0.5);

interface Part { at: [number, number, number]; size: [number, number, number] }

// Order matters: parts appear from first to last as work progresses.
const RACKS: Part[] = ROWS.flatMap(([z]) => Array.from({ length: PER_ROW }, (_, i): Part => ({ at: [rackX(i), 0, z], size: [RACK.w - 0.02, RACK.h, RACK.d] })));

const FACES: Part[] = ROWS.flatMap(([z, f]) => Array.from({ length: PER_ROW * UNITS }, (_, k): Part => ({
  at: [rackX(Math.floor(k / UNITS)), 0.12 + (k % UNITS) * 0.142, z + f * (RACK.d / 2 + 0.006)], size: [0.5, 0.118, 0.022],
})));

const LEDS: Part[] = FACES.flatMap((u, k) => [0.2, 0.165].slice(0, k % 3 === 0 ? 1 : 2).map((dx): Part => {
  const f = Math.sign(u.at[2] - ROWS[Math.floor(k / (PER_ROW * UNITS))][0]);
  return { at: [u.at[0] + dx * f, u.at[1] + 0.045, u.at[2] + f * 0.014], size: [0.028, 0.028, 0.012] };
}));

const TRAYS: Part[] = ROWS.flatMap(([z]) => Array.from({ length: PER_ROW }, (_, i) => {
  const x = rackX(i);
  const rail = (dz: number): Part => ({ at: [x, TRAY_Y, z + dz], size: [RACK.w, 0.07, 0.02] });
  const rung = (dx: number): Part => ({ at: [x + dx, TRAY_Y, z], size: [0.025, 0.02, 0.4] });
  return [rail(-0.21), rail(0.21), rung(-0.2), rung(0), rung(0.2)];
}).flat()).concat(
  // main run linking the rows
  Array.from({ length: 16 }, (_, i): Part[] => {
    const z = -3.4 + (6.8 / 16) * (i + 0.5);
    const x = -LENGTH / 2 - 0.35;
    return [
      { at: [x - 0.21, TRAY_Y + 0.12, z], size: [0.02, 0.07, 6.8 / 16] },
      { at: [x + 0.21, TRAY_Y + 0.12, z], size: [0.02, 0.07, 6.8 / 16] },
      { at: [x, TRAY_Y + 0.12, z], size: [0.4, 0.02, 0.025] },
    ];
  }).flat(),
);

const CABLES: Part[] = ROWS.flatMap(([z]) => Array.from({ length: PER_ROW }, (_, i): Part[] => {
  const x = rackX(i);
  return [
    ...[-0.12, -0.04, 0.04, 0.12].map((dz): Part => ({ at: [x, TRAY_Y + 0.025, z + dz], size: [RACK.w, 0.035, 0.05] })),
    { at: [x - 0.08, RACK.h, z - 0.1], size: [0.035, TRAY_Y - RACK.h + 0.02, 0.035] },
    { at: [x + 0.08, RACK.h, z - 0.1], size: [0.035, TRAY_Y - RACK.h + 0.02, 0.035] },
  ];
}).flat());

// cameras above the aisles
const CAMERAS: Part[] = [-4.5, 0].flatMap((z) => [-2.4, -0.8, 0.8, 2.4].flatMap((x): Part[] => [
  { at: [x, 2.95, z], size: [0.16, 0.1, 0.16] },
  { at: [x, 3.05, z], size: [0.02, 0.35, 0.02] },
]));

// ── Cooling ────────────────────────────────────────────────────────────
const CRAH_X = 4.55;
const CRAHS: Part[] = [-3.4, -1.15, 1.15, 3.4].map((z) => ({ at: [CRAH_X, 0, z], size: [0.9, 1.95, 1.8] }));
const CRAH_GRILLES: Part[] = CRAHS.flatMap((c) => Array.from({ length: 7 }, (_, i): Part => ({ at: [CRAH_X - 0.456, 0.18 + i * 0.1, c.at[2]], size: [0.02, 0.045, 1.5] })));

const YARD_X = 8.1;
const CHILLER_Z = [-4.3, -2.15, 0];
const CHILLERS: Part[] = CHILLER_Z.map((z) => ({ at: [YARD_X, 0.15, z], size: [3.4, 1.75, 1.9] }));
const FANS: Part[] = CHILLER_Z.flatMap((z) => [-1.1, 0, 1.1].map((dx): Part => ({ at: [YARD_X + dx, 1.9, z], size: [0.92, 0.16, 0.92] })));
const FAN_HUBS: Part[] = FANS.map((f) => ({ at: [f.at[0], 2.05, f.at[2]], size: [0.74, 0.02, 0.74] }));
const COILS: Part[] = CHILLER_Z.flatMap((z) => Array.from({ length: 9 }, (_, i): Part => ({ at: [YARD_X - 1.5 + i * 0.375, 0.35, z + 0.955], size: [0.3, 1.35, 0.02] })));

// Return-air ducts run over the hot aisles to a header above the cooling units.
const DUCT_Y = 3.15;
const DUCTS: Part[] = [
  ...[-2.45, 2.45].flatMap((z) => Array.from({ length: 10 }, (_, i): Part => ({ at: [-2.65 + i * 0.74, DUCT_Y, z], size: [0.72, 0.4, 0.62] }))),
  ...Array.from({ length: 10 }, (_, i): Part => ({ at: [CRAH_X, DUCT_Y, -3.38 + i * 0.75], size: [0.62, 0.4, 0.73] })),
];

// Chilled water: supply and return, along the units and out to each chiller.
const PIPE = 0.13;
const PIPE_Y = 2.45;
const pipes = (x: number, dz: number) => ({
  z: Array.from({ length: 12 }, (_, i): Part => ({ at: [x, PIPE_Y, -4.2 + i * 0.7], size: [PIPE, PIPE, 0.7] })),
  x: CHILLER_Z.flatMap((z) => Array.from({ length: 4 }, (_, i): Part => {
    const step = (6.75 - x) / 4;
    return { at: [x + step * (i + 0.5), PIPE_Y, z + dz], size: [step, PIPE, PIPE] };
  })),
  y: [
    ...CRAHS.map((c): Part => ({ at: [x, 1.95, c.at[2] + dz], size: [PIPE, PIPE_Y - 1.9, PIPE] })),
    ...CHILLER_Z.map((z): Part => ({ at: [6.75, 1.7, z + dz], size: [PIPE, PIPE_Y - 1.6, PIPE] })),
  ],
});
const SUPPLY = pipes(4.85, -0.18);
const RETURN = pipes(4.5, 0.18);

// ── Power ──────────────────────────────────────────────────────────────
const UPS: Part[] = Array.from({ length: 6 }, (_, i): Part => ({ at: [-2.5 + i * 0.82, 0, -4.95], size: [0.8, 1.9, 0.75] }));
const UPS_PANELS: Part[] = UPS.map((u) => ({ at: [u.at[0], 1.3, u.at[2] + 0.38], size: [0.34, 0.24, 0.02] }));
const BUSWAY: Part[] = ROWS.flatMap(([z]) => Array.from({ length: PER_ROW }, (_, i): Part[] => [
  { at: [rackX(i), 2.78, z + 0.12], size: [RACK.w, 0.11, 0.11] },
  { at: [rackX(i), 2.68, z + 0.12], size: [0.16, 0.12, 0.17] },
]).flat());
const GENERATORS: Part[] = [
  { at: [YARD_X, 0, 2.15], size: [3.7, 0.25, 1.6] },
  { at: [YARD_X, 0.25, 2.15], size: [3.6, 1.75, 1.5] },
];
const LOUVRES: Part[] = Array.from({ length: 10 }, (_, i): Part => ({ at: [YARD_X + 0.9, 0.5 + i * 0.13, 2.905], size: [1.5, 0.06, 0.02] }));
const STACK: Part[] = [{ at: [YARD_X - 1.3, 2, 2.15], size: [0.24, 0.9, 0.24] }];

const TRANSFORMER: Part[] = [
  { at: [YARD_X, 0, 4.2], size: [2.1, 0.2, 1.7] },
  { at: [YARD_X, 0.2, 4.2], size: [1.7, 1.5, 1.2] },
];
const TRANSFORMER_FINS: Part[] = Array.from({ length: 9 }, (_, i): Part => ({ at: [YARD_X - 0.72 + i * 0.18, 0.4, 4.9], size: [0.05, 1.05, 0.22] }));
const BUSHINGS: Part[] = [-0.45, 0, 0.45].map((dx): Part => ({ at: [YARD_X + dx, 1.7, 4.2], size: [0.13, 0.42, 0.13] }));
const SWITCHGEAR: Part[] = [2.55, 3.3].map((x): Part => ({ at: [x, 0, -4.95], size: [0.73, 2.15, 0.85] }));

// ── Controls, security and fire ────────────────────────────────────────
const MDA: Part[] = [-1.95, -1.3].map((z): Part => ({ at: [-4.3, 0, z], size: [0.9, 2, 0.62] }));
const PANELS: Part[] = [2.9, 3.6].map((z): Part => ({ at: [-4.6, 0.25, z], size: [0.3, 1.6, 0.62] }));
const SCREENS: Part[] = PANELS.map((c) => ({ at: [-4.44, 1.3, c.at[2]], size: [0.02, 0.26, 0.36] }));
const SENSORS: Part[] = ROWS.flatMap(([z, f]) => [1, 4, 7].map((i): Part => ({ at: [rackX(i) + 0.3, 1.55, z + f * (RACK.d / 2 + 0.05)], size: [0.1, 0.14, 0.08] })));
const DOOR: Part[] = [
  { at: [-4.8, 0, 0.05], size: [0.12, 2.3, 0.1] },
  { at: [-4.8, 0, 1.35], size: [0.12, 2.3, 0.1] },
  { at: [-4.8, 2.3, 0.7], size: [0.12, 0.1, 1.4] },
  { at: [-4.72, 1.1, 1.55], size: [0.05, 0.2, 0.12] },
];
const GAS: Part[] = [0, 1, 2, 3].map((i): Part => ({ at: [-4.55 + i * 0.42, 0, -5], size: [0.34, 1.55, 0.34] }));
const GAS_RISER: Part[] = [{ at: [-4.55, 1.5, -5], size: [0.08, 2, 0.08] }];
const GAS_MAIN: Part[] = Array.from({ length: 10 }, (_, i): Part => ({ at: [-4.55, 3.45, -4.75 + i * 0.5], size: [0.08, 0.08, 0.5] }));
const GAS_BRANCH: Part[] = Array.from({ length: 12 }, (_, i): Part => ({ at: [-4.25 + i * 0.6, 3.45, -0.3], size: [0.6, 0.08, 0.08] }));
const NOZZLES: Part[] = [-3, -1, 1, 3].map((x): Part => ({ at: [x, 3.28, -0.3], size: [0.13, 0.17, 0.13] }));
const SPRINKLER: Part[] = [-4.6, 4.7].flatMap((z) => Array.from({ length: 14 }, (_, i): Part => ({ at: [-4.3 + i * 0.6, 3.55, z], size: [0.6, 0.07, 0.07] })));
const HEADS: Part[] = [-4.6, 4.7].flatMap((z) => [-3.6, -1.8, 0, 1.8].map((x): Part => ({ at: [x, 3.42, z], size: [0.07, 0.13, 0.07] })));
const SAMPLING: Part[] = [-1.5, 1.5].flatMap((z) => Array.from({ length: 11 }, (_, i): Part => ({ at: [-3 + i * 0.6, 3.05, z], size: [0.6, 0.05, 0.05] })));

const clamp = (n: number) => Math.min(Math.max(n, 0), 1);
const M = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const V = new THREE.Vector3();
const S = new THREE.Vector3();
const BOX = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
const ROUND = () => new THREE.CylinderGeometry(0.5, 0.5, 1, 20);
const SHAPES = {
  box: BOX,
  y: ROUND().translate(0, 0.5, 0),
  x: ROUND().rotateZ(Math.PI / 2).translate(0, 0.5, 0),
  z: ROUND().rotateX(Math.PI / 2).translate(0, 0.5, 0),
};

function Parts({ parts, p, color, metalness = 0.6, roughness = 0.45, shadow = false, shape = "box", dim = false }:
  { parts: Part[]; p: number; color: string; metalness?: number; roughness?: number; shadow?: boolean; shape?: keyof typeof SHAPES; dim?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null!);
  useLayoutEffect(() => {
    const n = parts.length;
    parts.forEach((part, i) => {
      const grow = clamp(p * n - i);
      V.set(...part.at);
      S.set(part.size[0], Math.max(part.size[1] * grow, 1e-5), part.size[2]);
      ref.current.setMatrixAt(i, M.compose(V, Q, S));
    });
    ref.current.count = Math.ceil(p * n);
    ref.current.instanceMatrix.needsUpdate = true;
  }, [parts, p]);
  return (
    <instancedMesh ref={ref} args={[SHAPES[shape], undefined, parts.length]} frustumCulled={false} castShadow={shadow && !dim} receiveShadow={shadow}>
      <meshStandardMaterial key={dim ? "dim" : "full"} color={color} metalness={metalness} roughness={roughness} transparent={dim} opacity={dim ? 0.07 : 1} depthWrite={!dim} />
    </instancedMesh>
  );
}

const BRONZE = new THREE.Color("#C6A06B").multiplyScalar(1.6);
const GREEN = new THREE.Color("#7BE0A0").multiplyScalar(1.8);

/** Bronze once powered for pre-commissioning, green once systems testing passes. */
function Lights({ powered, tested, dim }: { powered: number; tested: number; dim: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null!);
  useLayoutEffect(() => {
    LEDS.forEach((l, i) => ref.current.setMatrixAt(i, M.compose(V.set(...l.at), Q, S.set(...l.size))));
    ref.current.instanceMatrix.needsUpdate = true;
  }, []);
  useLayoutEffect(() => {
    const n = LEDS.length;
    LEDS.forEach((_, i) => ref.current.setColorAt(i, i < tested * n ? GREEN : BRONZE));
    ref.current.count = Math.ceil(powered * n);
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [powered, tested]);
  return (
    <instancedMesh ref={ref} args={[BOX, undefined, LEDS.length]} frustumCulled={false}>
      <meshBasicMaterial key={dim ? "dim" : "full"} toneMapped={false} transparent={dim} opacity={dim ? 0.1 : 1} />
    </instancedMesh>
  );
}

/** The design: outlines of what will be there. */
function Outline({ p }: { p: number }) {
  const geometry = useMemo(() => {
    const pts: number[] = [];
    const box = ({ at: [x, y, z], size: [w, h, d] }: Part) => {
      const c = [0, 1].flatMap((i) => [0, 1].flatMap((j) => [0, 1].map((k) => [x + (i - 0.5) * w, y + j * h, z + (k - 0.5) * d])));
      for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) pts.push(...c[a], ...c[b]);
    };
    [...RACKS, ...CRAHS, ...CHILLERS, ...UPS, ...SWITCHGEAR, GENERATORS[1], TRANSFORMER[1]].forEach(box);
    box({ at: [0.3, 0, 0], size: [10.2, 3.7, 10.8] });
    ROWS.forEach(([z]) => box({ at: [0, TRAY_Y, z], size: [LENGTH, 0.07, 0.44] }));
    return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  }, []);
  return <lineSegments geometry={geometry}><lineBasicMaterial color="#C6A06B" transparent opacity={0.32 * p} /></lineSegments>;
}

function Floor() {
  const grid = useMemo(() => {
    const pts: number[] = [];
    for (let x = -4.8; x <= 5.41; x += 0.6) pts.push(x, 0.002, -5.4, x, 0.002, 5.4);
    for (let z = -5.4; z <= 5.41; z += 0.6) pts.push(-4.8, 0.002, z, 5.4, 0.002, z);
    return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  }, []);
  return (
    <>
      <mesh position={[0.3, -0.05, 0]} receiveShadow>
        <boxGeometry args={[10.2, 0.1, 10.8]} />
        <meshStandardMaterial color="#26282F" metalness={0.35} roughness={0.5} />
      </mesh>
      <mesh position={[8.1, -0.05, 0]} receiveShadow>
        <boxGeometry args={[4.8, 0.1, 10.8]} />
        <meshStandardMaterial color="#3A3A3C" metalness={0.05} roughness={0.95} />
      </mesh>
      <lineSegments geometry={grid}><lineBasicMaterial color="#454851" /></lineSegments>
    </>
  );
}

/** Drag to turn. Zoom is off, so the page still scrolls normally over the scene. */
function Rig({ close }: { close: boolean }) {
  const { camera, gl, scene, invalidate, size } = useThree();
  useEffect(() => {
    const env = new THREE.PMREMGenerator(gl).fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.35;
    const controls = new OrbitControls(camera, gl.domElement);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.minPolarAngle = 0.5;
    controls.maxPolarAngle = 1.35;
    controls.target.set(close ? 0.2 : 2.2, close ? 0.9 : 0.5, 0);
    controls.update();
    gl.domElement.style.touchAction = "pan-y";
    const draw = () => invalidate();
    controls.addEventListener("change", draw);
    draw();
    return () => { controls.dispose(); env.dispose(); };
  }, [camera, gl, scene, invalidate, close]);

  useEffect(() => {
    // keep the whole hall in frame on narrow screens
    const cam = camera as THREE.PerspectiveCamera;
    const reach = close ? 0.47 : 0.43;
    cam.fov = Math.max(30, THREE.MathUtils.radToDeg(2 * Math.atan((reach * size.height) / size.width)));
    cam.updateProjectionMatrix();
    invalidate();
  }, [camera, size, invalidate, close]);
  return null;
}

const DONE: Record<string, number> = Object.fromEntries(
  ["design", "equipment", "hvac", "containment", "cabling", "racks", "plant", "devices", "precom", "ist", "handover"].map((k) => [k, 1]),
);

/** `focus` is "all", a system, or one part. Everything without that tag fades back. */
export default function DataHall({ progress: p = DONE, focus, close = false }: { progress?: Record<string, number>; focus: string; close?: boolean }) {
  const tag = (...tags: string[]) => ({ dim: focus !== "all" && !tags.includes(focus) });
  // Bodies go up first, then their fans, grilles and panels.
  const body = clamp(p.plant * 1.5);
  const detail = clamp(p.plant * 1.5 - 0.5);
  const yard = clamp(p.plant * 3);
  const crah = tag("cooling", "crah");
  const chillers = tag("cooling", "chillers");
  const pipesOn = tag("cooling", "pipes");
  const gas = tag("fire", "gas", "it");
  const water = tag("fire", "sprinkler", "it");
  return (
    <Canvas frameloop="demand" shadows={{ type: THREE.PCFShadowMap }} dpr={[1, 2]} camera={{ position: close ? [-8.2, 7.6, 14.2] : [-9.5, 10.5, 19.5], fov: 30 }}
      aria-label="3D model of a data centre with server racks, cooling, power, controls and fire protection" role="img">
      <Rig close={close} />
      <hemisphereLight args={["#DDE3F0", "#0A0A0C", 0.35 + p.handover * 0.5]} />
      <directionalLight position={[-5, 11, 6]} intensity={1.5 + p.handover} color="#FFE9CC" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004}
        shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={9} shadow-camera-bottom={-9} />
      <directionalLight position={[-4, 3, 10]} intensity={0.9} color="#DDE3F0" />
      <Floor />
      <Outline p={p.design} />

      <Parts {...tag("it", "network", "trays")} parts={TRAYS} p={p.containment} color="#A9ACB3" metalness={0.85} roughness={0.35} />
      <Parts {...tag("it", "network", "cables")} parts={CABLES} p={p.cabling} color="#C6A06B" metalness={0.1} roughness={0.6} />
      <Parts {...tag("it", "network", "racks", "servers")} parts={RACKS} p={p.racks} color="#34363F" metalness={0.5} shadow />
      <Parts {...tag("it", "network", "mda")} parts={MDA} p={p.racks} color="#6E5A3C" metalness={0.4} shadow />
      <Parts {...tag("it", "network", "racks", "servers")} parts={FACES} p={p.devices} color="#8B8F9B" metalness={0.8} roughness={0.35} />
      <Lights {...tag("it", "network", "servers")} powered={p.precom} tested={p.ist} />

      <Parts {...tag("it", "controls", "cameras")} parts={CAMERAS} p={p.devices} color="#F0ECE5" metalness={0.1} />
      <Parts {...tag("it", "controls", "sensors")} parts={SENSORS} p={p.devices} color="#E3B667" metalness={0.1} />
      <Parts {...tag("it", "controls", "bms", "fire")} parts={PANELS} p={p.devices} color="#A3A7B0" metalness={0.3} shadow />
      <Parts {...tag("it", "controls", "bms", "fire")} parts={SCREENS} p={p.devices} color="#7FB2E5" metalness={0} />
      <Parts {...tag("it", "controls", "door", "fire")} parts={DOOR} p={p.devices} color="#C9CBD1" metalness={0.5} />

      <Parts {...tag("it", "fire", "detect")} parts={SAMPLING} p={p.devices} shape="x" color="#E08A6A" metalness={0.1} />
      <Parts {...gas} parts={GAS} p={p.devices} shape="y" color="#B4382C" metalness={0.3} shadow />
      <Parts {...gas} parts={GAS_RISER} p={p.devices} shape="y" color="#B4382C" metalness={0.3} />
      <Parts {...gas} parts={GAS_MAIN} p={p.devices} shape="z" color="#B4382C" metalness={0.3} />
      <Parts {...gas} parts={GAS_BRANCH} p={p.devices} shape="x" color="#B4382C" metalness={0.3} />
      <Parts {...gas} parts={NOZZLES} p={p.devices} shape="y" color="#D8DADF" />
      <Parts {...water} parts={SPRINKLER} p={p.devices} shape="x" color="#5F7F9E" metalness={0.3} />
      <Parts {...water} parts={HEADS} p={p.devices} shape="y" color="#D8DADF" />

      <Parts {...tag("cooling", "ducts")} parts={DUCTS} p={p.hvac} color="#B4BAC4" metalness={0.7} roughness={0.4} shadow />
      {([["#5F9FD6", SUPPLY], ["#D0705A", RETURN]] as const).map(([color, run]) => (
        (["z", "x", "y"] as const).map((axis) => <Parts key={color + axis} {...pipesOn} parts={run[axis]} p={p.hvac} shape={axis} color={color} metalness={0.2} />)
      ))}
      <Parts {...crah} parts={CRAHS} p={body} color="#D9DADD" metalness={0.2} shadow />
      <Parts {...crah} parts={CRAH_GRILLES} p={detail} color="#4A4D55" />
      <Parts {...chillers} parts={CHILLERS} p={body} color="#D3D5D9" metalness={0.25} shadow />
      <Parts {...chillers} parts={COILS} p={detail} color="#5D616A" metalness={0.7} />
      <Parts {...chillers} parts={FANS} p={detail} color="#8C9099" shape="y" />
      <Parts {...chillers} parts={FAN_HUBS} p={detail} color="#1A1B1F" shape="y" />

      <Parts {...tag("power", "ups")} parts={UPS} p={body} color="#4B4E57" shadow />
      <Parts {...tag("power", "ups")} parts={UPS_PANELS} p={detail} color="#C6A06B" metalness={0.2} />
      <Parts {...tag("power", "switchgear")} parts={SWITCHGEAR} p={body} color="#7C8089" shadow />
      <Parts {...tag("power", "busway")} parts={BUSWAY} p={body} color="#B5613C" metalness={0.5} />
      <Parts {...tag("power", "generator")} parts={GENERATORS} p={yard} color="#8F7449" metalness={0.3} shadow />
      <Parts {...tag("power", "generator")} parts={LOUVRES} p={detail} color="#4F4230" />
      <Parts {...tag("power", "generator")} parts={STACK} p={detail} color="#8C9099" shape="y" />
      <Parts {...tag("power", "transformer")} parts={TRANSFORMER} p={yard} color="#5E6C66" metalness={0.3} shadow />
      <Parts {...tag("power", "transformer")} parts={TRANSFORMER_FINS} p={detail} color="#4C5853" />
      <Parts {...tag("power", "transformer")} parts={BUSHINGS} p={detail} color="#A5663F" shape="y" metalness={0.1} />
    </Canvas>
  );
}
