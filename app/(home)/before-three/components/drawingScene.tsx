"use client";

import { useContext, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import TWEEN from "@tweenjs/tween.js";
import { useRouter } from "next/navigation";
import useWindow from "../../../hooks/useWindow";
import { motion } from "framer-motion";
import { loadingContext } from "@/app/providers/loadingVanishLayout";
import useScroll from "@/app/hooks/useScroll";

const drawings = [
  { name: "JC迷宫", url: "https://timelord.cn/Nicholas?to=maze" },
  { name: "绘画与生活", url: "https://timelord.cn/Nicholas?to=drawing" },
  { name: "涂鸦系列", url: "/drawing/graffiti" },
];

export default function DrawingScene() {
  const { loading } = useContext(loadingContext);
  const threeRainRef = useRef<HTMLDivElement>(null);
  const isMobile = useWindow().width < 640;
  const [isHover, setIsHover] = useState(isMobile);
  const router = useRouter();

  const { scrollTop } = useScroll();
  const { width: kilaInnerWidth, height: kilaInnerHeight } = useWindow();
  const [animationPlayState, setAnimationPlayState] = useState("paused");
  const [animationId, setAnimationId] = useState(0);

  useEffect(() => {
    if (loading) return;
    // 扩大范围，增加渲染缓冲时间
    if (
      scrollTop > (11.7 - 1) * kilaInnerHeight &&
      scrollTop < (13.7 + 1) * kilaInnerHeight
    ) {
      setAnimationPlayState("running");
    } else {
      setAnimationPlayState("paused");
      cancelAnimationFrame(animationId);
    }
  }, [loading, scrollTop, kilaInnerHeight, animationId]);

  useEffect(() => {
    if (loading) return;
    const scene = new THREE.Scene();
    scene.background = null;
    const texloader = new THREE.TextureLoader();
    const materialforlook = new THREE.MeshBasicMaterial();
    const geoforlook = new THREE.SphereGeometry(20, 20, 20);
    const meshforlook = new THREE.Mesh(geoforlook, materialforlook);
    meshforlook.position.set(0, 0, 0);

    const groupGFD = new THREE.Group();
    const textures2 = [];
    for (let i = 0; i < 3; i++) {
      textures2[i] = texloader.load(`https://cdn.jsdelivr.net/gh/Timelordregeneration10/kilala-img-bed/three-gfd-${i + 1}.webp`);
    }

    for (let i = 0; i < 1000; i++) {
      const texture = textures2[i % 3];
      const spritematerial = new THREE.SpriteMaterial({
        map: texture,
      });
      const mesh = new THREE.Sprite(spritematerial);
      groupGFD.add(mesh);
      const size = Math.random() * 40 + 10;
      mesh.scale.set(size, size, size);
      const x = 1000 * (Math.random() - 0.5);
      const y = 300 * Math.random() - 150;
      const z = 1000 * (Math.random() - 0.5);
      mesh.position.set(x, y, z);
    }
    scene.add(groupGFD);
    groupGFD.visible = true;
    meshforlook.position.set(0, 0, 0);

    const camera = new THREE.PerspectiveCamera(
      30,
      window.innerWidth / window.innerHeight,
      100,
      3000
    );
    const R = 100; //相机圆周运动的半径
    const tw = new TWEEN.Tween({ angle: 0 })
      .to({ angle: Math.PI * 2 }, 16000)
      .onUpdate(function (obj) {
        camera.position.set(
          R * Math.cos(obj.angle),
          0,
          R * Math.sin(obj.angle)
        );
        camera.lookAt(meshforlook.position);
      });
    const group = new TWEEN.Group();
    group.add(tw);
    function circleMove() {
      tw.start();
    }
    circleMove();
    setInterval(circleMove, 16000);

    const renderer = new THREE.WebGLRenderer({
      //抗锯齿属性，WebGLRenderer常用的一个属性
      antialias: true,
      //透明度alpha，用来使背景透明
      alpha: true,
    });
    renderer.setClearAlpha(0); //设置alpha
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.render(scene, camera); //每次scene或者camera改变都需要重新render

    if (threeRainRef.current)
      threeRainRef.current.appendChild(renderer.domElement);
    if (typeof window != undefined) {
      window.addEventListener("resize", () => {
        renderer.setSize(window.innerWidth, window.innerHeight);
      });
    }
    const clock = new THREE.Clock();
    function render() {
      if (animationPlayState === "paused") {
      } else {
        //官方的
        const t = clock.getDelta();
        groupGFD.children.forEach((mesh: any) => {
          mesh.position.y -= t * 30;
          if (mesh.position.y < -150) {
            mesh.position.y = 150;
          }
        });
        group.update();
        renderer.render(scene, camera);
      }
      setAnimationId(requestAnimationFrame(render));
    }
    render();
    const warning = threeRainRef.current;
    return () => {
      if (warning) {
        warning.removeChild(renderer.domElement);
      }
      renderer.dispose();
      groupGFD.children.forEach((mesh: any) => {
        mesh.material.dispose();
        mesh.geometry.dispose();
      });
    };
  }, [loading, animationPlayState]);

  return (
    <div className="h-screen w-screen bg-drawing bg-cover bg-center lg:bg-[length:100vw_100vh] bg-fixed relative">
      {/* mainScene */}
      <div
        className=" absolute top-0 left-0 w-screen h-screen overflow-hidden"
        ref={threeRainRef}
      ></div>
      {/* title and context */}
      <div className="px-6 sm:px-10 lg:px-20 h-screen w-screen flex flex-col sm:flex-row justify-center items-center sm:gap-[8vw]">
        <div
          className="relative text-white h-[40vh] flex justify-center items-center cursor-pointer "
          onMouseEnter={() => {
            setIsHover(true);
          }}
          onMouseLeave={() => {
            setIsHover(false);
          }}
          onClick={() => {
            router.push("/drawing");
          }}
        >
          <div
            className={`text-[20vw] sm:text-[9.4vmax] ${
              isHover ? "opacity-100" : "opacity-0"
            } transition-opacity  text-transparent bg-clip-text  bg-gradient-to-r from-[white] via-[#f1b4f1] to-[#65adffbe]  `}
          >
            <h2>Drawing</h2>
          </div>
          <div
            className={`absolute flex justify-center items-center h-[40vh] text-[40vw] sm:text-[22.4vmax] [clip-path:inset(_0_0_50%_0)] ${
              isHover
                ? "-translate-y-[8vw] sm:-translate-y-[3.8vmax]"
                : "translate-y-1"
            } transition-transform text-transparent bg-clip-text  bg-gradient-to-r from-[white] via-[#f1b4f1] to-[#65adffbe]  `}
          >
            <p>画</p>
          </div>
          <div
            className={`absolute flex justify-center items-center h-[40vh] text-[40vw] sm:text-[22.4vmax] [clip-path:inset(_50%_0_0_0)] ${
              isHover
                ? "translate-y-[8vw] sm:translate-y-[3.8vmax]"
                : "translate-y-0"
            } transition-transform text-transparent bg-clip-text  bg-gradient-to-r from-[white] via-[#f1b4f1] to-[#65adffbe]  `}
          >
            <p>画</p>
          </div>
        </div>

        <div className=" relative text-white text-[12.5vw] sm:text-[7vmax] [text-shadow:_0.5vw_0.5vw_0.2vw_violet] ">
          {drawings.map(({ name, url }, index) => (
            <motion.p
              key={name}
              initial={{
                transform: index % 2 === 0 ? "skewX(-45deg)" : "skewX(45deg)",
                opacity: 0,
              }}
              whileInView={{ transform: "skewY(0deg)", opacity: 1 }}
              transition={{
                duration: 0.8,
                ease: "easeInOut",
                type: "tween",
              }}
            >
              <a href={url} target="_blank">
                + {name} +
              </a>
            </motion.p>
          ))}
        </div>
      </div>
    </div>
  );
}
