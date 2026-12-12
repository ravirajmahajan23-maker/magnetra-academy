import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function ThreeHero({ compact = false }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x07111f, 0.075);
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(5.4, 3.4, 8.6);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xb8eaff, 0x07101c, 2.0));
    const keyLight = new THREE.DirectionalLight(0xd9f4ff, 3.2);
    keyLight.position.set(4, 7, 5);
    scene.add(keyLight);
    const cyanLight = new THREE.PointLight(0x20c8ff, 24, 12);
    cyanLight.position.set(-3, 1.7, 2.7);
    scene.add(cyanLight);
    const copperLight = new THREE.PointLight(0xff8c45, 15, 10);
    copperLight.position.set(3, 1.1, -2.5);
    scene.add(copperLight);

    const machine = new THREE.Group();
    scene.add(machine);

    const coreMat = new THREE.MeshStandardMaterial({ color: 0x9baebb, metalness: 0.88, roughness: 0.27 });
    const coreDark = new THREE.MeshStandardMaterial({ color: 0x526779, metalness: 0.84, roughness: 0.3 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xc8753d, metalness: 0.78, roughness: 0.24, emissive: 0x3a1404, emissiveIntensity: 0.35 });
    const blueMat = new THREE.MeshStandardMaterial({ color: 0x2aa9cf, metalness: 0.68, roughness: 0.24, emissive: 0x062a3a, emissiveIntensity: 0.45 });
    const insulatorMat = new THREE.MeshStandardMaterial({ color: 0xd7e5ed, metalness: 0.25, roughness: 0.32 });

    // Laminated transformer core: two limbs and two yokes.
    const coreParts = [
      { p: [-1.15, 0, 0], s: [0.42, 3.45, 0.52] },
      { p: [1.15, 0, 0], s: [0.42, 3.45, 0.52] },
      { p: [0, 1.52, 0], s: [2.72, 0.42, 0.52] },
      { p: [0, -1.52, 0], s: [2.72, 0.42, 0.52] },
    ];
    coreParts.forEach(({ p, s }, i) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...s), i % 2 ? coreMat : coreDark);
      mesh.position.set(...p);
      machine.add(mesh);
    });

    // Fine front laminations make the core read as stacked electrical steel.
    for (let i = 0; i < 9; i++) {
      const z = 0.285 + i * 0.012;
      const lineMat = new THREE.MeshStandardMaterial({ color: i % 2 ? 0xc4d2da : 0x738c9c, metalness: 0.9, roughness: 0.3 });
      const left = new THREE.Mesh(new THREE.BoxGeometry(0.38, 3.35, 0.008), lineMat);
      left.position.set(-1.15, 0, z);
      machine.add(left);
      const right = left.clone(); right.position.x = 1.15; machine.add(right);
    }

    // Primary and secondary windings around the two core limbs.
    function addCoil(x, yOffset, radius, tube, material, count) {
      for (let i = 0; i < count; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 10, 48), material);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(x, yOffset + (i - (count - 1) / 2) * 0.115, 0.02);
        machine.add(ring);
      }
    }
    addCoil(-1.15, -0.02, 0.54, 0.055, copperMat, 11);
    addCoil(1.15, -0.02, 0.54, 0.055, blueMat, 11);

    // Terminal insulators and top connectors.
    [-1.15, 1.15].forEach((x, index) => {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.58, 24), insulatorMat);
      stem.position.set(x, 2.03, 0);
      machine.add(stem);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.11, 24), index ? blueMat : copperMat);
      cap.position.set(x, 2.37, 0);
      machine.add(cap);
      for (let j = 0; j < 3; j++) {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.25 - j * 0.025, 0.25 - j * 0.025, 0.055, 24), insulatorMat);
        disc.position.set(x, 1.85 + j * 0.14, 0);
        machine.add(disc);
      }
    });

    const base = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.16, 1.35), coreDark);
    base.position.y = -1.86;
    machine.add(base);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(2.55, 0.012, 6, 120),
      new THREE.MeshBasicMaterial({ color: 0x1a9bce, transparent: true, opacity: 0.55 }),
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = -2.0;
    machine.add(halo);

    const floorGrid = new THREE.GridHelper(16, 34, 0x18506b, 0x15344b);
    floorGrid.position.y = -2.02;
    floorGrid.material.transparent = true;
    floorGrid.material.opacity = 0.25;
    scene.add(floorGrid);

    const particlesGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(180 * 3);
    for (let i = 0; i < 180; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 11;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 7;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 7;
    }
    particlesGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particles = new THREE.Points(particlesGeometry, new THREE.PointsMaterial({ color: 0x48cfff, size: 0.025, transparent: true, opacity: 0.68 }));
    scene.add(particles);

    let pointerX = 0;
    let pointerY = 0;
    let frame = 0;
    const onPointerMove = (event) => {
      const rect = mount.getBoundingClientRect();
      pointerX = ((event.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 0.6;
      pointerY = ((event.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 0.25;
    };
    mount.addEventListener('pointermove', onPointerMove);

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

    const animate = () => {
      frame = requestAnimationFrame(animate);
      const time = performance.now() * 0.00035;
      machine.rotation.y += (pointerX + Math.sin(time) * 0.12 - machine.rotation.y) * 0.018;
      machine.rotation.x += (pointerY - machine.rotation.x) * 0.018;
      machine.position.y = Math.sin(time * 2.2) * 0.055;
      particles.rotation.y = time * 0.24;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      mount.removeEventListener('pointermove', onPointerMove);
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
          else object.material.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
    };
  }, []);

  return <div className={`three-hero ${compact ? 'compact' : ''}`} ref={mountRef} aria-label="Animated three-dimensional transformer model" />;
}
