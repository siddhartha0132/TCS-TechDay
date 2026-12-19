/* Everything here is modelled in code: no downloaded assets, so it works offline and under the strict CSP. */
import { useLayoutEffect, useMemo, useRef } from "react";
import { Environment, Lightformer, RoundedBox } from "@react-three/drei";
import * as THREE from "three";

export const C = {
  peacock: "#07505a", deep: "#063b43", teal: "#12909c", mist: "#d8eff0", gold: "#f0a818", marigold: "#ff9d0a", yellow: "#ffc933",
  rani: "#dc2670", pink: "#ef5f97", white: "#fffaf2", leaf: "#16a362", indigo: "#4a4fc4",
};

/** Cursor position in the window, -1..1 on both axes. The canvases ignore pointer events so the page stays clickable. */
export const cursor = { x: 0, y: 0 };
window.addEventListener("pointermove", (e) => { cursor.x = (e.clientX / innerWidth) * 2 - 1; cursor.y = 1 - (e.clientY / innerHeight) * 2; }, { passive: true });
export const BEHIND = { pointerEvents: "none" };

/** Soft studio reflections, built from light panels instead of a downloaded HDR file. */
export function Studio() {
  return (
    <Environment resolution={128} frames={1}>
      <color attach="background" args={["#8f6a38"]} />
      <Lightformer intensity={5} color="#fff3d6" position={[0, 6, 2]} scale={[12, 4, 1]} rotation-x={Math.PI / 2} />
      <Lightformer intensity={1.5} color="#ffe2ad" position={[0, 1.5, 9]} scale={[12, 7, 1]} target={[0, 0, 0]} />
      <Lightformer intensity={4} color="#ffffff" position={[6, 2, 5]} scale={[3, 8, 1]} target={[0, 0, 0]} />
      <Lightformer intensity={3} color="#fff3d6" position={[8, 2.5, -4]} scale={[5, 6, 1]} target={[0, 0, 0]} />
      <Lightformer intensity={3} color="#fff3d6" position={[-8, 2.5, 4]} scale={[5, 6, 1]} target={[0, 0, 0]} />
      <Lightformer intensity={2} color="#ffe9c4" position={[0, 1, -8]} scale={[10, 3, 1]} target={[0, 0, 0]} />
    </Environment>
  );
}

// ------------------------------------------------------------------ coin
function rupeeShapes() {
  const rect = (x0, y0, x1, y1) => { const s = new THREE.Shape(); s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.closePath(); return s; };
  const bowl = new THREE.Shape();
  bowl.moveTo(-0.12, 0.66);
  bowl.absarc(-0.12, 0.25, 0.41, Math.PI / 2, -Math.PI / 2, true);
  bowl.lineTo(-0.45, -0.16); bowl.lineTo(-0.45, -0.02); bowl.lineTo(-0.12, -0.02);
  bowl.absarc(-0.12, 0.25, 0.27, -Math.PI / 2, Math.PI / 2, false);
  bowl.closePath();
  const leg = new THREE.Shape();
  leg.moveTo(-0.45, -0.1); leg.lineTo(-0.23, -0.1); leg.lineTo(0.34, -0.72); leg.lineTo(0.12, -0.72); leg.closePath();
  return [rect(-0.45, 0.53, 0.45, 0.66), rect(-0.45, 0.2, 0.45, 0.33), bowl, leg];
}

