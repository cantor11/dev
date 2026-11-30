import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { alignBetween, chainRotation, chamferBox, chamferPrism, faceted, offsetAlong } from './modelKit.mjs';

/**
 * Station models. Every builder receives a ModelBuilder and adds named parts
 * in model space (y = 0 is the floor, the plinth deck top is DECK_TOP).
 * Content follows the CV in public/cv/Junior_Cantor_CV.pdf; run
 * `npm run assets:audit` after any change to catch collisions and floating
 * parts.
 */

const DECK_TOP = 0.1825;

function addArchitecturalPlinth(m, prefix, radius, trimMat = 'satinCopper') {
  m.add(`${prefix}_base`, chamferPrism(radius, radius + 0.14, 0.14, 8, 0.022), 'basaltPlinth', {
    position: [0, 0.07, 0],
  });
  m.add(`${prefix}_inlay`, chamferPrism(radius - 0.06, radius - 0.04, 0.03, 8, 0.006), trimMat, {
    position: [0, 0.145, 0],
  });
  m.add(`${prefix}_deck`, chamferPrism(radius - 0.1, radius - 0.08, 0.035, 8, 0.008), 'darkAnodized', {
    position: [0, 0.165, 0],
  });
  // Brass survey studs on each vertex of the octagonal rim
  for (let i = 0; i < 8; i++) {
    const angle = Math.PI / 8 + (i / 8) * Math.PI * 2;
    const r = radius - 0.02;
    m.add(`${prefix}_stud_${i}`, chamferPrism(0.022, 0.024, 0.014, 6, 0.003), 'satinCopper', {
      position: [Math.cos(angle) * r, 0.146, Math.sin(angle) * r],
    });
  }
}

// ---------------------------------------------------------------------------
// 01 Sobre Mí: engineering desk (profile, formation, daily stack)
// ---------------------------------------------------------------------------

