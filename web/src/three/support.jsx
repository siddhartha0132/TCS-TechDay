import { Component, useState } from "react";

let cached;
export function webglOK() {
  if (cached === undefined) {
    try { cached = !!(window.WebGL2RenderingContext && document.createElement("canvas").getContext("webgl2")); } catch { cached = false; }
  }
  return cached;
}

/** 3D is decoration: if it can't run, show the fallback and keep the page working. */
class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e) { console.warn("3D unavailable", e); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}
export function Safe3D({ fallback = null, children }) {
  const [ok] = useState(webglOK);
  return ok ? <Boundary fallback={fallback}>{children}</Boundary> : fallback;
}
