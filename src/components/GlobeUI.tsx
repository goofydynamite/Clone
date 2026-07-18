"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import type { FeatureCollection, Geometry } from "geojson";
import landTopology from "world-atlas/land-110m.json";

/**
 * Interactive WebGL globe that morphs between a hex-dot sphere and a flat
 * equirectangular map. Ported from a Framer "Global UI" embed: same shader
 * math, morph spring, and drag interaction, but bounded to its container
 * (ResizeObserver) instead of the full viewport, and the world-atlas
 * land-110m dataset (via topojson-client) in place of the original's
 * inlined ~35k-point GeoJSON, which wasn't hand-transcribed here.
 */
export default function GlobeUI({ className = "" }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let width = container.clientWidth;
    let height = container.clientHeight;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x000000, 0.03);

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 0.18, 7.8);

    const root = new THREE.Group();
    scene.add(root);

    // Purple-toned rig -- the original warm amber lights (ffd39b/ffc373/ff8a36)
    // shifted the shaded highlights on the violet dots toward cool blue
    // tones, so the rendered globe read as blue/indigo instead of matching
    // the site's brand purple.
    const ambient = new THREE.HemisphereLight(0xc9a8ff, 0x0a0014, 0.72);
    scene.add(ambient);
    const directional = new THREE.DirectionalLight(0xb794ff, 1.5);
    directional.position.set(5, 3, 5);
    scene.add(directional);
    const fillLight = new THREE.DirectionalLight(0x9d4eff, 0.45);
    fillLight.position.set(-5, -2, -3);
    scene.add(fillLight);

    const MORPH_STATE = { current: 0, target: 0, velocity: 0 };
    const SPHERE_RADIUS = 2.15;
    const PLANE_WIDTH = 6.8;
    const PLANE_HEIGHT = PLANE_WIDTH / 2;
    const DEG2RAD = Math.PI / 180;
    const uniforms = { uMorph: { value: 0 } };

    const COLOR_SETTINGS = {
      bg0: "#000000",
      globeCore: "#000000",
      // #7c4dff (the site's brand purple) has more blue than red in it --
      // under the sphere's dim, mostly-shaded lighting that dimness reads
      // as blue rather than purple (dim saturated blue-violet tones toward
      // blue perceptually). A redder-leaning purple stays visibly purple
      // even in the dark parts of the shading.
      hex: "#9333ea",
    };

    const HEX_SETTINGS = { density: 55, color: COLOR_SETTINGS.hex, opacity: 1 };
    const GLOBE_SETTINGS = { opacity: 0.5, globeCoreAlpha: 0.65 };
    const HEX_DENSITY_RANGE = { minRadius: 0.02, maxRadius: 0.09 };

    function lonLatToSphere(lonDeg: number, latDeg: number, radius: number) {
      const lon = lonDeg * DEG2RAD;
      const lat = latDeg * DEG2RAD;
      const cosLat = Math.cos(lat);
      return new THREE.Vector3(
        radius * cosLat * Math.sin(lon),
        radius * Math.sin(lat),
        radius * cosLat * Math.cos(lon)
      );
    }

    function lonLatToPlane(lonDeg: number, latDeg: number, zOffset = 0) {
      return new THREE.Vector3((lonDeg / 180) * (PLANE_WIDTH / 2), (latDeg / 90) * (PLANE_HEIGHT / 2), zOffset);
    }

    function buildMorphSurfaceGeometry({ radiusOffset = 0, planeZ = 0, lonSegments = 96, latSegments = 48 } = {}) {
      const sphereVertices: number[] = [];
      const planeVertices: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];

      for (let y = 0; y <= latSegments; y += 1) {
        const v = y / latSegments;
        const lat = 90 - v * 180;
        for (let x = 0; x <= lonSegments; x += 1) {
          const u = x / lonSegments;
          const lon = -180 + u * 360;
          const sphere = lonLatToSphere(lon, lat, SPHERE_RADIUS + radiusOffset);
          const plane = lonLatToPlane(lon, lat, planeZ);
          sphereVertices.push(sphere.x, sphere.y, sphere.z);
          planeVertices.push(plane.x, plane.y, plane.z);
          uvs.push(u, 1 - v);
        }
      }
      for (let y = 0; y < latSegments; y += 1) {
        for (let x = 0; x < lonSegments; x += 1) {
          const a = y * (lonSegments + 1) + x;
          const b = a + lonSegments + 1;
          const c = a + 1;
          const d = b + 1;
          indices.push(a, b, c, c, b, d);
        }
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setIndex(indices);
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(sphereVertices, 3));
      geometry.setAttribute("aSphere", new THREE.Float32BufferAttribute(sphereVertices, 3));
      geometry.setAttribute("aPlane", new THREE.Float32BufferAttribute(planeVertices, 3));
      geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      geometry.computeVertexNormals();
      return geometry;
    }

    function projectToCanvas(point: number[], w: number, h: number) {
      return [((point[0] + 180) / 360) * w, ((90 - point[1]) / 180) * h];
    }

    function buildLandMask(features: Array<{ geometry: Geometry | null }>) {
      const w = 2048;
      const h = 1024;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d")!;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#ffffff";

      function drawPolygon(polygon: number[][][]) {
        ctx.beginPath();
        polygon.forEach((ring) => {
          ring.forEach((point, index) => {
            const [x, y] = projectToCanvas(point, w, h);
            if (index === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          });
          ctx.closePath();
        });
        ctx.fill("evenodd");
      }

      features.forEach((f) => {
        if (!f.geometry) return;
        if (f.geometry.type === "Polygon") drawPolygon(f.geometry.coordinates as number[][][]);
        if (f.geometry.type === "MultiPolygon") (f.geometry.coordinates as number[][][][]).forEach(drawPolygon);
      });

      return { width: w, height: h, data: ctx.getImageData(0, 0, w, h).data };
    }

    function sampleMask(mask: { width: number; height: number; data: Uint8ClampedArray }, lon: number, lat: number) {
      const x = Math.max(0, Math.min(mask.width - 1, Math.round(((lon + 180) / 360) * (mask.width - 1))));
      const y = Math.max(0, Math.min(mask.height - 1, Math.round(((90 - lat) / 180) * (mask.height - 1))));
      return mask.data[(y * mask.width + x) * 4 + 3] > 0;
    }

    function buildHexFieldGeometry(
      mask: { width: number; height: number; data: Uint8ClampedArray },
      { planeRadius = 0.048, planeGap = 0.88, sphereGap = 1.02, radiusOffset = 0.024, planeZ = 0.024 } = {}
    ) {
      const sphereVertices: number[] = [];
      const planeVertices: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];
      const planeDrawRadius = planeRadius * planeGap;
      const sphereDrawRadius = planeRadius * sphereGap;
      const stepX = Math.sqrt(3) * planeRadius;
      const stepY = 1.5 * planeRadius;
      const yMin = -PLANE_HEIGHT / 2 - stepY;
      const yMax = PLANE_HEIGHT / 2 + stepY;
      const xMin = -PLANE_WIDTH / 2 - stepX;
      const xMax = PLANE_WIDTH / 2 + stepX;
      let vertexOffset = 0;

      function addVertex(sphere: THREE.Vector3, plane: THREE.Vector3) {
        sphereVertices.push(sphere.x, sphere.y, sphere.z);
        planeVertices.push(plane.x, plane.y, plane.z);
        uvs.push(0, 0);
      }

      function addHexCell(lon: number, lat: number, centerX: number, centerY: number) {
        const centerSphere = lonLatToSphere(lon, lat, SPHERE_RADIUS + radiusOffset);
        const centerPlane = new THREE.Vector3(centerX, centerY, planeZ);
        const lonRad = lon * DEG2RAD;
        const east = new THREE.Vector3(Math.cos(lonRad), 0, -Math.sin(lonRad)).normalize();
        const normal = centerSphere.clone().normalize();
        const north = new THREE.Vector3().crossVectors(normal, east).normalize();

        addVertex(centerSphere, centerPlane);

        for (let corner = 0; corner < 6; corner += 1) {
          const angle = Math.PI / 6 + (corner * Math.PI) / 3;
          const planeLocalX = Math.cos(angle) * planeDrawRadius;
          const planeLocalY = Math.sin(angle) * planeDrawRadius;
          const sphereLocalX = Math.cos(angle) * sphereDrawRadius;
          const sphereLocalY = Math.sin(angle) * sphereDrawRadius;
          const planeCorner = new THREE.Vector3(centerX + planeLocalX, centerY + planeLocalY, planeZ);
          const sphereCorner = centerSphere
            .clone()
            .addScaledVector(east, sphereLocalX)
            .addScaledVector(north, sphereLocalY)
            .normalize()
            .multiplyScalar(SPHERE_RADIUS + radiusOffset);
          addVertex(sphereCorner, planeCorner);
        }

        for (let corner = 0; corner < 6; corner += 1) {
          indices.push(vertexOffset, vertexOffset + corner + 1, vertexOffset + ((corner + 1) % 6) + 1);
        }
        vertexOffset += 7;
      }

      function shouldPlaceHex(lon: number, lat: number) {
        if (sampleMask(mask, lon, lat)) return true;
        const lonDelta = (planeRadius / (PLANE_WIDTH / 2)) * 180 * 0.7;
        const latDelta = (planeRadius / (PLANE_HEIGHT / 2)) * 90 * 0.7;
        return (
          sampleMask(mask, lon - lonDelta, lat) ||
          sampleMask(mask, lon + lonDelta, lat) ||
          sampleMask(mask, lon, lat - latDelta) ||
          sampleMask(mask, lon, lat + latDelta)
        );
      }

      for (let row = 0, centerY = yMin; centerY <= yMax; row += 1, centerY += stepY) {
        const offsetX = row % 2 === 0 ? 0 : stepX / 2;
        for (let centerX = xMin + offsetX; centerX <= xMax; centerX += stepX) {
          const lon = (centerX / (PLANE_WIDTH / 2)) * 180;
          const lat = (centerY / (PLANE_HEIGHT / 2)) * 90;
          if (lon < -180 || lon > 180 || lat < -90 || lat > 90) continue;
          if (!shouldPlaceHex(lon, lat)) continue;
          addHexCell(lon, lat, centerX, centerY);
        }
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setIndex(indices);
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(sphereVertices, 3));
      geometry.setAttribute("aSphere", new THREE.Float32BufferAttribute(sphereVertices, 3));
      geometry.setAttribute("aPlane", new THREE.Float32BufferAttribute(planeVertices, 3));
      geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      geometry.computeVertexNormals();
      return geometry;
    }

    function densityToRadius(density: number) {
      const t = THREE.MathUtils.clamp(density / 100, 0, 1);
      return THREE.MathUtils.lerp(HEX_DENSITY_RANGE.maxRadius, HEX_DENSITY_RANGE.minRadius, t);
    }

    function normalizeAngle(angle: number) {
      return Math.atan2(Math.sin(angle), Math.cos(angle));
    }

    function getFlatCameraDistance() {
      const aspect = Math.max(width / height, 0.5);
      const fov = THREE.MathUtils.degToRad(camera.fov);
      const paddedWidth = PLANE_WIDTH * 1.08;
      const paddedHeight = PLANE_HEIGHT * 1.18;
      const distanceForWidth = paddedWidth / 2 / (Math.tan(fov / 2) * aspect);
      const distanceForHeight = paddedHeight / 2 / Math.tan(fov / 2);
      return Math.max(distanceForWidth, distanceForHeight);
    }

    function createSurfaceMaterial({
      baseColor,
      opacity = 1,
      metalness = 0,
      roughness = 1,
      baseColorAlpha = 1,
    }: {
      baseColor: string;
      opacity?: number;
      metalness?: number;
      roughness?: number;
      baseColorAlpha?: number;
    }) {
      return new THREE.ShaderMaterial({
        transparent: opacity < 1 || baseColorAlpha < 1,
        depthWrite: opacity >= 1 && baseColorAlpha >= 1,
        uniforms: {
          uMorph: uniforms.uMorph,
          uBaseColor: { value: new THREE.Color(baseColor) },
          uBaseColorAlpha: { value: baseColorAlpha },
          uOpacity: { value: opacity },
          uLightDir: { value: new THREE.Vector3(0.62, 0.55, 0.56).normalize() },
          uAmbient: { value: 0.38 },
          uDiffuse: { value: 0.92 },
          uSpecular: { value: metalness },
          uRoughness: { value: roughness },
        },
        vertexShader: `
          attribute vec3 aSphere;
          attribute vec3 aPlane;
          uniform float uMorph;
          varying vec3 vWorldNormal;
          varying vec3 vLocalPosition;
          void main() {
            vec3 morphed = mix(aSphere, aPlane, uMorph);
            vec3 sphereNormal = normalize(aSphere);
            vec3 planeNormal = vec3(0.0, 0.0, 1.0);
            vec3 morphedNormal = normalize(mix(sphereNormal, planeNormal, uMorph));
            vWorldNormal = normalize(mat3(modelMatrix) * morphedNormal);
            vLocalPosition = morphed;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(morphed, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uBaseColor;
          uniform float uBaseColorAlpha;
          uniform float uOpacity;
          uniform vec3 uLightDir;
          uniform float uAmbient;
          uniform float uDiffuse;
          uniform float uSpecular;
          uniform float uRoughness;
          varying vec3 vWorldNormal;
          varying vec3 vLocalPosition;
          void main() {
            float alpha = uOpacity * uBaseColorAlpha;
            if (alpha < 0.02) discard;
            vec3 normal = normalize(vWorldNormal);
            vec3 lightDir = normalize(uLightDir);
            vec3 viewDir = normalize(vec3(0.0, 0.0, 1.0));
            float diff = max(dot(normal, lightDir), 0.0);
            vec3 halfVec = normalize(lightDir + viewDir);
            float shininess = mix(8.0, 48.0, 1.0 - uRoughness);
            float spec = pow(max(dot(normal, halfVec), 0.0), shininess) * uSpecular;
            float vignette = smoothstep(4.2, 0.2, length(vLocalPosition.xy));
            vec3 color = uBaseColor;
            color *= uAmbient + diff * uDiffuse;
            color += vec3(spec);
            color *= mix(0.88, 1.02, vignette);
            gl_FragColor = vec4(color, alpha);
          }
        `,
      });
    }

    const ocean = new THREE.Mesh(
      buildMorphSurfaceGeometry(),
      createSurfaceMaterial({
        baseColor: COLOR_SETTINGS.globeCore,
        opacity: GLOBE_SETTINGS.opacity,
        baseColorAlpha: GLOBE_SETTINGS.globeCoreAlpha,
        metalness: 0.28,
        roughness: 0.14,
      })
    );
    ocean.material.side = THREE.DoubleSide;
    root.add(ocean);

    let landMesh: THREE.Mesh | null = null;

    const topology = landTopology as unknown as Topology;
    const landFC = feature(topology, topology.objects.land as GeometryCollection) as unknown as FeatureCollection;
    const mask = buildLandMask(landFC.features as Array<{ geometry: Geometry | null }>);
    landMesh = new THREE.Mesh(
      buildHexFieldGeometry(mask, { planeRadius: densityToRadius(HEX_SETTINGS.density) }),
      createSurfaceMaterial({ baseColor: HEX_SETTINGS.color, opacity: HEX_SETTINGS.opacity, metalness: 0.32, roughness: 0.2 })
    );
    root.add(landMesh);

    const drag = { active: false, lastX: 0, lastY: 0, velocityX: 0, velocityY: 0, rotationX: 0.28, rotationY: -0.58 };

    function toggleProjection() {
      MORPH_STATE.target = MORPH_STATE.target < 0.5 ? 1 : 0;
    }

    const dom = renderer.domElement;
    dom.style.touchAction = "none";
    dom.style.cursor = "grab";

    function onDblClick() {
      toggleProjection();
    }
    function onPointerDown(e: PointerEvent) {
      drag.active = true;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      dom.setPointerCapture(e.pointerId);
      dom.style.cursor = "grabbing";
    }
    function onPointerMove(e: PointerEvent) {
      if (!drag.active) return;
      const deltaX = e.clientX - drag.lastX;
      const deltaY = e.clientY - drag.lastY;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      drag.velocityY = deltaX * 0.0036;
      drag.velocityX = deltaY * 0.0032;
      drag.rotationY = normalizeAngle(drag.rotationY + drag.velocityY);
      drag.rotationX = THREE.MathUtils.clamp(drag.rotationX + drag.velocityX, -1.2, 1.2);
    }
    function onPointerUp(e: PointerEvent) {
      drag.active = false;
      dom.style.cursor = "grab";
      try {
        dom.releasePointerCapture(e.pointerId);
      } catch {}
    }

    dom.addEventListener("dblclick", onDblClick);
    dom.addEventListener("pointerdown", onPointerDown);
    dom.addEventListener("pointermove", onPointerMove);
    dom.addEventListener("pointerup", onPointerUp);
    dom.addEventListener("pointerleave", onPointerUp);
    dom.addEventListener("pointercancel", onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      width = entry.contentRect.width;
      height = entry.contentRect.height;
      if (width === 0 || height === 0) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let rafId = 0;

    function animate() {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.033);

      const stiffness = 8.5;
      const damping = 0.8;
      const delta = MORPH_STATE.target - MORPH_STATE.current;
      MORPH_STATE.velocity += delta * stiffness * dt;
      MORPH_STATE.velocity *= Math.exp(-damping * 10 * dt);
      MORPH_STATE.current = THREE.MathUtils.clamp(MORPH_STATE.current + MORPH_STATE.velocity * dt * 10, 0, 1);
      uniforms.uMorph.value = MORPH_STATE.current;

      const flatten = MORPH_STATE.current;
      const idleSpin = drag.active ? 0 : (1 - flatten) * dt * 0.18;
      drag.rotationY = normalizeAngle(drag.rotationY + idleSpin + drag.velocityY);
      drag.rotationX += drag.velocityX;
      drag.velocityX *= drag.active ? 0.72 : 0.92;
      drag.velocityY *= drag.active ? 0.72 : 0.92;
      drag.rotationX = THREE.MathUtils.clamp(drag.rotationX, -1.2, 1.2);

      root.rotation.x = drag.rotationX * (1 - flatten);
      root.rotation.y = drag.rotationY * (1 - flatten);
      root.position.y = THREE.MathUtils.lerp(0, 0.01, flatten);

      ocean.material.uniforms.uOpacity.value = THREE.MathUtils.lerp(GLOBE_SETTINGS.opacity, 1, flatten);
      camera.position.z = THREE.MathUtils.lerp(7.8, getFlatCameraDistance(), flatten);
      camera.position.y = THREE.MathUtils.lerp(0.18, 0.02, flatten);
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    }
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      dom.removeEventListener("dblclick", onDblClick);
      dom.removeEventListener("pointerdown", onPointerDown);
      dom.removeEventListener("pointermove", onPointerMove);
      dom.removeEventListener("pointerup", onPointerUp);
      dom.removeEventListener("pointerleave", onPointerUp);
      dom.removeEventListener("pointercancel", onPointerUp);
      ocean.geometry.dispose();
      ocean.material.dispose();
      landMesh?.geometry.dispose();
      (landMesh?.material as THREE.Material | undefined)?.dispose();
      renderer.dispose();
      container.removeChild(dom);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative h-full w-full ${className}`}
      role="img"
      aria-label="Interactive globe — drag to rotate, double-click to switch to flat map"
    >
      <button
        type="button"
        onClick={() => {
          const dom = containerRef.current?.querySelector("canvas");
          dom?.dispatchEvent(new MouseEvent("dblclick"));
        }}
        className="absolute top-3 right-3 z-10 flex size-9 items-center justify-center rounded-lg border border-white/10 bg-black/70 text-white/80 backdrop-blur-sm transition-colors hover:bg-black/90 hover:text-white"
        aria-label="Toggle globe / map view"
      >
        <svg viewBox="0 0 24 24" className="size-5 fill-current">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z" />
        </svg>
      </button>
    </div>
  );
}
