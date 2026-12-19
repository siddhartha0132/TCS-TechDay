import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { clamp, prefersReduced, smooth } from "../lib/format";
import { GATES, journey } from "./journey";
import { BEHIND, C, Car, Cap, Coin, cursor, Garland, getArch, House, labelTexture, Studio, Wallet } from "./kit";

const R = 0.95; // coin radius
const path = new THREE.CatmullRomCurve3(
  [[0, 0, 16], [0, 0, 8], [0, 0, 0], [0, 0, -8], [0.7, 0, -16], [0.4, 0, -24], [-0.6, 0, -32], [-0.2, 0, -40], [0, 0, -48], [0, 0, -58]].map((p) => new THREE.Vector3(...p)),
);
const LENGTH = path.getLength();
const at = (d) => path.getPointAt(clamp(d / LENGTH));
const heading = (d) => { const t = path.getTangentAt(clamp(d / LENGTH)); return Math.atan2(t.x, t.z); };

const START = 16, GATE0 = 26, GAP = 5;
const GATE_D = GATES.map((_, i) => GATE0 + i * GAP);
const END = GATE_D[5] + 12;

/* One pose per chapter: how far the coin has rolled, then camera and target relative to the coin.
   Under the arches the coin rests midway between two gates and cam.x > 0.92 * cam.z, so no pillar hides it. */
const POSES = [
  { d: START, cam: [2.7, 1.5, 7.3], look: [0.1, 1.15, 0] },
  { d: GATE0 - 3.6, cam: [5.6, 2.2, 6.6], look: [0, 1.75, -1.6] },
  { d: GATE_D[1] + 2.7, cam: [8.0, 2.9, 5.0], look: [0, 1.9, -0.9] },
  { d: GATE_D[4] + 2.9, cam: [8.6, 4.6, 4.6], look: [0, 1.75, -0.8] },
  { d: GATE_D[5] + 3.2, cam: [-6.4, 2.7, -7.4], look: [0, 1.95, 1.2] },
  { d: END, cam: [1.2, 2.9, 9.4], look: [0.35, 1.35, -1.4] },
];
const mix = (a, b, t) => a + (b - a) * t;
function pose(s) {
  const i = Math.min(POSES.length - 2, Math.floor(clamp(s, 0, POSES.length - 1)));
  const t = smooth(clamp(s - i)), a = POSES[i], b = POSES[i + 1];
  return { d: mix(a.d, b.d, t), cam: a.cam.map((v, k) => mix(v, b.cam[k], t)), look: a.look.map((v, k) => mix(v, b.look[k], t)) };
}

