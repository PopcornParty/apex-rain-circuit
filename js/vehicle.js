import * as THREE from 'three';

export class Vehicle {
  constructor(color = '#cc0000', isPlayer = false) {
    this.isPlayer = isPlayer;
    this.speed = 0;
    this.progress = 0;
    this.maxSpeed = isPlayer ? 55 : 48 + Math.random() * 8;
    this.accel = 22;
    this.brakeForce = 35;
    this.friction = 0.98;
    this.turnSpeed = 1.8;
    this.grip = 0.92;

    this.mesh = this.createMesh(color);
    this.velocity = new THREE.Vector3();
  }

  createMesh(color) {
    const group = new THREE.Group();

    // Body
    const bodyGeo = new THREE.BoxGeometry(1.8, 0.6, 4.2);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(color),
      metalness: 0.8,
      roughness: 0.25,
      envMapIntensity: 0.6
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Cabin
    const cabinGeo = new THREE.BoxGeometry(1.6, 0.5, 1.8);
    const cabinMat = new THREE.MeshStandardMaterial({
      color: 0x111122,
      metalness: 0.1,
      roughness: 0.1,
      transparent: true,
      opacity: 0.7
    });
    const cabin = new THREE.Mesh(cabinGeo, cabinMat);
    cabin.position.set(0, 0.9, -0.3);
    cabin.castShadow = true;
    group.add(cabin);

    // Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.25, 16);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.7 });
    const positions = [
      [-0.85, 0.35, 1.4],
      [0.85, 0.35, 1.4],
      [-0.85, 0.35, -1.4],
      [0.85, 0.35, -1.4]
    ];
    this.wheels = [];
    positions.forEach(pos => {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(...pos);
      wheel.castShadow = true;
      group.add(wheel);
      this.wheels.push(wheel);
    });

    // Spoiler
    const spoilerGeo = new THREE.BoxGeometry(1.6, 0.1, 0.4);
    const spoiler = new THREE.Mesh(spoilerGeo, bodyMat);
    spoiler.position.set(0, 1.1, -1.9);
    group.add(spoiler);

    group.castShadow = true;
    return group;
  }

  update(dt, throttle, brake, steer, track) {
    // Acceleration
    if (throttle > 0) {
      this.speed += this.accel * throttle * dt;
    }
    if (brake > 0) {
      this.speed -= this.brakeForce * brake * dt;
    }
    this.speed *= Math.pow(this.friction, dt * 60);
    this.speed = Math.max(0, Math.min(this.speed, this.maxSpeed));

    // Steering (more effective at higher speed)
    const turn = steer * this.turnSpeed * (0.4 + Math.min(this.speed / 30, 0.6)) * dt;
    this.mesh.rotateY(turn);

    // Move forward
    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(this.mesh.quaternion);
    this.mesh.position.add(forward.multiplyScalar(this.speed * dt));

    // Simple track constraint / progress
    if (track && track.curve) {
      // Approximate progress by projecting
      const closest = track.curve.getPointAt(Math.max(0, Math.min(1, this.progress / track.length)));
      const dist = this.mesh.position.distanceTo(closest);
      if (dist > 12) {
        // Soft pull back to track
        const toTrack = closest.clone().sub(this.mesh.position).normalize().multiplyScalar(dt * 5);
        this.mesh.position.add(toTrack);
      }
      this.progress += this.speed * dt * 0.8; // rough
    }

    // Wheel rotation visual
    this.wheels.forEach(w => {
      w.rotation.x += this.speed * dt * 2;
    });

    // Slight lean on turn
    this.mesh.rotation.z = THREE.MathUtils.lerp(this.mesh.rotation.z, -steer * 0.15, dt * 5);
  }
}
