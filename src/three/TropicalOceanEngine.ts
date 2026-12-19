import * as THREE from 'three';
import gsap from 'gsap';

export interface IntroCallbacks {
  onPhaseChange?: (phase: 'ocean' | 'approach' | 'card' | 'revealed' | 'complete') => void;
  onCardClick?: () => void;
}

interface FrondPivot {
  pivot: THREE.Group;
  baseRotX: number;
  baseRotY: number;
  baseRotZ: number;
  phase: number;
  speed: number;
  amp: number;
}

interface PetalParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  spinX: number;
  spinY: number;
  scale: number;
  phase: number;
}

const PALETTE = {
  turquoise: '#1F9D9B',
  coral: '#EF8E79',
  sand: '#EBD7B5',
  palm: '#315C48',
  sunset: '#E8A36D',
};

/**
 * Helper to evaluate curved coastline Z position for any X across the cove.
 */
function shoreZAt(x: number): number {
  return 3.2 - Math.cos(x * 0.085) * 2.2 + Math.sin(x * 0.21) * 0.45;
}

export class TropicalOceanEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private rafId: number | null = null;
  private isDisposed = false;
  private isPaused = false;
  private isMobile: boolean;
  private reducedMotion: boolean;

  // Sky & Ocean shader uniforms
  private skyUniforms: {
    uTime: { value: number };
    uSunDir: { value: THREE.Vector3 };
    uSunsetProgress: { value: number };
  };
  private oceanUniforms: {
    uTime: { value: number };
    uSunDir: { value: THREE.Vector3 };
    uSunsetProgress: { value: number };
    uWaveBoost: { value: number };
  };

  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private cardSpotLight!: THREE.PointLight;

  // Animated 3D actors
  private fronds: FrondPivot[] = [];
  private foregroundFronds: FrondPivot[] = [];
  private foregroundGroup = new THREE.Group();
  private heroFlowerGroup = new THREE.Group();
  private heroFlowerSpline!: THREE.CatmullRomCurve3;
  private petalMesh!: THREE.InstancedMesh;
  private petalData: PetalParticle[] = [];
  private dummyObj = new THREE.Object3D();

  // 3D Bi-Fold Invitation Card
  private cardRoot = new THREE.Group();
  private cardCoverPivot = new THREE.Group();
  private cardShadowMesh!: THREE.Mesh;
  private cardOpenAmount = { value: 0 };
  private cardHoverTilt = { x: 0, y: 0 };
  private isCardOpen = false;
  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2(0, 0);
  private pointerWorldOffset = { x: 0, y: 0 };

  // Camera & Choreography State
  private introState = {
    camX: 0,
    camY: 3.1,
    camZ: 42,
    lookX: 0,
    lookY: 1.5,
    lookZ: -12,
    flowerT: 0,
    flowerOpacity: 1,
    cardRaise: 0,
    cardY: -0.9,
  };
  private introTimeline: gsap.core.Timeline | null = null;
  private introActive = true;
  private scrollProgress = 0;
  private targetScrollProgress = 0;
  private waveBoostTarget = 0;
  private callbacks: IntroCallbacks;

  private disposables: Array<{ dispose: () => void }> = [];

  constructor(container: HTMLElement, callbacks: IntroCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.isMobile = window.innerWidth < 768;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isMobile,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2));
    this.renderer.setSize(width, height);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xefd1b1, 0.0048);

    this.camera = new THREE.PerspectiveCamera(this.isMobile ? 54 : 46, width / height, 0.1, 400);
    this.camera.position.set(0, 3.1, 42);

    const initialSunDir = new THREE.Vector3(-0.18, 0.24, -0.95).normalize();

    this.skyUniforms = {
      uTime: { value: 0 },
      uSunDir: { value: initialSunDir.clone() },
      uSunsetProgress: { value: 0.15 },
    };

    this.oceanUniforms = {
      uTime: { value: 0 },
      uSunDir: { value: initialSunDir.clone() },
      uSunsetProgress: { value: 0.15 },
      uWaveBoost: { value: 0 },
    };

    this.setupLighting(initialSunDir);
    this.buildSkyDome();
    this.buildOceanSurface();
    this.buildBeachShore();
    this.buildPalmTrees();
    this.buildForegroundPalms();
    this.buildHeroFlower();
    this.buildFloatingPetalParticles();
    this.buildInvitationCard();

    this.bindEvents();
    this.startLoop();

    if (this.reducedMotion) {
      this.skipIntro();
    } else {
      this.playIntro();
    }
  }

  private track<T extends { dispose: () => void }>(item: T): T {
    this.disposables.push(item);
    return item;
  }

  private setupLighting(sunDir: THREE.Vector3): void {
    this.hemiLight = new THREE.HemisphereLight(0x88d7d5, 0xe8a36d, 1.05);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffcb9a, 2.3);
    this.sunLight.position.copy(sunDir).multiplyScalar(60);
    this.scene.add(this.sunLight);

    const fillLight = new THREE.DirectionalLight(0x1f9d9b, 0.45);
    fillLight.position.set(12, 8, 16);
    this.scene.add(fillLight);

    this.cardSpotLight = new THREE.PointLight(0xffdfc2, 1.4, 9, 1.6);
    this.cardSpotLight.position.set(0.3, 2.8, 7.6);
    this.scene.add(this.cardSpotLight);
  }

  private buildSkyDome(): void {
    const geo = this.track(new THREE.SphereGeometry(260, 40, 24));
    const mat = this.track(
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: this.skyUniforms,
        vertexShader: /* glsl */ `
          varying vec3 vWorldPos;
          void main() {
            vec4 worldPosition = modelMatrix * vec4(position, 1.0);
            vWorldPos = worldPosition.xyz;
            gl_Position = projectionMatrix * viewMatrix * worldPosition;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform vec3 uSunDir;
          uniform float uSunsetProgress;
          varying vec3 vWorldPos;

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }

          float noise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
              mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
              u.y
            );
          }

          float fbm(vec2 p) {
            float v = 0.0;
            float a = 0.5;
            for (int i = 0; i < 4; i++) {
              v += a * noise(p);
              p *= 2.05;
              a *= 0.5;
            }
            return v;
          }

          void main() {
            vec3 dir = normalize(vWorldPos);
            float h = clamp(dir.y, -0.1, 1.0);

            // Palette colors
            vec3 zenithDay = vec3(0.08, 0.48, 0.51);     // Deep turquoise sky
            vec3 zenithDusk = vec3(0.11, 0.34, 0.41);    // Evening twilight lagoon
            vec3 midTurquoise = vec3(0.18, 0.63, 0.62);  // #1F9D9B toned
            vec3 sandyHaze = vec3(0.92, 0.84, 0.71);     // #EBD7B5
            vec3 coralGlow = vec3(0.94, 0.56, 0.47);     // #EF8E79
            vec3 sunsetAmber = vec3(0.91, 0.64, 0.43);   // #E8A36D

            vec3 zenith = mix(zenithDay, zenithDusk, uSunsetProgress);
            vec3 horizon = mix(sandyHaze, coralGlow, 0.45 + 0.5 * uSunsetProgress);
            vec3 mid = mix(midTurquoise, sunsetAmber, 0.35 + 0.48 * uSunsetProgress);

            vec3 sky = mix(horizon, mid, smoothstep(0.0, 0.24, max(h, 0.0)));
            sky = mix(sky, zenith, smoothstep(0.18, 0.78, max(h, 0.0)));

            // Sun halo & warm scattering
            float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
            sky += sunsetAmber * pow(sunDot, 5.0) * (0.48 + 0.35 * uSunsetProgress);
            sky += coralGlow * pow(sunDot, 16.0) * (0.4 + 0.35 * uSunsetProgress);
            float sunDisc = smoothstep(0.9983, 0.9994, sunDot);
            sky += vec3(1.0, 0.94, 0.82) * sunDisc * 1.45;

            // Soft tropical trade-wind clouds above horizon
            if (dir.y > 0.02) {
              vec2 cloudUv = dir.xz / (dir.y + 0.18) * 1.35 + vec2(uTime * 0.012, uTime * 0.004);
              float c = fbm(cloudUv);
              float cloudMask = smoothstep(0.52, 0.80, c) * smoothstep(0.02, 0.16, dir.y) * (1.0 - smoothstep(0.45, 0.92, dir.y));
              vec3 cloudLit = mix(vec3(0.98, 0.91, 0.84), mix(sunsetAmber, coralGlow, pow(sunDot, 2.0)), 0.65);
              sky = mix(sky, cloudLit, cloudMask * 0.42);
            }

            gl_FragColor = vec4(sky, 1.0);
          }
        `,
      })
    );
    const mesh = new THREE.Mesh(geo, mat);
    this.scene.add(mesh);
  }

  private buildOceanSurface(): void {
    const segs = this.isMobile ? 96 : 160;
    const geo = this.track(new THREE.PlaneGeometry(210, 170, segs, segs));
    geo.rotateX(-Math.PI / 2);

    const mat = this.track(
      new THREE.ShaderMaterial({
        transparent: true,
        uniforms: this.oceanUniforms,
        vertexShader: /* glsl */ `
          uniform float uTime;
          uniform float uWaveBoost;
          varying vec3 vWorldPos;
          varying vec3 vNormal;
          varying float vWaveHeight;
          varying float vShoreDist;

          float shoreZ(float x) {
            return 3.2 - cos(x * 0.085) * 2.2 + sin(x * 0.21) * 0.45;
          }

          vec3 gerstner(vec2 pos, vec2 dir, float steep, float wl, float speed, float time, inout vec3 tangent, inout vec3 binormal) {
            float k = 6.2831853 / wl;
            float c = sqrt(9.8 / k) * speed;
            vec2 d = normalize(dir);
            float f = k * (dot(d, pos) - c * time);
            float a = steep / k;

            tangent += vec3(
              -d.x * d.x * (steep * sin(f)),
              d.x * (steep * cos(f)),
              -d.x * d.y * (steep * sin(f))
            );
            binormal += vec3(
              -d.x * d.y * (steep * sin(f)),
              d.y * (steep * cos(f)),
              -d.y * d.y * (steep * sin(f))
            );

            return vec3(
              d.x * (a * cos(f)),
              a * sin(f),
              d.y * (a * cos(f))
            );
          }

          void main() {
            vec3 p = position;
            // Shift ocean so shoreline intersects near z = 1..6 and horizon extends to z = -150
            p.z -= 72.0;

            float shore = shoreZ(p.x);
            // Distance out to open sea (positive away from shore toward -Z)
            float distSea = shore - p.z;
            vShoreDist = distSea;

            // Gentle wave damping right as waves lap shallow sand
            float depthScale = smoothstep(-2.0, 12.0, distSea);
            float ampMult = (0.78 + uWaveBoost * 0.62) * (0.28 + 0.72 * depthScale);

            vec3 tangent = vec3(1.0, 0.0, 0.0);
            vec3 binormal = vec3(0.0, 0.0, 1.0);
            vec3 disp = vec3(0.0);

            disp += gerstner(p.xz, vec2(0.18, 0.98), 0.14 * ampMult, 16.0, 0.72, uTime, tangent, binormal);
            disp += gerstner(p.xz, vec2(-0.34, 0.94), 0.10 * ampMult, 10.5, 0.85, uTime, tangent, binormal);
            disp += gerstner(p.xz, vec2(0.45, 0.88), 0.07 * ampMult, 6.2, 1.05, uTime, tangent, binormal);
            disp += gerstner(p.xz, vec2(-0.12, 0.99), 0.05 * ampMult, 3.6, 1.25, uTime, tangent, binormal);

            // Shore surge pulse lapping up onto the wet beach
            float surge = sin(uTime * 1.15 - p.x * 0.08) * 0.06 * (1.0 - smoothstep(0.0, 8.0, abs(distSea)));
            p += disp;
            p.y += surge;

            vWaveHeight = p.y;
            vNormal = normalize(cross(binormal, tangent));
            vec4 wp = modelMatrix * vec4(p, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform vec3 uSunDir;
          uniform float uSunsetProgress;
          uniform float uWaveBoost;
          varying vec3 vWorldPos;
          varying vec3 vNormal;
          varying float vWaveHeight;
          varying float vShoreDist;

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }

          float noise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
              mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
              u.y
            );
          }

          void main() {
            // Subtle high-frequency normal shimmer
            vec2 uvRipple = vWorldPos.xz * 0.55 + vec2(uTime * 0.28, -uTime * 0.22);
            float n1 = noise(uvRipple);
            float n2 = noise(uvRipple * 2.1 - vec2(uTime * 0.35, uTime * 0.19));
            vec3 N = normalize(vNormal + vec3((n1 - 0.5) * 0.14, 0.0, (n2 - 0.5) * 0.14));

            vec3 V = normalize(cameraPosition - vWorldPos);
            vec3 L = normalize(uSunDir);
            vec3 R = reflect(-V, N);

            // Fresnel
            float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.0);
            fresnel = clamp(0.06 + fresnel * 0.94, 0.0, 1.0);

            // Tropical palette water colors
            vec3 deepLagoon = vec3(0.04, 0.31, 0.34);
            vec3 oceanTurquoise = vec3(0.12, 0.62, 0.61);    // #1F9D9B
            vec3 shallowFoamAqua = vec3(0.42, 0.84, 0.80);   // Bright crystal shallows

            float shallowFactor = 1.0 - smoothstep(0.0, 22.0, vShoreDist);
            vec3 waterBase = mix(deepLagoon, oceanTurquoise, 0.45 + 0.55 * shallowFactor);
            waterBase = mix(waterBase, shallowFoamAqua, shallowFactor * 0.48);

            // Subsurface crest turquoise glow
            float crestGlow = smoothstep(0.08, 0.45, vWaveHeight);
            waterBase += vec3(0.08, 0.32, 0.30) * crestGlow * 0.7;

            // Sunset reflection tint
            vec3 skyReflDay = vec3(0.32, 0.75, 0.74);
            vec3 skyReflSunset = mix(vec3(0.91, 0.64, 0.43), vec3(0.94, 0.56, 0.47), 0.5);
            vec3 skyRefl = mix(skyReflDay, skyReflSunset, 0.4 + 0.55 * uSunsetProgress);

            vec3 color = mix(waterBase, skyRefl, fresnel * 0.62);

            // Sun glitter reflection path on ocean waves
            float specTight = pow(max(dot(R, L), 0.0), 190.0);
            float specSoft = pow(max(dot(R, L), 0.0), 22.0);
            vec3 sunColor = mix(vec3(1.0, 0.91, 0.75), vec3(0.97, 0.63, 0.45), uSunsetProgress * 0.7);
            color += sunColor * specTight * 1.9;
            color += sunColor * specSoft * (0.28 + 0.25 * uSunsetProgress);

            // Shoreline wave-wash foam
            float surfWave = sin(uTime * 1.3 - vShoreDist * 0.85 + n1 * 2.2);
            float shoreFoam = (1.0 - smoothstep(-0.3, 3.6 + uWaveBoost * 1.4, vShoreDist)) * smoothstep(-0.2, 0.65, surfWave + n2 * 0.45);
            float crestFoam = smoothstep(0.28, 0.52, vWaveHeight + n1 * 0.16) * 0.38;
            float foam = clamp(shoreFoam * 0.88 + crestFoam, 0.0, 1.0);
            color = mix(color, vec3(0.97, 0.94, 0.88), foam * 0.84);

            // Distance atmospheric blend to horizon sunset haze
            float dist = length(vWorldPos.xz - cameraPosition.xz);
            float fog = 1.0 - exp(-pow(dist * 0.0072, 2.0));
            vec3 horizonFog = mix(vec3(0.92, 0.81, 0.68), vec3(0.93, 0.59, 0.48), 0.38 + 0.52 * uSunsetProgress);
            color = mix(color, horizonFog, clamp(fog, 0.0, 0.96));

            // Fade cleanly where sand rises above water
            float alpha = smoothstep(-1.1, 0.8, vShoreDist);
            gl_FragColor = vec4(color, clamp(alpha, 0.0, 1.0));
          }
        `,
      })
    );

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = 0.0;
    this.scene.add(mesh);
  }

  private buildBeachShore(): void {
    const geo = this.track(new THREE.PlaneGeometry(140, 54, 110, 48));
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const drySand = new THREE.Color(PALETTE.sand); // #EBD7B5
    const warmHighlight = new THREE.Color('#F5E6CD');
    const wetSand = new THREE.Color('#C1A47D');

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const localZ = pos.getZ(i);
      // Offset plane behind shoreline toward +Z (z from -6 to +48)
      const z = localZ + 20.0;
      pos.setZ(i, z);

      const sZ = shoreZAt(x);
      const d = z - sZ; // positive inland, negative underwater

      let y = 0;
      if (d < 0) {
        y = d * 0.12 - 0.18;
      } else {
        // Gentle beach rise + soft dunes further back
        y = Math.pow(d, 0.72) * 0.14 + Math.sin(x * 0.18 + z * 0.12) * 0.06;
        // Smooth flat clearing where the 3D invitation rests around (0, 3.8..6.2)
        const distCard = Math.hypot(x - 0.0, z - 4.4);
        const flatMask = Math.exp(-distCard * distCard * 0.14);
        y = THREE.MathUtils.lerp(y, 0.36, flatMask);
      }
      pos.setY(i, y);

      // Wet sand transition near waterline
      const wetness = 1.0 - THREE.MathUtils.smoothstep(d, -0.5, 2.8);
      const c = drySand.clone().lerp(warmHighlight, Math.max(0, Math.sin(x * 0.3 + z * 0.2) * 0.25));
      c.lerp(wetSand, wetness * 0.85);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = this.track(
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.88,
        metalness: 0.02,
      })
    );
    const sandMesh = new THREE.Mesh(geo, mat);
    this.scene.add(sandMesh);

    // Subtle sculpted shells & coastal pebbles on the beach beside the card
    const shellGeo = this.track(new THREE.SphereGeometry(0.11, 14, 10));
    shellGeo.scale(1.2, 0.45, 0.9);
    const shellMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xf9eee0, roughness: 0.45, metalness: 0.05 })
    );
    const shellSpots: Array<[number, number, number, number]> = [
      [-1.55, 0.38, 4.7, 0.9],
      [-1.32, 0.37, 4.95, 0.6],
      [1.48, 0.37, 4.5, 1.1],
      [1.85, 0.4, 5.2, 0.75],
    ];
    for (const [sx, sy, sz, sc] of shellSpots) {
      const m = new THREE.Mesh(shellGeo, shellMat);
      m.position.set(sx, sy, sz);
      m.scale.setScalar(sc);
      m.rotation.y = sx * 1.4;
      this.scene.add(m);
    }
  }

  /**
   * Builds a single sculpted 3D palm frond (central curved rib + 22 pairs of tapered leaflets).
   */
  private createPalmFrondGeometry(length = 4.2, width = 1.05): THREE.BufferGeometry {
    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];

    const basePalm = new THREE.Color(PALETTE.palm); // #315C48
    const sunlitLeaf = new THREE.Color('#4B7D5F');
    const tipLeaf = new THREE.Color('#64966D');

    let vertOffset = 0;

    // Central spine rib
    const ribSegments = 14;
    for (let i = 0; i < ribSegments; i++) {
      const t0 = i / ribSegments;
      const t1 = (i + 1) / ribSegments;
      const z0 = t0 * length;
      const z1 = t1 * length;
      const y0 = Math.sin(t0 * Math.PI * 0.72) * 0.65 - t0 * t0 * 0.95;
      const y1 = Math.sin(t1 * Math.PI * 0.72) * 0.65 - t1 * t1 * 0.95;
      const w0 = 0.045 * (1 - t0 * 0.7);
      const w1 = 0.045 * (1 - t1 * 0.7);

      positions.push(-w0, y0, z0, w0, y0, z0, -w1, y1, z1, w1, y1, z1);
      for (let k = 0; k < 4; k++) {
        const c = basePalm.clone().lerp(sunlitLeaf, t0 * 0.6);
        colors.push(c.r, c.g, c.b);
      }
      indices.push(vertOffset, vertOffset + 1, vertOffset + 2, vertOffset + 1, vertOffset + 3, vertOffset + 2);
      vertOffset += 4;
    }

    // Pairs of leaflets along the curved rib
    const pairs = 20;
    for (let i = 1; i < pairs; i++) {
      const t = i / pairs;
      const zBase = t * length;
      const yBase = Math.sin(t * Math.PI * 0.72) * 0.65 - t * t * 0.95;
      const envelope = Math.sin(Math.pow(t, 0.75) * Math.PI);
      const bladeLen = width * (0.28 + 0.78 * envelope);
      const bladeW = 0.068 * (0.55 + 0.45 * envelope);

      for (const side of [-1, 1]) {
        const sweep = 0.25 + t * 0.35;
        const droop = -0.18 - t * 0.26;

        const p0 = new THREE.Vector3(0, yBase, zBase - bladeW);
        const p1 = new THREE.Vector3(0, yBase, zBase + bladeW);
        const pMid = new THREE.Vector3(
          side * bladeLen * 0.56,
          yBase + bladeLen * 0.08,
          zBase + sweep * bladeLen * 0.48
        );
        const pTip = new THREE.Vector3(
          side * bladeLen,
          yBase + bladeLen * droop,
          zBase + sweep * bladeLen
        );

        const cRoot = basePalm.clone().lerp(sunlitLeaf, t * 0.45);
        const cTip = sunlitLeaf.clone().lerp(tipLeaf, t * 0.7);

        positions.push(
          p0.x, p0.y, p0.z,
          p1.x, p1.y, p1.z,
          pMid.x, pMid.y + 0.02, pMid.z - bladeW * 0.45,
          pMid.x, pMid.y + 0.02, pMid.z + bladeW * 0.45,
          pTip.x, pTip.y, pTip.z
        );

        colors.push(
          cRoot.r, cRoot.g, cRoot.b,
          cRoot.r, cRoot.g, cRoot.b,
          cTip.r, cTip.g, cTip.b,
          cTip.r, cTip.g, cTip.b,
          cTip.r, cTip.g, cTip.b
        );

        indices.push(
          vertOffset, vertOffset + 1, vertOffset + 2,
          vertOffset + 1, vertOffset + 3, vertOffset + 2,
          vertOffset + 2, vertOffset + 3, vertOffset + 4
        );
        vertOffset += 5;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return this.track(geo);
  }

  private buildPalmTrees(): void {
    const frondGeo = this.createPalmFrondGeometry(4.0, 1.0);
    const frondMat = this.track(
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        roughness: 0.72,
        metalness: 0.04,
      })
    );
    const trunkMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0x6e553e,
        roughness: 0.92,
      })
    );

    const treeSpecs = [
      { x: -7.6, z: 6.2, h: 8.6, leanX: 1.5, leanZ: -1.1, scale: 1.05 },
      { x: -11.4, z: 9.0, h: 10.2, leanX: 1.8, leanZ: -1.5, scale: 1.2 },
      { x: -5.4, z: 11.4, h: 7.4, leanX: 1.1, leanZ: -0.9, scale: 0.92 },
      { x: 7.8, z: 6.0, h: 8.8, leanX: -1.6, leanZ: -1.2, scale: 1.08 },
      { x: 11.6, z: 8.8, h: 10.4, leanX: -2.0, leanZ: -1.4, scale: 1.22 },
      { x: 5.5, z: 11.8, h: 7.2, leanX: -1.0, leanZ: -0.8, scale: 0.9 },
    ];

    for (const spec of treeSpecs) {
      const treeGroup = new THREE.Group();
      const baseY = 0.3;
      treeGroup.position.set(spec.x, baseY, spec.z);

      // Curved organic palm trunk
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(spec.leanX * 0.25, spec.h * 0.36, spec.leanZ * 0.2),
        new THREE.Vector3(spec.leanX * 0.72, spec.h * 0.72, spec.leanZ * 0.65),
        new THREE.Vector3(spec.leanX, spec.h, spec.leanZ),
      ]);
      const trunkGeo = this.track(new THREE.TubeGeometry(curve, 16, 0.22 * spec.scale, 8, false));
      // Taper trunk toward crown
      const tPos = trunkGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < tPos.count; i++) {
        const y = tPos.getY(i);
        const hRatio = THREE.MathUtils.clamp(y / spec.h, 0, 1);
        const center = curve.getPoint(hRatio);
        const taper = THREE.MathUtils.lerp(1.18, 0.45, hRatio);
        tPos.setXYZ(
          i,
          center.x + (tPos.getX(i) - center.x) * taper,
          center.y + (tPos.getY(i) - center.y) * taper,
          center.z + (tPos.getZ(i) - center.z) * taper
        );
      }
      trunkGeo.computeVertexNormals();
      const trunkMesh = new THREE.Mesh(trunkGeo, trunkMat);
      treeGroup.add(trunkMesh);

      // Crown of 13 animated palm fronds
      const crownGroup = new THREE.Group();
      crownGroup.position.set(spec.leanX, spec.h, spec.leanZ);
      treeGroup.add(crownGroup);

      const frondCount = 13;
      for (let f = 0; f < frondCount; f++) {
        const angle = (f / frondCount) * Math.PI * 2 + (f % 2) * 0.16;
        const tier = f % 3;
        const pitch = tier === 0 ? -0.35 : tier === 1 ? -0.05 : 0.25;
        const pivot = new THREE.Group();
        pivot.rotation.set(pitch, angle, 0);

        const frondMesh = new THREE.Mesh(frondGeo, frondMat);
        frondMesh.scale.setScalar(spec.scale * (0.85 + tier * 0.08));
        pivot.add(frondMesh);
        crownGroup.add(pivot);

        this.fronds.push({
          pivot,
          baseRotX: pitch,
          baseRotY: angle,
          baseRotZ: 0,
          phase: f * 0.8 + spec.x * 0.3,
          speed: 1.05 + (f % 4) * 0.18,
          amp: 0.055 + tier * 0.015,
        });
      }

      this.scene.add(treeGroup);
    }
  }

  /**
   * Adds delicate camera-attached foreground palm fronds swaying subtly near upper frame edges.
   */
  private buildForegroundPalms(): void {
    const fgFrondGeo = this.createPalmFrondGeometry(2.8, 0.72);
    const fgMat = this.track(
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        roughness: 0.75,
        transparent: true,
        opacity: 0.92,
      })
    );

    const placements = [
      { x: -3.2, y: 1.95, z: -2.9, rx: 0.38, ry: -0.92, rz: -0.35, phase: 0.2 },
      { x: -2.8, y: 2.15, z: -3.3, rx: 0.45, ry: -1.25, rz: -0.18, phase: 1.6 },
      { x: 3.3, y: 1.92, z: -2.95, rx: 0.36, ry: 0.96, rz: 0.34, phase: 2.7 },
      { x: 2.75, y: 2.18, z: -3.4, rx: 0.48, ry: 1.28, rz: 0.2, phase: 4.0 },
    ];

    for (const p of placements) {
      const pivot = new THREE.Group();
      pivot.position.set(p.x, p.y, p.z);
      pivot.rotation.set(p.rx, p.ry, p.rz);
      const mesh = new THREE.Mesh(fgFrondGeo, fgMat);
      mesh.scale.setScalar(0.85);
      pivot.add(mesh);
      this.foregroundGroup.add(pivot);

      this.foregroundFronds.push({
        pivot,
        baseRotX: p.rx,
        baseRotY: p.ry,
        baseRotZ: p.rz,
        phase: p.phase,
        speed: 0.85,
        amp: 0.045,
      });
    }

    this.camera.add(this.foregroundGroup);
    this.scene.add(this.camera);
  }

  /**
   * Builds the sculpted 3D Tropical Coral Plumeria / Hibiscus Hero Flower that approaches the camera.
   */
  private buildHeroFlower(): void {
    // Sculpt cupped petal geometry
    const petalShape = new THREE.Shape();
    petalShape.moveTo(0, 0);
    petalShape.bezierCurveTo(0.14, 0.1, 0.24, 0.35, 0.17, 0.56);
    petalShape.bezierCurveTo(0.1, 0.72, -0.04, 0.74, -0.11, 0.58);
    petalShape.bezierCurveTo(-0.19, 0.38, -0.12, 0.12, 0, 0);

    const petalGeo = this.track(new THREE.ShapeGeometry(petalShape, 14));
    const pos = petalGeo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const throatColor = new THREE.Color(PALETTE.sunset); // #E8A36D
    const bodyCoral = new THREE.Color(PALETTE.coral);    // #EF8E79
    const edgeCream = new THREE.Color('#FCE6DB');

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      // Cup curvature along length & edges
      const zCurve = Math.sin(y * 3.1) * 0.08 - x * x * 0.9;
      pos.setZ(i, zCurve);

      const t = THREE.MathUtils.clamp(y / 0.72, 0, 1);
      const c = throatColor.clone().lerp(bodyCoral, Math.min(1, t * 1.4));
      c.lerp(edgeCream, Math.max(0, t - 0.55) * 1.35);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    petalGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    petalGeo.computeVertexNormals();

    const petalMat = this.track(
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        roughness: 0.42,
        metalness: 0.04,
      })
    );

    for (let i = 0; i < 5; i++) {
      const pHolder = new THREE.Group();
      pHolder.rotation.z = (i / 5) * Math.PI * 2;
      const mesh = new THREE.Mesh(petalGeo, petalMat);
      mesh.rotation.x = -0.52;
      mesh.rotation.y = 0.24;
      pHolder.add(mesh);
      this.heroFlowerGroup.add(pHolder);
    }

    // Golden sunset stamen center
    const centerGeo = this.track(new THREE.SphereGeometry(0.08, 16, 12));
    centerGeo.scale(1, 1, 0.55);
    const centerMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xf7b955,
        emissive: 0x70340a,
        emissiveIntensity: 0.35,
        roughness: 0.35,
      })
    );
    const centerMesh = new THREE.Mesh(centerGeo, centerMat);
    centerMesh.position.z = 0.04;
    this.heroFlowerGroup.add(centerMesh);

    this.heroFlowerGroup.scale.setScalar(0.75);
    this.scene.add(this.heroFlowerGroup);

    // Spline path from open ocean -> dramatic close pass near camera -> landing cleanly beside open invitation on beach
    this.heroFlowerSpline = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.2, 2.3, 30.0),
      new THREE.Vector3(1.2, 2.8, 22.5),
      new THREE.Vector3(0.42, 3.25, 16.5), // Approaches camera closely!
      new THREE.Vector3(-1.45, 2.2, 10.2),
      new THREE.Vector3(-1.62, 0.54, 4.95), // Rests on sand clear of the open left spread
    ]);
  }

  /**
   * Builds 3D floating tropical flower petal particles drifting in coastal wind across depths.
   */
  private buildFloatingPetalParticles(): void {
    const count = this.isMobile ? 55 : 120;
    const petalGeo = this.track(new THREE.PlaneGeometry(0.14, 0.2, 2, 3));
    const pAttr = petalGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pAttr.count; i++) {
      const px = pAttr.getX(i);
      const py = pAttr.getY(i);
      pAttr.setZ(i, Math.sin(py * 14.0) * 0.02 - px * px * 0.9);
    }
    petalGeo.computeVertexNormals();

    const mat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
        roughness: 0.55,
        transparent: true,
        opacity: 0.88,
      })
    );

    this.petalMesh = new THREE.InstancedMesh(petalGeo, mat, count);
    const paletteChoices = [
      new THREE.Color(PALETTE.coral),
      new THREE.Color('#F7B5A5'),
      new THREE.Color(PALETTE.sunset),
      new THREE.Color('#FAF0DF'),
    ];

    for (let i = 0; i < count; i++) {
      const particle: PetalParticle = {
        x: (Math.random() - 0.5) * 28,
        y: 0.6 + Math.random() * 6.5,
        z: -8 + Math.random() * 44,
        vx: 0.28 + Math.random() * 0.45,
        vy: -0.08 - Math.random() * 0.14,
        vz: (Math.random() - 0.5) * 0.25,
        rx: Math.random() * Math.PI,
        ry: Math.random() * Math.PI,
        rz: Math.random() * Math.PI,
        spinX: (Math.random() - 0.5) * 1.4,
        spinY: (Math.random() - 0.5) * 1.6,
        scale: 0.65 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
      };
      this.petalData.push(particle);
      this.petalMesh.setColorAt(i, paletteChoices[i % paletteChoices.length]);
    }
    if (this.petalMesh.instanceColor) {
      this.petalMesh.instanceColor.needsUpdate = true;
    }
    this.scene.add(this.petalMesh);
  }

  /**
   * Paints crisp luxury stationery CanvasTextures for the 3D Bi-Fold Wedding Invitation Card.
   */
  private createCardTexture(type: 'cover' | 'left' | 'right'): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1400;
    const ctx = canvas.getContext('2d')!;

    // Handmade cotton-sand paper background
    const bgGrad = ctx.createLinearGradient(0, 0, 1024, 1400);
    bgGrad.addColorStop(0, '#FBF6EC');
    bgGrad.addColorStop(0.55, '#F2E5CF');
    bgGrad.addColorStop(1, '#EBD7B5');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1024, 1400);

    // Subtle cotton fiber specks
    for (let i = 0; i < 1800; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(180, 145, 96, 0.05)' : 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(Math.random() * 1024, Math.random() * 1400, 2, 1.5);
    }

    // Elegant double hairline border
    ctx.strokeStyle = '#C99862';
    ctx.lineWidth = 3;
    ctx.strokeRect(56, 56, 912, 1288);
    ctx.strokeStyle = 'rgba(49, 92, 72, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(74, 74, 876, 1252);

    if (type === 'cover') {
      // Botanical palm crest motif
      ctx.save();
      ctx.translate(512, 390);
      ctx.strokeStyle = PALETTE.palm;
      ctx.lineWidth = 3;
      for (let i = -5; i <= 5; i++) {
        ctx.save();
        ctx.rotate(i * 0.21);
        ctx.beginPath();
        ctx.moveTo(0, 40);
        ctx.quadraticCurveTo(18, -70, 0, -165 + Math.abs(i) * 14);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      ctx.fillStyle = PALETTE.palm;
      ctx.textAlign = 'center';
      ctx.font = '500 28px "Cinzel", Georgia, serif';
      ctx.fillText('YOU ARE CORDIALLY INVITED', 512, 540);

      ctx.fillStyle = '#1F9D9B';
      ctx.font = 'italic 68px "Cormorant Garamond", Georgia, serif';
      ctx.fillText('Paradise Found', 512, 650);

      ctx.fillStyle = PALETTE.palm;
      ctx.font = '500 32px "Cinzel", Georgia, serif';
      ctx.fillText('OUR FOREVER BEGINS HERE', 512, 718);

      // Coral & gold horizontal divider
      ctx.strokeStyle = PALETTE.coral;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(350, 770);
      ctx.lineTo(674, 770);
      ctx.stroke();

      ctx.fillStyle = '#5B4E3F';
      ctx.font = '400 26px "Cormorant Garamond", Georgia, serif';
      ctx.fillText('PLAYA CONCHAL · GUANACASTE · COSTA RICA', 512, 835);
      ctx.fillText('JUNE 12, 2027', 512, 882);

      // Wax seal circle painted beneath 3D seal
      ctx.fillStyle = PALETTE.coral;
      ctx.beginPath();
      ctx.arc(512, 1085, 76, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#D9725C';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = '#FFF5E8';
      ctx.font = '600 44px "Cinzel", Georgia, serif';
      ctx.fillText('C & J', 512, 1102);
    } else if (type === 'left') {
      // Soft coral floral corner accent
      ctx.fillStyle = 'rgba(239, 142, 121, 0.20)';
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.translate(512, 250);
        ctx.rotate((i * Math.PI * 2) / 5);
        ctx.beginPath();
        ctx.ellipse(0, -48, 28, 48, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = PALETTE.sunset;
      ctx.beginPath();
      ctx.arc(512, 250, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = PALETTE.palm;
      ctx.textAlign = 'center';
      ctx.font = '500 28px "Cinzel", Georgia, serif';
      ctx.fillText('TOGETHER WITH THEIR FAMILIES', 512, 430);

      ctx.fillStyle = '#38463E';
      ctx.font = 'italic 40px "Cormorant Garamond", Georgia, serif';
      ctx.fillText('Joyfully invite you to gather', 512, 530);
      ctx.fillText('beneath the palms for a weekend', 512, 588);
      ctx.fillText('of sunset vows, coastal music,', 512, 646);
      ctx.fillText('and celebration by the sea.', 512, 704);

      ctx.strokeStyle = '#C99862';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(390, 815);
      ctx.lineTo(634, 815);
      ctx.stroke();

      ctx.fillStyle = PALETTE.turquoise;
      ctx.font = '500 28px "Cinzel", Georgia, serif';
      ctx.fillText('WEEKEND FESTIVITIES', 512, 895);

      ctx.fillStyle = '#4A4338';
      ctx.font = '400 32px "Cormorant Garamond", Georgia, serif';
      ctx.fillText('Friday · Sunset Welcome Toast', 512, 970);
      ctx.fillText('Saturday · Beach Ceremony & Reception', 512, 1026);
      ctx.fillText('Sunday · Lagoon Brunch & Sail', 512, 1082);
    } else {
      // Right Inner Spread — Hero reveal of Couple's Names!
      ctx.fillStyle = PALETTE.turquoise;
      ctx.textAlign = 'center';
      ctx.font = '500 26px "Cinzel", Georgia, serif';
      ctx.fillText('PARADISE FOUND', 512, 235);

      ctx.fillStyle = PALETTE.palm;
      ctx.font = '600 108px "Cormorant Garamond", Georgia, serif';
      ctx.fillText('Camila', 512, 445);

      ctx.fillStyle = PALETTE.coral;
      ctx.font = 'italic 76px "Cormorant Garamond", Georgia, serif';
      ctx.fillText('&', 512, 540);

      ctx.fillStyle = PALETTE.palm;
      ctx.font = '600 108px "Cormorant Garamond", Georgia, serif';
      ctx.fillText('Julian', 512, 650);

      ctx.fillStyle = '#6A5B47';
      ctx.font = '400 30px "Cormorant Garamond", Georgia, serif';
      ctx.fillText('CAMILA REYES  ·  JULIAN MERCER', 512, 745);

      ctx.strokeStyle = PALETTE.sunset;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(340, 815);
      ctx.lineTo(684, 815);
      ctx.stroke();

      ctx.fillStyle = PALETTE.palm;
      ctx.font = '500 36px "Cinzel", Georgia, serif';
      ctx.fillText('SATURDAY, JUNE 12, 2027', 512, 905);

      ctx.fillStyle = '#4B443B';
      ctx.font = 'italic 34px "Cormorant Garamond", Georgia, serif';
      ctx.fillText('Five Fifteen in the Afternoon', 512, 965);

      ctx.fillStyle = PALETTE.turquoise;
      ctx.font = '500 28px "Cinzel", Georgia, serif';
      ctx.fillText('CASA DEL MAR SANCTUARY', 512, 1080);

      ctx.fillStyle = '#4A4338';
      ctx.font = '400 28px "Cormorant Garamond", Georgia, serif';
      ctx.fillText('Playa Conchal · Guanacaste, Costa Rica', 512, 1134);

      ctx.fillStyle = PALETTE.coral;
      ctx.font = 'italic 30px "Cormorant Garamond", Georgia, serif';
      ctx.fillText('Our Forever Begins Here', 512, 1235);
    }

    const texture = this.track(new THREE.CanvasTexture(canvas));
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }

  private buildInvitationCard(): void {
    const cardW = 1.18;
    const cardH = 1.62;
    const thick = 0.024;

    const coverTex = this.createCardTexture('cover');
    const leftTex = this.createCardTexture('left');
    const rightTex = this.createCardTexture('right');

    const paperEdgeMat = this.track(
      new THREE.MeshStandardMaterial({ color: 0xe6d3b3, roughness: 0.78 })
    );
    const coverMat = this.track(
      new THREE.MeshStandardMaterial({ map: coverTex, roughness: 0.56, metalness: 0.05 })
    );
    const leftMat = this.track(
      new THREE.MeshStandardMaterial({ map: leftTex, roughness: 0.62, metalness: 0.03 })
    );
    const rightMat = this.track(
      new THREE.MeshStandardMaterial({ map: rightTex, roughness: 0.62, metalness: 0.03 })
    );

    // Base (Right Panel)
    const baseGeo = this.track(new THREE.BoxGeometry(cardW, cardH, thick));
    const baseMaterials = [
      paperEdgeMat,
      paperEdgeMat,
      paperEdgeMat,
      paperEdgeMat,
      rightMat, // +Z face (inner right reveal)
      paperEdgeMat,
    ];
    const baseMesh = new THREE.Mesh(baseGeo, baseMaterials);
    this.cardRoot.add(baseMesh);

    // Front Cover / Inner Left Panel hinged along left spine (-cardW / 2)
    this.cardCoverPivot.position.set(-cardW / 2, 0, thick + 0.002);
    const coverGeo = this.track(new THREE.BoxGeometry(cardW, cardH, thick));
    // Shift geometry so left edge aligns with pivot X=0
    coverGeo.translate(cardW / 2, 0, 0);

    const coverMaterials = [
      paperEdgeMat,
      paperEdgeMat,
      paperEdgeMat,
      paperEdgeMat,
      coverMat, // +Z face (front cover)
      leftMat,  // -Z face (revealed inner left when hinged open!)
    ];
    const coverMesh = new THREE.Mesh(coverGeo, coverMaterials);
    this.cardCoverPivot.add(coverMesh);

    // Raised 3D Coral Wax Seal on front cover
    const sealGeo = this.track(new THREE.CylinderGeometry(0.11, 0.125, 0.025, 24));
    sealGeo.rotateX(Math.PI / 2);
    const sealMat = this.track(
      new THREE.MeshStandardMaterial({
        color: 0xef8e79,
        roughness: 0.36,
        metalness: 0.12,
      })
    );
    const sealMesh = new THREE.Mesh(sealGeo, sealMat);
    sealMesh.position.set(cardW / 2, -0.42, thick * 0.65);
    this.cardCoverPivot.add(sealMesh);

    this.cardRoot.add(this.cardCoverPivot);

    // Soft contact shadow decal beneath card on sand
    const shadowGeo = this.track(new THREE.PlaneGeometry(1.75, 2.0));
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = this.track(
      new THREE.MeshBasicMaterial({
        color: 0x423020,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      })
    );
    this.cardShadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.cardShadowMesh.position.set(0.05, 0.39, 4.35);
    this.scene.add(this.cardShadowMesh);

    // Place card resting on the Sandy Beige beach cove
    this.cardRoot.position.set(0.12, -0.9, 4.35);
    this.cardRoot.rotation.set(-0.62, 0.04, 0.02);
    this.scene.add(this.cardRoot);
  }

  public playIntro(): void {
    this.introTimeline?.kill();
    this.introActive = true;
    this.isCardOpen = false;

    this.introState.camX = 0;
    this.introState.camY = 3.1;
    this.introState.camZ = 42;
    this.introState.lookX = 0;
    this.introState.lookY = 1.6;
    this.introState.lookZ = -14;
    this.introState.flowerT = 0;
    this.introState.cardY = -0.9;
    this.introState.cardRaise = 0;
    this.cardOpenAmount.value = 0;

    this.callbacks.onPhaseChange?.('ocean');

    const tl = gsap.timeline({
      onComplete: () => {
        this.introActive = false;
        this.isCardOpen = true;
        this.callbacks.onPhaseChange?.('complete');
      },
    });

    // Phase 1 (0 - 2.6s): Low aerial glide above sparkling waves + floating flower approaches camera
    tl.to(
      this.introState,
      {
        camZ: 17.5,
        camY: 3.35,
        camX: 0.45,
        lookY: 1.45,
        lookZ: -2.0,
        flowerT: 0.62,
        duration: 2.5,
        ease: 'power2.inOut',
        onStart: () => this.callbacks.onPhaseChange?.('approach'),
      },
      0
    );

    // Phase 2 (2.4 - 4.4s): Sweep onto the beach cove; 3D invitation rises gently onto the sand
    tl.to(
      this.introState,
      {
        camX: 0.06,
        camY: 1.85,
        camZ: 7.45,
        lookX: -0.05,
        lookY: 1.05,
        lookZ: 4.3,
        flowerT: 1.0,
        duration: 2.1,
        ease: 'power3.inOut',
        onStart: () => this.callbacks.onPhaseChange?.('card'),
      },
      2.35
    );

    tl.to(
      this.introState,
      {
        cardY: 1.06,
        cardRaise: 1,
        duration: 1.5,
        ease: 'power3.out',
      },
      2.85
    );

    // Phase 3 (4.35 - 6.1s): Card lifts slightly and opens its cover to reveal Camila & Julian
    tl.to(
      this.cardOpenAmount,
      {
        value: 1,
        duration: 1.65,
        ease: 'power3.inOut',
        onStart: () => {
          this.isCardOpen = true;
          this.callbacks.onPhaseChange?.('revealed');
        },
      },
      4.35
    );

    // Responsive final framing so open bi-fold card sits cleanly above bottom hero dock on desktop & mobile
    const endCamZ = this.isMobile ? 10.6 : 8.15;
    const endCamY = this.isMobile ? 1.85 : 1.72;
    const endLookY = this.isMobile ? 0.52 : 0.68;

    tl.to(
      this.introState,
      {
        camX: -0.22,
        camY: endCamY,
        camZ: endCamZ,
        lookX: -0.22,
        lookY: endLookY,
        lookZ: 4.35,
        duration: 1.5,
        ease: 'power2.out',
      },
      4.45
    );

    this.introTimeline = tl;
  }

  public skipIntro(): void {
    if (!this.introActive && this.cardOpenAmount.value === 1) return;
    this.introTimeline?.kill();
    this.introActive = false;
    this.isCardOpen = true;
    this.introState.flowerT = 1;
    this.introState.cardY = 1.06;
    this.introState.cardRaise = 1;
    this.cardOpenAmount.value = 1;
    this.introState.camX = -0.22;
    this.introState.camY = this.isMobile ? 1.85 : 1.72;
    this.introState.camZ = this.isMobile ? 10.6 : 8.15;
    this.introState.lookX = -0.22;
    this.introState.lookY = this.isMobile ? 0.52 : 0.68;
    this.introState.lookZ = 4.35;
    this.callbacks.onPhaseChange?.('complete');
  }

  public toggleCard(): boolean {
    this.isCardOpen = !this.isCardOpen;
    gsap.to(this.cardOpenAmount, {
      value: this.isCardOpen ? 1 : 0,
      duration: 1.25,
      ease: 'power3.inOut',
    });
    return this.isCardOpen;
  }

  public setScrollProgress(progress: number): void {
    this.targetScrollProgress = THREE.MathUtils.clamp(progress, 0, 1);
  }

  public triggerWaveImpulse(strength = 0.7): void {
    this.waveBoostTarget = Math.max(this.waveBoostTarget, strength);
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    this.renderer.domElement.addEventListener('click', this.handleCanvasClick);
    document.addEventListener('visibilitychange', this.handleVisibility);
  }

  private handleResize = (): void => {
    if (this.isDisposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.isMobile = w < 768;
    this.camera.aspect = w / h;
    this.camera.fov = this.isMobile ? 54 : 46;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2));
    this.renderer.setSize(w, h);
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = -(e.clientY / window.innerHeight) * 2 + 1;
    this.pointerNdc.set(nx, ny);
    this.pointerWorldOffset.x = nx;
    this.pointerWorldOffset.y = ny;
  };

  private handleCanvasClick = (): void => {
    if (this.scrollProgress > 0.14) return;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObject(this.cardRoot, true);
    if (hits.length > 0) {
      this.toggleCard();
      this.callbacks.onCardClick?.();
    }
  };

  private handleVisibility = (): void => {
    this.isPaused = document.hidden;
    if (!this.isPaused) {
      this.clock.getDelta();
    }
  };

  private startLoop(): void {
    const tick = (): void => {
      if (this.isDisposed) return;
      this.rafId = requestAnimationFrame(tick);
      if (this.isPaused) return;

      const dt = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.getElapsedTime();

      this.updateScene(elapsed, dt);
      this.renderer.render(this.scene, this.camera);
    };
    tick();
  }

  private updateScene(elapsed: number, dt: number): void {
    // Smooth scroll interpolation
    const prevScroll = this.scrollProgress;
    this.scrollProgress = THREE.MathUtils.lerp(this.scrollProgress, this.targetScrollProgress, 0.085);
    const scrollDelta = Math.abs(this.scrollProgress - prevScroll);
    this.waveBoostTarget = Math.max(0, this.waveBoostTarget - dt * 0.9);
    const waveBoost = THREE.MathUtils.clamp(this.waveBoostTarget + scrollDelta * 32, 0, 1.0);

    // Update sky & ocean time & sunset progression (closing sunset deepens at bottom of page)
    const sunsetProgression = THREE.MathUtils.smoothstep(this.scrollProgress, 0.25, 0.96);
    const sunElev = THREE.MathUtils.lerp(0.24, 0.032, sunsetProgression);
    const sunAzim = THREE.MathUtils.lerp(-0.18, 0.02, sunsetProgression);
    const sunDir = new THREE.Vector3(sunAzim, sunElev, -0.96).normalize();

    this.skyUniforms.uTime.value = elapsed;
    this.skyUniforms.uSunDir.value.copy(sunDir);
    this.skyUniforms.uSunsetProgress.value = 0.16 + sunsetProgression * 0.84;

    this.oceanUniforms.uTime.value = elapsed;
    this.oceanUniforms.uSunDir.value.copy(sunDir);
    this.oceanUniforms.uSunsetProgress.value = 0.16 + sunsetProgression * 0.84;
    this.oceanUniforms.uWaveBoost.value = waveBoost;

    this.sunLight.position.copy(sunDir).multiplyScalar(60);
    this.sunLight.color.setHSL(0.075 - sunsetProgression * 0.03, 0.88, 0.72 - sunsetProgression * 0.1);
    this.sunLight.intensity = 2.35 - sunsetProgression * 0.45;

    // Palm fronds wind animation
    for (const f of this.fronds) {
      const sway = Math.sin(elapsed * f.speed + f.phase) * f.amp;
      const twist = Math.cos(elapsed * (f.speed * 0.7) + f.phase) * f.amp * 0.5;
      f.pivot.rotation.x = f.baseRotX + sway;
      f.pivot.rotation.z = f.baseRotZ + twist;
    }

    for (const f of this.foregroundFronds) {
      const sway = Math.sin(elapsed * f.speed + f.phase) * f.amp;
      f.pivot.rotation.x = f.baseRotX + sway;
      f.pivot.rotation.z = f.baseRotZ + sway * 0.6;
    }
    this.foregroundGroup.position.x = THREE.MathUtils.lerp(
      this.foregroundGroup.position.x,
      -this.pointerWorldOffset.x * 0.09,
      0.06
    );

    // Floating Hero Tropical Flower along its spline
    const fT = THREE.MathUtils.clamp(this.introState.flowerT, 0, 1);
    const flowerPos = this.heroFlowerSpline.getPointAt(fT);
    const bob = Math.sin(elapsed * 1.9) * 0.045;
    this.heroFlowerGroup.position.set(flowerPos.x, flowerPos.y + bob * (1 - fT * 0.75), flowerPos.z);
    if (fT < 0.99) {
      this.heroFlowerGroup.rotation.set(
        0.35 + Math.sin(elapsed * 1.8) * 0.25,
        elapsed * 1.35,
        Math.cos(elapsed * 1.4) * 0.22
      );
    } else {
      // Gently resting angled beside the card on the sand
      this.heroFlowerGroup.rotation.set(-0.78, 0.35 + Math.sin(elapsed * 0.8) * 0.05, 0.15);
    }

    // Floating flower petal particles
    for (let i = 0; i < this.petalData.length; i++) {
      const p = this.petalData[i];
      p.x += (p.vx + Math.sin(elapsed * 0.7 + p.phase) * 0.22) * dt;
      p.y += (p.vy + Math.cos(elapsed * 1.1 + p.phase) * 0.08) * dt;
      p.z += (p.vz + Math.sin(elapsed * 0.5 + p.phase) * 0.12) * dt;
      p.rx += p.spinX * dt;
      p.ry += p.spinY * dt;

      if (p.y < 0.2 || p.x > 16) {
        p.x = -14 - Math.random() * 4;
        p.y = 2.6 + Math.random() * 5.0;
        p.z = -5 + Math.random() * 34;
      }

      this.dummyObj.position.set(p.x, p.y, p.z);
      this.dummyObj.rotation.set(p.rx, p.ry, p.rz);
      this.dummyObj.scale.setScalar(p.scale);
      this.dummyObj.updateMatrix();
      this.petalMesh.setMatrixAt(i, this.dummyObj.matrix);
    }
    this.petalMesh.instanceMatrix.needsUpdate = true;

    // 3D Bi-fold Invitation Card positioning, cover hinge, and subtle hover tilt
    const openAngle = -this.cardOpenAmount.value * Math.PI * 0.88;
    this.cardCoverPivot.rotation.y = openAngle;

    this.cardHoverTilt.x = THREE.MathUtils.lerp(this.cardHoverTilt.x, this.pointerWorldOffset.y * 0.06, 0.06);
    this.cardHoverTilt.y = THREE.MathUtils.lerp(this.cardHoverTilt.y, this.pointerWorldOffset.x * 0.08, 0.06);

    const cardScrollHide = THREE.MathUtils.smoothstep(this.scrollProgress, 0.04, 0.22);
    const cardFloat = Math.sin(elapsed * 1.35) * 0.025 * this.introState.cardRaise;

    this.cardRoot.position.set(
      0.12 + this.cardOpenAmount.value * 0.18,
      this.introState.cardY + cardFloat - cardScrollHide * 2.4,
      4.35
    );
    this.cardRoot.rotation.set(
      -0.62 + this.cardOpenAmount.value * 0.34 + this.cardHoverTilt.x,
      0.04 + this.cardOpenAmount.value * 0.14 + this.cardHoverTilt.y,
      0.02
    );
    this.cardShadowMesh.position.y = 0.39;
    (this.cardShadowMesh.material as THREE.MeshBasicMaterial).opacity =
      0.24 * this.introState.cardRaise * (1 - cardScrollHide);
    this.cardSpotLight.intensity = 1.45 * (1 - cardScrollHide);

    // Camera Placement: Intro vs Scroll-Driven Coastal Depth Journey
    if (this.introActive) {
      const px = this.pointerWorldOffset.x * 0.16;
      const py = this.pointerWorldOffset.y * 0.1;
      this.camera.position.set(this.introState.camX + px, this.introState.camY + py, this.introState.camZ);
      this.camera.lookAt(this.introState.lookX, this.introState.lookY, this.introState.lookZ);
    } else {
      const p = this.scrollProgress;
      // Smooth coastal depth-based journey:
      // 0.0 -> Hero beach & card close-up
      // 0.2 -> Rises smoothly above palm shoreline
      // 0.5 -> Sweeps gently out over turquoise swells
      // 1.0 -> Closing Sunset Scene facing the glowing horizon!
      const heroBlend = THREE.MathUtils.smoothstep(p, 0.0, 0.16);
      const closingBlend = THREE.MathUtils.smoothstep(p, 0.78, 1.0);

      const heroCamX = -0.22;
      const heroCamY = this.isMobile ? 1.85 : 1.72;
      const heroCamZ = this.isMobile ? 10.6 : 8.15;
      const heroLookY = this.isMobile ? 0.52 : 0.68;

      const camX = THREE.MathUtils.lerp(heroCamX, Math.sin(p * Math.PI * 1.4) * 3.8, heroBlend) * (1 - closingBlend * 0.7);
      const camY =
        THREE.MathUtils.lerp(heroCamY, 4.4, heroBlend) -
        closingBlend * 1.7 +
        Math.sin(elapsed * 0.55) * 0.08;
      const camZ =
        THREE.MathUtils.lerp(heroCamZ, 13.5, heroBlend) -
        p * 8.0 +
        closingBlend * 2.5;

      const lookX = THREE.MathUtils.lerp(-0.22, Math.sin(p * Math.PI) * 1.6, heroBlend) * (1 - closingBlend);
      const lookY = THREE.MathUtils.lerp(heroLookY, 1.55, heroBlend) - closingBlend * 0.35;
      const lookZ = THREE.MathUtils.lerp(4.35, -18.0, heroBlend) - closingBlend * 22.0;

      const px = this.pointerWorldOffset.x * 0.24;
      const py = this.pointerWorldOffset.y * 0.14;

      this.camera.position.set(camX + px, camY + py, camZ);
      this.camera.lookAt(lookX, lookY, lookZ);
    }
  }

  public dispose(): void {
    this.isDisposed = true;
    this.introTimeline?.kill();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('click', this.handleCanvasClick);
    document.removeEventListener('visibilitychange', this.handleVisibility);

    for (const d of this.disposables) {
      d.dispose();
    }
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
