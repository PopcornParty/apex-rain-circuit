import * as THREE from 'three';

export function createEnvironment(trackData, quality) {
  const group = new THREE.Group();
  const treeCount = quality === 'high' ? 1500 : quality === 'med' ? 800 : 350;

  // Instanced trees
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.28, 2.4, 6);
  const leafGeo = new THREE.ConeGeometry(1.35, 3.2, 6);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3d2817, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x1a4d2e, roughness: 0.8 });

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const leafInst = new THREE.InstancedMesh(leafGeo, leafMat, treeCount);
  trunkInst.castShadow = true;
  leafInst.castShadow = true;

  const dummy = new THREE.Object3D();
  const curve = trackData.curve;

  for (let i = 0; i < treeCount; i++) {
    const t = Math.random();
    const point = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    const side = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0,1,0)).normalize();
    const offset = (Math.random() > 0.5 ? 1 : -1) * (trackData.width / 2 + 24 + Math.random() * 35);
    const pos = point.clone().add(side.multiplyScalar(offset));
    pos.y = 0;

    dummy.position.copy(pos);
    dummy.rotation.y = Math.random() * Math.PI * 2;
    dummy.scale.setScalar(0.8 + Math.random() * 0.6);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.y = 2.0;
    dummy.scale.multiplyScalar(1.2);
    dummy.updateMatrix();
    leafInst.setMatrixAt(i, dummy.matrix);
  }

  trunkInst.instanceMatrix.needsUpdate = true;
  leafInst.instanceMatrix.needsUpdate = true;
  group.add(trunkInst);
  group.add(leafInst);

  // Ground plane
  const groundGeo = new THREE.PlaneGeometry(800, 800);
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0x1a2a1a,
    roughness: 0.95,
    metalness: 0
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.1;
  ground.receiveShadow = true;
  group.add(ground);

  // Rain particles
  const rainCount = quality === 'low' ? 2000 : 5000;
  const rainGeo = new THREE.BufferGeometry();
  const rainPositions = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount * 3; i += 3) {
    rainPositions[i] = (Math.random() - 0.5) * 200;
    rainPositions[i+1] = Math.random() * 60;
    rainPositions[i+2] = (Math.random() - 0.5) * 200;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.PointsMaterial({
    color: 0xaaaaee,
    size: 0.15,
    transparent: true,
    opacity: 0.6
  });
  const rain = new THREE.Points(rainGeo, rainMat);
  group.add(rain);

  // Simple clouds
  const cloudGeo = new THREE.PlaneGeometry(40, 15);
  const cloudMat = new THREE.MeshBasicMaterial({
    color: 0xccccdd,
    transparent: true,
    opacity: 0.25,
    side: THREE.DoubleSide
  });
  for (let i = 0; i < 12; i++) {
    const cloud = new THREE.Mesh(cloudGeo, cloudMat);
    cloud.position.set(
      (Math.random() - 0.5) * 300,
      40 + Math.random() * 20,
      (Math.random() - 0.5) * 300
    );
    cloud.rotation.y = Math.random() * Math.PI;
    group.add(cloud);
  }

  return {
    group,
    rain,
    update(dt, playerPos) {
      const positions = rain.geometry.attributes.position.array;
      for (let i = 0; i < positions.length; i += 3) {
        positions[i+1] -= 40 * dt;
        if (positions[i+1] < 0) {
          positions[i+1] = 60;
          positions[i] = playerPos.x + (Math.random() - 0.5) * 100;
          positions[i+2] = playerPos.z + (Math.random() - 0.5) * 100;
        }
      }
      rain.geometry.attributes.position.needsUpdate = true;
    }
  };
}