/** Guilloche: the interlaced rosette engraved on banknotes, drawn as a bump map. */
function guillocheTexture() {
  const size = 1024, c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  g.fillStyle = "#808080"; g.fillRect(0, 0, size, size);
  g.translate(size / 2, size / 2);
  g.lineWidth = 2.2; g.strokeStyle = "#1c1c1c";
  for (let k = 0; k < 14; k++) {
    g.beginPath();
    for (let i = 0; i <= 720; i++) {
      const a = (i / 720) * Math.PI * 2;
      const r = (size / 2) * (0.66 + 0.2 * Math.sin(9 * a + (k * Math.PI * 2) / 14));
      g[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
    }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}

let coinParts;
function getCoinParts() {
  if (coinParts) return coinParts;
  // half cross-section of a coin with a raised rim, spun around the axis
  const section = [[0, -0.07], [0.82, -0.07], [0.86, -0.12], [0.97, -0.12], [1, -0.09], [1, 0.09], [0.97, 0.12], [0.86, 0.12], [0.82, 0.07], [0, 0.07]];
  const body = new THREE.LatheGeometry(section.map(([x, y]) => new THREE.Vector2(x, y)), 96);
  body.rotateX(Math.PI / 2);
  const glyph = new THREE.ExtrudeGeometry(rupeeShapes(), { depth: 0.05, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.025, bevelSegments: 3, curveSegments: 28 });
  glyph.scale(0.78, 0.78, 1);
  const bump = guillocheTexture();
  coinParts = {
    body, glyph,
    face: new THREE.CircleGeometry(0.82, 72),
    reed: new THREE.BoxGeometry(0.02, 0.035, 0.17),
    bead: new THREE.SphereGeometry(0.02, 8, 6),
    gold: new THREE.MeshStandardMaterial({ color: C.gold, metalness: 1, roughness: 0.24, side: THREE.DoubleSide }),
    engraved: new THREE.MeshStandardMaterial({ color: "#e39a12", metalness: 1, roughness: 0.36, bumpMap: bump, bumpScale: 3.5 }),
    relief: new THREE.MeshStandardMaterial({ color: "#ffd466", metalness: 1, roughness: 0.16 }),
  };
  return coinParts;
}

function ring(mesh, n, radius, place) {
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    o.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
    o.rotation.set(0, 0, a);
    place?.(o, i);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
}

/** Gold rupee coin, radius 1, facing +Z. */
export function Coin({ detail = true, ...props }) {
  const p = getCoinParts();
  const reeds = useRef(), beads = useRef();
  useLayoutEffect(() => {
    if (!detail) return;
    ring(reeds.current, 110, 1.002);
    const o = new THREE.Object3D();
    for (let i = 0; i < 112; i++) {
      const a = ((i % 56) / 56) * Math.PI * 2;
      o.position.set(Math.cos(a) * 0.76, Math.sin(a) * 0.76, i < 56 ? 0.075 : -0.075);
      o.updateMatrix();
      beads.current.setMatrixAt(i, o.matrix);
    }
    beads.current.instanceMatrix.needsUpdate = true;
  }, [detail]);
  return (
    <group {...props}>
      <mesh geometry={p.body} material={p.gold} castShadow />
      {[0, Math.PI].map((r) => (
        <group key={r} rotation-y={r}>
          <mesh geometry={p.face} material={p.engraved} position-z={0.073} />
          <mesh geometry={p.glyph} material={p.relief} position-z={0.075} />
        </group>
      ))}
      {detail && <instancedMesh ref={reeds} args={[p.reed, p.gold, 110]} />}
      {detail && <instancedMesh ref={beads} args={[p.bead, p.relief, 112]} />}
    </group>
  );
}

// ------------------------------------------------------------------ cusped arch, as on a Jaipur gateway
const HALF = 1.45, SPRING = 1.9, APEX = 3.45;
function archCurve(n) {
  // pointed (ogee-like) arch from left springer to right springer
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = -HALF * Math.cos(Math.PI * t), k = 1 - Math.abs(x) / HALF;
    pts.push([x, SPRING + (APEX - SPRING) * Math.pow(k, 0.62)]);
  }
  return pts;
}
function cusps(grow = 0) {
  const base = archCurve(9), out = [];
  for (let i = 0; i < base.length - 1; i++) {
    const [ax, ay] = base[i], [bx, by] = base[i + 1];
    const mx = (ax + bx) / 2, my = (ay + by) / 2, dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy), r = len / 2;
    const ux = dx / len, uy = dy / len; // along the chord; the normal (-uy, ux) points outwards
    for (let s = 0; s <= 10; s++) {
      const a = Math.PI * (1 - s / 10), along = Math.cos(a) * r, up = Math.sin(a) * r * 0.72 + grow;
      out.push([mx + ux * along - uy * up, my + uy * along + ux * up]);
    }
  }
  return out;
}
function archGeometries() {
  const outer = new THREE.Shape();
  const W = 2.1, H = 4.75;
  outer.moveTo(-W, 0); outer.lineTo(-W, H); outer.lineTo(W, H); outer.lineTo(W, 0); outer.lineTo(HALF, 0);
  const inner = cusps();
  for (let i = inner.length - 1; i >= 0; i--) outer.lineTo(inner[i][0], inner[i][1]);
  outer.lineTo(-HALF, 0); outer.closePath();
  const body = new THREE.ExtrudeGeometry(outer, { depth: 0.5, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 2 });
  body.translate(0, 0, -0.25);

  const band = new THREE.Shape(), wide = cusps(0.13);
  band.moveTo(-HALF - 0.13, 0);
  wide.forEach(([x, y]) => band.lineTo(x, y));
  band.lineTo(HALF + 0.13, 0); band.lineTo(HALF, 0);
  for (let i = inner.length - 1; i >= 0; i--) band.lineTo(inner[i][0], inner[i][1]);
  band.lineTo(-HALF, 0); band.closePath();
  const trim = new THREE.ExtrudeGeometry(band, { depth: 0.62, bevelEnabled: false });
  trim.translate(0, 0, -0.31);
  return { body, trim };
}
let arch;
export const getArch = () => (arch ||= archGeometries());

