import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

import { createTrack } from './track.js';
import { Vehicle } from './vehicle.js';
import { createEnvironment } from './effects.js';
import { AIOpponent } from './ai.js';

const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x1a1a2e, 0.008);
scene.background = new THREE.Color(0x0c0c18);

const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 500);

const composer = new EffectComposer(renderer);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);
const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.4, 0.4, 0.85);
composer.addPass(bloomPass);

// Lights
const ambient = new THREE.AmbientLight(0x404060, 0.4);
scene.add(ambient);

const sun = new THREE.DirectionalLight(0xfff5e6, 1.2);
sun.position.set(50, 80, 30);
sun.castShadow = true;
sun.shadow.mapSize.width = 2048;
sun.shadow.mapSize.height = 2048;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 200;
sun.shadow.camera.left = -60;
sun.shadow.camera.right = 60;
sun.shadow.camera.top = 60;
sun.shadow.camera.bottom = -60;
scene.add(sun);

const hemi = new THREE.HemisphereLight(0x87ceeb, 0x222233, 0.3);
scene.add(hemi);

// Game state
let player, opponents = [], trackData, environment;
let raceActive = false;
let raceTime = 0;
let currentLap = 1;
const totalLaps = 3;
let quality = 'med';
let keys = {};
let touch = { left: false, right: false, accel: false, brake: false };

// UI elements
const menu = document.getElementById('menu');
const hud = document.getElementById('hud');
const results = document.getElementById('results');
const startBtn = document.getElementById('start-race');
const menuBtn = document.getElementById('menu-btn');
const trackSelect = document.getElementById('track-select');
const qualitySelect = document.getElementById('quality-select');
const colorInput = document.getElementById('car-color');
const speedEl = document.getElementById('speed');
const lapEl = document.getElementById('lap');
const posEl = document.getElementById('position');
const timeEl = document.getElementById('time');
const bestEl = document.getElementById('best');
const resultsContent = document.getElementById('results-content');
const touchControls = document.getElementById('touch-controls');

function loadBest() {
  const best = localStorage.getItem('apex_best') || '--:--.---';
  bestEl.textContent = `Best: ${best}`;
}
loadBest();

function setQuality(q) {
  quality = q;
  const shadowSize = q === 'high' ? 2048 : q === 'med' ? 1024 : 512;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.map?.dispose();
  sun.shadow.map = null;
  bloomPass.strength = q === 'low' ? 0.2 : 0.4;
  renderer.setPixelRatio(q === 'low' ? 1 : Math.min(window.devicePixelRatio, 1.5));
}

function startRace() {
  const trackIndex = parseInt(trackSelect.value);
  const carColor = colorInput.value;

  if (player) scene.remove(player.mesh);
  opponents.forEach(o => scene.remove(o.mesh));
  opponents = [];
  if (trackData) {
    scene.remove(trackData.group);
  }
  if (environment) {
    scene.remove(environment.group);
  }

  trackData = createTrack(trackIndex, quality);
  scene.add(trackData.group);

  environment = createEnvironment(trackData, quality);
  scene.add(environment.group);

  player = new Vehicle(carColor, true);
  player.mesh.position.copy(trackData.startPos);
  player.mesh.lookAt(trackData.startPos.clone().add(trackData.startDir));
  scene.add(player.mesh);

  for (let i = 0; i < 3; i++) {
    const ai = new AIOpponent(i, trackData);
    ai.mesh.position.copy(trackData.startPos).add(new THREE.Vector3(i * 2 - 2, 0, -5));
    scene.add(ai.mesh);
    opponents.push(ai);
  }

  raceActive = true;
  raceTime = 0;
  currentLap = 1;
  menu.classList.add('hidden');
  results.classList.add('hidden');
  hud.classList.remove('hidden');
  if (window.innerWidth < 800 || 'ontouchstart' in window) touchControls.classList.remove('hidden');

  if (!audioCtx) initAudio();
  if (audioCtx.state === 'suspended') audioCtx.resume();

  updateCamera(0);
}

let cameraMode = 0;
function updateCamera(dt) {
  if (!player) return;
  const pos = player.mesh.position;
  const quat = player.mesh.quaternion;
  let offset, lookAt;

  if (cameraMode === 0) {
    offset = new THREE.Vector3(0, 2.5, -7).applyQuaternion(quat);
    lookAt = pos.clone().add(new THREE.Vector3(0, 1.2, 0));
  } else if (cameraMode === 1) {
    offset = new THREE.Vector3(0, 1.2, 1.5).applyQuaternion(quat);
    lookAt = pos.clone().add(new THREE.Vector3(0, 0.5, 4).applyQuaternion(quat));
  } else {
    offset = new THREE.Vector3(0, 15, -10).applyQuaternion(quat);
    lookAt = pos.clone();
  }

  const target = pos.clone().add(offset);
  camera.position.lerp(target, 1 - Math.pow(0.005, dt));
  camera.lookAt(lookAt);
}

