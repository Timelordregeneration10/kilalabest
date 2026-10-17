"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import styles from "./pw.module.css";
import { createRemParticles } from "./remParticles";

type ThreeTimer = { connect(document: Document): void; update(): void; getElapsed(): number; dispose(): void };
type MeteorFlight = { startAt: number; duration: number; startX: number; startY: number; endX: number; endY: number };

const makeMeteorFlight = (startAt: number): MeteorFlight => {
  const angle = Math.random() * Math.PI * 2;
  const length = 0.28 + Math.random() * 0.86;
  const startX = (Math.random() - 0.5) * 0.9;
  const startY = (Math.random() - 0.5) * 0.9;
  return {
    startAt,
    duration: 0.72 + Math.random() * 1.08,
    startX,
    startY,
    endX: startX + Math.cos(angle) * length,
    endY: startY + Math.sin(angle) * length,
  };
};

const starVertex = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aBrightness;
  attribute vec2 aDrift;
  attribute vec3 aColor;
  uniform float uTime;
  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    vec3 starPosition = position;
    float driftTime = uTime * (0.08 + aPhase * 0.012) + aPhase * 9.0;
    starPosition.xy += aDrift * vec2(sin(driftTime), cos(driftTime * 0.73));
    vec4 mvPosition = modelViewMatrix * vec4(starPosition, 1.0);
    float twinkle = 0.58 + 0.42 * sin(uTime * (0.8 + aPhase) + aPhase * 8.0);
    vAlpha = twinkle * aBrightness;
    vColor = aColor;
    gl_PointSize = aSize * (70.0 / -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const starFragment = /* glsl */ `
  varying float vAlpha;
  varying vec3 vColor;

  void main() {
    vec2 point = gl_PointCoord - 0.5;
    float distanceToCenter = length(point);
    float halo = exp(-distanceToCenter * 10.0) * 0.34;
    float core = 1.0 - smoothstep(0.0, 0.15, distanceToCenter);
    float rayX = exp(-abs(point.x) * 48.0) * exp(-abs(point.y) * 4.2);
    float rayY = exp(-abs(point.y) * 48.0) * exp(-abs(point.x) * 4.2);
    float sparkle = (rayX + rayY) * step(0.68, vAlpha) * 0.24;
    float alpha = (halo + core * 0.7 + sparkle) * vAlpha;
    if (alpha < 0.009) discard;
    gl_FragColor = vec4(vColor * (1.22 + core * 2.7 + sparkle * 8.0), alpha);
  }
`;

const meteorVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const meteorFragment = /* glsl */ `
  varying vec2 vUv;
  uniform float uOpacity;
  uniform vec4 uClipEllipse;
  uniform vec2 uResolution;
  void main() {
    vec2 screenUv = gl_FragCoord.xy / uResolution;
    vec2 ellipsePoint = (screenUv - uClipEllipse.xy) / uClipEllipse.zw;
    if (dot(ellipsePoint, ellipsePoint) > 1.0) discard;
    float across = abs(vUv.y - 0.5);
    float taperedTrail = exp(-pow(across * 11.0, 2.0)) * pow(max(vUv.x, 0.0), 0.72);
    float softTrail = exp(-pow(across * 5.0, 2.0)) * pow(max(vUv.x, 0.0), 0.48);
    float headCore = exp(-length(vec2((vUv.x - 0.88) * 6.0, (vUv.y - 0.5) * 13.0)) * 3.1);
    float headCorona = exp(-length(vec2((vUv.x - 0.88) * 3.0, (vUv.y - 0.5) * 5.2)) * 2.0);
    float alpha = (taperedTrail * 0.78 + softTrail * 0.3 + headCore + headCorona * 0.48) * uOpacity;
    vec3 trailColor = mix(vec3(0.35, 0.57, 1.0), vec3(0.92, 0.94, 1.0), smoothstep(0.55, 1.0, vUv.x));
    vec3 color = trailColor * (1.1 + headCore * 8.0 + headCorona * 2.8 + taperedTrail * 1.5);
    if (alpha < 0.008) discard;
    gl_FragColor = vec4(color, alpha);
  }
`;

const nebulaVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// The reference's polar UV mapping: radius becomes the flowing texture coordinate.
// Subtracting time makes features travel OUT from the same center without translating it.
const nebulaFragment = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uTexture;
  uniform float uTime;
  uniform float uPresence;
  uniform float uIntensity;
  uniform float uAspect;
  vec3 cloudSample(vec2 polarUv) {
    // Use the outer clouds, excluding the source image's off-center galaxy core.
    // Mirrored repetition avoids hard rings at the radial wrap boundary.
    vec2 mirrored = 1.0 - abs(mod(polarUv, 2.0) - 1.0);
    return texture2D(uTexture, vec2(0.8, 0.08) + mirrored * vec2(0.18, 0.84)).rgb;
  }
  void main() {
    vec2 delta = vUv - vec2(0.5);
    delta.x *= uAspect;
    float radius = length(delta);
    float angle = atan(delta.y, delta.x) / 6.28318530718;
    vec2 polar = vec2(radius * 3.8, angle * 6.0);
    // Three mirrored angular repeats keep the -PI/PI seam continuous.
    vec2 outwardUv = vec2(polar.x - uTime * 0.012,
                          polar.x * 0.82 + polar.y + uTime * 0.0025);
    vec3 cloud = cloudSample(outwardUv);
    vec3 fineCloud = cloudSample(vec2(polar.x * 1.6 - uTime * 0.009 + 0.31,
                                     angle * 10.0 + polar.x * 0.7));
    vec3 color = mix(cloud, fineCloud, 0.28) * 0.58;
    // Broad asymmetric light behind the head leaves the outer wisps airy.
    float cloudLight = dot(cloud, vec3(0.2126, 0.7152, 0.0722));
    float halo = exp(-pow((radius - 0.23) / 0.13, 2.0));
    halo *= 0.65 + 0.35 * sin(angle * 6.28318530718 + 0.9);
    color += vec3(0.34, 0.46, 0.82) * halo * (0.48 + cloudLight * 0.32);
    // A quiet core covers the polar singularity; its position never changes with time or pointer.
    float coreMask = 1.0 - smoothstep(0.012, 0.065, radius);
    color = mix(color, vec3(0.24, 0.36, 0.62), coreMask);
    float thread = pow(max(0.0, sin(angle * 31.4159265359 - radius * 24.0 + uTime * 0.06)), 48.0);
    color += vec3(0.24, 0.42, 0.85) * thread * 0.055 * smoothstep(0.025, 0.1, radius);
    float edge = 1.0 - smoothstep(0.18, 0.51, radius);
    float frameEdge = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
    float pulse = 0.97 + 0.03 * sin(uTime * 0.28);
    float alpha = edge * smoothstep(0.0, 0.18, frameEdge) * uPresence * pulse * (0.40 + uIntensity * 0.12);
    gl_FragColor = vec4(color * (0.76 + uIntensity * 0.22), alpha);
  }
`;

const wingVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

function makeWingMaterial(texture: THREE.Texture, keepRightHalf: boolean) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTexture: { value: texture },
      uTexelSize: { value: new THREE.Vector2(1 / (texture.image?.width || 1024), 1 / (texture.image?.height || 1024)) },
    },
    vertexShader: wingVertex,
    fragmentShader: /* glsl */ `
      uniform sampler2D uTexture;
      uniform vec2 uTexelSize;
      varying vec2 vUv;
      void main() {
        ${keepRightHalf ? "if (vUv.x < 0.5) discard;" : "if (vUv.x >= 0.5) discard;"}
        vec4 wing = texture2D(uTexture, vUv);
        // Generated cutouts retain a soft translucent edge; discard the faint
        // alpha haze so bloom catches the veins and wing silhouette only.
        if (wing.a < 0.34) discard;
        float alphaLeft = texture2D(uTexture, vUv - vec2(uTexelSize.x, 0.0)).a;
        float alphaRight = texture2D(uTexture, vUv + vec2(uTexelSize.x, 0.0)).a;
        float alphaDown = texture2D(uTexture, vUv - vec2(0.0, uTexelSize.y)).a;
        float alphaUp = texture2D(uTexture, vUv + vec2(0.0, uTexelSize.y)).a;
        float edgeGradient = length(vec2(alphaRight - alphaLeft, alphaUp - alphaDown));
        float rim = smoothstep(0.12, 0.52, edgeGradient);
        float alpha = smoothstep(0.34, 0.82, wing.a);
        vec3 moonlitRim = vec3(0.34, 0.52, 1.0) * rim * 1.45;
        gl_FragColor = vec4(wing.rgb * (1.02 + rim * 0.5) + moonlitRim, alpha * 0.84);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}

export default function PwScene() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = host.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
    } catch {
      container.classList.add(styles.webglFallback);
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 100);
    camera.position.z = 20;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    renderer.setClearColor(0x020512, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.98, 0.65, 0.62);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());

    const starCount = 1180;
    const starGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(starCount * 3);
    const sizes = new Float32Array(starCount);
    const phases = new Float32Array(starCount);
    const brightnesses = new Float32Array(starCount);
    const drifts = new Float32Array(starCount * 2);
    const colors = new Float32Array(starCount * 3);
    const normalized = new Float32Array(starCount * 2);
    const palette = [new THREE.Color("#d7e7ff"), new THREE.Color("#93b8ff"), new THREE.Color("#d6aaff")];

    for (let index = 0; index < starCount; index += 1) {
      normalized[index * 2] = Math.random();
      normalized[index * 2 + 1] = Math.random();
      positions[index * 3 + 2] = (Math.random() - 0.5) * 8;
      sizes[index] = Math.random() > 0.98 ? 1.6 + Math.random() * 1.4 : 0.3 + Math.random() * 0.7;
      phases[index] = Math.random() * Math.PI * 2;
      brightnesses[index] = Math.random() > 0.98 ? 1.08 : 0.24 + Math.random() * 0.32;
      drifts[index * 2] = (Math.random() - 0.5) * 0.42;
      drifts[index * 2 + 1] = (Math.random() - 0.5) * 0.42;
      const color = palette[Math.floor(Math.random() * palette.length)];
      colors.set([color.r, color.g, color.b], index * 3);
    }
    starGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    starGeometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    starGeometry.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    starGeometry.setAttribute("aBrightness", new THREE.BufferAttribute(brightnesses, 1));
    starGeometry.setAttribute("aDrift", new THREE.BufferAttribute(drifts, 2));
    starGeometry.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
    const starMaterial = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: starVertex,
      fragmentShader: starFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    const stars = new THREE.Points(starGeometry, starMaterial);
    scene.add(stars);

    // Short, delayed meteor streaks only cross the About chapter. Their hot
    // heads and pale trails are bright enough for the shared UnrealBloom pass.
    const aboutSection = document.querySelector<HTMLElement>("#about");
    const meteorGroup = new THREE.Group();
    const meteorMaterials: THREE.ShaderMaterial[] = [];
    const meteorFlights: MeteorFlight[] = [];
    const meteorGeometry = new THREE.PlaneGeometry(1.12, 0.16);
    const meteorResolution = new THREE.Vector2(1, 1);
    for (let index = 0; index < 4; index += 1) {
      const material = new THREE.ShaderMaterial({
        uniforms: {
          uOpacity: { value: 0 },
          uClipEllipse: { value: new THREE.Vector4(0.5, 0.5, 0.1, 0.1) },
          uResolution: { value: meteorResolution },
        },
        vertexShader: meteorVertex,
        fragmentShader: meteorFragment,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      const meteor = new THREE.Mesh(meteorGeometry, material);
      meteor.rotation.z = -Math.PI / 3.4;
      meteorMaterials.push(material);
      meteorFlights.push(makeMeteorFlight(Math.random() * 3.5));
      meteorGroup.add(meteor);
    }
    scene.add(meteorGroup);

    const remSection = document.querySelector<HTMLElement>("#rem");
    const remArtwork = remSection?.querySelector<HTMLElement>("[aria-label='雷姆的星夜插画']");
    const nebulaTexture = new THREE.Texture();
    const nebulaMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTexture: { value: nebulaTexture },
        uTime: { value: 0 },
        uPresence: { value: 0 },
        uIntensity: { value: 0 },
        uAspect: { value: 1 },
      },
      vertexShader: nebulaVertex,
      fragmentShader: nebulaFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    const nebula = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), nebulaMaterial);
    nebula.visible = false;
    nebula.position.z = -0.55;
    scene.add(nebula);
    const remParticles = createRemParticles();
    remParticles.position.z = -0.25;
    scene.add(remParticles);
    const remFilaments = new THREE.Group();
    remFilaments.visible = false;
    remFilaments.position.z = -0.36;
    const filamentMaterials: THREE.MeshBasicMaterial[] = [];
    const filamentColors = [0x9ecbff, 0xc2a8ff, 0x83aaff];
    for (let arm = 0; arm < filamentColors.length; arm += 1) {
      const points: THREE.Vector3[] = [];
      const phase = arm / filamentColors.length * Math.PI * 2;
      for (let step = 0; step <= 360; step += 1) {
        const progress = step / 360;
        const angle = phase + progress * Math.PI * 2 * (0.9 + arm * 0.12);
        const radius = 0.055 + progress * 0.39;
        points.push(new THREE.Vector3(
          Math.cos(angle) * radius,
          Math.sin(angle) * radius * 0.72 + Math.sin(progress * Math.PI * 3 + phase) * 0.014,
          Math.sin(progress * Math.PI * 4 + phase) * 0.018,
        ));
      }
      const curve = new THREE.CatmullRomCurve3(points);
      const geometry = new THREE.TubeGeometry(curve, 420, arm === 0 ? 0.00045 : 0.0003, 4, false);
      const baseOpacity = arm === 0 ? 0.1 : 0.06;
      const material = new THREE.MeshBasicMaterial({
        color: filamentColors[arm],
        transparent: true,
        opacity: baseOpacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      material.userData.baseOpacity = baseOpacity;
      filamentMaterials.push(material);
      remFilaments.add(new THREE.Mesh(geometry, material));
    }
    scene.add(remFilaments);
    let remPresence = 0;
    let loadedNebulaTexture: THREE.Texture | undefined;
    new THREE.TextureLoader().load("https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-rem-nebula-texture.png", (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
      loadedNebulaTexture = texture;
      nebulaMaterial.uniforms.uTexture.value = texture;
      nebulaTexture.dispose();
      if (reducedMotion) composer.render();
    });

    const orbit = new THREE.Group();
    scene.add(orbit);
    const orbitMaterials: THREE.MeshBasicMaterial[] = [];
    const orbitBaseOpacities: number[] = [];
    const makeOrbit = (radius: number, tube: number, color: string, opacity: number, rotation: THREE.Euler) => {
      const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false });
      const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 8, 240), material);
      mesh.rotation.copy(rotation);
      orbitMaterials.push(material);
      orbitBaseOpacities.push(opacity);
      orbit.add(mesh);
      return mesh;
    };
    makeOrbit(1, 0.0025, "#c4d9ff", 0.25, new THREE.Euler(1.08, 0.12, -0.14));
    makeOrbit(1.12, 0.0015, "#cbaaff", 0.12, new THREE.Euler(1.08, 0.12, -0.14));
    const orbitDustGeometry = new THREE.BufferGeometry();
    const orbitDustPositions = new Float32Array(230 * 3);
    for (let i = 0; i < 230; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 1.04 + (Math.random() - 0.5) * 0.22;
      orbitDustPositions[i * 3] = Math.cos(angle) * radius;
      orbitDustPositions[i * 3 + 1] = Math.sin(angle) * radius;
      orbitDustPositions[i * 3 + 2] = (Math.random() - 0.5) * 0.04;
    }
    orbitDustGeometry.setAttribute("position", new THREE.BufferAttribute(orbitDustPositions, 3));
    const orbitDust = new THREE.Points(orbitDustGeometry, new THREE.PointsMaterial({
      color: 0xcbdcff,
      size: 0.012,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }));
    orbit.add(orbitDust);

    const butterflyGroup = new THREE.Group();
    const musicButterflyGroup = new THREE.Group();
    musicButterflyGroup.position.z = 2.4;
    musicButterflyGroup.visible = false;
    scene.add(musicButterflyGroup);
    const trailCount = 10;
    const trailGeometry = new THREE.BufferGeometry();
    const trailPositions = new Float32Array(trailCount * 3);
    const trailSizes = new Float32Array(trailCount);
    const trailPhases = new Float32Array(trailCount);
    const trailBrightnesses = new Float32Array(trailCount);
    const trailDrifts = new Float32Array(trailCount * 2);
    const trailColors = new Float32Array(trailCount * 3);
    const trailPalette = [new THREE.Color("#cfe1ff"), new THREE.Color("#9bb8ff"), new THREE.Color("#d9c1ff")];
    for (let index = 0; index < trailCount; index += 1) {
      const progress = index / (trailCount - 1);
      trailPositions[index * 3] = 0.7 + progress * 0.9 + (Math.random() - 0.5) * 0.12;
      trailPositions[index * 3 + 1] = Math.sin(progress * Math.PI * 1.35) * 0.2 + (Math.random() - 0.5) * 0.16;
      trailPositions[index * 3 + 2] = (Math.random() - 0.5) * 0.18;
      trailSizes[index] = 0.5 + Math.random() * 0.8;
      trailPhases[index] = Math.random() * Math.PI * 2;
      trailBrightnesses[index] = 0.25 + Math.random() * 0.35;
      trailDrifts[index * 2] = (Math.random() - 0.5) * 0.12;
      trailDrifts[index * 2 + 1] = (Math.random() - 0.5) * 0.12;
      const color = trailPalette[Math.floor(Math.random() * trailPalette.length)];
      trailColors.set([color.r, color.g, color.b], index * 3);
    }
    trailGeometry.setAttribute("position", new THREE.BufferAttribute(trailPositions, 3));
    trailGeometry.setAttribute("aSize", new THREE.BufferAttribute(trailSizes, 1));
    trailGeometry.setAttribute("aPhase", new THREE.BufferAttribute(trailPhases, 1));
    trailGeometry.setAttribute("aBrightness", new THREE.BufferAttribute(trailBrightnesses, 1));
    trailGeometry.setAttribute("aDrift", new THREE.BufferAttribute(trailDrifts, 2));
    trailGeometry.setAttribute("aColor", new THREE.BufferAttribute(trailColors, 3));
    const starTrail = new THREE.Points(trailGeometry, starMaterial);
    starTrail.position.z = -0.12;
    butterflyGroup.add(starTrail);
    const trailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.7, 0.08, -0.08),
      new THREE.Vector3(1.0, 0.14, -0.05),
      new THREE.Vector3(1.3, 0.04, 0),
      new THREE.Vector3(1.6, -0.07, 0.04),
    ]);
    const trailTubeGeometry = new THREE.TubeGeometry(trailCurve, 32, 0.006, 5, false);
    const trailTubeMaterial = new THREE.MeshBasicMaterial({
      color: 0xb8d0ff,
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const trailTube = new THREE.Mesh(trailTubeGeometry, trailTubeMaterial);
    butterflyGroup.add(trailTube);
    const butterflyGeometry = new THREE.PlaneGeometry(2.5, 1.65);
    let leftWing: THREE.Mesh | undefined;
    let rightWing: THREE.Mesh | undefined;
    let musicLeftWing: THREE.Mesh | undefined;
    let musicRightWing: THREE.Mesh | undefined;
    let leftWingMaterial: THREE.ShaderMaterial | undefined;
    let rightWingMaterial: THREE.ShaderMaterial | undefined;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const butterflyTexture = new THREE.TextureLoader().load("https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-celestial-butterfly-v2.png", (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.needsUpdate = true;
      leftWingMaterial = makeWingMaterial(texture, true);
      rightWingMaterial = makeWingMaterial(texture, false);
      leftWing = new THREE.Mesh(butterflyGeometry, leftWingMaterial);
      rightWing = new THREE.Mesh(butterflyGeometry, rightWingMaterial);
      butterflyGroup.add(leftWing, rightWing);
      musicLeftWing = new THREE.Mesh(butterflyGeometry, leftWingMaterial);
      musicRightWing = new THREE.Mesh(butterflyGeometry, rightWingMaterial);
      musicButterflyGroup.add(musicLeftWing, musicRightWing);
      if (reducedMotion) composer.render();
    });
    butterflyTexture.colorSpace = THREE.SRGBColorSpace;
    butterflyGroup.position.set(4.6, 2.45, 1.1);
    scene.add(butterflyGroup);

    const hero = container.closest<HTMLElement>("#top") ?? document.querySelector<HTMLElement>("#top");
    const introBackground = document.querySelector<HTMLElement>("." + styles.shopifyTransition);
    const musicSection = document.querySelector<HTMLElement>("#music");
    const moonSelector = "." + styles.heroMoon;
    let butterflyBaseX = 4.6;
    let butterflyBaseY = 2.45;
    let musicButterflyBaseX = 0;
    let musicButterflyBaseY = 0;
    const resize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      composer.setSize(width, height);
      renderer.getDrawingBufferSize(meteorResolution);
      remParticles.material.uniforms.uPixelRatio.value = renderer.getPixelRatio();
      remParticles.material.uniforms.uScreenScale.value = width <= 760 ? 0.72 : 1;
      const viewHeight = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * camera.position.z;
      const viewWidth = viewHeight * camera.aspect;
      for (let index = 0; index < starCount; index += 1) {
        positions[index * 3] = (normalized[index * 2] - 0.5) * viewWidth;
        positions[index * 3 + 1] = (0.5 - normalized[index * 2 + 1]) * viewHeight;
      }
      (starGeometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      positionOrbit();
      positionNebula();
    };
    const positionNebula = () => {
      if (!remSection || !remArtwork) return;
      const rect = remSection.getBoundingClientRect();
      const artRect = remArtwork.getBoundingClientRect();
      const height = window.innerHeight;
      const visible = Math.max(0, Math.min(rect.bottom, height) - Math.max(rect.top, 0));
      remPresence = THREE.MathUtils.smoothstep(visible / Math.max(1, Math.min(rect.height, height)), 0.06, 0.52);
      nebula.visible = remPresence > 0.005;
      remFilaments.visible = nebula.visible;
      remParticles.visible = nebula.visible;
      remParticles.material.uniforms.uPresence.value = remPresence;
      nebulaMaterial.uniforms.uPresence.value = remPresence;
      nebulaMaterial.uniforms.uIntensity.value = remSection.dataset.awaken === "true" ? 1 : 0;
      if (!nebula.visible) return;
      const viewHeight = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * camera.position.z;
      const viewWidth = viewHeight * camera.aspect;
      const centerX = artRect.left + artRect.width * 0.5;
      const centerY = artRect.top + artRect.height * 0.32;
      nebula.position.x = (centerX - window.innerWidth * 0.5) / window.innerWidth * viewWidth;
      nebula.position.y = (height * 0.5 - centerY) / height * viewHeight;
      nebula.scale.set(viewWidth * artRect.width / window.innerWidth * 1.25, viewHeight * artRect.height / height * 1.08, 1);
      nebulaMaterial.uniforms.uAspect.value = artRect.width * 1.25 / (artRect.height * 1.08);
      remFilaments.position.x = nebula.position.x;
      remFilaments.position.y = nebula.position.y;
      remFilaments.scale.copy(nebula.scale);
      remParticles.position.x = nebula.position.x;
      remParticles.position.y = nebula.position.y;
      remParticles.scale.copy(nebula.scale).multiplyScalar(1.35);
      filamentMaterials.forEach((material) => {
        material.opacity = Number(material.userData.baseOpacity) * remPresence;
      });
    };
    const positionOrbit = () => {
      if (!hero) return;
      const heroRect = hero.getBoundingClientRect();
      const moon = hero?.querySelector<HTMLElement>(moonSelector);
      const height = window.innerHeight;
      const moonElementRect = moon?.getBoundingClientRect();
      const mobileBackground = window.innerWidth <= 760 && introBackground;
      const backgroundRect = mobileBackground ? mobileBackground.getBoundingClientRect() : null;
      const introScroll = Math.max(0, -heroRect.top);
      const transitionProgress = THREE.MathUtils.clamp((introScroll - heroRect.height + height) / height, 0, 1);
      const backgroundDrift = reducedMotion ? 0 : Math.min(0.022, introScroll / height * 0.016) * height / 0.95;
      const moonRect = moonElementRect && moonElementRect.width > 0
        ? moonElementRect
        : window.innerWidth <= 760
          ? {
              left: window.innerWidth * 0.21,
              right: window.innerWidth * 0.79,
              top: (backgroundRect?.top ?? heroRect.top) + height * 0.055 + (backgroundRect ? backgroundDrift : 0),
              width: window.innerWidth * 0.58,
              height: height * 0.256,
            }
          : null;
      if (!moonRect) return;
      const visible = Math.max(0, Math.min(heroRect.bottom, height) - Math.max(heroRect.top, 0));
      // The mobile moon is part of the pinned background plate. Its ornaments
      // stay with that plate and disappear as the transition edge reaches it.
      const presence = mobileBackground
        ? 1 - THREE.MathUtils.smoothstep(transitionProgress, 0.62, 0.82)
        : THREE.MathUtils.smoothstep(visible / Math.max(1, heroRect.height), 0.08, 0.48);
      // Keep a crisp Three.js ring over both the desktop moon cutout and the
      // mobile celestial plate so the orbit remains legible at every size.
      const orbitPresence = presence;
      orbitMaterials.forEach((material, index) => { material.opacity = orbitBaseOpacities[index] * orbitPresence; });
      orbit.visible = orbitPresence > 0.01;
      butterflyGroup.visible = presence > 0.01;
      const viewHeight = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * camera.position.z;
      const viewWidth = viewHeight * camera.aspect;
      orbit.position.x = (moonRect.left + moonRect.width * 0.5 - window.innerWidth * 0.5) / window.innerWidth * viewWidth;
      orbit.position.y = (window.innerHeight * 0.5 - moonRect.top - moonRect.height * 0.5) / window.innerHeight * viewHeight;
      const targetScale = moonRect.width / window.innerWidth * viewWidth * 0.5 * 1.16;
      orbit.scale.setScalar(targetScale);
      // Keep the butterfly just outside the moon silhouette so the moon PNG
      // does not occlude the Three.js wings (the atmosphere canvas sits behind it).
      const butterflyOffset = window.innerWidth <= 760 ? Math.max(14, window.innerWidth * 0.045) : 68;
      const butterflyX = moonRect.right + butterflyOffset;
      const butterflyY = moonRect.top + moonRect.height * 0.39;
      butterflyBaseX = (butterflyX - window.innerWidth * 0.5) / window.innerWidth * viewWidth;
      butterflyBaseY = (window.innerHeight * 0.5 - butterflyY) / window.innerHeight * viewHeight;
      const butterflyScale = window.innerWidth < 390 ? 0.5 : window.innerWidth < 760 ? 0.62 : 0.72;
      butterflyGroup.scale.setScalar(butterflyScale);
      (orbit.userData as { presence?: number }).presence = presence;

      const musicRect = musicSection?.getBoundingClientRect();
      const musicVisible = musicRect
        ? Math.max(0, Math.min(musicRect.bottom, height) - Math.max(musicRect.top, 0))
        : 0;
      const musicPresence = THREE.MathUtils.smoothstep(
        musicVisible / Math.max(1, Math.min(musicRect?.height ?? 1, height)),
        0.08,
        0.44,
      );
      musicButterflyGroup.visible = window.innerWidth > 760 && musicPresence > 0.01;
      if (musicRect && musicButterflyGroup.visible) {
        const butterflyX = musicRect.right - Math.min(86, window.innerWidth * 0.075);
        const butterflyY = musicRect.top + Math.min(104, height * 0.145);
        musicButterflyBaseX = (butterflyX - window.innerWidth * 0.5) / window.innerWidth * viewWidth;
        musicButterflyBaseY = (height * 0.5 - butterflyY) / height * viewHeight;
        musicButterflyGroup.scale.setScalar(window.innerWidth < 1021 ? 0.43 : 0.52);
      }
    };
    const hideHeroOrnaments = () => {
      orbit.visible = false;
      butterflyGroup.visible = false;
      orbitMaterials.forEach((material) => { material.opacity = 0; });
    };
    const heroObserver = hero && "IntersectionObserver" in window
      ? new IntersectionObserver(([entry]) => {
          if (!entry?.isIntersecting) hideHeroOrnaments();
          else positionOrbit();
        }, { threshold: 0 })
      : undefined;
    if (hero) heroObserver?.observe(hero);

    let frame = 0;
    const Timer = (THREE as unknown as { Timer: new () => ThreeTimer }).Timer;
    const timer = new Timer();
    timer.connect(document);
    let time = 0;
    let pointerX = 0;
    let pointerY = 0;
    let targetPointerX = 0;
    let targetPointerY = 0;
    const onScroll = () => { positionOrbit(); positionNebula(); if (reducedMotion) composer.render(); };
    const onPointerMove = (event: PointerEvent) => {
      targetPointerX = (event.clientX / window.innerWidth - 0.5) * 0.5;
      targetPointerY = (event.clientY / window.innerHeight - 0.5) * 0.32;
    };
    const render = () => {
      frame = window.requestAnimationFrame(render);
      timer.update();
      time = timer.getElapsed();
      pointerX += (targetPointerX - pointerX) * 0.035;
      pointerY += (targetPointerY - pointerY) * 0.035;
      starMaterial.uniforms.uTime.value = time;
      nebulaMaterial.uniforms.uTime.value = time;
      remParticles.material.uniforms.uTime.value = time;
      remParticles.material.uniforms.uIntensity.value = nebulaMaterial.uniforms.uIntensity.value;
      const intensityTarget = remSection?.dataset.awaken === "true" ? 1 : 0;
      nebulaMaterial.uniforms.uIntensity.value += (intensityTarget - nebulaMaterial.uniforms.uIntensity.value) * 0.045;
      remFilaments.rotation.z = time * 0.003;
      stars.position.x = pointerX * 0.28;
      stars.position.y = -pointerY * 0.24 - window.scrollY * 0.00052;
      if (aboutSection) {
        const rect = aboutSection.getBoundingClientRect();
        const visible = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0));
        const presence = THREE.MathUtils.smoothstep(visible / Math.max(1, Math.min(rect.height, window.innerHeight)), 0.05, 0.42);
        const viewHeight = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * camera.position.z;
        const viewWidth = viewHeight * camera.aspect;
        const aboutFrame = aboutSection.querySelector<HTMLElement>("." + styles.portraitFrame);
        const frameRect = aboutFrame?.getBoundingClientRect();
        const meteorCenterX = frameRect ? (frameRect.left + frameRect.width * 0.5) / window.innerWidth : 0.5;
        const meteorCenterY = frameRect ? 1 - (frameRect.top + frameRect.height * 0.46) / window.innerHeight : 0.5;
        const meteorRadiusX = frameRect ? (frameRect.width * 0.29) / window.innerWidth : 0.12;
        const meteorRadiusY = frameRect ? (frameRect.height * 0.32) / window.innerHeight : 0.2;
        const uClip = new THREE.Vector4(meteorCenterX, meteorCenterY, meteorRadiusX, meteorRadiusY);
        meteorMaterials.forEach((material) => material.uniforms.uClipEllipse.value.copy(uClip));
        meteorGroup.position.x = (meteorCenterX - 0.5) * viewWidth;
        meteorGroup.position.y = (meteorCenterY - 0.5) * viewHeight;
        meteorGroup.visible = presence > 0.01 && Boolean(frameRect) && !reducedMotion;
        meteorMaterials.forEach((material, index) => {
          let flight = meteorFlights[index];
          if (time < flight.startAt) {
            material.uniforms.uOpacity.value = 0;
            return;
          }
          if (time >= flight.startAt + flight.duration) {
            flight = makeMeteorFlight(time + 1.3 + Math.random() * 5.2);
            meteorFlights[index] = flight;
            material.uniforms.uOpacity.value = 0;
            return;
          }
          const progress = (time - flight.startAt) / flight.duration;
          material.uniforms.uOpacity.value = presence * Math.sin(progress * Math.PI) * 1.15;
          const meteor = meteorGroup.children[index] as THREE.Mesh | undefined;
          if (meteor) {
            const radiusX = viewWidth * meteorRadiusX;
            const radiusY = viewHeight * meteorRadiusY;
            meteor.position.x = THREE.MathUtils.lerp(flight.startX, flight.endX, progress) * radiusX;
            meteor.position.y = THREE.MathUtils.lerp(flight.startY, flight.endY, progress) * radiusY;
            meteor.rotation.z = Math.atan2((flight.endY - flight.startY) * radiusY, (flight.endX - flight.startX) * radiusX);
            meteor.scale.setScalar(0.72 + Math.sin(progress * Math.PI) * 0.52);
          }
        });
      }
      orbit.rotation.y = Math.sin(time * 0.14) * 0.09 + pointerX * 0.06;
      orbit.rotation.x = 0.08 + pointerY * 0.055;
      orbit.rotation.z = Math.sin(time * 0.095) * 0.025;
      if (leftWing && rightWing) {
        // Match the reference butterfly's quick wing beat while keeping each
        // wing a little out of phase for a less mechanical silhouette.
        leftWing.rotation.y = 0.8 * Math.sin(time * 10.1) + 0.2 * Math.sin(time * 2.1);
        rightWing.rotation.y = 0.8 * Math.sin(-time * 10.1 + 0.2) + 0.2 * Math.sin(time * 2.1);
        butterflyGroup.position.x = butterflyBaseX + Math.sin(time * 0.7) * 0.34 + pointerX * 1.4;
        butterflyGroup.position.y = butterflyBaseY + Math.sin(time * 1.1) * 0.12 + Math.sin(time * 0.35) * 0.14 - pointerY * 1.1;
        butterflyGroup.rotation.z = Math.sin(time * 0.13) * 0.12;
      }
      if (musicLeftWing && musicRightWing && musicButterflyGroup.visible) {
        musicLeftWing.rotation.y = 0.8 * Math.sin(time * 10.1) + 0.2 * Math.sin(time * 2.1);
        musicRightWing.rotation.y = 0.8 * Math.sin(-time * 10.1 + 0.2) + 0.2 * Math.sin(time * 2.1);
        musicButterflyGroup.position.x = musicButterflyBaseX + Math.sin(time * 0.42) * 0.16 + pointerX * 0.3;
        musicButterflyGroup.position.y = musicButterflyBaseY + Math.sin(time * 0.8) * 0.1;
        musicButterflyGroup.rotation.z = Math.sin(time * 0.17) * 0.08;
      }
      composer.render();
    };

    resize();
    positionOrbit();
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("hashchange", onScroll);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    if (reducedMotion) composer.render();
    else render();

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("hashchange", onScroll);
      heroObserver?.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      starGeometry.dispose();
      starMaterial.dispose();
      meteorGeometry.dispose();
      meteorMaterials.forEach((material) => material.dispose());
      remParticles.geometry.dispose();
      remParticles.material.dispose();
      nebula.geometry.dispose();
      nebulaMaterial.dispose();
      loadedNebulaTexture?.dispose();
      for (const child of remFilaments.children) {
        if (child instanceof THREE.Mesh) child.geometry.dispose();
      }
      filamentMaterials.forEach((material) => material.dispose());
      trailGeometry.dispose();
      trailTubeGeometry.dispose();
      trailTubeMaterial.dispose();
      for (const child of orbit.children) {
        if (child instanceof THREE.Mesh) child.geometry.dispose();
      }
      orbitDustGeometry.dispose();
      (orbitDust.material as THREE.Material).dispose();
      orbitMaterials.forEach((material) => material.dispose());
      butterflyGeometry.dispose();
      butterflyTexture.dispose();
      timer.dispose();
      leftWingMaterial?.dispose();
      rightWingMaterial?.dispose();
      composer.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div aria-hidden="true" className={styles.three} ref={host} />;
}
