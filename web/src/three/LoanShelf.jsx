import { useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { LOAN_TYPES } from "../lib/constants";
import { prefersReduced } from "../lib/format";
import { BEHIND, LOAN_MODEL, Studio } from "./kit";

/** The four loan miniatures, drawn in one canvas behind the four buttons. */
function Item({ type, index, selected, hovered, still }) {
  const ref = useRef(), hop = useRef(0), was = useRef(false);
  const { viewport } = useThree();
  const Model = LOAN_MODEL[type], on = selected === type, hot = hovered === type;
  const x = ((index + 0.5) / 4 - 0.5) * viewport.width;
  const size = Math.min(viewport.height * 0.34, viewport.width / 4 / 2.9);
  useFrame(({ clock }, dt) => {
    if (on && !was.current) hop.current = 1;
    was.current = on;
    hop.current = Math.max(0, hop.current - dt * 1.5);
    const g = ref.current, t = still ? 0 : clock.elapsedTime, jump = Math.sin(hop.current * Math.PI) * 0.5;
    g.position.y = -viewport.height * 0.36 + jump * viewport.height * 0.3 + (on && !still ? Math.abs(Math.sin(t * 2)) * 0.03 : 0);
    const spin = hop.current * Math.PI * 2;
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, -0.5 + (hot ? 0.75 : 0) + Math.sin(t * 0.8 + index) * 0.12, 6, dt);
    g.children[0].rotation.y = spin;
    g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, size * (on ? 1.12 : hot ? 1.08 : 1), 9, dt));
  });
  return <group ref={ref} position-x={x} rotation-y={-0.5}><group><Model /></group></group>;
}

export default function LoanShelf({ selected, hovered }) {
  const still = prefersReduced();
  return (
    <Canvas orthographic camera={{ position: [0, 3.2, 9], zoom: 60 }} dpr={[1, 2]} gl={{ alpha: true, antialias: true }} aria-hidden="true"
      style={BEHIND}
      onCreated={({ camera }) => camera.lookAt(0, 0, 0)}>
      <ambientLight intensity={0.8} />
      <directionalLight position={[-4, 7, 6]} intensity={2.6} color="#fff1d8" />
      <Studio />
      {LOAN_TYPES.map((t, i) => <Item key={t} type={t} index={i} selected={selected} hovered={hovered} still={still} />)}
    </Canvas>
  );
}