/** Marigold garland hung across the opening. */
export function Garland({ z = 0.34, width = 1.5, y = 3.0, sag = 0.55, count = 23 }) {
  const ref = useRef();
  const geo = useMemo(() => new THREE.IcosahedronGeometry(0.1, 1), []);
  useLayoutEffect(() => {
    const o = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const t = (i / (count - 1)) * 2 - 1;
      const swag = Math.abs(Math.sin(t * Math.PI));
      o.position.set(t * width, y - sag * swag, z);
      o.rotation.set(i, i * 2, 0);
      o.scale.setScalar(i % 2 ? 0.9 : 1.1);
      o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
      ref.current.setColorAt(i, c.set(i % 2 ? C.yellow : C.marigold));
    }
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.instanceColor.needsUpdate = true;
  }, [count, sag, width, y, z]);
  return (
    <instancedMesh ref={ref} args={[geo, undefined, count]} castShadow>
      <meshStandardMaterial roughness={0.85} flatShading />
    </instancedMesh>
  );
}

// ------------------------------------------------------------------ what the loan is for
const Mat = ({ color, rough = 0.45, ...rest }) => <meshStandardMaterial color={color} roughness={rough} {...rest} />;

export function House(props) {
  const roof = useMemo(() => {
    const s = new THREE.Shape(); s.moveTo(-1.05, 0); s.lineTo(0, 0.85); s.lineTo(1.05, 0); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3 });
    g.translate(0, 0, -0.75); return g;
  }, []);
  return (
    <group {...props}>
      <RoundedBox args={[1.6, 1.05, 1.3]} radius={0.06} position={[0, 0.53, 0]} castShadow><Mat color={C.white} /></RoundedBox>
      <mesh geometry={roof} position={[0, 1.02, 0]} castShadow><Mat color={C.rani} /></mesh>
      <RoundedBox args={[0.24, 0.55, 0.24]} radius={0.03} position={[0.55, 1.65, -0.2]} castShadow><Mat color={C.white} /></RoundedBox>
      <RoundedBox args={[0.4, 0.68, 0.1]} radius={0.04} position={[-0.32, 0.34, 0.66]}><Mat color={C.teal} /></RoundedBox>
      <mesh position={[-0.2, 0.34, 0.73]}><sphereGeometry args={[0.035, 12, 12]} /><Mat color={C.yellow} metalness={0.8} rough={0.3} /></mesh>
      <RoundedBox args={[0.46, 0.42, 0.08]} radius={0.04} position={[0.38, 0.58, 0.65]}><Mat color={C.yellow} emissive={C.marigold} emissiveIntensity={0.35} /></RoundedBox>
      <mesh position={[0.38, 0.58, 0.7]}><boxGeometry args={[0.035, 0.42, 0.02]} /><Mat color={C.white} /></mesh>
      <mesh position={[0.38, 0.58, 0.7]}><boxGeometry args={[0.46, 0.035, 0.02]} /><Mat color={C.white} /></mesh>
    </group>
  );
}

export function Car(props) {
  const { body, glass } = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-1.2, 0.2); s.lineTo(-1.2, 0.55); s.quadraticCurveTo(-1.18, 0.72, -0.95, 0.74); s.lineTo(-0.78, 0.76);
    s.quadraticCurveTo(-0.55, 1.2, -0.25, 1.22); s.lineTo(0.28, 1.22); s.quadraticCurveTo(0.5, 1.2, 0.72, 0.78);
    s.quadraticCurveTo(1.2, 0.74, 1.22, 0.5); s.lineTo(1.22, 0.2); s.closePath();
    const b = new THREE.ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.09, bevelSegments: 4, curveSegments: 14 });
    b.translate(0, 0, -0.45);
    const w = new THREE.Shape();
    w.moveTo(-0.6, 0.78); w.quadraticCurveTo(-0.45, 1.12, -0.22, 1.13); w.lineTo(0.26, 1.13); w.quadraticCurveTo(0.42, 1.1, 0.56, 0.78); w.closePath();
    const g = new THREE.ExtrudeGeometry(w, { depth: 1.11, bevelEnabled: false, curveSegments: 14 });
    g.translate(0, 0, -0.555);
    return { body: b, glass: g };
  }, []);
  return (
    <group {...props}>
      <mesh geometry={body} castShadow><Mat color={C.marigold} rough={0.25} metalness={0.15} /></mesh>
      <mesh geometry={glass}><Mat color={C.deep} rough={0.08} metalness={0.4} /></mesh>
      <mesh position={[0, 0.95, 0]}><boxGeometry args={[0.07, 0.4, 1.12]} /><Mat color={C.marigold} /></mesh>
      {[[-0.7, 0.5], [0.72, 0.5], [-0.7, -0.5], [0.72, -0.5]].map(([x, z]) => (
        <group key={`${x}${z}`} position={[x, 0.24, z]} rotation-x={Math.PI / 2}>
          <mesh castShadow><cylinderGeometry args={[0.27, 0.27, 0.2, 28]} /><Mat color="#10272b" rough={0.8} /></mesh>
          <mesh position-y={z > 0 ? 0.02 : -0.02}><cylinderGeometry args={[0.14, 0.14, 0.2, 20]} /><Mat color={C.mist} rough={0.3} metalness={0.5} /></mesh>
        </group>
      ))}
      {[-0.34, 0.34].map((z) => <mesh key={z} position={[1.27, 0.52, z]}><sphereGeometry args={[0.09, 16, 12]} /><Mat color="#fff" emissive="#fff3c4" emissiveIntensity={0.8} /></mesh>)}
    </group>
  );
}