function buildWorkstation(m) {
  addArchitecturalPlinth(m, 'ws', 2.25);

  // Drafting desk: top over a copper trim, slab legs on feet, rear crossbar
  m.add('ws_desk_top', chamferBox(2.58, 0.06, 1.18, 0.014), 'basaltPlinth', { position: [0, 0.88, 0] });
  m.add('ws_desk_trim', chamferBox(2.6, 0.02, 1.2, 0.006), 'satinCopper', { position: [0, 0.845, 0] });
  for (const [side, x] of [['l', -1.14], ['r', 1.14]]) {
    m.add(`ws_leg_${side}`, chamferBox(0.06, 0.65, 0.92, 0.012), 'warmAluminum', { position: [x, 0.515, 0] });
    m.add(`ws_foot_${side}`, chamferBox(0.1, 0.035, 1.0, 0.01), 'darkAnodized', { position: [x, 0.2, 0] });
  }
  m.add('ws_crossbar', chamferBox(2.26, 0.04, 0.05, 0.01), 'darkAnodized', { position: [0, 0.34, -0.32] });

  // Desk mat, keyboard with key rows, mouse
  m.add('ws_deskmat', chamferBox(0.95, 0.008, 0.42, 0.003), 'darkAnodized', { position: [-0.08, 0.914, 0.24] });
  m.add('ws_kb_case', chamferBox(0.54, 0.022, 0.18, 0.006), 'warmAluminum', { position: [-0.14, 0.929, 0.22] });
  const keyPitch = 0.0365;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 13; col++) {
      m.add(`ws_key_${row}_${col}`, new THREE.BoxGeometry(0.03, 0.01, 0.026), 'warmPaper', {
        position: [-0.14 + (col - 6) * keyPitch, 0.945, 0.22 + (row - 2) * 0.032],
      });
    }
  }
  m.add('ws_key_space', new THREE.BoxGeometry(0.2, 0.01, 0.026), 'warmPaper', { position: [-0.14, 0.945, 0.284] });
  for (const col of [-6, -5, 5, 6]) {
    m.add(`ws_key_mod_${col}`, new THREE.BoxGeometry(0.03, 0.01, 0.026), 'warmPaper', {
      position: [-0.14 + col * keyPitch, 0.945, 0.284],
    });
  }
  m.add('ws_mouse', chamferBox(0.058, 0.022, 0.095, 0.01), 'warmPaper', { position: [0.24, 0.929, 0.22] });

  // Main monitor (code editor). Narrowed and centred so it clears the tower
  // and the side display.
  m.add('ws_mon_stand', chamferBox(0.34, 0.016, 0.2, 0.006), 'warmAluminum', { position: [-0.1, 0.918, -0.36] });
  m.add('ws_mon_neck', chamferBox(0.06, 0.4, 0.028, 0.008), 'warmAluminum', { position: [-0.1, 1.12, -0.36] });
  m.add('ws_mon_hinge', chamferPrism(0.022, 0.022, 0.12, 8, 0.004), 'darkAnodized', {
    position: [-0.1, 1.3, -0.335],
    rotation: [0, 0, Math.PI / 2],
  });
  m.add('ws_mon_frame', chamferBox(1.3, 0.7, 0.045, 0.012), 'darkAnodized', { position: [-0.1, 1.4, -0.28] });
  m.add('ws_mon_back', chamferBox(1.0, 0.42, 0.02, 0.006), 'warmAluminum', { position: [-0.1, 1.4, -0.311] });
  m.add('ws_mon_screen', new THREE.PlaneGeometry(1.24, 0.63), 'screenWorkstation', {
    position: [-0.1, 1.4, -0.2565],
    flipUvY: true,
  });

  // Telemetry side display on its own post, angled toward the chair
  const sidePos = [0.95, 1.36, -0.12];
  const sideRot = [0, -0.5, 0];
  m.add('ws_side_frame', chamferBox(0.66, 0.46, 0.04, 0.01), 'darkAnodized', { position: sidePos, rotation: sideRot });
  m.add('ws_side_screen', new THREE.PlaneGeometry(0.6, 0.4), 'screenUplanner', {
    position: offsetAlong(sidePos, sideRot, [0, 0, 0.0205]),
    rotation: sideRot,
    flipUvY: true,
  });
  m.add('ws_side_vesa', chamferBox(0.12, 0.12, 0.03, 0.006), 'warmAluminum', {
    position: offsetAlong(sidePos, sideRot, [0, -0.02, -0.035]),
    rotation: sideRot,
  });
  const mount = offsetAlong(sidePos, sideRot, [0, -0.02, -0.062]);
  const postHeight = mount[1] - 0.91;
  m.add('ws_side_post', chamferPrism(0.02, 0.024, postHeight, 8, 0.004), 'warmAluminum', {
    position: [mount[0], 0.91 + postHeight / 2, mount[2]],
  });
  m.add('ws_side_clamp', chamferBox(0.07, 0.03, 0.07, 0.008), 'darkAnodized', {
    position: [mount[0], 0.925, mount[2]],
  });

  // Small form factor tower: front panel flush on the case, top vents, power LED
  m.add('ws_pc_case', chamferBox(0.32, 0.52, 0.52, 0.016), 'darkAnodized', { position: [-1.02, 1.17, -0.16] });
  m.add('ws_pc_front', chamferBox(0.28, 0.48, 0.02, 0.006), 'warmAluminum', { position: [-1.02, 1.17, 0.11] });
  m.add('ws_pc_accent', chamferBox(0.02, 0.36, 0.01, 0.003), 'satinCopper', { position: [-0.91, 1.17, 0.125] });
  for (let i = 0; i < 5; i++) {
    m.add(`ws_pc_vent_${i}`, new THREE.BoxGeometry(0.22, 0.006, 0.018), 'basaltPlinth', {
      position: [-1.02, 1.432, -0.32 + i * 0.06],
    });
  }
  m.add('ws_power_led', chamferBox(0.018, 0.018, 0.006, 0.002), 'ledSage', {
    position: [-1.1, 1.38, 0.123],
  }, { node: 'ws_power_led', emitter: true });

  // Architect lamp leaning over the keyboard
  m.add('ws_lamp_base', chamferPrism(0.075, 0.085, 0.022, 12, 0.006), 'darkAnodized', { position: [1.0, 0.921, 0.3] });
  m.add('ws_lamp_arm_low', chamferBox(0.016, 0.36, 0.016, 0.004), 'warmAluminum', {
    position: [0.938, 1.099, 0.3],
    rotation: [0, 0, 0.35],
  });
  m.add('ws_lamp_joint', chamferPrism(0.018, 0.018, 0.03, 8, 0.003), 'satinCopper', {
    position: [0.877, 1.268, 0.3],
    rotation: [Math.PI / 2, 0, 0],
  });
  m.add('ws_lamp_arm_up', chamferBox(0.016, 0.3, 0.016, 0.004), 'warmAluminum', {
    position: [0.736, 1.319, 0.3],
    rotation: [0, 0, 1.224],
  });
  m.add('ws_lamp_shade', chamferPrism(0.022, 0.07, 0.1, 12, 0.004), 'darkAnodized', { position: [0.58, 1.33, 0.3] });
  m.add('ws_lamp_bulb', chamferPrism(0.05, 0.05, 0.006, 12), 'lampBulb', { position: [0.58, 1.279, 0.3] });

  // Mug, sketchbook with pen resting on it, and a stack of study books
  m.add('ws_mug', chamferPrism(0.038, 0.034, 0.085, 12, 0.004), 'warmPaper', { position: [0.75, 0.9525, 0.08] });
  m.add('ws_mug_coffee', chamferPrism(0.033, 0.033, 0.004, 12), 'basaltPlinth', { position: [0.75, 0.991, 0.08] });
  m.add('ws_mug_handle', chamferBox(0.012, 0.045, 0.034, 0.004), 'warmPaper', { position: [0.789, 0.955, 0.08] });
  const bookRot = [0, 0.18, 0];
  m.add('ws_book_cover_low', chamferBox(0.22, 0.006, 0.3, 0.002), 'darkAnodized', { position: [-0.82, 0.913, 0.3], rotation: bookRot });
  m.add('ws_book_pages', chamferBox(0.21, 0.01, 0.29, 0.002), 'warmPaper', { position: [-0.82, 0.921, 0.3], rotation: bookRot });
  m.add('ws_book_cover_top', chamferBox(0.22, 0.006, 0.3, 0.002), 'darkAnodized', { position: [-0.82, 0.929, 0.3], rotation: bookRot });
  m.add('ws_pen', chamferPrism(0.006, 0.006, 0.16, 6), 'satinCopper', {
    position: [-0.8, 0.938, 0.3],
    rotation: chainRotation(bookRot, [0, 0, Math.PI / 2]),
  });
  const studyBooks = [
    { mat: 'darkAnodized', h: 0.035, rot: 0.05 },
    { mat: 'satinCopper', h: 0.03, rot: -0.07 },
    { mat: 'basaltPlinth', h: 0.032, rot: 0.12 },
  ];
  let bookY = 0.91;
  studyBooks.forEach((book, i) => {
    m.add(`ws_study_book_${i}`, chamferBox(0.24 - i * 0.015, book.h, 0.18 - i * 0.01, 0.004), book.mat, {
      position: [-0.55, bookY + book.h / 2, -0.3],
      rotation: [0, book.rot, 0],
    });
    bookY += book.h;
  });
}

