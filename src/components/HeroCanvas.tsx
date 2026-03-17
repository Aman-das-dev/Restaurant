import { useEffect, useRef } from "react";
import * as THREE from "three";

const HeroCanvas = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const mount = mountRef.current;

    if (!mount) {
      return;
    }

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.set(0, 0, 9);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
    });
    renderer.setClearAlpha(0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    mount.appendChild(renderer.domElement);

    const group = new THREE.Group();
    scene.add(group);

    const particleCount = 180;
    const positions = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i += 1) {
      const stride = i * 3;
      const radius = 2.5 + Math.random() * 3.6;
      const angle = Math.random() * Math.PI * 2;
      const spread = (Math.random() - 0.5) * 4.2;

      positions[stride] = Math.cos(angle) * radius;
      positions[stride + 1] = spread;
      positions[stride + 2] = Math.sin(angle) * radius;
    }

    const particlesGeometry = new THREE.BufferGeometry();
    particlesGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const particlesMaterial = new THREE.PointsMaterial({
      color: new THREE.Color("#f7d7a2"),
      size: 0.08,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const particles = new THREE.Points(particlesGeometry, particlesMaterial);
    group.add(particles);

    const glowGeometry = new THREE.PlaneGeometry(9, 9);
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: new THREE.Color("#f5d28f"),
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
    });
    const glow = new THREE.Mesh(glowGeometry, glowMaterial);
    glow.position.z = -1;
    group.add(glow);

    const keyLight = new THREE.PointLight("#f8c471", 24, 20, 2);
    keyLight.position.set(3, 2, 5);
    scene.add(keyLight);

    const fillLight = new THREE.PointLight("#fef3c7", 10, 20, 2);
    fillLight.position.set(-4, -2, 3);
    scene.add(fillLight);

    const ambientLight = new THREE.AmbientLight("#fff7ed", 1.1);
    scene.add(ambientLight);

    const resize = () => {
      const { clientWidth, clientHeight } = mount;
      if (!clientWidth || !clientHeight) {
        return;
      }

      renderer.setSize(clientWidth, clientHeight, false);
      camera.aspect = clientWidth / clientHeight;
      camera.updateProjectionMatrix();
    };

    resize();
    window.addEventListener("resize", resize);

    let frameId = 0;
    const clock = new THREE.Clock();

    const renderFrame = () => {
      const elapsed = clock.getElapsedTime();

      if (!reduceMotion) {
        particles.rotation.y = elapsed * 0.05;
        particles.position.y = Math.sin(elapsed * 0.5) * 0.12;
        glow.scale.setScalar(1 + Math.sin(elapsed * 0.8) * 0.04);
      }

      renderer.render(scene, camera);
      frameId = window.requestAnimationFrame(renderFrame);
    };

    renderFrame();

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("resize", resize);
      mount.removeChild(renderer.domElement);

      particlesGeometry.dispose();
      particlesMaterial.dispose();
      glowGeometry.dispose();
      glowMaterial.dispose();
      renderer.dispose();
    };
  }, []);

  return <div ref={mountRef} className="absolute inset-0 opacity-80" aria-hidden="true" />;
};

export default HeroCanvas;
