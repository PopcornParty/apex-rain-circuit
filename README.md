# APEX RAIN CIRCUIT

A browser-based 3D racing prototype built with Three.js.

## Play
https://popcornparty.github.io/apex-rain-circuit/

## Features
- Formula-style 3D car loaded from a GLB model
- 11 AI opponents
- Starting grid and 3-second race countdown
- Three-lap race, chequered-flag result and race-again flow
- Live position, lap, speed, gear and RPM HUD
- Rain particle effect, circuit kerbs, barriers, hills and trees
- Chase, close-follow and cockpit camera views
- Desktop keyboard and mobile touch controls
- Mobile buttons are integrated HTML controls: LEFT, RIGHT, BRAKE and GO
- Pointer capture for reliable held touch input
- Basic lateral-slip damping and simple car-to-car contact response

## Controls
- W / Up arrow: accelerate
- S / Down arrow: brake
- A / D or Left / Right arrows: steer
- Space: handbrake
- C: change camera
- R: reset position during a race
- Escape: pause / resume

## Technical limitations
This is still a prototype, not a professional racing simulator. Vehicle dynamics are approximations: there is no full tyre model, suspension simulation, drivetrain, aerodynamic model, detailed damage or robust collision solver. AI racing lines and overtaking are basic. The external GLB model must be reachable for the car to load.

## Technology
- Three.js 0.160.0
- GLTFLoader
- GitHub Pages
