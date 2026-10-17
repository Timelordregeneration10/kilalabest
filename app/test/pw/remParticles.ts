import * as THREE from "three";

const vertexShader = /* glsl */ `
  attribute float aAngle;
  attribute float aPhase;
  attribute float aSize;
  attribute float aSparkle;
  attribute float aMotion;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPresence;
  uniform float uIntensity;
  uniform float uPixelRatio;
  uniform float uScreenScale;
  varying float vAlpha;
  varying float vSparkle;
  varying vec3 vColor;
  void main() {
    float life = fract(aPhase + uTime * (0.005 + aPhase * 0.002));
    float radius = mix(0.08, 0.54, pow(life, 0.76));
    float angle = aAngle + radius * 1.5 + uTime * 0.008;
    vec3 drifting = vec3(cos(angle) * radius, sin(angle) * radius * 0.88, position.z);
    vec3 point = mix(position, drifting, aMotion);
    float lifeFade = smoothstep(0.0, 0.09, life) * (1.0 - smoothstep(0.78, 1.0, life));
    float twinkle = 0.48 + 0.52 * pow(0.5 + 0.5 * sin(uTime * (0.45 + aPhase * 0.45) + aPhase * 19.0), 3.0);
    vAlpha = mix(1.0, lifeFade, aMotion) * twinkle * uPresence;
    vSparkle = aSparkle;
    vColor = aColor * (1.0 + uIntensity * 0.25);
    gl_PointSize = aSize * uPixelRatio * uScreenScale;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(point, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  varying float vAlpha;
  varying float vSparkle;
  varying vec3 vColor;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float r = length(p);
    float core = exp(-dot(p, p) * 280.0);
    float halo = exp(-r * 13.0) * 0.24;
    float vertical = exp(-abs(p.x) * 95.0) * pow(max(0.0, 1.0 - abs(p.y) * 2.0), 1.8);
    float horizontal = exp(-abs(p.y) * 95.0) * pow(max(0.0, 1.0 - abs(p.x) * 2.0), 2.5);
    float cross = (vertical + horizontal * 0.82) * vSparkle;
    float alpha = (core + halo + cross) * vAlpha;
    if (alpha < 0.004) discard;
    // Only the compact star cores exceed the bloom threshold.
    gl_FragColor = vec4(vColor * (1.1 + core * 2.4 + cross * 1.25), alpha);
  }
`;

export function createRemParticles() {
  const dustCount = 340;
  const smallCrossCount = 30;
  const anchors = [
    [-0.38, 0.24], [0.34, 0.32], [-0.27, -0.34], [0.1, -0.52],
    [0.39, -0.29], [-0.43, -0.12], [0.17, 0.43], [-0.12, 0.39],
  ];
  const count = dustCount + smallCrossCount + anchors.length;
  const position = new Float32Array(count * 3);
  const angle = new Float32Array(count);
  const phase = new Float32Array(count);
  const size = new Float32Array(count);
  const sparkle = new Float32Array(count);
  const motion = new Float32Array(count);
  const color = new Float32Array(count * 3);
  const palette = [new THREE.Color("#b8d6ff"), new THREE.Color("#d2bdff"), new THREE.Color("#f1e8ff")];
  // A deterministic field keeps the composition stable through reloads and resizing.
  const random = (index: number) => {
    const value = Math.sin(index * 127.1 + 19.7) * 43758.5453;
    return value - Math.floor(value);
  };
  for (let i = 0; i < count; i++) {
    const anchorIndex = i - dustCount - smallCrossCount;
    const large = anchorIndex >= 0;
    angle[i] = random(i + 1) * Math.PI * 2;
    phase[i] = random(i + 81);
    size[i] = large ? 18 + random(i + 23) * 8 : i >= dustCount ? 7 + random(i + 12) * 7 : 1.1 + random(i + 23) * 2.6;
    sparkle[i] = i >= dustCount ? 1 : 0;
    motion[i] = large ? 0 : 1;
    if (large) {
      position[i * 3] = anchors[anchorIndex][0];
      position[i * 3 + 1] = anchors[anchorIndex][1];
    }
    position[i * 3 + 2] = (random(i + 43) - 0.5) * 0.035;
    const tint = palette[i % palette.length];
    color.set([tint.r, tint.g, tint.b], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geometry.setAttribute("aAngle", new THREE.BufferAttribute(angle, 1));
  geometry.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  geometry.setAttribute("aSparkle", new THREE.BufferAttribute(sparkle, 1));
  geometry.setAttribute("aMotion", new THREE.BufferAttribute(motion, 1));
  geometry.setAttribute("aColor", new THREE.BufferAttribute(color, 3));
  const material = new THREE.ShaderMaterial({
    vertexShader, fragmentShader,
    uniforms: {
      uTime: { value: 0 }, uPresence: { value: 0 }, uIntensity: { value: 0 },
      uPixelRatio: { value: 1 }, uScreenScale: { value: 1 },
    },
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  });
  const particles = new THREE.Points(geometry, material);
  particles.frustumCulled = false;
  particles.visible = false;
  return particles;
}
