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
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101522);
scene.fog = new THREE.Fog(0x101522, 100, 360);
const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.1, 700);
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.28, 0.35, 0.9);
composer.addPass(bloom);

scene.add(new THREE.HemisphereLight(0x9dbce8, 0x26301f, 1.15));
const sun = new THREE.DirectionalLight(0xffe4c2, 2.0);
sun.position.set(70, 100, 35); sun.castShadow = true;
sun.shadow.mapSize.set(1024,1024);
sun.shadow.camera.left = -180; sun.shadow.camera.right = 180;
sun.shadow.camera.top = 180; sun.shadow.camera.bottom = -180;
scene.add(sun);

let player, opponents = [], trackData, environment;
let raceActive = false, raceTime = 0, currentLap = 1;
const totalLaps = 3;
let quality = 'med';
const keys = Object.create(null);
const touch = { left:false, right:false, accel:false, brake:false };
let cameraMode = 0;
let audioCtx, engineOsc, engineGain;

const $ = id => document.getElementById(id);
const menu=$('menu'), hud=$('hud'), results=$('results');
const startBtn=$('start-race'), menuBtn=$('menu-btn');
const trackSelect=$('track-select'), qualitySelect=$('quality-select'), colorInput=$('car-color');
const speedEl=$('speed'), lapEl=$('lap'), posEl=$('position'), timeEl=$('time'), bestEl=$('best');
const resultsContent=$('results-content'), touchControls=$('touch-controls');