// ---------------------------------------------------------------------------
// 02 Experiencia: Uplanner (Airflow + Polars pipelines, parity audit, Streamlit)
// ---------------------------------------------------------------------------

function buildUplannerDatacenter(m) {
  addArchitecturalPlinth(m, 'up', 1.85, 'warmAluminum');

  // 42U cabinet: kick plate, body, crown, front rails and ribbed side panels
  m.add('up_rack_kick', chamferBox(1.2, 0.07, 1.02, 0.01), 'basaltPlinth', { position: [0, 0.2175, -0.14] });
  m.add('up_rack_body', chamferBox(1.16, 2.25, 0.98, 0.022), 'darkAnodized', { position: [0, 1.375, -0.14] });
  m.add('up_rack_crown', chamferBox(1.24, 0.09, 1.06, 0.014), 'warmAluminum', { position: [0, 2.54, -0.14] });
  for (const x of [-0.55, 0.55]) {
    m.add(`up_rail_${x}`, chamferBox(0.05, 2.2, 0.05, 0.01), 'warmAluminum', { position: [x, 1.37, 0.36] });
  }
  for (const x of [-0.585, 0.585]) {
    for (let i = 0; i < 6; i++) {
      m.add(`up_rib_${x}_${i}`, chamferBox(0.012, 1.9, 0.04, 0.004), 'basaltPlinth', {
        position: [x, 1.37, -0.52 + i * 0.14],
      });
    }
  }

  // Six blades: one per pipeline task, with vents, handles and activity LEDs
  for (let i = 0; i < 6; i++) {
    const y = 0.52 + i * 0.31;
    m.add(`up_blade_${i}`, chamferBox(0.98, 0.2, 0.05, 0.008), 'basaltPlinth', { position: [0, y, 0.36] });
    m.add(`up_trim_${i}`, chamferBox(0.92, 0.012, 0.012, 0.003), 'warmAluminum', { position: [0, y + 0.08, 0.392] });
    for (let k = 0; k < 7; k++) {
      m.add(`up_vent_${i}_${k}`, new THREE.BoxGeometry(0.07, 0.11, 0.008), 'darkAnodized', {
        position: [-0.4 + k * 0.1, y - 0.01, 0.388],
      });
    }
    for (const hx of [-0.455, 0.455]) {
      m.add(`up_handle_${i}_${hx}`, chamferBox(0.03, 0.14, 0.02, 0.005), 'warmAluminum', {
        position: [hx, y, 0.395],
      });
    }
    for (let k = 0; k < 3; k++) {
      const isCopper = k === 2;
      m.add(`up_led_${i}_${k}`, chamferBox(0.022, 0.014, 0.01, 0.003), isCopper ? 'ledCopper' : 'ledSage', {
        position: [0.29 + k * 0.045, y + 0.035, 0.39],
      }, { node: isCopper ? 'up_leds_copper' : 'up_leds_sage', emitter: true });
    }
  }

  // Cable tray on the crown and copper junction box feeding the GLSL conduit
  m.add('up_tray', chamferBox(0.36, 0.03, 0.9, 0.006), 'warmAluminum', { position: [0, 2.6, -0.14] });
  for (const x of [-0.08, 0, 0.08]) {
    m.add(`up_cable_${x}`, chamferPrism(0.018, 0.018, 0.86, 6), 'satinCopper', {
      position: [x, 2.632, -0.14],
      rotation: [Math.PI / 2, 0, 0],
    });
  }
  m.add('up_junction', chamferBox(0.1, 0.2, 0.18, 0.01), 'satinCopper', { position: [0.64, 0.88, 0.12] });

  // Streamlit inspection console, moved out of the rack and held from behind
  const consolePos = [-1.15, 1.2, 0.6];
  const consoleRot = [-0.22, 0.45, 0];
  m.add('up_console_frame', chamferBox(0.86, 0.5, 0.045, 0.012), 'warmAluminum', {
    position: consolePos,
    rotation: consoleRot,
  });
  m.add('up_console_screen', new THREE.PlaneGeometry(0.8, 0.42), 'screenUplanner', {
    position: offsetAlong(consolePos, consoleRot, [0, 0, 0.0235]),
    rotation: consoleRot,
    flipUvY: true,
  });
  m.add('up_console_housing', chamferBox(0.5, 0.3, 0.05, 0.01), 'darkAnodized', {
    position: offsetAlong(consolePos, consoleRot, [0, -0.02, -0.046]),
    rotation: consoleRot,
  });
  const consoleMount = offsetAlong(consolePos, consoleRot, [0, -0.08, -0.085]);
  const postBottom = DECK_TOP + 0.05;
  const consolePostHeight = consoleMount[1] - postBottom;
  m.add('up_console_post', chamferPrism(0.04, 0.05, consolePostHeight, 12, 0.006), 'darkAnodized', {
    position: [consoleMount[0], postBottom + consolePostHeight / 2, consoleMount[2]],
  });
  m.add('up_console_foot', chamferPrism(0.16, 0.2, 0.05, 8, 0.008), 'warmAluminum', {
    position: [consoleMount[0], DECK_TOP + 0.025, consoleMount[2]],
  });

  // Data parity unit: identical source and target columns joined by a bridge
  // with a status LED (CV: "validación / auditoría de paridad de datos")
  m.add('up_parity_pad', chamferBox(0.5, 0.03, 0.2, 0.006), 'basaltPlinth', { position: [1.0, DECK_TOP + 0.015, 0.78] });
  m.add('up_parity_source', chamferPrism(0.07, 0.075, 0.28, 8, 0.008), 'warmAluminum', {
    position: [0.86, DECK_TOP + 0.03 + 0.14, 0.78],
  });
  m.add('up_parity_target', chamferPrism(0.07, 0.075, 0.28, 8, 0.008), 'satinCopper', {
    position: [1.14, DECK_TOP + 0.03 + 0.14, 0.78],
  });
  m.add('up_parity_bridge', chamferBox(0.34, 0.03, 0.06, 0.006), 'darkAnodized', {
    position: [1.0, DECK_TOP + 0.03 + 0.28 + 0.012, 0.78],
  });
  m.add('up_parity_led', chamferBox(0.05, 0.014, 0.04, 0.004), 'ledSage', {
    position: [1.0, DECK_TOP + 0.03 + 0.28 + 0.033, 0.78],
  }, { node: 'up_parity_led', emitter: true });
}

