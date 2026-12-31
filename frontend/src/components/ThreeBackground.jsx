import { useEffect, useRef } from "react";
import * as THREE from "three";

export default function ThreeBackground() {
  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Scene, Camera, Renderer
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      1,
      1000
    );
    camera.position.z = 220;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // Create 3D Floating Particles (Neural Stars)
    const particleCount = 120;
    const positions = new Float32Array(particleCount * 3);
    const velocities = [];

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 420;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 320;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 200;

      velocities.push({
        x: (Math.random() - 0.5) * 0.25,
        y: (Math.random() - 0.5) * 0.25,
        z: (Math.random() - 0.5) * 0.15,
      });
    }

    const particlesGeo = new THREE.BufferGeometry();
    particlesGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    const particlesMat = new THREE.PointsMaterial({
      color: 0x818cf8, // indigo-400
      size: 2.8,
      transparent: true,
      opacity: 0.85,
    });

    const particleSystem = new THREE.Points(particlesGeo, particlesMat);
    scene.add(particleSystem);

    // Connecting Lines (AI Network Effect)
    const maxLines = particleCount * particleCount;
    const linePositions = new Float32Array(maxLines * 3);
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.BufferAttribute(linePositions, 3));

    const lineMat = new THREE.LineBasicMaterial({
      color: 0x6366f1, // indigo-500
      transparent: true,
      opacity: 0.18,
    });

    const linesMesh = new THREE.LineSegments(lineGeo, lineMat);
    scene.add(linesMesh);

    // Mouse Parallax
    const mouse = { x: 0, y: 0 };
    const handleMouseMove = (e) => {
      mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.y = -(e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("mousemove", handleMouseMove);

    // Handle Resize
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("resize", handleResize);

    // Animation Loop
    let animationFrameId;
    const maxDistance = 68;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      const posAttr = particlesGeo.attributes.position;
      const arr = posAttr.array;

      for (let i = 0; i < particleCount; i++) {
        arr[i * 3] += velocities[i].x;
        arr[i * 3 + 1] += velocities[i].y;
        arr[i * 3 + 2] += velocities[i].z;

        // Bounce particles inside bounds
        if (Math.abs(arr[i * 3]) > 210) velocities[i].x *= -1;
        if (Math.abs(arr[i * 3 + 1]) > 160) velocities[i].y *= -1;
        if (Math.abs(arr[i * 3 + 2]) > 100) velocities[i].z *= -1;
      }
      posAttr.needsUpdate = true;

      // Update connecting lines
      let lineIndex = 0;
      const lineArr = lineGeo.attributes.position.array;

      for (let i = 0; i < particleCount; i++) {
        for (let j = i + 1; j < particleCount; j++) {
          const dx = arr[i * 3] - arr[j * 3];
          const dy = arr[i * 3 + 1] - arr[j * 3 + 1];
          const dz = arr[i * 3 + 2] - arr[j * 3 + 2];
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

          if (dist < maxDistance) {
            lineArr[lineIndex++] = arr[i * 3];
            lineArr[lineIndex++] = arr[i * 3 + 1];
            lineArr[lineIndex++] = arr[i * 3 + 2];
            lineArr[lineIndex++] = arr[j * 3];
            lineArr[lineIndex++] = arr[j * 3 + 1];
            lineArr[lineIndex++] = arr[j * 3 + 2];
          }
        }
      }
      lineGeo.setDrawRange(0, lineIndex / 3);
      lineGeo.attributes.position.needsUpdate = true;

      // Smooth camera parallax toward mouse
      camera.position.x += (mouse.x * 28 - camera.position.x) * 0.03;
      camera.position.y += (mouse.y * 20 - camera.position.y) * 0.03;
      camera.lookAt(scene.position);

      scene.rotation.y += 0.0008;
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("resize", handleResize);
      renderer.dispose();
      particlesGeo.dispose();
      particlesMat.dispose();
      lineGeo.dispose();
      lineMat.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 z-0 pointer-events-none"
      style={{
        background:
          "radial-gradient(ellipse at top, #1e1b4b 0%, #090d16 50%, #020617 100%)",
      }}
    />
  );
}