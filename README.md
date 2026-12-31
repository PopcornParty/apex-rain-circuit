# APEX RAIN CIRCUIT

Premium 3D racing simulator built with Three.js / WebGL.

## Features Implemented

### Graphics
- Physically Based Rendering (MeshStandardMaterial) for car paint, glass, rubber, asphalt
- Real-time shadow mapping (PCFSoft)
- Global illumination approximation (HemisphereLight + Ambient + Directional)
- Cinematic bloom via UnrealBloomPass
- GPU instancing for thousands of trees
- Dynamic rain particle system
- Procedural cloud planes
- Fog and atmospheric lighting
- Quality settings (Low / Medium / High) affecting shadows, trees, particles, pixel ratio

### Gameplay
- Fully controllable 3D racing car with acceleration, braking, steering, grip simulation
- AI opponents with waypoint/look-ahead racing behaviour
- 3 distinct circuits (Rain Circuit Alpha, Thunder Loop, Night Apex)
- Lap timing, live positions, race results, localStorage best time
- Multiple camera perspectives (Chase / Hood / High) — press **C** to cycle
- Vehicle colour customisation
- Race progression (3 laps)

### Controls
- **Desktop**: Arrow keys or WASD (Up/W accelerate, Down/S brake, Left/Right steer)
- **Camera**: C to cycle views
- **Mobile**: On-screen touch buttons (shown on smaller screens or touch devices)

### Audio
- Procedural engine sound via Web Audio API (frequency scales with speed)

### Technical
- Modular ES modules
- Responsive UI (dark theme with red accents)
- Performance optimised with instancing, quality tiers
- Genuine 3D rendering (no static image fakes)

## How to Run

### Local
Because the game uses ES modules, it must be served over HTTP (not opened as file://).

```bash
python3 -m http.server 8080
```

Then open http://localhost:8080 in a modern browser (desktop or mobile).

### GitHub Pages (recommended for mobile)
1. Go to the repository Settings → Pages
2. Source: Deploy from branch `main` / root
3. The game will be available at `https://popcornparty.github.io/apex-rain-circuit/`

Works great on mobile browsers with on-screen touch controls.

## Controls Summary
- Start race from menu
- Drive with WASD / Arrows or touch buttons
- C = change camera
- Finish 3 laps to see results

## Future Enhancements (Approximated or Planned)
- Full screen-space reflections on wet roads
- Volumetric clouds
- More advanced tyre particles / spray
- Damage system
- Additional unlockables

Enjoy the rain circuit!
