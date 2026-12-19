import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { clamp, prefersReduced } from "../lib/format";
import { BEHIND, C, Coin, cursor, Studio } from "./kit";

const RING = { ELIGIBLE: "#35d98c", CONDITIONAL: C.yellow, NOT_ELIGIBLE: "#ff5b97" };

/** Ring of segments: one per detail collected, then the eligibility strength once there is a verdict. */
function Ring({ filled, total, status, score }) {
  const refs = useRef([]);
  const n = status ? 40 : Math.max(1, total);
  const geo = useMemo(() => {
    const gap = status ? 0.05 : 0.1, arc = (Math.PI * 2) / n - gap;
    return new THREE.TorusGeometry(1.5, 0.062, 10, Math.max(6, Math.round(60 / n)), arc);
  }, [n, status]);
  const lit = status ? Math.round((score / 100) * n) : filled;
  const on = useMemo(() => new THREE.Color(status ? RING[status] : C.yellow), [status]);
  const off = useMemo(() => new THREE.Color("#0d7481"), []);
  const clock0 = useRef(0);
  useEffect(() => { clock0.current = 0; }, [status, score]);
  useFrame((_, dt) => {
    clock0.current += dt;
    refs.current.forEach((m, i) => {
      if (!m || i >= n) return;
      const isOn = i < lit && clock0.current > i * 0.028;
      m.material.color.lerp(isOn ? on : off, 1 - Math.exp(-10 * dt));
    });
  });
  return (
    <group>
      {Array.from({ length: n }, (_, i) => (
        <mesh key={`${n}-${i}`} ref={(m) => { refs.current[i] = m; }} geometry={geo} rotation-z={Math.PI / 2 - ((i + 1) / n) * Math.PI * 2 + (status ? 0.025 : 0.05)}>
          <meshBasicMaterial color="#0d7481" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/** Marigold petals thrown when the verdict is "eligible". */
function Burst({ fire }) {
  const ref = useRef(), t = useRef(99), N = 110;
  const seeds = useMemo(() => Array.from({ length: N }, () => {
    const a = Math.random() * Math.PI * 2, v = 1.6 + Math.random() * 2.6;
    return { vx: Math.cos(a) * v, vy: 1.2 + Math.random() * 3.6, vz: Math.sin(a) * v * 0.5 + 0.6, r: Math.random() * 6, s: 0.6 + Math.random() };
  }), []);
  const o = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    const c = new THREE.Color();
    seeds.forEach((_, i) => ref.current.setColorAt(i, c.set([C.marigold, C.yellow, C.pink, C.white][i % 4])));
    ref.current.instanceColor.needsUpdate = true;
  }, [seeds]);
  useEffect(() => { if (fire) t.current = 0; }, [fire]);
  useFrame((_, dt) => {
    t.current += dt;
    const k = t.current;
    ref.current.visible = k < 3.4;
    if (!ref.current.visible) return;
    const drag = 1 - Math.exp(-1.6 * k);
    seeds.forEach((s, i) => {
      o.position.set((s.vx / 1.6) * drag * 1.3, (s.vy / 1.6) * drag * 1.4 - 0.42 * k * k, (s.vz / 1.6) * drag);
      o.rotation.set(k * 4 + s.r, k * 3 + s.r, s.r);
      o.scale.setScalar(s.s * clamp((3.4 - k) / 0.8) * clamp(k * 8));
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[undefined, undefined, N]} frustumCulled={false}><circleGeometry args={[0.075, 6]} /><meshStandardMaterial roughness={0.7} side={THREE.DoubleSide} /></instancedMesh>;
}

function Actor({ status, thinking, still }) {
  const g = useRef(), spin = useRef(0), speed = useRef(0.5), flip = useRef(0), seen = useRef(status);
  useFrame(({ clock }, dt) => {
    dt = Math.min(dt, 0.05);
    if (status !== seen.current) { seen.current = status; if (status) flip.current = 1; }
    flip.current = Math.max(0, flip.current - dt * 0.85);
    const t = still ? 0 : clock.elapsedTime;
    speed.current = THREE.MathUtils.damp(speed.current, thinking ? 7.5 : 0, 3, dt);
    spin.current += speed.current * dt;
    // When idle, settle to the nearest face so the rupee sign is readable.
    if (!thinking) spin.current = THREE.MathUtils.damp(spin.current, Math.round(spin.current / Math.PI) * Math.PI, 3, dt);
    const ease = 1 - (1 - flip.current) ** 3, down = status === "NOT_ELIGIBLE";
    g.current.rotation.y = spin.current + (thinking ? 0 : Math.sin(t * 0.9) * 0.38 + cursor.x * 0.35);
    g.current.rotation.x = ease * Math.PI * 4 + THREE.MathUtils.lerp(0, down ? -0.5 : 0, 1 - flip.current) - cursor.y * 0.15;
    g.current.rotation.z = THREE.MathUtils.damp(g.current.rotation.z, down ? -0.22 : 0, 4, dt);
    g.current.position.y = Math.sin(flip.current * Math.PI) * 0.35 + (still ? 0 : Math.sin(t * 1.3) * 0.03);
  });
  return <group ref={g}><Coin scale={1.12} /></group>;
}

export default function VerdictStage({ filled, total, evaluation, thinking, pulse }) {
  const still = prefersReduced(), status = evaluation?.status;
  return (
    <Canvas camera={{ position: [0, 0, 6.1], fov: 48.5 }} dpr={[1, 2]} gl={{ alpha: true, antialias: true }} style={BEHIND} aria-hidden="true">
      <ambientLight intensity={0.7} />
      <directionalLight position={[-3, 5, 5]} intensity={2.4} color="#fff1d8" />
      <Studio />
      <Ring filled={filled} total={total || 9} status={status} score={evaluation?.score || 0} />
      <Actor status={status ? `${status}` : null} thinking={thinking} still={still} />
      {!still && <Burst fire={status === "ELIGIBLE" ? pulse : 0} />}
    </Canvas>
  );
}
