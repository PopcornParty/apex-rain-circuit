import * as THREE from 'three';

export function createTrack(index = 0, quality = 'med') {
  const group = new THREE.Group();

  // Different track shapes
  const tracks = [
    // Alpha - oval-ish with chicanes
    { points: generateOval(120, 60, 8), width: 12 },
    // Thunder Loop - tighter
    { points: generateFigureEight(80, 40), width: 10 },
    // Night Apex - technical
    { points: generateTechnical(100, 50), width: 11 }
  ];

  const config = tracks[index] || tracks[0];
  const curve = new THREE.CatmullRomCurve3(config.points, true, 'catmullrom', 0.5);

  // Road
  const roadWidth = config.width;
  const segments = quality === 'high' ? 200 : quality === 'med' ? 120 : 80;
  const road = createRoadMesh(curve, roadWidth, segments);
  const roadMat = new THREE.MeshStandardMaterial({
    color: 0x222228,
    roughness: 0.85,
    metalness: 0.05,
    normalScale: new THREE.Vector2(0.4, 0.4)
  });
  road.material = roadMat;
  road.receiveShadow = true;
  group.add(road);

  // Barriers
  const barrierMat = new THREE.MeshStandardMaterial({ color: 0x333344, roughness: 0.6 });
  createBarriers(curve, roadWidth, barrierMat, group, segments);

  // Start line
  const start = curve.getPointAt(0);
  const tangent = curve.getTangentAt(0);
  const startPos = start.clone().add(new THREE.Vector3(0, 0.5, 0));
  const startDir = tangent;

  const length = curve.getLength();

  return {
    group,
    curve,
    length,
    startPos,
    startDir,
    width: roadWidth
  };
}

function generateOval(a, b, bumps) {
  const pts = [];
  for (let i = 0; i < 40; i++) {
    const t = (i / 40) * Math.PI * 2;
    let r = a * Math.cos(t);
    let z = b * Math.sin(t);
    if (i % 10 === 0) r *= 0.9;
    pts.push(new THREE.Vector3(r, 0.2, z));
  }
  return pts;
}

function generateFigureEight(a, b) {
  const pts = [];
  for (let i = 0; i < 50; i++) {
    const t = (i / 50) * Math.PI * 2;
    const x = a * Math.sin(t);
    const z = b * Math.sin(t) * Math.cos(t);
    pts.push(new THREE.Vector3(x, 0.2, z));
  }
  return pts;
}

function generateTechnical(a, b) {
  const pts = [];
  for (let i = 0; i < 60; i++) {
    const t = (i / 60) * Math.PI * 2;
    const x = a * Math.cos(t) + 15 * Math.sin(3 * t);
    const z = b * Math.sin(t) + 10 * Math.cos(2 * t);
    pts.push(new THREE.Vector3(x, 0.2 + Math.sin(t * 2) * 2, z));
  }
  return pts;
}

function createRoadMesh(curve, width, segments) {
  const geometry = new THREE.BufferGeometry();
  const vertices = [];
  const indices = [];
  const uvs = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const point = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    const up = new THREE.Vector3(0, 1, 0);
    const side = new THREE.Vector3().crossVectors(tangent, up).normalize();

    const left = point.clone().add(side.clone().multiplyScalar(-width / 2));
    const right = point.clone().add(side.clone().multiplyScalar(width / 2));

    vertices.push(left.x, left.y, left.z);
    vertices.push(right.x, right.y, right.z);
    uvs.push(0, t * 10);
    uvs.push(1, t * 10);
  }

  for (let i = 0; i < segments; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c);
    indices.push(b, d, c);
  }

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const mesh = new THREE.Mesh(geometry);
  mesh.receiveShadow = true;
  return mesh;
}

function createBarriers(curve, width, mat, group, segments) {
  const barrierHeight = 1.2;
  for (let side = -1; side <= 1; side += 2) {
    const points = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      const sideVec = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(0,1,0)).normalize();
      const pos = p.clone().add(sideVec.multiplyScalar(side * (width / 2 + 0.8)));
      pos.y += barrierHeight / 2;
      points.push(pos);
    }
    const barrierCurve = new THREE.CatmullRomCurve3(points);
    const geo = new THREE.TubeGeometry(barrierCurve, segments / 2, 0.3, 6, true);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
}
