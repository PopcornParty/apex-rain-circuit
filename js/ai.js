import * as THREE from 'three';
import { Vehicle } from './vehicle.js';

export class AIOpponent extends Vehicle {
  constructor(index, trackData) {
    const colors = ['#2255aa', '#aa5522', '#22aa55', '#aa22aa'];
    super(colors[index % colors.length], false);
    this.index = index;
    this.targetSpeed = 40 + Math.random() * 12;
    this.lookAhead = 0.02 + Math.random() * 0.03;
    this.skill = 0.7 + Math.random() * 0.25;
  }

  update(dt, track) {
    if (!track || !track.curve) return;

    const t = (this.progress / track.length) % 1;
    const lookT = (t + this.lookAhead) % 1;
    const targetPoint = track.curve.getPointAt(lookT);
    const current = this.mesh.position;

    const dir = targetPoint.clone().sub(current).normalize();
    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(this.mesh.quaternion);

    const angle = forward.angleTo(dir);
    const cross = forward.cross(dir);
    const steer = cross.y > 0 ? 1 : -1;
    const steerAmount = Math.min(angle * 2, 1) * steer * this.skill;

    const desired = this.targetSpeed * (1 - Math.abs(steerAmount) * 0.3);
    const throttle = this.speed < desired ? 1 : 0.3;
    const brake = this.speed > desired + 5 ? 0.6 : 0;

    super.update(dt, throttle, brake, steerAmount, track);

    this.progress += this.speed * dt * 0.85;
  }
}
