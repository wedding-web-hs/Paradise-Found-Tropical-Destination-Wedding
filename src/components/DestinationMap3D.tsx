import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { Compass, MapPin, Navigation, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { MAP_LANDMARKS, MapLandmark } from '../data/weddingData';

export const DestinationMap3D: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [selectedId, setSelectedId] = useState<string>(MAP_LANDMARKS[0].id);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const controlsRef = useRef<{
    focusLandmark: (landmark: MapLandmark) => void;
    zoomBy: (delta: number) => void;
    resetView: () => void;
  } | null>(null);

  const selectedLandmark =
    MAP_LANDMARKS.find((l) => l.id === selectedId) ?? MAP_LANDMARKS[0];

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 700;
    const height = container.clientHeight || 460;
    const isMobile = window.innerWidth < 768;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isMobile,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);

    // Orbital spherical camera state
    const orbit = {
      theta: -0.42,
      phi: 0.92,
      radius: 7.4,
      targetX: 0.15,
      targetY: 0.3,
      targetZ: -0.15,
    };

    const syncCamera = () => {
      const sinPhi = Math.sin(orbit.phi);
      camera.position.set(
        orbit.targetX + orbit.radius * sinPhi * Math.sin(orbit.theta),
        orbit.targetY + orbit.radius * Math.cos(orbit.phi),
        orbit.targetZ + orbit.radius * sinPhi * Math.cos(orbit.theta)
      );
      camera.lookAt(orbit.targetX, orbit.targetY, orbit.targetZ);
    };
    syncCamera();

    // Tropical Sunset Lighting
    const hemi = new THREE.HemisphereLight(0xa3e2de, 0xe8a36d, 1.15);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffd2a4, 2.1);
    sun.position.set(-6, 7, -5);
    scene.add(sun);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(d: T): T => {
      disposables.push(d);
      return d;
    };

    // Sculpted 3D Peninsula Terrain Mesh
    const terrainGeo = track(new THREE.PlaneGeometry(9.2, 6.8, 84, 64));
    terrainGeo.rotateX(-Math.PI / 2);
    const tPos = terrainGeo.attributes.position as THREE.BufferAttribute;
    const tColors = new Float32Array(tPos.count * 3);

    const deepWaterTint = new THREE.Color('#136A6B');
    const sandColor = new THREE.Color('#EBD7B5');
    const palmLow = new THREE.Color('#315C48');
    const palmHigh = new THREE.Color('#477C62');

    for (let i = 0; i < tPos.count; i++) {
      const x = tPos.getX(i);
      const z = tPos.getZ(i);

      // Crescent coast diagonal: ocean occupies bottom-left (-X, +Z), headland on left & hills inland (+X, -Z)
      const coastEdge = -0.55 + Math.sin(x * 0.72) * 0.55 + x * 0.35;
      const inlandDist = coastEdge - z;
      const headland = Math.exp(-Math.pow(x + 2.2, 2) * 0.65 - Math.pow(z + 0.55, 2) * 0.85) * 0.72;

      let y = -0.18;
      if (inlandDist > -0.1) {
        const ridge =
          Math.max(0, Math.sin(x * 0.9 + 0.4) * Math.cos(z * 0.8)) * 0.42 +
          Math.max(0, inlandDist) * 0.24;
        y = 0.04 + Math.min(1.15, ridge) + headland;
      } else {
        y = Math.max(-0.35, inlandDist * 0.25);
      }
      tPos.setY(i, y);

      let c = deepWaterTint.clone();
      if (y > 0.02 && y <= 0.26) {
        c = sandColor.clone().lerp(palmLow, THREE.MathUtils.smoothstep(y, 0.16, 0.26) * 0.45);
      } else if (y > 0.26) {
        c = palmLow.clone().lerp(palmHigh, THREE.MathUtils.smoothstep(y, 0.26, 0.95));
      }
      tColors[i * 3] = c.r;
      tColors[i * 3 + 1] = c.g;
      tColors[i * 3 + 2] = c.b;
    }

    terrainGeo.setAttribute('color', new THREE.BufferAttribute(tColors, 3));
    terrainGeo.computeVertexNormals();

    const terrainMat = track(
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.84,
        metalness: 0.04,
      })
    );
    scene.add(new THREE.Mesh(terrainGeo, terrainMat));

    // Translucent Ocean Turquoise Bay Water Plane
    const waterGeo = track(new THREE.PlaneGeometry(9.2, 6.8, 48, 36));
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x1f9d9b,
        emissive: 0x0b4b4c,
        emissiveIntensity: 0.45,
        roughness: 0.18,
        metalness: 0.3,
        transparent: true,
        opacity: 0.86,
      })
    );
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.y = 0.06;
    scene.add(waterMesh);

    // Subtle glowing route curve connecting LIR Airport -> Villas -> Reception -> Ceremony -> Terrace
    const routePoints = [
      new THREE.Vector3(...MAP_LANDMARKS[4].position),
      new THREE.Vector3(...MAP_LANDMARKS[3].position),
      new THREE.Vector3(...MAP_LANDMARKS[1].position),
      new THREE.Vector3(...MAP_LANDMARKS[0].position),
      new THREE.Vector3(...MAP_LANDMARKS[2].position),
    ].map((v) => new THREE.Vector3(v.x, v.y + 0.08, v.z));
    const routeCurve = new THREE.CatmullRomCurve3(routePoints);
    const routeGeo = track(new THREE.TubeGeometry(routeCurve, 64, 0.022, 6, false));
    const routeMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xf4c28e,
        transparent: true,
        opacity: 0.78,
      })
    );
    scene.add(new THREE.Mesh(routeGeo, routeMat));

    // Interactive Landmark Beacons
    interface PinEntry {
      id: string;
      landmark: MapLandmark;
      group: THREE.Group;
      ring: THREE.Mesh;
      head: THREE.Mesh;
    }
    const pins: PinEntry[] = [];
    const clickableTargets: THREE.Object3D[] = [];

    const stemGeo = track(new THREE.CylinderGeometry(0.015, 0.015, 0.38, 8));
    const headGeo = track(new THREE.OctahedronGeometry(0.14, 1));
    const ringGeo = track(new THREE.RingGeometry(0.16, 0.22, 24));
    ringGeo.rotateX(-Math.PI / 2);

    MAP_LANDMARKS.forEach((landmark) => {
      const group = new THREE.Group();
      group.position.set(landmark.position[0], landmark.position[1], landmark.position[2]);

      const col = new THREE.Color(landmark.color);
      const stemMat = track(new THREE.MeshBasicMaterial({ color: 0xfaf2e4 }));
      const headMat = track(
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 0.42,
          roughness: 0.28,
        })
      );
      const ringMat = track(
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.75,
          side: THREE.DoubleSide,
        })
      );

      const stem = new THREE.Mesh(stemGeo, stemMat);
      stem.position.y = 0.2;
      group.add(stem);

      const head = new THREE.Mesh(headGeo, headMat);
      head.position.y = 0.45;
      head.userData = { landmarkId: landmark.id };
      group.add(head);
      clickableTargets.push(head);

      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.y = 0.05;
      group.add(ring);

      scene.add(group);
      pins.push({ id: landmark.id, landmark, group, ring, head });
    });

    // Pointer Drag Orbit + Pin Raycast Selection
    let isDragging = false;
    let pointerDownPos = { x: 0, y: 0 };
    let prevPos = { x: 0, y: 0 };
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      pointerDownPos = { x: e.clientX, y: e.clientY };
      prevPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointer(e);

      if (isDragging) {
        const dx = e.clientX - prevPos.x;
        const dy = e.clientY - prevPos.y;
        prevPos = { x: e.clientX, y: e.clientY };
        orbit.theta -= dx * 0.008;
        orbit.phi = THREE.MathUtils.clamp(orbit.phi - dy * 0.006, 0.45, 1.32);
        syncCamera();
        return;
      }

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableTargets, false);
      const hitId = hits.length > 0 ? (hits[0].object.userData.landmarkId as string) : null;
      setHoveredId(hitId);
      renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      isDragging = false;
      if (moved < 6) {
        updatePointer(e);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(clickableTargets, false);
        if (hits.length > 0) {
          const id = hits[0].object.userData.landmarkId as string;
          const lm = MAP_LANDMARKS.find((item) => item.id === id);
          if (lm) {
            setSelectedId(lm.id);
            focusLandmark(lm);
          }
        }
      }
    };

    const focusLandmark = (lm: MapLandmark) => {
      gsap.to(orbit, {
        targetX: lm.position[0] * 0.65,
        targetY: lm.position[1] + 0.15,
        targetZ: lm.position[2] * 0.65,
        radius: 5.5,
        phi: 0.88,
        duration: 1.0,
        ease: 'power3.out',
        onUpdate: syncCamera,
      });
    };

    const zoomBy = (delta: number) => {
      gsap.to(orbit, {
        radius: THREE.MathUtils.clamp(orbit.radius + delta, 4.0, 10.2),
        duration: 0.5,
        ease: 'power2.out',
        onUpdate: syncCamera,
      });
    };

    const resetView = () => {
      gsap.to(orbit, {
        theta: -0.42,
        phi: 0.92,
        radius: 7.4,
        targetX: 0.15,
        targetY: 0.3,
        targetZ: -0.15,
        duration: 1.0,
        ease: 'power3.out',
        onUpdate: syncCamera,
      });
    };

    controlsRef.current = { focusLandmark, zoomBy, resetView };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      const w = container.clientWidth || 700;
      const h = container.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Gentle sea ripple
      const wPos = waterGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < wPos.count; i++) {
        const wx = wPos.getX(i);
        const wz = wPos.getZ(i);
        wPos.setY(i, Math.sin(wx * 1.4 + t * 1.8) * 0.015 + Math.cos(wz * 1.6 - t * 1.3) * 0.015);
      }
      wPos.needsUpdate = true;

      // Animate beacon pulse & float
      pins.forEach((p, idx) => {
        const active = p.id === selectedLandmarkIdRef.current;
        p.head.position.y = 0.45 + Math.sin(t * 2.4 + idx) * 0.045;
        p.head.rotation.y = t * 0.9 + idx;
        const targetScale = active ? 1.38 : 1.0;
        p.head.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.12);

        const ringPulse = 1 + ((t * 0.8 + idx * 0.25) % 1) * (active ? 0.95 : 0.45);
        p.ring.scale.setScalar(ringPulse);
        (p.ring.material as THREE.MeshBasicMaterial).opacity =
          (active ? 0.85 : 0.4) * (1 - ((t * 0.8 + idx * 0.25) % 1));
      });

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Keep latest selectedId accessible inside requestAnimationFrame
  const selectedLandmarkIdRef = useRef(selectedId);
  selectedLandmarkIdRef.current = selectedId;

  const handleSelectLandmark = (landmark: MapLandmark) => {
    setSelectedId(landmark.id);
    controlsRef.current?.focusLandmark(landmark);
  };

  return (
    <div className="map3d-shell">
      <div className="map3d-canvas-wrap">
        <div ref={mountRef} className="map3d-canvas" aria-label="Interactive 3D Playa Conchal Destination Map" />

        {/* Map Controls Overlay */}
        <div className="map3d-toolbar" aria-label="3D Map Camera Controls">
          <button
            type="button"
            className="map3d-tool-btn"
            onClick={() => controlsRef.current?.zoomBy(-1.1)}
            aria-label="Zoom in map"
            title="Zoom in"
          >
            <ZoomIn size={16} />
          </button>
          <button
            type="button"
            className="map3d-tool-btn"
            onClick={() => controlsRef.current?.zoomBy(1.1)}
            aria-label="Zoom out map"
            title="Zoom out"
          >
            <ZoomOut size={16} />
          </button>
          <button
            type="button"
            className="map3d-tool-btn"
            onClick={() => controlsRef.current?.resetView()}
            aria-label="Reset map view"
            title="Reset overview"
          >
            <RotateCcw size={16} />
          </button>
        </div>

        <div className="map3d-hint">
          <Compass size={14} />
          <span>Drag to orbit coastline · Tap glowing pins</span>
        </div>

        {hoveredId && (
          <div className="map3d-hover-pill">
            {MAP_LANDMARKS.find((m) => m.id === hoveredId)?.shortLabel}
          </div>
        )}
      </div>

      {/* Interactive Waypoints & Selected Destination Panel */}
      <div className="map3d-sidebar">
        <div className="map3d-pins-list" role="tablist" aria-label="Wedding Venue Landmarks">
          {MAP_LANDMARKS.map((landmark) => {
            const active = landmark.id === selectedId;
            return (
              <button
                key={landmark.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`map3d-pin-pill ${active ? 'is-active' : ''}`}
                onClick={() => handleSelectLandmark(landmark)}
              >
                <span className="pin-dot" style={{ backgroundColor: landmark.color }} />
                <span className="pin-text">
                  <small>{landmark.category}</small>
                  <strong>{landmark.shortLabel}</strong>
                </span>
              </button>
            );
          })}
        </div>

        <div className="map3d-detail-card">
          <div className="map3d-detail-eyebrow">
            <MapPin size={14} />
            <span>{selectedLandmark.coordinates}</span>
          </div>
          <h3>{selectedLandmark.name}</h3>
          <p className="map3d-travel-badge">{selectedLandmark.travelTime}</p>
          <p className="map3d-description">{selectedLandmark.description}</p>
          <div className="map3d-highlight">
            <strong>Insider Note:</strong> {selectedLandmark.highlights}
          </div>
          <a
            href={selectedLandmark.mapLink}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary map3d-ext-link"
          >
            <Navigation size={15} />
            <span>Open in Maps</span>
          </a>
        </div>
      </div>
    </div>
  );
};
