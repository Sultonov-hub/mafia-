// A coiled marble dragon statue (procedural), like the guardians of the hall in the concept art.
import * as THREE from 'three';
function taperTube(curve, seg, radial, r0, r1) {
  const g = new THREE.TubeGeometry(curve, seg, 1, radial, false), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, c = curve.getPointAt(t), r = r0 + (r1 - r0) * Math.pow(t, 0.8);
    for (let j = 0; j <= radial; j++) { const k = i * (radial + 1) + j; v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r).add(c); p.setXYZ(k, v.x, v.y, v.z); }
  }
  g.computeVertexNormals(); return g;
}
export function makeDragon(marble, gold, glow) {
  const d = new THREE.Group();
  // base
  const b1 = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 0.5, 8), gold); b1.position.y = 0.25; d.add(b1);
  const b2 = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.45, 0.9, 8), marble); b2.position.y = 0.95; d.add(b2);
  // body: a coil rising into an S-shaped neck
  const pts = [];
  for (let i = 0; i <= 16; i++) { const t = i / 16, a = t * Math.PI * 2.2; pts.push(new THREE.Vector3(Math.cos(a) * (1.0 - t * 0.5), 1.5 + t * 1.2, Math.sin(a) * (1.0 - t * 0.5))); }
  const last = pts[pts.length - 1];
  pts.push(new THREE.Vector3(last.x - 0.1, 3.4, last.z + 0.2), new THREE.Vector3(last.x, 4.2, last.z + 0.55), new THREE.Vector3(last.x + 0.05, 4.7, last.z + 0.9));
  const curve = new THREE.CatmullRomCurve3(pts);
  // thin tail at the bottom of the coil, thick neck at the head
  const body = new THREE.Mesh(taperTube(curve, 120, 14, 0.08, 0.36), marble);
  d.add(body);
  // spikes along the back
  for (let i = 4; i < 60; i++) {
    const t = i / 60, p = curve.getPointAt(t), tg = curve.getTangentAt(t);
    const s = new THREE.Mesh(new THREE.ConeGeometry(0.06 + t * 0.06, 0.25 + t * 0.15, 4), gold);
    s.position.copy(p).add(new THREE.Vector3(0, 0.08 + t * 0.32, 0)); s.lookAt(p.clone().add(tg)); s.rotateX(-0.6); d.add(s);
  }
  // head
  const head = new THREE.Group(); const hp = curve.getPointAt(1); head.position.copy(hp); d.add(head);
  head.lookAt(hp.clone().add(new THREE.Vector3(0, -0.2, 1)));
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), marble); skull.scale.set(1, 0.85, 1.1); head.add(skull);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.75), marble); snout.position.set(0, 0.04, 0.55); head.add(snout);
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.7), marble); jaw.position.set(0, -0.22, 0.5); jaw.rotation.x = 0.45; head.add(jaw);
  for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) { const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.1, 4), gold); tooth.position.set(sx * 0.15, -0.1, 0.35 + i * 0.09); tooth.rotation.x = Math.PI; head.add(tooth); }
  for (const sx of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.75, 8), gold); horn.position.set(sx * 0.2, 0.32, -0.35); horn.rotation.x = -2.2; horn.rotation.z = sx * 0.25; head.add(horn);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), glow); eye.position.set(sx * 0.24, 0.14, 0.25); head.add(eye);
    const frill = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.5, 4), marble); frill.position.set(sx * 0.38, 0.0, -0.15); frill.rotation.z = sx * 1.9; frill.rotation.y = 0.5; head.add(frill);
  }
  // wings
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0); wingShape.quadraticCurveTo(0.6, 1.4, 1.9, 2.0); wingShape.lineTo(1.7, 1.3); wingShape.quadraticCurveTo(1.5, 1.0, 1.35, 1.25);
  wingShape.lineTo(1.25, 0.6); wingShape.quadraticCurveTo(1.05, 0.4, 0.9, 0.7); wingShape.lineTo(0.8, 0.15); wingShape.quadraticCurveTo(0.5, 0.0, 0.4, 0.25); wingShape.lineTo(0, 0);
  const wg = new THREE.ExtrudeGeometry(wingShape, { depth: 0.04, bevelEnabled: false });
  const wp = curve.getPointAt(0.82);
  for (const sx of [-1, 1]) { const w = new THREE.Mesh(wg, marble); w.position.copy(wp); w.scale.set(sx * 1.2, 1.2, 1); w.rotation.y = sx * -0.4 + Math.PI; d.add(w); }
  return d;
}
