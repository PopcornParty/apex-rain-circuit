import * as THREE from 'three';
import { Vehicle } from './vehicle.js';

export class AIOpponent extends Vehicle {
  constructor(index, trackData) {
    const colors = ['#2255aa', '#aa5522', '#22aa55', '#aa22aa'];
    super(colors[index % colors.length], false);
    this.index = index;
    this.targetSpeed = 34 + Math.random() * 10;
    this.lookAhead = 0.018 + Math.random() * 0.012;
    this.skill = 0.78 + Math.random() * 0.18;
  }

  update(dt, track) {
    if (!track?.curve) return;
    const t = (this.progress / track.length) % 1;
    const target = track.curve.getPointAt((t + this.lookAhead) % 1);
    const dx = target.x - this.mesh.position.x;
    const dz = target.z - this.mesh.position.z;
    const desiredYaw = Math.atan2(dx, dz);
    let delta = desiredYaw - this.yaw;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    const steer = THREE.MathUtils.clamp(-delta * 1.8, -1, 1) * this.skill;
    const desiredSpeed = this.targetSpeed * (1 - Math.min(Math.abs(delta), 1) * 0.24);
    super.update(dt, this.speed < desiredSpeed ? 1 : 0, this.speed > desiredSpeed + 4 ? 1 : 0, steer, track);
  }
}
