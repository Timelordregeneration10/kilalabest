"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { backgroundBreathing } from "./backgroundBreathing";
import styles from "./pw.module.css";

type Chapter = "portfolio" | "hobbies";
const backgrounds = {
  portfolio: {
    image: "https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-nebula-flowers.webp", size: [1672, 941], anchor: [0.5, 0.7], center: [0.62, 0.65],
    period: 22, phase: 1.2, strength: 0.85,
    tints: [[5, 9, 25, 184], [5, 11, 30, 214], [5, 11, 32, 230]], stop: 0.55,
  },
  hobbies: {
    image: "https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-rem-nebula-texture.png", size: [1254, 1254], anchor: [0.58, 0.7], center: [0.69, 0.55],
    period: 26, phase: 2.6, strength: 1,
    tints: [[5, 11, 32, 217], [6, 17, 40, 224], [4, 10, 28, 232]], stop: 0.6,
  },
} as const;

const fragmentShader = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uTexture;
  uniform vec2 uViewport;
  uniform vec2 uSection;
  uniform vec2 uTextureSize;
  uniform vec2 uAnchor;
  uniform vec2 uCenter;
  uniform vec4 uTintTop;
  uniform vec4 uTintMiddle;
  uniform vec4 uTintBottom;
  uniform float uStop;
  uniform float uOffset;
  uniform float uParallax;
  uniform float uTime;
  uniform float uPeriod;
  uniform float uPhase;
  uniform float uStrength;
  ${backgroundBreathing}

  void main() {
    // The canvas stays viewport-sized; its coordinates follow the whole section.
    // This preserves cover cropping on long chapters without allocating a giant canvas.
    vec2 sectionUv = vec2(vUv.x, 1.0 - (uOffset + (1.0 - vUv.y) * uViewport.y) / uSection.y);
    float sectionRatio = uSection.x / uSection.y;
    float imageRatio = uTextureSize.x / uTextureSize.y;
    vec2 scale = vec2(1.0);
    if (sectionRatio > imageRatio) scale.y = imageRatio / sectionRatio;
    else scale.x = sectionRatio / imageRatio;
    scale *= 0.95;
    vec2 imageUv = sectionUv * scale + (1.0 - scale) * uAnchor;
    imageUv.y += uParallax * scale.y / uSection.y;
    imageUv = breathingUv(imageUv, uCenter, imageRatio, uTime, uPeriod, uPhase, uStrength);
    vec3 imageColor = texture2D(uTexture, imageUv).rgb;
    float fromTop = clamp(1.0 - sectionUv.y, 0.0, 1.0);
    vec4 tint = fromTop < uStop
      ? mix(uTintTop, uTintMiddle, fromTop / uStop)
      : mix(uTintMiddle, uTintBottom, (fromTop - uStop) / (1.0 - uStop));
    // Match the existing CSS tint instead of brightening the entire photograph.
    vec3 displayColor = sRGBTransferOETF(vec4(imageColor, 1.0)).rgb;
    displayColor = mix(displayColor, tint.rgb, tint.a) * breathingLight(uTime, uPeriod, uPhase);
    gl_FragColor = sRGBTransferEOTF(vec4(displayColor, 1.0));
    #include <colorspace_fragment>
  }
`;

export default function PwBackground({ chapter }: { chapter: Chapter }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const container = host.current;
    const section = container?.closest("section");
    if (!container || !section) return;
    const config = backgrounds[chapter];
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "low-power" });
    } catch { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);
    let disposed = false;
    let loaded = false;
    let dirty = true;
    const texture = new THREE.TextureLoader().load(config.image, (image) => {
      if (disposed) { image.dispose(); return; }
      loaded = true;
      dirty = true;
    });
    texture.colorSpace = THREE.SRGBColorSpace;
    const tintVector = (tint: readonly number[]) => new THREE.Vector4(...tint.map(value => value / 255) as [number, number, number, number]);
    const material = new THREE.ShaderMaterial({
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader,
      uniforms: {
        uTexture: { value: texture }, uViewport: { value: new THREE.Vector2() },
        uSection: { value: new THREE.Vector2() }, uTextureSize: { value: new THREE.Vector2(...config.size) },
        uAnchor: { value: new THREE.Vector2(...config.anchor) }, uCenter: { value: new THREE.Vector2(...config.center) },
        uTintTop: { value: tintVector(config.tints[0]) }, uTintMiddle: { value: tintVector(config.tints[1]) },
        uTintBottom: { value: tintVector(config.tints[2]) }, uStop: { value: config.stop },
        uOffset: { value: 0 }, uParallax: { value: 0 }, uTime: { value: 0 },
        uPeriod: { value: config.period }, uPhase: { value: config.phase }, uStrength: { value: config.strength },
      },
      depthTest: false, depthWrite: false, toneMapped: false,
    });
    const geometry = new THREE.PlaneGeometry(2, 2);
    const scene = new THREE.Scene();
    scene.add(new THREE.Mesh(geometry, material));
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const resize = () => {
      renderer.setSize(Math.max(1, container.clientWidth), Math.max(1, container.clientHeight));
      material.uniforms.uViewport.value.set(container.clientWidth, container.clientHeight);
      dirty = true;
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    observer.observe(section);
    resize();
    const invalidate = () => { dirty = true; };
    window.addEventListener("scroll", invalidate, { passive: true });
    reducedMotion.addEventListener("change", invalidate);
    const startedAt = performance.now();
    let frame = 0;
    const render = () => {
      frame = requestAnimationFrame(render);
      if (document.hidden || !loaded || (reducedMotion.matches && !dirty)) return;
      const rect = container.getBoundingClientRect();
      if (rect.bottom <= 0 || rect.top >= window.innerHeight) return;
      const sectionRect = section.getBoundingClientRect();
      material.uniforms.uSection.value.set(sectionRect.width, sectionRect.height);
      material.uniforms.uOffset.value = rect.top - sectionRect.top;
      material.uniforms.uParallax.value = reducedMotion.matches || chapter !== "portfolio" ? 0 : Math.max(-260, -window.scrollY * 0.075);
      material.uniforms.uTime.value = reducedMotion.matches ? 0 : (performance.now() - startedAt) / 1000;
      renderer.render(scene, camera);
      container.dataset.ready = "true";
      dirty = false;
    };
    render();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", invalidate);
      reducedMotion.removeEventListener("change", invalidate);
      observer.disconnect();
      texture.dispose(); material.dispose(); geometry.dispose(); renderer.dispose();
      renderer.domElement.remove();
    };
  }, [chapter]);
  return <div className={styles.chapterBackground} aria-hidden="true"><div className={styles.chapterBackgroundViewport} ref={host} /></div>;
}
