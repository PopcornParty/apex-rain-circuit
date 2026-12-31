# APEX RAIN CIRCUIT - Development Roadmap

## Phase 1: Core Foundation (Playable Prototype)
- Scene setup with Three.js renderer, lights, shadows
- Basic track geometry (procedural circuit)
- Controllable vehicle with arcade physics (accel, brake, steer, grip)
- Chase camera
- Keyboard controls
- Basic UI (speedometer, lap timer)
- Simple lighting and materials

## Phase 2: Graphics & Atmosphere
- PBR materials for car and road
- Instanced trees/environment
- Dynamic weather (rain particles, wet road roughness)
- Post-processing (bloom)
- Shadow mapping improvements
- Quality settings (low/med/high)

## Phase 3: Gameplay Systems
- AI opponents with waypoint following
- Multiple circuits (select from menu)
- Lap timing, positions, leaderboard
- Race start (countdown), finish results
- Camera perspectives (chase, hood, orbit)
- Vehicle customization (color, simple parts)

## Phase 4: Polish & Immersion
- Tyre smoke/particles, spray in rain
- Damage visual effects (simple)
- Environmental audio (engine, ambient) via Web Audio API
- Mobile touch controls
- Unlockables and progression (localStorage)
- Performance optimizations
- Full UI with dark/red aesthetic

## Phase 5: Advanced Features (Approximations)
- Screen-space reflections approximation
- Volumetric cloud approximation
- Global illumination approximation (hemisphere + bounce lights)
- Enhanced particle systems
- More detailed models

## Technical Constraints
- Self-contained, CDN Three.js
- Modular ES modules
- Tested for playability
- Responsive design
- Family-friendly content

Priority: Working race loop over pure visual demo.