// ---------------------------------------------------------------------------
// 02 Experiencia: Global System Solutions (orders app, REST APIs, auth)
// ---------------------------------------------------------------------------

function buildGssMobile(m) {
  addArchitecturalPlinth(m, 'gss', 1.52, 'satinCopper');

  m.add('gss_pedestal_base', chamferPrism(0.3, 0.4, 0.14, 8, 0.015), 'warmAluminum', {
    position: [0, DECK_TOP + 0.07, 0],
  });

  // Phone with the orders app, held by a rear plate, side clamps and a stem
  const phonePos = [0, 1.62, 0.05];
  const tilt = [-0.22, -0.2, 0];
  m.add('gss_phone_body', new RoundedBoxGeometry(0.86, 1.66, 0.065, 2, 0.032), 'warmAluminum', {
    position: phonePos,
    rotation: tilt,
  });
  m.add('gss_phone_bezel', chamferBox(0.8, 1.58, 0.02, 0.006), 'darkAnodized', {
    position: offsetAlong(phonePos, tilt, [0, 0, 0.03]),
    rotation: tilt,
  });
  m.add('gss_phone_screen', new THREE.PlaneGeometry(0.74, 1.48), 'screenGss', {
    position: offsetAlong(phonePos, tilt, [-0.01, 0.002, 0.0405]),
    rotation: tilt,
    flipUvY: true,
  });
  for (const [i, y] of [0.42, 0.26].entries()) {
    m.add(`gss_phone_key_${i}`, chamferBox(0.014, 0.12, 0.03, 0.004), 'darkAnodized', {
      position: offsetAlong(phonePos, tilt, [0.434, y, 0]),
      rotation: tilt,
    });
  }
  m.add('gss_mount_plate', chamferBox(0.36, 0.56, 0.03, 0.008), 'darkAnodized', {
    position: offsetAlong(phonePos, tilt, [0, -0.15, -0.0475]),
    rotation: tilt,
  });
  m.add('gss_mount_bar', chamferBox(0.92, 0.05, 0.02, 0.005), 'warmAluminum', {
    position: offsetAlong(phonePos, tilt, [0, -0.15, -0.0425]),
    rotation: tilt,
  });
  for (const side of [-1, 1]) {
    m.add(`gss_mount_clamp_${side}`, chamferBox(0.03, 0.14, 0.07, 0.006), 'warmAluminum', {
      position: offsetAlong(phonePos, tilt, [side * 0.445, -0.15, -0.01]),
      rotation: tilt,
    });
  }
  const stemTop = offsetAlong(phonePos, tilt, [0, -0.15, -0.105]);
  const stemBottom = DECK_TOP + 0.14;
  const stemHeight = stemTop[1] - stemBottom;
  m.add('gss_stem', chamferBox(0.14, stemHeight, 0.09, 0.012), 'darkAnodized', {
    position: [stemTop[0], stemBottom + stemHeight / 2, stemTop[2]],
  });

  // Hardware modules on the deck: secure auth, REST API and registered orders
  const modules = [
    { name: 'gss_mod_auth', pos: [-0.95, 0.2], cap: 'satinCopper', led: 'ledCopper' },
    { name: 'gss_mod_rest', pos: [0.95, 0.15], cap: 'warmAluminum', led: 'ledSage' },
  ];
  for (const mod of modules) {
    const [x, z] = mod.pos;
    const blockY = DECK_TOP + 0.19;
    m.add(`${mod.name}_block`, chamferPrism(0.18, 0.21, 0.38, 8, 0.012), 'darkAnodized', { position: [x, blockY, z] });
    m.add(`${mod.name}_band`, chamferPrism(0.214, 0.214, 0.024, 8, 0.004), 'satinCopper', { position: [x, blockY - 0.05, z] });
    m.add(`${mod.name}_cap`, chamferPrism(0.15, 0.18, 0.06, 8, 0.008), mod.cap, { position: [x, blockY + 0.22, z] });
    m.add(`${mod.name}_led`, chamferPrism(0.045, 0.045, 0.016, 8, 0.003), mod.led, {
      position: [x, blockY + 0.258, z],
    }, { node: mod.led === 'ledSage' ? 'gss_leds_sage' : 'gss_leds_copper', emitter: true });
  }

  const ordersPos = [0.55, 0.85];
  m.add('gss_orders_pad', chamferPrism(0.2, 0.22, 0.04, 8, 0.006), 'darkAnodized', {
    position: [ordersPos[0], DECK_TOP + 0.02, ordersPos[1]],
  });
  const parcels = [
    { size: [0.18, 0.08, 0.14], rot: 0.0 },
    { size: [0.16, 0.07, 0.12], rot: 0.2 },
    { size: [0.14, 0.06, 0.1], rot: -0.15 },
  ];
  let parcelY = DECK_TOP + 0.04;
  parcels.forEach((parcel, i) => {
    m.add(`gss_order_${i}`, chamferBox(...parcel.size, 0.008), 'warmPaper', {
      position: [ordersPos[0], parcelY + parcel.size[1] / 2, ordersPos[1]],
      rotation: [0, parcel.rot, 0],
    });
    parcelY += parcel.size[1];
  });
  m.add('gss_orders_led', chamferBox(0.04, 0.014, 0.012, 0.003), 'ledSage', {
    position: [ordersPos[0], DECK_TOP + 0.02, ordersPos[1] + 0.205],
  }, { node: 'gss_leds_sage', emitter: true });

  // Copper bus bars from the pedestal to each module, resting on the deck
  const busTargets = [...modules.map((mod) => [mod.name, mod.pos, 0.18]), ['gss_orders', ordersPos, 0.2]];
  for (const [name, [x, z], moduleRadius] of busTargets) {
    const distance = Math.hypot(x, z);
    const start = 0.36;
    const end = distance - moduleRadius + 0.02;
    const mid = (start + end) / 2;
    const angle = Math.atan2(z, x);
    m.add(`${name}_bus`, chamferBox(end - start, 0.03, 0.06, 0.008), 'satinCopper', {
      position: [Math.cos(angle) * mid, DECK_TOP + 0.015, Math.sin(angle) * mid],
      rotation: [0, -angle, 0],
    });
  }
}

