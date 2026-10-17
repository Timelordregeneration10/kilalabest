"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import styles from "./pw.module.css";
import { backgroundBreathing } from "./backgroundBreathing";

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uHero;
  uniform sampler2D uAbout;
  uniform vec2 uResolution;
  uniform vec2 uHeroResolution;
  uniform vec2 uAboutResolution;
  uniform float uProgress;
  uniform float uHeroDrift;
  uniform float uAboutDrift;
  uniform float uTime;
  uniform float uMobile;
  uniform vec3 uHeroTop;
  uniform vec3 uHeroBottom;
  uniform vec3 uAboutTop;
  uniform vec3 uAboutMiddle;
  uniform vec3 uAboutBottom;

  ${backgroundBreathing}

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }

  float fbm(vec2 p) {
    float sum = 0.0;
    float amplitude = 0.56;
    for (int octave = 0; octave < 5; octave++) {
      sum += noise(p) * amplitude;
      p = mat2(1.62, -1.18, 1.18, 1.62) * p + vec2(7.1, 3.7);
      amplitude *= 0.5;
    }
    return sum / 1.085;
  }

  vec2 coverUv(vec2 uv, vec2 textureSize, vec2 anchor, float drift) {
    float viewportRatio = uResolution.x / uResolution.y;
    float textureRatio = textureSize.x / textureSize.y;
    vec2 scale = vec2(1.0);
    if (viewportRatio > textureRatio) scale.y = textureRatio / viewportRatio;
    else scale.x = viewportRatio / textureRatio;
    // A small overscan gives the two skies room to move independently of the content.
    scale *= 0.95;
    return uv * scale + (1.0 - scale) * anchor + vec2(0.0, drift);
  }

  void main() {
    float fromTop = 1.0 - vUv.y;
    vec2 heroAnchor = vec2(0.5, mix(0.5, 0.57, uMobile));
    vec2 heroUv = coverUv(vUv, uHeroResolution, heroAnchor, uHeroDrift);
    heroUv = breathingUv(heroUv, vec2(0.5, 0.52), uHeroResolution.x / uHeroResolution.y, uTime, 24.0, 0.0, 0.65);
    vec3 hero = texture2D(uHero, heroUv).rgb;
    float heroShade = mix(0.07, 0.27, smoothstep(0.6, 1.0, fromTop));
    hero = mix(hero, mix(uHeroTop, uHeroBottom, fromTop), heroShade);

    vec2 aboutUv = coverUv(vUv, uAboutResolution, vec2(0.3, 0.58), uAboutDrift);
    aboutUv = breathingUv(aboutUv, vec2(0.69, 0.55), 1.0, uTime, 22.0, 1.8, 1.0);
    vec3 about = texture2D(uAbout, aboutUv).rgb;
    vec3 aboutTint = fromTop < 0.6
      ? mix(uAboutTop, uAboutMiddle, fromTop / 0.6)
      : mix(uAboutMiddle, uAboutBottom, (fromTop - 0.6) / 0.4);
    float aboutShade = fromTop < 0.6
      ? mix(0.88, 0.85, fromTop / 0.6)
      : mix(0.85, 0.96, (fromTop - 0.6) / 0.4);
    about = mix(about, aboutTint, aboutShade);
    hero *= breathingLight(uTime, 24.0, 0.0);
    about *= breathingLight(uTime, 22.0, 1.8);

    // The Y weight keeps one continuous boundary; two noise scales give it a living contour.
    // Above that boundary every pixel belongs to Hero; below it every pixel belongs to About.
    float nextScene = 0.0;
    float edgeGlow = 0.0;
    if (uProgress >= 1.0) {
      nextScene = 1.0;
    } else if (uProgress > 0.0) {
      vec2 flow = vec2(vUv.x * 4.2, vUv.y * 1.6) + vec2(0.0, uTime * 0.025);
      float broad = fbm(flow);
      float detail = fbm(flow * 3.1 + vec2(8.3, -uTime * 0.018));
      float contour = vUv.y + (broad - 0.5) * 0.18 + (detail - 0.5) * 0.045;
      float threshold = mix(-0.12, 1.12, uProgress);
      float distanceToEdge = contour - threshold;
      float pixel = 1.0 / uResolution.y;
      nextScene = 1.0 - smoothstep(-pixel, pixel, distanceToEdge);
      float rim = exp(-abs(distanceToEdge) / (pixel * 1.25));
      float halo = exp(-abs(distanceToEdge) / (pixel * 8.0));
      edgeGlow = rim * 0.38 + halo * 0.045;
    }

    vec3 color = mix(hero, about, nextScene);
    color += vec3(0.35, 0.5, 0.85) * edgeGlow;
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

export default function PwTransition() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = host.current;
    const intro = container?.closest<HTMLElement>("[data-pw-intro]");
    const hero = intro?.querySelector<HTMLElement>("[data-pw-hero]");
    if (!container || !intro || !hero) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobile = window.matchMedia("(max-width: 760px)");
    let progress = 0;
    let scrollIntoIntro = 0;
    let viewportHeight = 1;
    let needsRender = true;
    let disposed = false;
    const updateScroll = () => {
      const introRect = intro.getBoundingClientRect();
      scrollIntoIntro = -introRect.top;
      // Match ShopifyBg: hold the current scene, then spend one viewport replacing it.
      // The extra Hero height delays the first appearance of About until below the opening view.
      viewportHeight = Math.max(1, container.clientHeight);
      const transitionStart = hero.offsetHeight - viewportHeight;
      progress = THREE.MathUtils.clamp((scrollIntoIntro - transitionStart) / viewportHeight, 0, 1);
      const edge = (1.12 - progress * 1.24) * viewportHeight;
      container.style.setProperty("--intro-edge", `${edge}px`);
      needsRender = true;
    };
    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: "low-power" });
    } catch {
      window.addEventListener("resize", updateScroll);
      return () => {
        window.removeEventListener("scroll", updateScroll);
        window.removeEventListener("resize", updateScroll);
      };
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 1;
    const loader = new THREE.TextureLoader();
    let loadedTextures = 0;
    const loadTexture = (url: string) => {
      const texture = loader.load(url, (loaded) => {
        if (disposed) { loaded.dispose(); return; }
        loadedTextures++;
        needsRender = true;
      });
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
      return texture;
    };
    const heroDesktop = loadTexture("https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-nebula-flowers.webp");
    const heroMobile = loadTexture("https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-hero-celestial-v2.webp");
    const aboutTexture = loadTexture("https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-rem-nebula-texture.png");
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uHero: { value: heroDesktop },
        uAbout: { value: aboutTexture },
        uResolution: { value: new THREE.Vector2(1, 1) },
        uHeroResolution: { value: new THREE.Vector2(1672, 941) },
        uAboutResolution: { value: new THREE.Vector2(1254, 1254) },
        uProgress: { value: 0 },
        uHeroDrift: { value: 0 },
        uAboutDrift: { value: 0 },
        uTime: { value: 0 },
        uMobile: { value: 0 },
        uHeroTop: { value: new THREE.Color("#040919") },
        uHeroBottom: { value: new THREE.Color("#06112c") },
        uAboutTop: { value: new THREE.Color("#08112a") },
        uAboutMiddle: { value: new THREE.Color("#071127") },
        uAboutBottom: { value: new THREE.Color("#050b20") },
      },
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    const geometry = new THREE.PlaneGeometry(2, 2);
    scene.add(new THREE.Mesh(geometry, material));

    const resize = () => {
      renderer.setSize(Math.max(1, container.clientWidth), Math.max(1, container.clientHeight));
      material.uniforms.uResolution.value.set(container.clientWidth, container.clientHeight);
      material.uniforms.uHero.value = mobile.matches ? heroMobile : heroDesktop;
      material.uniforms.uHeroResolution.value.set(...(mobile.matches ? [1024, 1536] : [1672, 941]) as [number, number]);
      material.uniforms.uMobile.value = mobile.matches ? 1 : 0;
      updateScroll();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    observer.observe(hero);
    mobile.addEventListener("change", resize);
    resize();

    const startedAt = performance.now();
    let rafId = 0;
    const render = () => {
      rafId = window.requestAnimationFrame(render);
      if (document.hidden || loadedTextures < 3) return;
      const rect = intro.getBoundingClientRect();
      if (rect.bottom <= 0 || rect.top >= window.innerHeight) return;
      if (!needsRender && reducedMotion.matches) return;
      material.uniforms.uProgress.value = progress;
      material.uniforms.uTime.value = reducedMotion.matches ? 0 : (performance.now() - startedAt) / 1000;
      material.uniforms.uHeroDrift.value = reducedMotion.matches ? 0 : Math.min(0.022, Math.max(0, scrollIntoIntro) / viewportHeight * 0.016);
      material.uniforms.uAboutDrift.value = reducedMotion.matches ? 0 : THREE.MathUtils.clamp((scrollIntoIntro - hero.offsetHeight) / viewportHeight * 0.009, -0.018, 0.018);
      renderer.render(scene, camera);
      container.dataset.ready = "true";
      needsRender = false;
    };
    render();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", updateScroll);
      mobile.removeEventListener("change", resize);
      observer.disconnect();
      [heroDesktop, heroMobile, aboutTexture].forEach((texture) => texture.dispose());
      geometry.dispose();
      material.dispose();
      scene.clear();
      renderer.dispose();
      renderer.domElement.remove();
      delete container.dataset.ready;
    };
  }, []);

  return (
    <div className={styles.introBackdrop} aria-hidden="true">
      <div className={styles.shopifyTransition} ref={host}>
        <div className={styles.aboutBackground} />
        <div className={styles.heroBackground} />
      </div>
    </div>
  );
}