function formatTime(t) {
  const m=Math.floor(t/60), s=Math.floor(t%60), ms=Math.floor((t%1)*1000);
  return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${String(ms).padStart(3,'0')}`;
}
function parseTime(value) {
  if (!value || value==='--:--.---') return Infinity;
  const [m,rest]=value.split(':'); const [s,ms]=rest.split('.');
  return Number(m)*60+Number(s)+Number(ms)/1000;
}
function loadBest(){ bestEl.textContent=`Best: ${localStorage.getItem('apex_best')||'--:--.---'}`; }
loadBest();

function setQuality(q) {
  quality=q;
  sun.shadow.mapSize.set(q==='high'?1536:q==='med'?1024:512, q==='high'?1536:q==='med'?1024:512);
  sun.shadow.map?.dispose(); sun.shadow.map=null;
  bloom.strength=q==='low'?0.12:q==='high'?0.34:0.24;
  renderer.setPixelRatio(q==='low'?0.85:Math.min(devicePixelRatio,q==='high'?1.5:1.2));
}

function startRace() {
  if(player) scene.remove(player.mesh);
  opponents.forEach(o=>scene.remove(o.mesh)); opponents=[];
  if(trackData) scene.remove(trackData.group);
  if(environment) scene.remove(environment.group);

  trackData=createTrack(Number(trackSelect.value),quality);
  scene.add(trackData.group);
  environment=createEnvironment(trackData,quality); scene.add(environment.group);

  player=new Vehicle(colorInput.value,true);
  player.mesh.position.copy(trackData.startPos);
  player.mesh.position.y=trackData.roadHeight ?? 0.2;
  player.setHeading(trackData.startDir);
  scene.add(player.mesh);

  for(let i=0;i<3;i++){
    const ai=new AIOpponent(i,trackData);
    const p=trackData.curve.getPointAt((0.985+i*0.004)%1);
    ai.mesh.position.set(p.x,trackData.roadHeight ?? 0.2,p.z);
    ai.setHeading(trackData.curve.getTangentAt(0));
    scene.add(ai.mesh); opponents.push(ai);
  }

  raceActive=true; raceTime=0; currentLap=1;
  for(const k of Object.keys(touch)) touch[k]=false;
  menu.classList.add('hidden'); results.classList.add('hidden'); hud.classList.remove('hidden');
  if(matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints>0) touchControls.classList.remove('hidden');
  if(!audioCtx) initAudio();
  if(audioCtx.state==='suspended') audioCtx.resume();
  updateCamera(1/60);
}

function updateCamera(dt) {
  if(!player) return;
  const p=player.mesh.position, yaw=player.yaw;
  let offset;
  if(cameraMode===0) offset=new THREE.Vector3(-Math.sin(yaw)*14,6.5,-Math.cos(yaw)*14);
  else if(cameraMode===1) offset=new THREE.Vector3(0,1.65,0);
  else offset=new THREE.Vector3(-Math.sin(yaw)*3,19,-Math.cos(yaw)*3);
  const target=p.clone().add(offset);
  camera.position.lerp(target,1-Math.pow(0.002,Math.max(dt,0.001)));
  const look=p.clone().add(new THREE.Vector3(Math.sin(yaw)*14,1.0,Math.cos(yaw)*14));
  camera.lookAt(look);
}

function initAudio(){
  audioCtx=new (window.AudioContext||window.webkitAudioContext)();
  engineOsc=audioCtx.createOscillator(); engineGain=audioCtx.createGain();
  engineOsc.type='sawtooth'; engineOsc.frequency.value=70; engineGain.gain.value=0;
  engineOsc.connect(engineGain); engineGain.connect(audioCtx.destination); engineOsc.start();
}
function updateAudio(){
  if(!audioCtx||!player)return;
  engineOsc.frequency.setTargetAtTime(65+player.speed*3.1,audioCtx.currentTime,0.08);
  engineGain.gain.setTargetAtTime(Math.min(0.075,player.speed*0.0015),audioCtx.currentTime,0.08);
}

function updateHUD(){
  speedEl.textContent=`${Math.round(player.speed*3.6)} km/h`;
  lapEl.textContent=`Lap ${currentLap}/${totalLaps}`;
  timeEl.textContent=formatTime(raceTime);
  let pos=1; opponents.forEach(o=>{if(o.progress>player.progress)pos++;});
  posEl.textContent=`P${pos}`;
}
function checkLaps(){
  const completed=Math.floor(player.progress/trackData.length);
  if(completed+1>currentLap){
    currentLap=completed+1;
    if(currentLap>totalLaps) finishRace();
  }
}
function finishRace(){
  raceActive=false;
  const finalTime=formatTime(raceTime);
  const old=localStorage.getItem('apex_best');
  if(raceTime<parseTime(old)) localStorage.setItem('apex_best',finalTime);
  resultsContent.innerHTML=`<p>Your Time: <strong>${finalTime}</strong></p><p>Position: ${posEl.textContent}</p><p>Best: ${localStorage.getItem('apex_best')}</p>`;
  hud.classList.add('hidden'); results.classList.remove('hidden'); touchControls.classList.add('hidden'); loadBest();
}

function readControls(){
  const left=keys.ArrowLeft||keys.a||touch.left;
  const right=keys.ArrowRight||keys.d||touch.right;
  return {
    steer:(right?1:0)-(left?1:0),
    throttle:!!(keys.ArrowUp||keys.w||keys[' ']||touch.accel),
    brake:!!(keys.ArrowDown||keys.s||touch.brake)
  };
}
function loop(now){
  requestAnimationFrame(loop);
  const dt=Math.min((now-(loop.last||now))/1000,0.033); loop.last=now;
  if(raceActive){
    raceTime+=dt;
    const c=readControls();
    player.update(dt,c.throttle?1:0,c.brake?1:0,c.steer,trackData);
    opponents.forEach(o=>o.update(dt,trackData));
    updateCamera(dt); updateHUD(); checkLaps(); updateAudio();
    environment.update(dt,player.mesh.position);
  }
  composer.render();
}
requestAnimationFrame(loop);

window.addEventListener('keydown',e=>{
  keys[e.key]=true;
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();
  if((e.key==='c'||e.key==='C')&&raceActive)cameraMode=(cameraMode+1)%3;
});
window.addEventListener('keyup',e=>{keys[e.key]=false;});
window.addEventListener('blur',()=>{for(const k of Object.keys(keys))keys[k]=false;for(const k of Object.keys(touch))touch[k]=false;});

function bindHold(id,prop){
  const el=$(id);
  el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);touch[prop]=true;});
  const release=e=>{e.preventDefault();touch[prop]=false;};
  el.addEventListener('pointerup',release);
  el.addEventListener('pointercancel',release);
  el.addEventListener('lostpointercapture',()=>{touch[prop]=false;});
}
bindHold('steer-left','left'); bindHold('steer-right','right');
bindHold('accel','accel'); bindHold('brake','brake');

startBtn.addEventListener('click',startRace);
menuBtn.addEventListener('click',()=>{results.classList.add('hidden');menu.classList.remove('hidden');raceActive=false;});
qualitySelect.addEventListener('change',e=>setQuality(e.target.value));
setQuality(qualitySelect.value);

window.addEventListener('resize',()=>{
  camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight); composer.setSize(innerWidth,innerHeight);
});