export function Cap(props) {
  return (
    <group {...props}>
      <mesh position={[0, 0.42, 0]} castShadow><cylinderGeometry args={[0.62, 0.68, 0.55, 40]} /><Mat color="#383cab" /></mesh>
      <RoundedBox args={[1.75, 0.11, 1.75]} radius={0.04} position={[0, 0.76, 0]} rotation-y={Math.PI / 4} castShadow><Mat color={C.indigo} /></RoundedBox>
      <mesh position={[0, 0.84, 0]}><cylinderGeometry args={[0.08, 0.08, 0.06, 20]} /><Mat color={C.yellow} /></mesh>
      <mesh position={[0.5, 0.83, 0.12]} rotation={[0, -0.24, Math.PI / 2]}><cylinderGeometry args={[0.022, 0.022, 1.02, 8]} /><Mat color={C.yellow} /></mesh>
      <mesh position={[1.0, 0.55, 0.24]}><cylinderGeometry args={[0.022, 0.022, 0.55, 8]} /><Mat color={C.yellow} /></mesh>
      <mesh position={[1.0, 0.2, 0.24]} castShadow><coneGeometry args={[0.1, 0.32, 14]} /><Mat color={C.marigold} /></mesh>
    </group>
  );
}

export function Wallet(props) {
  return (
    <group {...props}>
      <group position={[0, 0.02, 0]}>
        {[[-0.14, 1.12, -0.06, 0.05, C.leaf], [0.12, 1.02, 0.03, -0.06, "#57c690"]].map(([x, y, z, r, c]) => (
          <group key={c} position={[x, y, z]} rotation-z={r}>
            <RoundedBox args={[1.35, 0.8, 0.035]} radius={0.015} castShadow><Mat color={c} /></RoundedBox>
            <mesh position={[0, 0.1, 0.022]}><circleGeometry args={[0.2, 28]} /><Mat color={C.white} /></mesh>
          </group>
        ))}
        <RoundedBox args={[1.75, 1.15, 0.42]} radius={0.13} position={[0, 0.58, 0]} castShadow><Mat color={C.teal} /></RoundedBox>
        <RoundedBox args={[1.77, 0.1, 0.44]} radius={0.04} position={[0, 0.88, 0]}><Mat color={C.deep} /></RoundedBox>
        <RoundedBox args={[0.62, 0.36, 0.14]} radius={0.06} position={[0.64, 0.56, 0.21]}><Mat color={C.deep} /></RoundedBox>
        <mesh position={[0.5, 0.56, 0.3]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.085, 0.085, 0.05, 24]} /><Mat color={C.yellow} metalness={0.9} rough={0.25} /></mesh>
      </group>
    </group>
  );
}

export const LOAN_MODEL = { personal: Wallet, home: House, auto: Car, education: Cap };

/** Text on a plane, drawn with the page's own typeface. */
export function labelTexture(lines, { bg = "#ffffff", fg = "#06272c", w = 1024, h = 256 } = {}) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const draw = () => {
    const g = c.getContext("2d");
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
    let size = 150;
    const font = (s) => `750 ${s}px "Anek Latin Variable", system-ui, sans-serif`;
    g.font = font(size);
    while (g.measureText(lines).width > w * 0.88 && size > 40) g.font = font((size -= 6));
    g.fillText(lines, w / 2, h / 2 + size * 0.06);
    t.needsUpdate = true;
  };
  draw();
  document.fonts?.load('750 100px "Anek Latin Variable"').then(draw).catch(() => {});
  return t;
}
