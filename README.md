# APEX RAIN CIRCUIT

Playable Formula-style racing prototype built with Three.js.

## Live
https://popcornparty.github.io/apex-rain-circuit/

## Current features
- Closed circuit with asphalt, kerbs, barriers, hills and trees
- Procedural Formula-style player car and 11 AI opponents
- Throttle, braking, speed-sensitive steering and off-track recovery
- Chase, close-follow and cockpit camera views
- Rain particle effect
- HUD showing speed, gear, RPM, position and lap
- Desktop keyboard controls
- Integrated mobile touch buttons: LEFT, RIGHT, BRAKE and GO
- Pointer capture and multi-button touch input
- Directional lighting, soft shadows and ACES tone mapping

## Controls

### Desktop
- W / ↑: throttle
- S / ↓: brake
- A / D or ← / →: steer
- Space: handbrake
- C: cycle camera
- R: reset player position
- Escape: pause

### Mobile
- LEFT / RIGHT: steering
- BRAKE: brake
- GO: accelerate

## Current limitations
This remains a playable prototype, not a finished simulation. Vehicle handling is simplified; advanced tyre physics, suspension, weight transfer, detailed collision handling, a race countdown and a complete race-results flow are not yet implemented. The cars and environment are still primarily procedural geometry; imported detailed GLB/GLTF vehicle models are not yet integrated.

## Technical notes
- Three.js 0.160.0 is loaded from jsDelivr.
- GitHub Pages serves the game directly from the repository root.
