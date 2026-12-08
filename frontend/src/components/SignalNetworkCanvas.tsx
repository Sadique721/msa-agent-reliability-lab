import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { SignalNodeSpec } from "./signalNodes";

export function SignalNetworkCanvas({
  nodesSpec,
  selectedIndex,
  onSelectIndex,
}: {
  nodesSpec: SignalNodeSpec[];
  selectedIndex: number;
  onSelectIndex: (idx: number) => void;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const selectedRef = useRef(selectedIndex);
  const pointerRef = useRef({ x: 0, y: 0 });
  const [fallbackSvg, setFallbackSvg] = useState(false);

  useEffect(() => {
    selectedRef.current = selectedIndex;
  }, [selectedIndex]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const host = hostRef.current;
    if (!host || prefersReduced || typeof WebGLRenderingContext === "undefined") {
      setFallbackSvg(true);
      return;
    }

    let renderer: THREE.WebGLRenderer | null = null;
    let rafId = 0;

    try {
      const rect = host.getBoundingClientRect();
      const width = Math.max(Math.round(rect.width || host.clientWidth), 260);
      const height = Math.max(Math.round(rect.height || host.clientHeight), 320);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
      camera.position.set(0, 0.65, 7.2);

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      renderer.domElement.style.display = "block";
      host.innerHTML = "";
      host.appendChild(renderer.domElement);

      scene.add(new THREE.AmbientLight(0xfff7ec, 1.15));
      const key = new THREE.PointLight(0xff702e, 42, 26);
      key.position.set(4.5, 4, 4.5);
      const fill = new THREE.PointLight(0x00b89c, 38, 26);
      fill.position.set(-4.5, -2.5, 4);
      scene.add(key, fill);

      const networkGroup = new THREE.Group();
      networkGroup.scale.setScalar(1.12);
      scene.add(networkGroup);

      // Core reliability hub
      const hubGeo = new THREE.IcosahedronGeometry(0.78, 1);
      const hubMat = new THREE.MeshStandardMaterial({
        color: 0xe94b9b,
        emissive: 0x4d102f,
        wireframe: true,
      });
      const hubMesh = new THREE.Mesh(hubGeo, hubMat);

      const coreGeo = new THREE.OctahedronGeometry(0.36, 0);
      const coreMat = new THREE.MeshStandardMaterial({
        color: 0xffc845,
        emissive: 0xff702e,
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.5,
      });
      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      hubMesh.add(coreMesh);
      networkGroup.add(hubMesh);

      const disposables: Array<{ dispose: () => void }> = [hubGeo, hubMat, coreGeo, coreMat];

      const interactiveNodes: THREE.Mesh[] = [];
      const haloRings: THREE.Mesh[] = [];

      nodesSpec.forEach((spec, idx) => {
        const g = new THREE.OctahedronGeometry(0.4, 1);
        const m = new THREE.MeshStandardMaterial({
          color: spec.colorHex,
          emissive: spec.colorHex,
          emissiveIntensity: 0.36,
          roughness: 0.22,
          metalness: 0.52,
        });
        const nodeMesh = new THREE.Mesh(g, m);
        nodeMesh.position.set(...spec.position);
        nodeMesh.userData = { idx };

        const ringGeo = new THREE.TorusGeometry(0.62, 0.024, 10, 48);
        const ringMat = new THREE.MeshBasicMaterial({ color: spec.colorHex });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = Math.PI * 0.25 * (idx + 1);
        nodeMesh.add(ring);

        networkGroup.add(nodeMesh);
        interactiveNodes.push(nodeMesh);
        haloRings.push(ring);
        disposables.push(g, m, ringGeo, ringMat);
      });

      const curves: THREE.QuadraticBezierCurve3[] = [];
      for (let i = 0; i < nodesSpec.length; i++) {
        const start = new THREE.Vector3(...nodesSpec[i].position);
        const end = new THREE.Vector3(...nodesSpec[(i + 1) % nodesSpec.length].position);
        const mid = start.clone().lerp(end, 0.5).add(new THREE.Vector3(0, 0.52, 0.45));
        const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
        curves.push(curve);

        const tubeGeo = new THREE.TubeGeometry(curve, 28, 0.03, 8, false);
        const tubeMat = new THREE.MeshBasicMaterial({
          color: nodesSpec[i].colorHex,
          transparent: true,
          opacity: 0.72,
        });
        networkGroup.add(new THREE.Mesh(tubeGeo, tubeMat));

        const spokeCurve = new THREE.LineCurve3(new THREE.Vector3(0, 0, 0), start);
        const spokeGeo = new THREE.TubeGeometry(spokeCurve, 10, 0.016, 6, false);
        const spokeMat = new THREE.MeshBasicMaterial({
          color: 0xfff7ec,
          transparent: true,
          opacity: 0.3,
        });
        networkGroup.add(new THREE.Mesh(spokeGeo, spokeMat));
        disposables.push(tubeGeo, tubeMat, spokeGeo, spokeMat);
      }

      const packetGeo = new THREE.SphereGeometry(0.11, 12, 12);
      const packetMat = new THREE.MeshBasicMaterial({ color: 0xd9f65b });
      disposables.push(packetGeo, packetMat);
      const packets = curves.map((curve, idx) => {
        const mesh = new THREE.Mesh(packetGeo, packetMat);
        networkGroup.add(mesh);
        return { mesh, curve, offset: idx * 0.2 };
      });

      // Subtle spatial starfield particles
      const pCount = 140;
      const posArr = new Float32Array(pCount * 3);
      for (let i = 0; i < pCount; i++) {
        posArr[i * 3] = (Math.random() - 0.5) * 12;
        posArr[i * 3 + 1] = (Math.random() - 0.5) * 6.5;
        posArr[i * 3 + 2] = (Math.random() - 0.5) * 5.5;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
      const pMat = new THREE.PointsMaterial({ color: 0xffc845, size: 0.055, transparent: true, opacity: 0.62 });
      networkGroup.add(new THREE.Points(pGeo, pMat));
      disposables.push(pGeo, pMat);

      const handleResize = () => {
        if (!host || !renderer) return;
        const nextRect = host.getBoundingClientRect();
        const w = Math.max(Math.round(nextRect.width || host.clientWidth), 240);
        const h = Math.max(Math.round(nextRect.height || host.clientHeight), 260);
        camera.aspect = w / h;
        camera.fov = w < 480 ? 54 : 44;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      };
      window.addEventListener("resize", handleResize);
      const resizeObserver =
        typeof ResizeObserver === "function" ? new ResizeObserver(() => handleResize()) : null;
      resizeObserver?.observe(host);

      const raycaster = new THREE.Raycaster();
      const ndc = new THREE.Vector2();
      const onPointerMove = (e: PointerEvent) => {
        const r = host.getBoundingClientRect();
        if (!r.width || !r.height) return;
        pointerRef.current.x = ((e.clientX - r.left) / r.width) * 2 - 1;
        pointerRef.current.y = -(((e.clientY - r.top) / r.height) * 2 - 1);
      };
      const onClick = (e: MouseEvent) => {
        const r = host.getBoundingClientRect();
        if (!r.width || !r.height) return;
        ndc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
        ndc.y = -(((e.clientY - r.top) / r.height) * 2 - 1);
        raycaster.setFromCamera(ndc, camera);
        const hits = raycaster.intersectObjects(interactiveNodes, false);
        if (hits.length > 0 && typeof hits[0].object.userData.idx === "number") {
          onSelectIndex(hits[0].object.userData.idx);
        }
      };

      host.addEventListener("pointermove", onPointerMove);
      host.addEventListener("click", onClick);

      let t = 0;
      const tick = () => {
        if (!document.hidden) {
          t += 0.01;
          const activeSpec = nodesSpec[selectedRef.current] ?? nodesSpec[0];
          const targetCamX = activeSpec.position[0] * 0.24 + pointerRef.current.x * 0.45;
          const targetCamY = 0.72 + activeSpec.position[1] * 0.16 + pointerRef.current.y * 0.28;
          camera.position.x += (targetCamX - camera.position.x) * 0.05;
          camera.position.y += (targetCamY - camera.position.y) * 0.05;
          camera.lookAt(activeSpec.position[0] * 0.12, activeSpec.position[1] * 0.08, 0);

          hubMesh.rotation.y = t * 0.7;
          hubMesh.rotation.x = Math.sin(t * 0.8) * 0.24;
          networkGroup.rotation.y = Math.sin(t * 0.28) * 0.22;

          interactiveNodes.forEach((node, idx) => {
            const isSel = idx === selectedRef.current;
            node.rotation.y = t * (isSel ? 1.6 : 0.85);
            const targetScale = isSel ? 1.3 : 1.0;
            node.scale.x += (targetScale - node.scale.x) * 0.12;
            node.scale.y = node.scale.x;
            node.scale.z = node.scale.x;
            haloRings[idx].rotation.z = t * (isSel ? 1.4 : 0.5);
          });

          packets.forEach((pk) => {
            const u = (t * 0.34 + pk.offset) % 1;
            pk.mesh.position.copy(pk.curve.getPoint(u));
          });

          renderer?.render(scene, camera);
        }
        rafId = window.requestAnimationFrame(tick);
      };
      tick();

      return () => {
        window.removeEventListener("resize", handleResize);
        resizeObserver?.disconnect();
        host.removeEventListener("pointermove", onPointerMove);
        host.removeEventListener("click", onClick);
        window.cancelAnimationFrame(rafId);
        disposables.forEach((d) => d.dispose());
        renderer?.dispose();
      };
    } catch {
      setFallbackSvg(true);
      renderer?.dispose();
    }
  }, [nodesSpec, onSelectIndex]);

  if (fallbackSvg) {
    const svgCoords: Array<[number, number]> = [
      [84, 96],
      [158, 240],
      [270, 68],
      [372, 232],
      [456, 102],
    ];
    return (
      <div
        className="kss-stage-canvas-box"
        aria-label="Interactive Reliability Signal Topology (Reduced-Motion SVG Fallback)"
        style={{ width: "100%", padding: "18px" }}
      >
        <svg viewBox="0 0 540 305" width="100%" style={{ maxWidth: "520px" }}>
          {svgCoords.map(([x, y], i) => {
            const [nx, ny] = svgCoords[(i + 1) % svgCoords.length];
            return (
              <g key={`link-${i}`}>
                <line
                  x1={x}
                  y1={y}
                  x2={270}
                  y2={155}
                  stroke="rgba(255,247,236,0.28)"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />
                <path
                  d={`M ${x} ${y} Q ${(x + nx) / 2} ${(y + ny) / 2 - 28} ${nx} ${ny}`}
                  fill="none"
                  stroke={nodesSpec[i].cssColor}
                  strokeWidth="3.5"
                />
              </g>
            );
          })}
          <circle cx="270" cy="155" r="24" fill="#E94B9B" stroke="#FFF7EC" strokeWidth="2.5" />
          <text x="270" y="159" textAnchor="middle" fill="#FFF7EC" fontSize="11" fontWeight="700">
            CORE
          </text>
          {svgCoords.map(([x, y], i) => {
            const spec = nodesSpec[i];
            const isSelected = i === selectedIndex;
            return (
              <g
                key={spec.id}
                onClick={() => onSelectIndex(i)}
                style={{ cursor: "pointer" }}
              >
                <circle
                  cx={x}
                  cy={y}
                  r={isSelected ? 26 : 21}
                  fill={spec.cssColor}
                  stroke="#FFF7EC"
                  strokeWidth={isSelected ? 3.5 : 2}
                />
                <rect
                  x={x - 52}
                  y={y + 27}
                  width="104"
                  height="20"
                  rx="8"
                  fill="#211A24"
                  stroke={spec.cssColor}
                  strokeWidth="1.5"
                />
                <text
                  x={x}
                  y={y + 40}
                  textAnchor="middle"
                  fill="#FFF7EC"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                >
                  {spec.shortLabel}
                </text>
              </g>
            );
          })}
        </svg>
        <span
          className="kss-badge badge-lime mono"
          style={{ position: "absolute", top: "16px", right: "18px" }}
        >
          SVG SIGNAL TOPOLOGY
        </span>
      </div>
    );
  }

  return (
    <div
      className="kss-stage-canvas-box"
      aria-label="Interactive Three.js AI Reliability Signal Network"
      style={{ width: "100%" }}
    >
      <div ref={hostRef} style={{ width: "100%", height: "100%", cursor: "pointer" }} />
      <span
        className="kss-badge badge-marigold mono"
        style={{ position: "absolute", top: "16px", right: "18px", pointerEvents: "none" }}
      >
        3D SIGNAL NETWORK LIVE
      </span>
    </div>
  );
}
