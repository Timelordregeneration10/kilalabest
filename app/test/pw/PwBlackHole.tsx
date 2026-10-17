"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import styles from "./pw.module.css";

// Backward ray tracing in a Schwarzschild optical approximation (radius rs = 1).
// Disk crossings along the bent path produce the front disk and lensed back image.
const fragmentShader = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D uSky;
  uniform float uAspect;
  uniform float uTime;
  uniform float uHover;
  uniform vec2 uDrift;
  uniform float uScroll;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  float noise(vec2 p) {
    vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.0),f.x),f.y);
  }
  vec3 diskLight(vec3 hit, vec3 direction) {
    float r=length(hit.xz);
    float phi=atan(hit.z,hit.x);
    float inward=pow(r,1.5)+uTime*1.05;
    float orbit=phi-uTime*3.1/pow(max(r,1.0),1.5);
    // Uneven radial ribbons follow the gas; low angular frequencies avoid a mesh pattern.
    float broad=noise(vec2(inward*0.9,cos(orbit)*1.4+sin(orbit)*0.8));
    float turbulence=noise(vec2(inward*2.7+broad, sin(orbit*2.0)*1.3));
    float ribbons=pow(noise(vec2(inward*7.0+broad*3.0,cos(orbit)*1.1)),4.0)*3.0;
    float density=0.12+0.28*broad+0.46*turbulence+0.55*ribbons;
    density*=0.45+0.55*smoothstep(0.25,0.72,broad);
    float infall=0.0;
    for(int j=0;j<9;j++) {
      float seed=float(j);
      float life=fract(uTime*0.038+seed*0.113);
      float particleR=mix(1.025,6.6,pow(1.0-life,0.66));
      float particleAngle=seed*2.39996+8.0*(1.0-pow(1.0-life,0.34));
      float separation=atan(sin(phi-particleAngle),cos(phi-particleAngle));
      // Short curved streams speed up inward, redshift, and vanish at rs.
      float tailR=particleR+max(0.0,-separation)*0.55;
      float stream=exp(-pow((r-tailR)/0.045,2.0)-pow(separation/0.14,2.0));
      infall+=stream*smoothstep(0.0,0.07,life)*(1.0-smoothstep(0.92,1.0,life));
    }
    density+=infall*1.8;
    float outer=1.0-smoothstep(5.0,7.0,r);
    float inner=smoothstep(1.02,2.9,r);
    float heat=pow(3.0/max(r,2.0),1.8);
    // Plunging material dims as it approaches the horizon.
    float redshift=sqrt(max(0.0,1.0-1.0/max(r,1.001)));
    vec3 velocity=vec3(-hit.z,0.0,hit.x)/max(r,0.001)*sqrt(0.5/max(r,1.0));
    float doppler=clamp(1.0/(1.0-dot(velocity,-direction)),0.5,1.8);
    vec3 warm=mix(vec3(0.12,0.18,0.62),vec3(0.33,0.52,1.0),clamp(heat*0.8,0.0,1.0));
    warm=mix(warm,vec3(0.82,0.77,1.0),clamp((heat-0.4)*0.75,0.0,0.70));
    return warm*density*heat*outer*inner*redshift*pow(doppler,1.7)*0.82;
  }
  void main() {
    vec2 screen=(vUv-0.5)*vec2(uAspect,1.0);
    screen=mat2(0.978,-0.208,0.208,0.978)*screen;
    vec3 origin=vec3(0.0,2.3,16.0);
    vec3 forward=normalize(-origin);
    vec3 right=vec3(1.0,0.0,0.0);
    vec3 up=normalize(cross(right,forward));
    vec3 direction=normalize(forward*1.08+right*screen.x+up*screen.y);
    vec3 pos=origin;
    vec3 angular=cross(pos,direction);
    float momentum=dot(angular,angular);
    vec3 light=vec3(0.0);
    float transmission=1.0;
    float captured=0.0;
    for(int i=0;i<150;i++) {
      float r=length(pos);
      if(r<1.015) {captured=1.0;break;}
      if(r>25.0) break;
      float stepSize=clamp(r*0.12,0.045,0.85);
      vec3 acceleration=-1.5*momentum*pos/pow(r,5.0);
      vec3 nextPos=pos+direction*stepSize+0.5*acceleration*stepSize*stepSize;
      float nextR=length(nextPos);
      vec3 nextAcceleration=-1.5*momentum*nextPos/pow(max(nextR,0.9),5.0);
      direction+=0.5*(acceleration+nextAcceleration)*stepSize;
      if(pos.y*nextPos.y<0.0) {
        vec3 hit=mix(pos,nextPos,pos.y/(pos.y-nextPos.y));
        float diskR=length(hit.xz);
        if(diskR>1.02 && diskR<7.0) {
          light+=diskLight(hit,normalize(direction))*transmission;
          transmission*=0.55;
        }
      }
      pos=nextPos;
    }
    vec3 escaped=normalize(direction);
    vec2 skyUv=vec2(atan(escaped.z,escaped.x)/6.2831853+0.5,asin(clamp(escaped.y,-1.0,1.0))/3.1415926+0.5);
    // Broad clouds belong to the surrounding sky, not a rectangular galaxy plate.
    float skyRadius=length(screen);
    float bend=0.018/max(skyRadius*skyRadius,0.035);
    vec2 cloudUv=vec2(0.52,0.52)+screen*0.60+uDrift*0.012+vec2(0.0,uScroll*0.024);
    cloudUv+=normalize(screen+0.0001)*bend*0.08;
    cloudUv+=vec2(sin(uTime*0.035),cos(uTime*0.028))*0.006;
    vec3 cloud=texture2D(uSky,cloudUv).rgb;
    float wisps=noise(screen*4.0+vec2(uTime*0.012,0.0));
    float cloudEnvelope=exp(-pow((skyRadius-0.32)/0.25,2.0));
    vec3 environment=cloud*vec3(0.21,0.29,0.57)*cloudEnvelope*0.38;
    environment+=vec3(0.045,0.028,0.12)*wisps*cloudEnvelope;
    // Background light is occluded by the traced event horizon.
    light+=environment*(1.0-captured)*transmission;
    float arc=exp(-abs(skyRadius-0.181)*200.0)*0.05;
    light+=vec3(0.30,0.50,0.95)*arc*(1.0-captured);
    light*=1.0+uHover*0.08;
    float edge=(1.0-smoothstep(0.78,1.05,abs(screen.x)/max(uAspect*0.5,0.01)))
              *smoothstep(0.0,0.12,vUv.y)*smoothstep(0.0,0.12,1.0-vUv.y);
    gl_FragColor=vec4(min(light,vec3(7.0)),edge);
  }