// ---------------------------------------------------------------------------
// 03 Habilidades: four domains of the CV and the formation timeline
// ---------------------------------------------------------------------------

/** Tools listed per domain in the CV (one stacked module per tool). */
const SKILL_DOMAINS = [
  { id: 'lang', tools: 7, pos: [-1.18, 0.65], w: 0.44, cap: 'satinCopper' }, // Python, FastAPI, Django, JS, TS, React, Angular
  { id: 'data', tools: 6, pos: [1.18, 0.65], w: 0.46, cap: 'sageStatus' }, // Airflow, dbt, Polars, Pandas, Databricks, ETL/ELT
  { id: 'store', tools: 6, pos: [-1.18, -0.78], w: 0.46, cap: 'warmAluminum' }, // SQL, NoSQL, Redis, Power BI, Tableau, Looker
  { id: 'infra', tools: 8, pos: [1.18, -0.78], w: 0.42, cap: 'satinCopper' }, // AWS, GCP, Docker, K8s, GH Actions, Jenkins, ML, PLN
];

/** Formations per year 2021..2026 in the CV (ten in total). */
const FORMATIONS_PER_YEAR = [1, 1, 2, 1, 1, 4];

function buildSkillsHub(m) {
  addArchitecturalPlinth(m, 'sk', 2.2, 'satinCopper');

  const moduleHeight = 0.17;
  const pitch = 0.18;
  for (const domain of SKILL_DOMAINS) {
    const [x, z] = domain.pos;
    const base = DECK_TOP + 0.05;
    m.add(`sk_${domain.id}_plinth`, chamferBox(domain.w + 0.12, 0.05, domain.w + 0.12, 0.01), 'basaltPlinth', {
      position: [x, DECK_TOP + 0.025, z],
    });
    for (let k = 0; k < domain.tools; k++) {
      m.add(`sk_${domain.id}_tool_${k}`, chamferBox(domain.w, moduleHeight, domain.w, 0.016), k % 2 === 0 ? 'darkAnodized' : 'basaltPlinth', {
        position: [x, base + k * pitch + moduleHeight / 2, z],
      });
      if (k > 0) {
        m.add(`sk_${domain.id}_seam_${k}`, chamferBox(domain.w + 0.008, 0.014, domain.w + 0.008, 0.004), 'satinCopper', {
          position: [x, base + k * pitch - (pitch - moduleHeight) / 2, z],
        });
      }
    }
    const top = base + (domain.tools - 1) * pitch + moduleHeight;
    m.add(`sk_${domain.id}_collar`, chamferBox(domain.w + 0.06, 0.06, domain.w + 0.06, 0.012), domain.cap, {
      position: [x, top + 0.03, z],
    });
    m.add(`sk_${domain.id}_glyph`, chamferBox(domain.w * 0.5, 0.05, domain.w * 0.5, 0.01), 'warmAluminum', {
      position: [x, top + 0.085, z],
    });
  }

  // Central timeline column: one plate per year, studs count the formations
  const coreBottom = DECK_TOP + 0.08;
  const coreTop = 2.225;
  m.add('sk_totem_base', chamferPrism(0.42, 0.46, 0.08, 8, 0.01), 'basaltPlinth', { position: [0, DECK_TOP + 0.04, -0.05] });
  m.add('sk_totem_core', chamferPrism(0.24, 0.36, coreTop - coreBottom, 8, 0.02), 'warmAluminum', {
    position: [0, (coreTop + coreBottom) / 2, -0.05],
  });
  FORMATIONS_PER_YEAR.forEach((count, r) => {
    const rad = 0.44 - r * 0.024;
    const y = 0.52 + r * 0.29;
    m.add(`sk_year_plate_${r}`, chamferPrism(rad, rad, 0.05, 8, 0.008), r === 5 ? 'copperBeacon' : 'satinCopper', {
      position: [0, y, -0.05],
    });
    for (let i = 0; i < count; i++) {
      const angle = Math.PI / 2 + (i - (count - 1) / 2) * 0.3;
      m.add(`sk_year_${r}_stud_${i}`, chamferPrism(0.018, 0.02, 0.016, 6, 0.003), 'warmAluminum', {
        position: [Math.cos(angle) * (rad - 0.05), y + 0.033, -0.05 + Math.sin(angle) * (rad - 0.05)],
      });
    }
  });
}