// ------------------------------------------------------------------ one gate = one rule
function Gate({ index, state }) {
  const { rule, name } = GATES[index];
  const d = GATE_D[index], p = at(d);
  const plaques = useRef([]), trim = useRef(), shown = useRef("name"), flip = useRef(1);
  const { body, trim: trimGeo } = getArch();
  const tex = useMemo(() => ({
    name: labelTexture(name, { bg: C.white, fg: C.deep }),
    pass: labelTexture(`${name}  ✓`, { bg: C.leaf, fg: "#ffffff" }),
    fail: labelTexture(`${name}  !`, { bg: C.yellow, fg: C.deep }),
  }), [name]);

  useFrame((_, dt) => {
    const passed = state.current.d > d - 0.3;
    const verdict = journey.results?.[rule];
    const want = !passed || verdict === undefined ? "name" : verdict ? "pass" : "fail";
    if (want !== shown.current) { flip.current -= dt * 7; if (flip.current <= -1) flip.current = -1; }
    if (want !== shown.current && flip.current <= 0) { shown.current = want; plaques.current.forEach((m) => { m.material.map = tex[want]; }); }
    if (want === shown.current) flip.current = Math.min(1, Math.max(0, flip.current) + dt * 5);
    plaques.current.forEach((m) => { m.scale.y = Math.max(0.02, flip.current); });
    const target = passed ? 1 : 0, mat = trim.current;
    mat.emissiveIntensity = THREE.MathUtils.damp(mat.emissiveIntensity, target * 0.55, 6, dt);
  });

  return (
    <group position={[p.x, 0, p.z]} rotation-y={heading(d) + Math.PI}>
      <mesh geometry={body} castShadow receiveShadow><meshLambertMaterial color={index % 2 ? C.pink : C.rani} /></mesh>
      <mesh geometry={trimGeo}><meshStandardMaterial ref={trim} color={C.yellow} emissive={C.marigold} emissiveIntensity={0} roughness={0.4} metalness={0.2} /></mesh>
      <mesh position={[0, 4.86, 0]} castShadow><boxGeometry args={[4.55, 0.22, 0.85]} /><meshStandardMaterial color={C.white} roughness={0.6} /></mesh>
      {[-1.75, -0.875, 0, 0.875, 1.75].map((x) => (
        <mesh key={x} position={[x, 5.12, 0]} scale={[1, 1.25, 1]} castShadow><sphereGeometry args={[0.2, 18, 12]} /><meshStandardMaterial color={C.yellow} roughness={0.45} metalness={0.35} /></mesh>
      ))}
      <Garland y={3.12} width={1.42} z={0.42} />
      {[0, Math.PI].map((r, i) => (
        <group key={r} rotation-y={r}>
          <mesh position={[0, 4.2, 0.315]}><boxGeometry args={[2.95, 0.78, 0.04]} /><meshStandardMaterial color={C.deep} roughness={0.5} /></mesh>
          <mesh ref={(m) => { if (m) plaques.current[i] = m; }} position={[0, 4.2, 0.345]}>
            <planeGeometry args={[2.72, 0.68]} /><meshBasicMaterial map={tex.name} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ------------------------------------------------------------------ the road, edged with marigolds
function Road() {
  const edge = useRef();
  const geo = useMemo(() => {
    const n = 160, pos = [], idx = [], nor = [];
    for (let i = 0; i <= n; i++) {
      const p = path.getPointAt(i / n), t = path.getTangentAt(i / n), nx = -t.z, nz = t.x;
      pos.push(p.x + nx * 1.25, 0.012, p.z + nz * 1.25, p.x - nx * 1.25, 0.012, p.z - nz * 1.25);
      nor.push(0, 1, 0, 0, 1, 0);
      if (i < n) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    return g;
  }, []);
  const N = 250;
  useLayoutEffect(() => {
    const o = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const u = Math.floor(i / 2) / (N / 2 - 1), p = path.getPointAt(u), t = path.getTangentAt(u), side = i % 2 ? 1.33 : -1.33;
      o.position.set(p.x - t.z * side, 0.05, p.z + t.x * side);
      o.rotation.set(i, i * 1.7, 0);
      o.updateMatrix();
      edge.current.setMatrixAt(i, o.matrix);
      edge.current.setColorAt(i, c.set(i % 4 < 2 ? C.marigold : C.yellow));
    }
    edge.current.instanceMatrix.needsUpdate = true;
    edge.current.instanceColor.needsUpdate = true;
  }, []);
  return (
    <>
      <mesh geometry={geo} receiveShadow><meshLambertMaterial color="#0b6a77" side={THREE.DoubleSide} /></mesh>
      <instancedMesh ref={edge} args={[undefined, undefined, N]}><icosahedronGeometry args={[0.075, 1]} /><meshStandardMaterial roughness={0.85} flatShading /></instancedMesh>
    </>
  );
}

// ------------------------------------------------------------------ drifting marigold petals
function Petals({ count = 90, state, still }) {
  const ref = useRef();
  const seeds = useMemo(() => Array.from({ length: count }, () => ({
    x: (Math.random() - 0.5) * 15, y: Math.random() * 7, z: (Math.random() - 0.65) * 22, v: 0.25 + Math.random() * 0.4, a: Math.random() * 6, s: 0.5 + Math.random() * 0.8,
  })), [count]);
  const geo = useMemo(() => {
    const g = new THREE.CircleGeometry(0.1, 7);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { p.setX(i, p.getX(i) * 0.62); p.setZ(i, p.getY(i) ** 2 * 3.4); }
    g.computeVertexNormals();
    return g;
  }, []);
  useLayoutEffect(() => {
    const c = new THREE.Color();
    seeds.forEach((_, i) => ref.current.setColorAt(i, c.set([C.marigold, C.yellow, C.pink][i % 3])));
    ref.current.instanceColor.needsUpdate = true;
  }, [seeds]);
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock, camera }) => {
    const t = still ? 0 : clock.elapsedTime, base = state.current.pos;
    seeds.forEach((s, i) => {
      const y = (((s.y - t * s.v) % 7) + 7) % 7;
      // wrap each petal around the coin so the cloud travels with it
      const z = base.z + ((((s.z - base.z) % 22) + 22) % 22) - 15;
      o.position.set(base.x + s.x + Math.sin(t * 0.7 + s.a) * 0.5, y, z);
      o.rotation.set(t * s.v * 2 + s.a, t * 0.6 + s.a, s.a);
      o.scale.setScalar(s.s * clamp((o.position.distanceTo(camera.position) - 3) / 2)); // none right in front of the lens
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[geo, undefined, count]} frustumCulled={false}><meshStandardMaterial roughness={0.7} side={THREE.DoubleSide} /></instancedMesh>;
}

// ------------------------------------------------------------------ plaza: what the loan buys, and what it costs
const STACK = 22;
function Stack({ x, z, color, metal, share }) {
  const ref = useRef(), h = useRef(0), o = useMemo(() => new THREE.Object3D(), []);
  useFrame((_, dt) => {
    h.current = THREE.MathUtils.damp(h.current, Math.max(1, Math.round(share() * STACK)), 5, dt);
    for (let i = 0; i < STACK; i++) {
      const k = clamp(h.current - i + 0.02);
      o.position.set(Math.sin(i * 2.4) * 0.025, 0.045 + i * 0.082 + (1 - k) * 0.5, Math.cos(i * 3.1) * 0.025);
      o.scale.setScalar(k > 0.02 ? 1 : 0.0001);
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group position={[x, 0, z]}>
      <instancedMesh ref={ref} args={[undefined, undefined, STACK]} castShadow frustumCulled={false}>
        <cylinderGeometry args={[0.42, 0.42, 0.07, 40]} /><meshStandardMaterial color={color} metalness={metal} roughness={0.28} />
      </instancedMesh>
    </group>
  );
}
function Plaza() {
  const p = at(END);
  const spots = [[-2.75, -3.6, 1.25, Wallet, 1.0], [-0.8, -4.3, 1.6, House, 1.05], [1.2, -4.3, 1.45, Car, 0.95], [3.1, -3.6, 1.2, Cap, 0.95]];
  return (
    <group position={[p.x, 0, p.z]}>
      {spots.map(([x, z, h, Model, s], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position-y={h / 2} castShadow receiveShadow><cylinderGeometry args={[0.88, 0.94, h, 48]} /><meshStandardMaterial color={C.white} roughness={0.6} /></mesh>
          <mesh position-y={h - 0.05}><cylinderGeometry args={[0.9, 0.9, 0.07, 48]} /><meshStandardMaterial color={C.yellow} metalness={0.4} roughness={0.35} /></mesh>
          <Model position={[0, h, 0]} rotation-y={[0.35, 0.25, -0.3, -0.35][i]} scale={s * 0.66} />
        </group>
      ))}
      <Stack x={1.45} z={0.5} color={C.gold} metal={1} share={() => journey.emi.principalShare} />
      <Stack x={2.5} z={0.5} color={C.rani} metal={0.25} share={() => 1 - journey.emi.principalShare} />
    </group>
  );
}

// ------------------------------------------------------------------ coin, camera and light, driven by scroll
function Director({ state, still }) {
  const coin = useRef(), yaw = useRef(), roll = useRef(), sun = useRef(), target = useRef();
  const { camera, size } = useThree();
  const s = useRef(journey.progress), look = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    // Keep the action beside the text on wide screens, above it on phones.
    const { width: w, height: h } = size, side = w >= 900;
    camera.fov = side ? 36 : 46;
    camera.setViewOffset(w, h, side ? -w * 0.2 : 0, side ? 0 : h * 0.2, w, h);
    camera.updateProjectionMatrix();
    return () => camera.clearViewOffset();
  }, [camera, size]);

  useFrame(({ clock }, dt) => {
    journey.measure?.();
    s.current = still ? journey.progress : THREE.MathUtils.damp(s.current, journey.progress, 4.5, Math.min(dt, 0.05));
    const { d, cam, look: l } = pose(s.current), p = at(d), t = still ? 0 : clock.elapsedTime;
    const rolling = smooth(clamp(s.current * 1.8));
    state.current.d = d; state.current.pos.copy(p);

    // The sample applicant asks for ₹60 L and qualifies for less: the coin shrinks once a rule caps it.
    const capped = journey.results?.foir === false ? smooth(clamp((d - GATE_D[5]) / 2)) : 0;
    const scale = R * (1 - 0.28 * capped) ;
    coin.current.position.set(p.x, scale + 0.015, p.z);
    coin.current.scale.setScalar(scale);
    const facing = 0.3 + Math.sin(t * 0.8) * 0.42 + cursor.x * 0.25;
    yaw.current.rotation.y = mix(facing, heading(d) - Math.PI / 2, rolling);
    roll.current.rotation.z = mix(0, (d - START) / R, rolling);

    camera.position.set(p.x + cam[0] + cursor.x * 0.25, cam[1] + cursor.y * 0.12, p.z + cam[2]);
    look.set(p.x + l[0], l[1], p.z + l[2]);
    camera.lookAt(look);

    sun.current.position.set(p.x - 4.5 * clamp(cam[0] / 3, -1, 1), 9, p.z + 5.5 * clamp(cam[2] / 4, -1, 1)); // the sun stays behind the camera
    target.current.position.set(p.x, 0, p.z - 2);
    sun.current.target = target.current;
  });

  return (
    <>
      <group ref={coin}><group ref={yaw}><group ref={roll}><Coin /></group></group></group>
      <object3D ref={target} />
      <directionalLight ref={sun} intensity={2.9} color="#fff1d8" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.03}
        shadow-camera-left={-13} shadow-camera-right={13} shadow-camera-top={13} shadow-camera-bottom={-13} shadow-camera-near={0.5} shadow-camera-far={34} />
    </>
  );
}

function World({ still }) {
  const state = useRef({ d: START, pos: new THREE.Vector3(0, 0, 0) });
  return (
    <>
      <color attach="background" args={[C.peacock]} />
      <fog attach="fog" args={[C.peacock, 11, 38]} />
      <hemisphereLight args={["#fff3ea", "#5d4a63", 1.5]} />
      <Studio />
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -20]} receiveShadow><planeGeometry args={[180, 180]} /><meshLambertMaterial color="#064751" /></mesh>
      <Road />
      {GATES.map((g, i) => <Gate key={g.rule} index={i} state={state} />)}
      <Plaza />
      <Petals state={state} still={still} />
      <Director state={state} still={still} />
    </>
  );
}

export default function JourneyScene({ active }) {
  const still = prefersReduced();
  return (
    <Canvas shadows="percentage" dpr={[1, 1.75]} frameloop={active ? "always" : "never"} camera={{ fov: 36, near: 0.1, far: 80 }}
      gl={{ antialias: true, powerPreference: "high-performance" }} style={BEHIND} aria-hidden="true">
      <World still={still} />
    </Canvas>
  );
}
