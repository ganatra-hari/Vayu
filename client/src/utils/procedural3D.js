import * as THREE from 'three';

export function buildProceduralModel(slug) {
  const group = new THREE.Group();

  if (slug === 'esc') {
    const pcbMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.35, roughness: 0.45 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.9, roughness: 0.2 });
    const mosfetMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.4 });
    const mlccMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.4, roughness: 0.35 });
    const silverMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.2 });

    // Main 4-in-1 ESC PCB
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 2.0), pcbMat);
    group.add(pcb);

    // 4x3 Gold motor solder pads on left & right edges
    for (const side of [-1, 1]) {
      for (const zOff of [-0.68, -0.5, -0.32, 0.32, 0.5, 0.68]) {
        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.115, 0.11), goldMat);
        pad.position.set(side * 1.0, 0, zOff);
        group.add(pad);
      }
      // Dual MOSFET banks
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 2; c++) {
          const fet = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.18), mosfetMat);
          fet.position.set(side * (0.55 + c * 0.24), 0.08, -0.62 + r * 0.25);
          group.add(fet);
        }
      }
    }

    // Central MLCC ripple-suppression capacitor array
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.18), mlccMat);
        cap.position.set(-0.18 + c * 0.18, 0.09, -0.36 + r * 0.24);
        group.add(cap);
      }
    }

    // Battery +/- gold tabs
    for (const xOff of [-0.22, 0.22]) {
      const bat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.115, 0.26), goldMat);
      bat.position.set(xOff, 0, 1.02);
      group.add(bat);
    }

    // JST 8-pin FC connector
    const jst = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.2), silverMat);
    jst.position.set(0, 0.11, -0.82);
    group.add(jst);

    return group;
  }

  if (slug === 'motor') {
    const aluMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.82, roughness: 0.28 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0x1d5fd2, metalness: 0.7, roughness: 0.3 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, metalness: 0.85, roughness: 0.25 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.15 });

    // Base stator mount
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.92, 0.18, 32), aluMat);
    base.position.y = -0.55;
    group.add(base);

    // Copper windings ring
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 12), copperMat);
      coil.position.set(Math.cos(a) * 0.56, -0.22, Math.sin(a) * 0.56);
      group.add(coil);
    }

    // CNC Rotor Bell
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.75, 36, 1, true), aluMat);
    bell.position.y = 0.05;
    group.add(bell);

    const bellTop = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.95, 0.18, 36), accentMat);
    bellTop.position.y = 0.5;
    group.add(bellTop);

    // Prop Shaft
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.75, 20), steelMat);
    shaft.position.y = 0.85;
    group.add(shaft);

    return group;
  }

  if (slug === 'gnss') {
    const pcbMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.35, roughness: 0.5 });
    const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.1, roughness: 0.4 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.2 });
    const shieldMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });

    // 45x45mm PCB
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 1.8), pcbMat);
    group.add(pcb);

    // Ceramic Patch Antenna
    const patch = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 1.1), ceramicMat);
    patch.position.y = 0.17;
    group.add(patch);

    const patchFeed = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.28, 16), goldMat);
    patchFeed.position.set(0.18, 0.18, 0);
    group.add(patchFeed);

    // Underside RF Shield + RM3100 Compass IC
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 0.75), shieldMat);
    shield.position.set(-0.2, -0.12, 0);
    group.add(shield);

    const ic = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.32), pcbMat);
    ic.position.set(0.5, -0.09, 0.45);
    group.add(ic);

    return group;
  }

  if (slug === 'thrustlink') {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.35 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.2 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0x1d5fd2, metalness: 0.5, roughness: 0.4 });
    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, metalness: 0.6, roughness: 0.3 });

    // Base plate
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 1.2), frameMat);
    base.position.y = -0.45;
    group.add(base);

    // Vertical load-cell tower
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.95, 0.35), railMat);
    tower.position.set(-0.55, 0.05, 0);
    group.add(tower);

    // Thrust arm
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.26), accentMat);
    arm.position.set(0.05, 0.42, 0);
    group.add(arm);

    // Test motor mount
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.3, 24), orangeMat);
    motor.rotation.z = Math.PI / 2;
    motor.position.set(0.75, 0.42, 0);
    group.add(motor);

    // SCADA sensor box
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.32, 0.75), frameMat);
    box.position.set(-0.6, -0.22, 0);
    group.add(box);

    return group;
  }

  return null;
}
