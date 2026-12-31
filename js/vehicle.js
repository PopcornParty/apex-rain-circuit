import * as THREE from 'three';

// Stable arcade-sim handling: world-up is locked, the car's local +Z is forward,
// and steering is consistent on every circuit. Speed is metres per second.
export class Vehicle {
  constructor(color = '#cc0000', isPlayer = false) {
    this.isPlayer = isPlayer;
    this.speed = 0;
    this.progress = 0;
    this.maxSpeed = isPlayer ? 62 : 48 + Math.random() * 8;
    this.accel = 19;
    this.brakeForce = 34;
    this.drag = 0.55;
    this.turnSpeed = 1.45;
    this.mesh = this.createMesh(color);
    this.wheels = this.wheels || [];
    this.yaw = 0;
    this.lateralSpeed = 0;
  }

  createMesh(color) {
    const group = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color, metalness: 0.72, roughness: 0.24 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x111722, metalness: 0.25, roughness: 0.22 });
    const rubber = new THREE.MeshStandardMaterial({ color: 0x17191d, roughness: 0.88 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.55, 4.3), paint);
    body.position.y = 0.68; body.castShadow = true; body.receiveShadow = true; group.add(body);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.58, 1.95), dark);
    cabin.position.set(0, 1.18, -0.25); cabin.castShadow = true; group.add(cabin);
    const wheels = [];
    for (const [x,z] of [[-0.98,1.35],[0.98,1.35],[-0.98,-1.35],[0.98,-1.35]]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.37,0.37,0.28,18), rubber);
      wheel.rotation.z = Math.PI/2; wheel.position.set(x,0.38,z); wheel.castShadow = true; group.add(wheel); wheels.push(wheel);
    }
    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.8,0.12,0.42), paint);
    spoiler.position.set(0,1.05,-1.95); group.add(spoiler);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.35,0.12,0.65), dark);
    nose.position.set(0,0.43,1.78); group.add(nose);
    this.wheels = wheels;
    return group;
  }

  setHeading(direction) {
    this.yaw = Math.atan2(direction.x, direction.z);
    this.mesh.rotation.set(0, this.yaw, 0);
  }

  update(dt, throttle, brake, steer, track) {
    dt = Math.min(dt, 0.033);
    const oldSpeed = this.speed;
    if (throttle) this.speed += this.accel * dt;
    if (brake) this.speed -= this.brakeForce * dt;
    if (!throttle && !brake) this.speed -= this.drag * dt;
    this.speed = THREE.MathUtils.clamp(this.speed, 0, this.maxSpeed);

    // Steering is deliberately speed-sensitive; left is always negative yaw.
    const speedFactor = 0.12 + 0.88 * Math.min(this.speed / 16, 1);
    const steeringGrip = this.speed < 2 ? 0.45 : 1;
    this.yaw -= steer * this.turnSpeed * speedFactor * steeringGrip * dt;
    this.mesh.rotation.y = this.yaw;

    const forward = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const right = new THREE.Vector3(forward.z, 0, -forward.x);
    const velocity = forward.multiplyScalar(this.speed);
    velocity.addScaledVector(right, this.lateralSpeed);
    this.mesh.position.addScaledVector(velocity, dt);
    this.lateralSpeed *= Math.exp(-5.5 * dt);

    // Keep the chassis on a fixed ground plane. No physics force can pull it below the road.
    this.mesh.position.y = track?.roadHeight ?? 0.2;

    if (track?.curve) {
      let nearestT = 0, nearestD2 = Infinity;
      for (let i = 0; i < 160; i++) {
        const t = i / 160;
        const p = track.curve.getPointAt(t);
        const dx = p.x - this.mesh.position.x, dz = p.z - this.mesh.position.z;
        const d2 = dx*dx + dz*dz;
        if (d2 < nearestD2) { nearestD2 = d2; nearestT = t; }
      }
      const offRoad = Math.sqrt(nearestD2) > track.width * 0.5 - 0.8;
      if (offRoad) this.speed *= Math.exp(-1.6 * dt);
      this.progress += Math.max(0, oldSpeed + this.speed) * 0.5 * dt;
    } else {
      this.progress += this.speed * dt;
    }

    for (const wheel of this.wheels) wheel.rotation.x -= this.speed * dt * 2.2;
    this.mesh.rotation.z = THREE.MathUtils.lerp(this.mesh.rotation.z, steer * 0.055, Math.min(1,dt*5));
  }
}