`;

export default function PwBlackHole() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: "low-power" }); }
    catch { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 760 ? 1 : 1.15));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setClearColor(0x030818, 0);
    element.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
    camera.position.z = 1;
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new THREE.Vector2(1,1), 0.42, 0.55, 0.85);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    let disposed = false;
    const texture = new THREE.TextureLoader().load("https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/test-pw-rem-nebula-texture.png", () => {
      if (!disposed) render();
    });
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.ShaderMaterial({
      vertexShader: "varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.0,1.0);}",
      fragmentShader,
      uniforms: { uSky: { value: texture }, uAspect: { value: 1 }, uTime: { value: 0 }, uHover: { value: 0 }, uDrift: { value: new THREE.Vector2() }, uScroll: { value: 0 } },
      transparent: true, depthWrite: false,
    });
    const geometry = new THREE.PlaneGeometry(2, 2);
    scene.add(new THREE.Mesh(geometry, material));
    const starGeometry = new THREE.BufferGeometry();
    const starPositions = new Float32Array(650 * 3);
    const starData = new Float32Array(650 * 3);
    const random = (n: number) => { const v = Math.sin(n * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v); };
    for (let i = 0; i < 650; i++) {
      starPositions.set([random(i*5)-0.5, random(i*5+1)-0.5, 0], i*3);
      const near = i > 625;
      starData.set([near ? 9 + random(i+2)*10 : 0.8 + random(i+2)*2.5, random(i+3)*6.28, near ? 1 : 0], i*3);
    }
    starGeometry.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    starGeometry.setAttribute("aData", new THREE.BufferAttribute(starData, 3));
    const starMaterial = new THREE.ShaderMaterial({
      uniforms: { uTime: material.uniforms.uTime, uAspect: material.uniforms.uAspect, uDrift: material.uniforms.uDrift, uScroll: material.uniforms.uScroll, uRatio: { value: renderer.getPixelRatio() } },
      vertexShader: `
        attribute vec3 aData;
        uniform float uTime, uAspect, uRatio, uScroll;
        uniform vec2 uDrift;
        varying float vAlpha, vCross;
        void main() {
          vec2 point=position.xy+uDrift*(0.002+aData.z*0.006);
          point.y+=uScroll*(0.005+aData.z*0.012);
          float r=length(point*vec2(uAspect,1.0));
          vAlpha=(0.38+0.62*pow(0.5+0.5*sin(uTime*(0.35+aData.z*0.25)+aData.y),3.0));
          vAlpha*=smoothstep(0.205,0.26,r);
          vCross=aData.z;
          gl_PointSize=aData.x*uRatio;
          gl_Position=vec4(point*2.0,-0.1,1.0);
        }`,
      fragmentShader: `
        varying float vAlpha, vCross;
        void main() {
          vec2 p=gl_PointCoord-0.5;
          float core=exp(-dot(p,p)*180.0);
          float halo=exp(-length(p)*13.0)*0.18;
          float crossGlow=(exp(-abs(p.x)*100.0)*pow(max(0.0,1.0-abs(p.y)*2.0),2.0)
                         +exp(-abs(p.y)*100.0)*pow(max(0.0,1.0-abs(p.x)*2.0),2.0))*vCross;
          float alpha=(core+halo+crossGlow)*vAlpha;
          if(alpha<0.008) discard;
          gl_FragColor=vec4(vec3(0.56,0.69,1.0)*(0.85+core*1.7),alpha);
        }`,
      transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false,
    });
    const stars = new THREE.Points(starGeometry, starMaterial);
    stars.frustumCulled = false;
    stars.renderOrder = 1;
    scene.add(stars);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let visible = false;
    let previous = 0;
    let targetHover = 0;
    const targetDrift = new THREE.Vector2();
    let targetScroll = 0;
    function render() { composer.render(); }
    function tick(now: number) {
      frame = 0;
      if (!visible || document.hidden || disposed) return;
      const dt = previous ? Math.min((now - previous) / 1000, 0.05) : 0;
      previous = now;
      if (!motion.matches) {
        material.uniforms.uTime.value += dt;
        material.uniforms.uDrift.value.lerp(targetDrift, Math.min(dt * 2, 1));
        material.uniforms.uScroll.value += (targetScroll - material.uniforms.uScroll.value) * Math.min(dt * 3, 1);
        material.uniforms.uHover.value += (targetHover - material.uniforms.uHover.value) * Math.min(dt * 3, 1);
      }
      render();
      if (!motion.matches) frame = requestAnimationFrame(tick);
    }
    function resume() {
      cancelAnimationFrame(frame);
      previous = 0;
      if (visible && !document.hidden) frame = requestAnimationFrame(tick);
    }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; resume(); });
    observer.observe(element);
    const resize = new ResizeObserver(() => {
      const { width, height } = element.getBoundingClientRect();
      renderer.setSize(width, height);
      composer.setSize(width, height);
      material.uniforms.uAspect.value = width / Math.max(height, 1);
      render();
    });
    resize.observe(element);
    const footer = element.closest("footer");
    const scroll = () => {
      const rect = element.getBoundingClientRect();
      targetScroll = THREE.MathUtils.clamp((rect.top + rect.height * 0.5 - window.innerHeight * 0.5) / window.innerHeight, -1, 1);
    };
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });
    const enter = () => { targetHover = 1; };
    const leave = () => { targetHover = 0; targetDrift.set(0,0); };
    const move = (event: PointerEvent) => {
      const rect = element.getBoundingClientRect();
      targetDrift.set((event.clientX-rect.left)/rect.width-0.5, 0.5-(event.clientY-rect.top)/rect.height);
    };
    footer?.addEventListener("pointerenter", enter);
    footer?.addEventListener("pointerleave", leave);
    footer?.addEventListener("pointermove", move);
    document.addEventListener("visibilitychange", resume);
    motion.addEventListener("change", resume);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect(); resize.disconnect();
      footer?.removeEventListener("pointerenter", enter);
      footer?.removeEventListener("pointerleave", leave);
      footer?.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", scroll);
      document.removeEventListener("visibilitychange", resume);
      motion.removeEventListener("change", resume);
      starGeometry.dispose(); starMaterial.dispose();
      geometry.dispose(); material.dispose(); texture.dispose(); bloom.dispose(); composer.dispose(); renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);
  return <div ref={host} className={styles.blackHole} aria-hidden="true"><span className={styles.blackHoleFallback} /></div>;
}
