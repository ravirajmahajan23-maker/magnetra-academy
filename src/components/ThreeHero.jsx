
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function ThreeHero({
  compact = false,
  variant = 'overview',
}) {
  const mountRef = useRef(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x07111f, 0.055);

    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(6, 4.2, 9);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    mount.appendChild(renderer.domElement);

    // LIGHTING
    scene.add(
      new THREE.HemisphereLight(0xb8eaff, 0x07101c, 2)
    );

    const keyLight = new THREE.DirectionalLight(0xd9f4ff, 3);
    keyLight.position.set(4, 7, 5);
    scene.add(keyLight);

    const cyanLight = new THREE.PointLight(0x20c8ff, 25, 14);
    cyanLight.position.set(-3, 2, 3);
    scene.add(cyanLight);

    const copperLight = new THREE.PointLight(0xff8c45, 16, 12);
    copperLight.position.set(3, 1, -3);
    scene.add(copperLight);

    const machine = new THREE.Group();
    scene.add(machine);

    // MATERIALS
    const steel = new THREE.MeshStandardMaterial({
      color: 0x9baebb,
      metalness: 0.85,
      roughness: 0.3,
    });

    const darkSteel = new THREE.MeshStandardMaterial({
      color: 0x344b60,
      metalness: 0.8,
      roughness: 0.32,
    });

    const tankMat = new THREE.MeshStandardMaterial({
      color: 0x526b7d,
      metalness: 0.78,
      roughness: 0.3,
    });

    const copper = new THREE.MeshStandardMaterial({
      color: 0xc8753d,
      metalness: 0.78,
      roughness: 0.25,
      emissive: 0x3a1404,
      emissiveIntensity: 0.3,
    });

    const blue = new THREE.MeshStandardMaterial({
      color: 0x20a9d0,
      metalness: 0.7,
      roughness: 0.25,
      emissive: 0x062a3a,
      emissiveIntensity: 0.35,
    });

    const insulator = new THREE.MeshStandardMaterial({
      color: 0xd7e5ed,
      metalness: 0.25,
      roughness: 0.3,
    });

    const black = new THREE.MeshStandardMaterial({
      color: 0x172b3b,
      metalness: 0.75,
      roughness: 0.35,
    });

    // BASIC MODEL HELPERS
    function addBox(parent, size, position, material) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(...size),
        material
      );
      mesh.position.set(...position);
      parent.add(mesh);
      return mesh;
    }

    function addCylinder(
      parent,
      radiusTop,
      radiusBottom,
      height,
      position,
      material,
      segments = 24
    ) {
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(
          radiusTop,
          radiusBottom,
          height,
          segments
        ),
        material
      );
      mesh.position.set(...position);
      parent.add(mesh);
      return mesh;
    }

    function addCoil(parent, x, y, z, radius, material, turns = 10) {
      for (let i = 0; i < turns; i++) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(radius, 0.045, 10, 48),
          material
        );

        ring.rotation.x = Math.PI / 2;
        ring.position.set(
          x,
          y + (i - (turns - 1) / 2) * 0.12,
          z
        );

        parent.add(ring);
      }
    }

    // TRANSFORMER CORE
    function addCore(parent, yOffset = 0, zOffset = 0) {
      const parts = [
        { p: [-1.05, 0, 0], s: [0.38, 2.8, 0.5] },
        { p: [1.05, 0, 0], s: [0.38, 2.8, 0.5] },
        { p: [0, 1.21, 0], s: [2.48, 0.38, 0.5] },
        { p: [0, -1.21, 0], s: [2.48, 0.38, 0.5] },
      ];

      parts.forEach((part, index) => {
        addBox(
          parent,
          part.s,
          [part.p[0], part.p[1] + yOffset, part.p[2] + zOffset],
          index % 2 ? steel : darkSteel
        );
      });
    }

    // INSULATOR AND BUSHING
    function addBushing(parent, x, y, z, material = insulator) {
      addCylinder(parent, 0.13, 0.17, 0.55, [x, y, z], material);

      for (let i = 0; i < 4; i++) {
        addCylinder(
          parent,
          0.23 - i * 0.018,
          0.23 - i * 0.018,
          0.055,
          [x, y - 0.15 + i * 0.1, z],
          material
        );
      }

      addCylinder(
        parent,
        0.12,
        0.12,
        0.12,
        [x, y + 0.32, z],
        copper
      );
    }

    // MODEL 1: COMPLETE POWER TRANSFORMER
    function buildOverview() {
      // Main tank
      addBox(machine, [3.5, 2.35, 2.15], [0, 0, 0], tankMat);

      // Front tank panel
      addBox(machine, [3.1, 1.9, 0.045], [0, 0, 1.1], darkSteel);

      // Top cover
      addBox(machine, [3.8, 0.16, 2.4], [0, 1.25, 0], steel);

      // Bottom frame
      addBox(machine, [3.9, 0.2, 2.5], [0, -1.28, 0], darkSteel);

      // Side radiators
      for (let side = -1; side <= 1; side += 2) {
        for (let i = 0; i < 8; i++) {
          addBox(
            machine,
            [0.16, 1.85, 0.35],
            [side * 1.88, 0, -0.75 + i * 0.21],
            steel
          );
        }

        // Radiator connecting pipes
        addCylinder(
          machine,
          0.09,
          0.09,
          1.1,
          [side * 1.85, 0.85, 0],
          copper
        );
      }

      // Conservator tank
      addCylinder(
        machine,
        0.38,
        0.38,
        2.2,
        [0, 2.05, -0.25],
        tankMat
      ).rotation.z = Math.PI / 2;

      // Conservator supports
      [-0.65, 0.65].forEach((x) => {
        addBox(machine, [0.12, 0.65, 0.12], [x, 1.65, -0.25], steel);
      });

      // Bushings
      [-0.95, 0, 0.95].forEach((x, i) => {
        addBushing(machine, x, 1.72, 0.35, i === 1 ? blue : insulator);
      });

      // Terminal connections
      [-0.95, 0, 0.95].forEach((x) => {
        addCylinder(
          machine,
          0.045,
          0.045,
          0.55,
          [x, 2.15, 0.35],
          copper
        );
      });

      // Inspection panel
      addBox(machine, [0.8, 0.55, 0.08], [0.8, 0.15, 1.14], black);

      // Oil level window
      const windowMat = new THREE.MeshStandardMaterial({
        color: 0x27b7dd,
        emissive: 0x07506a,
        emissiveIntensity: 0.5,
        metalness: 0.3,
        roughness: 0.2,
      });

      addBox(machine, [0.42, 0.28, 0.04], [0.8, 0.15, 1.2], windowMat);

      // Base and wheels
      addBox(machine, [4.1, 0.18, 2.65], [0, -1.48, 0], darkSteel);

      [-1.35, 1.35].forEach((x) => {
        [-0.85, 0.85].forEach((z) => {
          const wheel = new THREE.Mesh(
            new THREE.CylinderGeometry(0.22, 0.22, 0.16, 24),
            black
          );
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(x, -1.7, z);
          machine.add(wheel);
        });
      });

      // Small tank bolts
      for (let i = 0; i < 6; i++) {
        addCylinder(
          machine,
          0.045,
          0.045,
          0.07,
          [-1.35 + i * 0.54, 1.35, 1.1],
          steel
        );
      }

      machine.scale.setScalar(0.85);
    }

    // MODEL 2: THEORY - CORE, WINDINGS AND FLUX
    let fluxGroup = null;

    function buildTheory() {
      addCore(machine);

      // Primary winding
      addCoil(machine, -1.05, 0, 0.05, 0.52, copper, 12);

      // Secondary winding
      addCoil(machine, 1.05, 0, 0.05, 0.52, blue, 12);

      // Winding supports
      [-1.05, 1.05].forEach((x) => {
        addBox(machine, [0.85, 0.1, 0.9], [x, -1.5, 0], black);
        addBox(machine, [0.85, 0.1, 0.9], [x, 1.5, 0], black);
      });

      // Terminal bushings
      addBushing(machine, -1.05, 1.8, 0, copper);
      addBushing(machine, 1.05, 1.8, 0, blue);

      // Magnetic flux representation
      fluxGroup = new THREE.Group();
      machine.add(fluxGroup);

      const fluxMaterial = new THREE.MeshBasicMaterial({
        color: 0x36caff,
        transparent: true,
        opacity: 0.6,
      });

      for (let i = 0; i < 4; i++) {
        const curve = new THREE.EllipseCurve(
          0,
          0,
          1.55 + i * 0.12,
          1.75 + i * 0.12,
          0,
          Math.PI * 2,
          false,
          0
        );

        const points = curve.getPoints(100).map(
          (point) => new THREE.Vector3(point.x, point.y, 0.3)
        );

        const geometry = new THREE.BufferGeometry().setFromPoints(points);

        const line = new THREE.Line(
          geometry,
          fluxMaterial.clone()
        );

        fluxGroup.add(line);
      }

      addBox(machine, [3.5, 0.15, 1.2], [0, -1.8, 0], darkSteel);
      machine.scale.setScalar(0.9);
    }

    // MODEL 3: EXPLODED TRANSFORMER CONSTRUCTION
    function buildConstruction() {
      // Bottom support frame
      addBox(machine, [3.5, 0.18, 1.7], [0, -2.1, 0], darkSteel);

      // Bottom core yoke
      addBox(machine, [2.8, 0.32, 0.55], [0, -1.45, 0], steel);

      // Core limbs
      addBox(machine, [0.38, 2.1, 0.55], [-1.05, 0.05, 0], steel);
      addBox(machine, [0.38, 2.1, 0.55], [1.05, 0.05, 0], darkSteel);

      // Upper core yoke
      addBox(machine, [2.8, 0.32, 0.55], [0, 1.55, 0], steel);

      // Windings - separated from core for visibility
      addCoil(machine, -1.05, 0.05, 0.08, 0.58, copper, 10);
      addCoil(machine, 1.05, 0.05, 0.08, 0.58, blue, 10);

      // Clamping plates
      addBox(machine, [3.15, 0.16, 0.85], [0, 2.25, 0], steel);
      addBox(machine, [3.15, 0.16, 0.85], [0, -2.4, 0], steel);

      // Tie rods
      [-1.35, 1.35].forEach((x) => {
        addCylinder(machine, 0.055, 0.055, 4.4, [x, -0.05, -0.48], copper);
      });

      // Tank shown behind the assembly
      const transparentTank = new THREE.MeshStandardMaterial({
        color: 0x2585a8,
        metalness: 0.55,
        roughness: 0.3,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      });

      const tank = new THREE.Mesh(
        new THREE.BoxGeometry(4.1, 4.5, 2.1),
        transparentTank
      );
      tank.position.set(0, -0.05, -0.65);
      machine.add(tank);

      // Top cover
      addBox(machine, [4.3, 0.18, 2.3], [0, 2.95, -0.65], darkSteel);

      // Bushings
      addBushing(machine, -0.85, 3.4, -0.25, copper);
      addBushing(machine, 0, 3.4, -0.25, insulator);
      addBushing(machine, 0.85, 3.4, -0.25, blue);

      // Radiator panels
      for (let i = 0; i < 7; i++) {
        addBox(
          machine,
          [0.12, 2.6, 0.38],
          [2.2, -0.1, -1.3 + i * 0.4],
          steel
        );
      }

      machine.scale.setScalar(0.72);
    }

    // SELECT MODEL
    if (variant === 'theory') {
      buildTheory();
    } else if (variant === 'construction') {
      buildConstruction();
    } else {
      buildOverview();
    }

    // PLATFORM AND FLOOR
    const platform = new THREE.Mesh(
      new THREE.CylinderGeometry(3.1, 3.1, 0.09, 96),
      new THREE.MeshStandardMaterial({
        color: 0x102c40,
        metalness: 0.7,
        roughness: 0.32,
      })
    );

    platform.position.y = -2.65;
    scene.add(platform);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(3.0, 0.018, 8, 120),
      new THREE.MeshBasicMaterial({
        color: 0x1a9bce,
        transparent: true,
        opacity: 0.6,
      })
    );

    halo.rotation.x = Math.PI / 2;
    halo.position.y = -2.58;
    scene.add(halo);

    const floorGrid = new THREE.GridHelper(
      18,
      36,
      0x18506b,
      0x15344b
    );

    floorGrid.position.y = -2.72;
    floorGrid.material.transparent = true;
    floorGrid.material.opacity = 0.23;
    scene.add(floorGrid);

    // PARTICLES
    const particlesGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(140 * 3);

    for (let i = 0; i < 140; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 11;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 7;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 7;
    }

    particlesGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(positions, 3)
    );

    const particles = new THREE.Points(
      particlesGeometry,
      new THREE.PointsMaterial({
        color: 0x48cfff,
        size: 0.025,
        transparent: true,
        opacity: 0.65,
      })
    );

    scene.add(particles);

    // POINTER MOVEMENT
    let pointerX = 0;
    let pointerY = 0;
    let frame = 0;

    const onPointerMove = (event) => {
      const rect = mount.getBoundingClientRect();

      pointerX =
        ((event.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 0.55;

      pointerY =
        ((event.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 0.2;
    };

    mount.addEventListener('pointermove', onPointerMove);

    // RESPONSIVE RESIZING
    const resize = () => {
      const width = Math.max(mount.clientWidth, 1);
      const height = Math.max(mount.clientHeight, 1);

      camera.aspect = width / height;
      camera.updateProjectionMatrix();

      renderer.setSize(width, height, false);
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(mount);
    resize();

    // ANIMATION
    const animate = () => {
      frame = requestAnimationFrame(animate);

      const time = performance.now() * 0.00035;

      machine.rotation.y +=
        (pointerX + Math.sin(time) * 0.12 - machine.rotation.y) * 0.018;

      machine.rotation.x +=
        (pointerY - machine.rotation.x) * 0.018;

      machine.position.y = Math.sin(time * 2.2) * 0.035;

      particles.rotation.y = time * 0.2;

      // Theory flux animation only
      if (fluxGroup) {
        fluxGroup.rotation.y = Math.sin(time * 2) * 0.08;
      }

      renderer.render(scene, camera);
    };

    animate();

    // CLEANUP
    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      mount.removeEventListener('pointermove', onPointerMove);

      scene.traverse((object) => {
        if (object.geometry) {
          object.geometry.dispose();
        }

        if (object.material) {
          if (Array.isArray(object.material)) {
            object.material.forEach((material) => material.dispose());
          } else {
            object.material.dispose();
          }
        }
      });

      renderer.dispose();

      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [variant]);

  return (
    <div
      className={`three-hero ${compact ? 'compact' : ''}`}
      ref={mountRef}
      aria-label={`Three-dimensional transformer ${variant} model`}
    />
  );
}