// ---------------------------------------------------------------------------
// 04 Proyectos: Web 3D gimbal and Python data manifold
// ---------------------------------------------------------------------------

function buildProjectsStage(m) {
  addArchitecturalPlinth(m, 'pr', 2.2, 'satinCopper');

  m.add('pr_bench', chamferBox(3.2, 0.24, 1.28, 0.02), 'basaltPlinth', { position: [0, 0.3, 0] });
  m.add('pr_bench_trim', chamferBox(3.24, 0.03, 1.32, 0.008), 'warmAluminum', { position: [0, 0.43, 0] });
  m.add('pr_plaque', chamferBox(0.5, 0.08, 0.01, 0.004), 'satinCopper', { position: [0, 0.3, 0.645] });

  // Web 3D gimbal: frame posts carry the outer ring (X axis); the inner ring is
  // pinned inside it (Y axis) and the faceted core turns on an X axle.
  const center = [-0.88, 1.24, 0.04];
  m.add('pr_gimbal_base', chamferBox(0.72, 0.14, 0.72, 0.016), 'darkAnodized', { position: [-0.88, 0.51, 0.04] });
  for (const x of [-1.2, -0.56]) {
    m.add(`pr_gimbal_post_${x}`, chamferBox(0.06, 0.92, 0.08, 0.01), 'warmAluminum', { position: [x, 1.0, 0.04] });
    m.add(`pr_gimbal_cap_${x}`, chamferPrism(0.04, 0.045, 0.04, 8, 0.006), 'satinCopper', { position: [x, 1.48, 0.04] });
  }
  for (const x of [-1.155, -0.605]) {
    m.add(`pr_gimbal_stub_${x}`, chamferPrism(0.018, 0.018, 0.05, 8), 'satinCopper', {
      position: [x, center[1], center[2]],
      rotation: [0, 0, Math.PI / 2],
    });
  }
  m.add('pr_ring_outer', faceted(new THREE.TorusGeometry(0.27, 0.013, 4, 28)), 'satinCopper', { position: center }, {
    node: 'pr_ring_outer',
    pivot: center,
  });
  const innerOptions = { node: 'pr_ring_inner', pivot: center, parent: 'pr_ring_outer' };
  m.add('pr_ring_inner', faceted(new THREE.TorusGeometry(0.215, 0.011, 4, 24)), 'warmAluminum', { position: center }, innerOptions);
  for (const side of [-1, 1]) {
    m.add(`pr_ring_inner_pin_${side}`, chamferPrism(0.008, 0.008, 0.065, 6), 'warmAluminum', {
      position: [center[0], center[1] + side * 0.2425, center[2]],
    }, innerOptions);
    m.add(`pr_core_axle_${side}`, chamferPrism(0.008, 0.008, 0.08, 6), 'warmAluminum', {
      position: [center[0] + side * 0.18, center[1], center[2]],
      rotation: [0, 0, Math.PI / 2],
    }, innerOptions);
  }
  m.add('pr_web3d_core', faceted(new THREE.IcosahedronGeometry(0.15, 1)), 'warmPaper', { position: center }, {
    node: 'pr_web3d_core',
    pivot: center,
    parent: 'pr_ring_inner',
  });

  // Data manifold: ingestion stage, Polars stage (rendered by the app as an
  // interactive node) and API stage, linked by flanged copper pipes
  m.add('pr_data_subbase', chamferBox(0.92, 0.12, 0.72, 0.014), 'darkAnodized', { position: [0.88, 0.5, -0.02] });
  m.add('pr_stage_1', chamferBox(0.46, 0.28, 0.46, 0.016), 'warmAluminum', { position: [0.88, 0.7, -0.02] });
  for (let i = 0; i < 3; i++) {
    m.add(`pr_stage_1_slot_${i}`, new THREE.BoxGeometry(0.3, 0.018, 0.006), 'darkAnodized', {
      position: [0.88, 0.64 + i * 0.05, 0.212],
    });
  }
  const pipes = [
    { bottom: 0.84, top: 1.06, r: 0.07 },
    { bottom: 1.3, top: 1.49, r: 0.06 },
  ];
  pipes.forEach((pipe, i) => {
    const h = pipe.top - pipe.bottom;
    m.add(`pr_pipe_${i}`, chamferPrism(pipe.r, pipe.r, h, 12, 0.006), 'satinCopper', {
      position: [0.88, (pipe.top + pipe.bottom) / 2, -0.02],
    });
    for (const fy of [pipe.bottom + 0.012, pipe.top - 0.012]) {
      m.add(`pr_flange_${i}_${fy.toFixed(3)}`, chamferPrism(pipe.r + 0.025, pipe.r + 0.025, 0.02, 12, 0.004), 'darkAnodized', {
        position: [0.88, fy, -0.02],
      });
    }
  });
  m.add('pr_stage_2_app', chamferBox(0.38, 0.26, 0.38, 0.016), 'sageStatus', { position: [0.88, 1.18, -0.02] }, {
    auditOnly: true,
  });
  m.add('pr_stage_3', chamferBox(0.32, 0.22, 0.32, 0.014), 'darkAnodized', { position: [0.88, 1.6, -0.02] });
  m.add('pr_status_led', chamferBox(0.1, 0.02, 0.1, 0.005), 'ledSage', { position: [0.88, 1.72, -0.02] }, {
    node: 'pr_status_led',
    emitter: true,
  });
}

