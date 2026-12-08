import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export function PrismCoreCanvas({
  verifiedRatio,
  hasAlerts,
}: {
  verifiedRatio: number;
  hasAlerts: boolean;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const host = hostRef.current;
    if (!host || prefersReduced) {
      setWebglReady(false);
      return;
    }

    let renderer: THREE.WebGLRenderer | null = null;
    let rafId = 0;

    try {
      const rect = host.getBoundingClientRect();
      const width = Math.max(Math.round(rect.width || host.clientWidth), 200);
      const height = Math.max(Math.round(rect.height || host.clientHeight), 180);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
      camera.position.set(0, 0.4, 4.4);

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      renderer.domElement.style.display = "block";
      host.innerHTML = "";
      host.appendChild(renderer.domElement);

      const ambient = new THREE.AmbientLight(0xf5f3ff, 0.9);
      const keyLight = new THREE.PointLight(0xa78bfa, 22, 18);
      keyLight.position.set(2.5, 2.5, 3);
      const rimLight = new THREE.PointLight(hasAlerts ? 0xff7a90 : 0x35d6b4, 18, 16);
      rimLight.position.set(-2.6, -1.8, 2.2);
      scene.add(ambient, keyLight, rimLight);

      // Core Octahedron Prism representing Deterministic Reliability Verification
      const prismGeo = new THREE.OctahedronGeometry(1.05, 0);
      const prismMat = new THREE.MeshStandardMaterial({
        color: 0xa78bfa,
        emissive: 0x371d6e,
        roughness: 0.22,
        metalness: 0.65,
        flatShading: true,
      });
      const prismMesh = new THREE.Mesh(prismGeo, prismMat);

      const wireGeo = new THREE.EdgesGeometry(prismGeo);
      const wireMat = new THREE.LineBasicMaterial({ color: 0x37d9eb, transparent: true, opacity: 0.85 });
      const wireMesh = new THREE.LineSegments(wireGeo, wireMat);
      prismMesh.add(wireMesh);
      scene.add(prismMesh);

      // Orbiting Verification Ring (teal when healthy, coral tint when alerts/loops active)
      const ringGeo = new THREE.TorusGeometry(1.62, 0.032, 12, 64);
      const ringMat = new THREE.MeshStandardMaterial({
        color: hasAlerts ? 0xffc66d : 0x35d6b4,
        emissive: hasAlerts ? 0x6b4108 : 0x0e4f41,
        roughness: 0.3,
        metalness: 0.5,
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI * 0.36;
      scene.add(ringMesh);

      const secondRingGeo = new THREE.TorusGeometry(1.88, 0.018, 10, 64);
      const secondRingMat = new THREE.MeshBasicMaterial({
        color: 0x37d9eb,
        transparent: true,
        opacity: 0.45 + verifiedRatio * 0.4,
      });
      const secondRing = new THREE.Mesh(secondRingGeo, secondRingMat);
      secondRing.rotation.y = Math.PI * 0.28;
      scene.add(secondRing);

      const handleResize = () => {
        if (!host || !renderer) return;
        const nextRect = host.getBoundingClientRect();
        const w = Math.max(Math.round(nextRect.width || host.clientWidth), 200);
        const h = Math.max(Math.round(nextRect.height || host.clientHeight), 180);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      };
      window.addEventListener("resize", handleResize);
      const resizeObserver =
        typeof ResizeObserver === "function" ? new ResizeObserver(() => handleResize()) : null;
      resizeObserver?.observe(host);

      let t = 0;
      const tick = () => {
        t += 0.012;
        prismMesh.rotation.y = t;
        prismMesh.rotation.x = Math.sin(t * 0.7) * 0.25;
        ringMesh.rotation.z = t * 0.65;
        secondRing.rotation.x = -t * 0.45;
        renderer?.render(scene, camera);
        rafId = window.requestAnimationFrame(tick);
      };
      tick();

      return () => {
        window.removeEventListener("resize", handleResize);
        resizeObserver?.disconnect();
        window.cancelAnimationFrame(rafId);
        prismGeo.dispose();
        prismMat.dispose();
        wireGeo.dispose();
        wireMat.dispose();
        ringGeo.dispose();
        ringMat.dispose();
        secondRingGeo.dispose();
        secondRingMat.dispose();
        renderer?.dispose();
      };
    } catch {
      setWebglReady(false);
      renderer?.dispose();
    }
  }, [hasAlerts, verifiedRatio]);

  if (!webglReady) {
    return (
      <div className="prism-3d-stage" aria-label="3D Prism Observatory Visualization (CSS Fallback)">
        <div className="prism-css-cube" aria-hidden="true">
          <div className="prism-css-face f1" />
          <div className="prism-css-face f2" />
          <div className="prism-css-face f3" />
          <div className="prism-css-face f4" />
          <div className="prism-css-face f5" />
          <div className="prism-css-face f6" />
        </div>
        <span
          className="badge badge-violet mono"
          style={{ position: "absolute", bottom: "12px", right: "12px" }}
        >
          CSS 3D CORE
        </span>
      </div>
    );
  }

  return (
    <div className="prism-3d-stage" aria-label="Interactive Three.js Prism Reliability Core">
      <div ref={hostRef} style={{ width: "100%", height: "100%" }} />
      <span
        className="badge badge-cyan mono"
        style={{ position: "absolute", bottom: "12px", right: "12px" }}
      >
        WEBGL PRISM LIVE
      </span>
    </div>
  );
}