function formatTime(t) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  const ms = Math.floor((t % 1) * 1000);
  return `${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}.${ms.toString().padStart(3,'0')}`;
}

let audioCtx, engineOsc, engineGain;
function initAudio() {
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  engineOsc = audioCtx.createOscillator();
  engineGain = audioCtx.createGain();
  engineOsc.type = 'sawtooth';
  engineOsc.frequency.value = 80;
  engineGain.gain.value = 0;
  engineOsc.connect(engineGain);
  engineGain.connect(audioCtx.destination);
  engineOsc.start();
}

function updateAudio() {
  if (!audioCtx || !player) return;
  const freq = 60 + player.speed * 4;
  engineOsc.frequency.setTargetAtTime(freq, audioCtx.currentTime, 0.1);
  const vol = Math.min(0.15, player.speed * 0.003);
  engineGain.gain.setTargetAtTime(vol, audioCtx.currentTime, 0.05);
}

function updateHUD() {
  if (!player) return;
  const speed = Math.round(player.speed * 3.6);
  speedEl.textContent = `${speed} km/h`;
  lapEl.textContent = `Lap ${currentLap}/${totalLaps}`;
  timeEl.textContent = formatTime(raceTime);
  let pos = 1;
  opponents.forEach(o => {
    if (o.progress > player.progress) pos++;
  });
  posEl.textContent = `P${pos}`;
}

function checkLaps() {
  if (player.progress > currentLap * trackData.length) {
    currentLap++;
    if (currentLap > totalLaps) {
      finishRace();
    }
  }
}

function finishRace() {
  raceActive = false;
  const finalTime = formatTime(raceTime);
  const best = localStorage.getItem('apex_best');
  if (!best || raceTime < parseFloat(best)) {
    localStorage.setItem('apex_best', finalTime);
  }
  resultsContent.innerHTML = `
    <p>Your Time: <strong>${finalTime}</strong></p>
    <p>Position: P${posEl.textContent.slice(1)}</p>
    <p>Best Lap: ${localStorage.getItem('apex_best') || finalTime}</p>
  `;
  hud.classList.add('hidden');
  results.classList.remove('hidden');
  touchControls.classList.add('hidden');
  loadBest();
}

function gameLoop(time) {
  requestAnimationFrame(gameLoop);
  const dt = Math.min((time - (gameLoop.last || time)) / 1000, 0.05);
  gameLoop.last = time;

  if (raceActive) {
    raceTime += dt;

    const steer = (keys['ArrowLeft'] || keys['a'] || touch.left ? -1 : 0) +
                  (keys['ArrowRight'] || keys['d'] || touch.right ? 1 : 0);
    const throttle = (keys['ArrowUp'] || keys['w'] || touch.accel) ? 1 : 0;
    const brake = (keys['ArrowDown'] || keys['s'] || touch.brake) ? 1 : 0;

    player.update(dt, throttle, brake, steer, trackData);
    opponents.forEach(ai => ai.update(dt, trackData));

    updateCamera(dt);
    updateHUD();
    checkLaps();
    updateAudio();

    environment.update(dt, player.mesh.position);
  }

  composer.render();
}

window.addEventListener('keydown', e => {
  keys[e.key] = true;
  if (['ArrowUp','ArrowDown',' '].includes(e.key)) e.preventDefault();
  if (e.key === 'c' || e.key === 'C') {
    cameraMode = (cameraMode + 1) % 3;
  }
});
window.addEventListener('keyup', e => { keys[e.key] = false; });

function setupTouch() {
  const left = document.getElementById('steer-left');
  const right = document.getElementById('steer-right');
  const accel = document.getElementById('accel');
  const brake = document.getElementById('brake');

  const set = (el, prop, val) => {
    el.addEventListener('touchstart', e => { e.preventDefault(); touch[prop] = val; });
    el.addEventListener('touchend', e => { e.preventDefault(); touch[prop] = false; });
    el.addEventListener('touchcancel', () => touch[prop] = false);
  };
  set(left, 'left', true);
  set(right, 'right', true);
  set(accel, 'accel', true);
  set(brake, 'brake', true);
}
setupTouch();

startBtn.addEventListener('click', startRace);
menuBtn.addEventListener('click', () => {
  results.classList.add('hidden');
  menu.classList.remove('hidden');
  raceActive = false;
});

qualitySelect.addEventListener('change', e => setQuality(e.target.value));
setQuality('med');

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

requestAnimationFrame(gameLoop);