// ---------------------------------------------------------------------------
// 05 Contacto: lectern with the CV, the three references and the beacon
// ---------------------------------------------------------------------------

function buildContactBeacon(m) {
  addArchitecturalPlinth(m, 'ct', 1.85, 'satinCopper');

  m.add('ct_lectern_base', chamferBox(1.56, 0.72, 0.72, 0.02), 'darkAnodized', { position: [0, 0.54, 0] });
  for (const y of [0.32, 0.78]) {
    m.add(`ct_lectern_line_${y}`, chamferBox(1.4, 0.01, 0.01, 0.003), 'satinCopper', { position: [0, y, 0.362] });
  }
  m.add('ct_lectern_trim', chamferBox(1.6, 0.03, 0.76, 0.008), 'warmAluminum', { position: [0, 0.915, 0] });
  const lecternTop = 0.93;

  // Resume board resting on its ledge, propped by a rear easel leg
  // Yaw first, then lean back: keeps the bottom edge level on the lectern
  const cvPos = [-0.28, 1.523, 0.08];
  const cvTilt = chainRotation([0, 0.12, 0], [-0.26, 0, 0]);
  m.add('ct_cv_backing', chamferBox(0.92, 1.22, 0.035, 0.01), 'warmAluminum', { position: cvPos, rotation: cvTilt });
  const easelTop = offsetAlong(cvPos, cvTilt, [0, 0.1, -0.03]);
  const easel = alignBetween(easelTop, [easelTop[0], lecternTop, easelTop[2] - 0.32]);
  m.add('ct_cv_easel', chamferBox(0.05, easel.length, 0.025, 0.006), 'darkAnodized', {
    position: easel.position,
    rotation: easel.rotation,
  });
  m.add('ct_cv_sheet', new THREE.PlaneGeometry(0.84, 1.16), 'screenContactCv', {
    position: offsetAlong(cvPos, cvTilt, [0.005, 0.005, 0.0185]),
    rotation: cvTilt,
    flipUvY: true,
  });
  m.add('ct_cv_ledge', chamferBox(0.9, 0.03, 0.06, 0.006), 'satinCopper', {
    position: offsetAlong(cvPos, cvTilt, [0, -0.6, 0.035]),
    rotation: cvTilt,
  });

  // Card holder with the three professional references of the CV
  const holder = [0.36, lecternTop + 0.0175, 0.24];
  m.add('ct_refs_holder', chamferBox(0.3, 0.035, 0.09, 0.008), 'basaltPlinth', { position: holder });
  [-0.095, 0, 0.095].forEach((dx, i) => {
    m.add(`ct_ref_card_${i}`, chamferBox(0.085, 0.12, 0.004, 0.0015), 'warmPaper', {
      position: [holder[0] + dx, holder[1] + 0.045, holder[2] - 0.006 + i * 0.004],
      rotation: [-0.18, 0.04 * (i - 1), 0],
    });
  });
  m.add('ct_pen', chamferPrism(0.007, 0.007, 0.15, 6), 'satinCopper', {
    position: [0.62, lecternTop + 0.007, 0.27],
    rotation: chainRotation([0, 0.3, 0], [0, 0, Math.PI / 2]),
  });

  // Mast seated on the lectern, fins, beacon and a spoked halo that spins
  m.add('ct_mast_collar', chamferPrism(0.12, 0.16, 0.12, 8, 0.01), 'satinCopper', { position: [0.56, lecternTop + 0.06, -0.08] });
  m.add('ct_mast_shaft', chamferPrism(0.038, 0.05, 1.18, 12, 0.006), 'warmAluminum', { position: [0.56, 1.62, -0.08] });
  for (let k = 0; k < 4; k++) {
    const angle = (k / 4) * Math.PI * 2 + Math.PI / 4;
    m.add(`ct_fin_${k}`, chamferBox(0.08, 0.18, 0.006, 0.002), 'darkAnodized', {
      position: [0.56 + Math.cos(angle) * 0.075, 2.0, -0.08 + Math.sin(angle) * 0.075],
      rotation: [0, -angle, 0],
    });
  }
  m.add('ct_beacon_housing', chamferPrism(0.11, 0.11, 0.1, 12, 0.008), 'darkAnodized', { position: [0.56, 2.24, -0.08] });
  m.add('ct_beacon_lens', chamferPrism(0.09, 0.09, 0.09, 12, 0.01), 'beaconLens', { position: [0.56, 2.33, -0.08] }, {
    node: 'ct_beacon_lens',
  });
  m.add('ct_beacon_cap', chamferPrism(0.05, 0.08, 0.03, 12, 0.004), 'darkAnodized', { position: [0.56, 2.39, -0.08] });
  const halo = [0.56, 2.33, -0.08];
  const haloOptions = { node: 'ct_beacon_ring', pivot: halo };
  m.add('ct_beacon_ring', faceted(new THREE.TorusGeometry(0.17, 0.008, 4, 28)), 'satinCopper', {
    position: halo,
    rotation: [Math.PI / 2, 0, 0],
  }, haloOptions);
  for (let k = 0; k < 3; k++) {
    const angle = (k / 3) * Math.PI * 2;
    m.add(`ct_beacon_spoke_${k}`, chamferBox(0.09, 0.008, 0.012, 0.002), 'satinCopper', {
      position: [halo[0] + Math.cos(angle) * 0.128, halo[1], halo[2] + Math.sin(angle) * 0.128],
      rotation: [0, -angle, 0],
    }, haloOptions);
  }
}

export const STATION_MODELS = [
  { name: 'workstation', build: buildWorkstation },
  { name: 'uplanner-datacenter', build: buildUplannerDatacenter },
  { name: 'gss-mobile', build: buildGssMobile },
  { name: 'skills-hub', build: buildSkillsHub },
  { name: 'projects-stage', build: buildProjectsStage },
  { name: 'contact-beacon', build: buildContactBeacon },
];
