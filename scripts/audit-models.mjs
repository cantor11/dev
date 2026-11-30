import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { ModelBuilder } from './lib/modelKit.mjs';
import { STATION_MODELS } from './lib/stationModels.mjs';

/**
 * Geometry audit for the station models (run: npm run assets:audit).
 *
 * Every part is tested with a BVH:
 * - Contact: closest distance between the two surfaces is under CONTACT_M
 *   (works for zero-thickness screens sitting on a frame).
 * - Penetration: parts still intersect after shrinking one of them by
 *   PENETRATION_M per side in its own local frame (rotated parts keep their
 *   orientation), i.e. they overlap deeper than a resting contact.
 * - Floating: a group of touching parts that never reaches the floor.
 *
 * Parts of the same physical assembly (a lamp's arms and joint, a pipe and
 * its flanges) are designed to interlock and are declared in ASSEMBLIES; any
 * penetration between different assemblies is reported as a collision.
 */

// three-mesh-bvh warns on every coplanar triangle pair (normal for parts
// resting flush on each other); those contacts are expected here
const warn = console.warn;
console.warn = (...args) => {
  if (typeof args[0] === 'string' && args[0].includes('Triangles are coplanar')) return;
  warn(...args);
};

const PENETRATION_M = 0.004;
const CONTACT_M = 0.003;

const PLINTH = /^(ws|up|gss|sk|pr|ct)_(base|inlay|deck|stud_\d+)$/;

const ASSEMBLIES = {
  workstation: [
    /^ws_(desk_top|desk_trim|leg_[lr]|foot_[lr]|crossbar)$/,
    /^ws_mon_/,
    /^ws_side_/,
    /^ws_pc_|^ws_power_led$/,
    /^ws_lamp_/,
    /^ws_mug/,
    /^ws_kb_case$|^ws_key_/,
  ],
  'uplanner-datacenter': [
    /^up_(rack_|rail_|rib_|blade_|trim_|vent_|handle_|led_|tray|cable_|junction)/,
    /^up_console_/,
    /^up_parity_/,
  ],
  'gss-mobile': [
    /^gss_(phone_|mount_|stem)/,
    /^gss_mod_auth_/,
    /^gss_mod_rest_/,
    /^gss_order/,
    /^gss_pedestal_base$|_bus$/,
  ],
  'skills-hub': [/^sk_lang_/, /^sk_data_/, /^sk_store_/, /^sk_infra_/, /^sk_(totem_|year_)/],
  'projects-stage': [
    /^pr_(bench|bench_trim|plaque|gimbal_base|data_subbase)$/,
    /^pr_(gimbal_|ring_|core_|web3d_core)/,
    /^pr_(data_subbase|stage_|pipe_|flange_|status_led)/,
  ],
  'contact-beacon': [/^ct_cv_/, /^ct_refs_|^ct_ref_card_/, /^ct_(mast_|fin_|beacon_)/, /^ct_lectern_/],
};

function sameAssembly(model, a, b) {
  if (PLINTH.test(a) && PLINTH.test(b)) return true;
  return (ASSEMBLIES[model] ?? []).some((pattern) => pattern.test(a) && pattern.test(b));
}

/** World geometry of a part grown (delta > 0) or shrunk (delta < 0) per side in its local frame. */
function offsetWorldGeometry(part, delta) {
  const local = part.geometry.clone();
  local.computeBoundingBox();
  const size = local.boundingBox.getSize(new THREE.Vector3());
  const center = local.boundingBox.getCenter(new THREE.Vector3());
  const axis = (s) => (s > 1e-5 ? Math.max(0.02, (s + 2 * delta) / s) : 1);
  local.applyMatrix4(
    new THREE.Matrix4()
      .makeTranslation(center.x, center.y, center.z)
      .multiply(new THREE.Matrix4().makeScale(axis(size.x), axis(size.y), axis(size.z)))
      .multiply(new THREE.Matrix4().makeTranslation(-center.x, -center.y, -center.z)),
  );
  local.applyMatrix4(part.matrix);
  local.setIndex([...Array(local.getAttribute('position').count).keys()]);
  local.computeBoundingBox();
  return local;
}

function auditModel({ name, build }) {
  const builder = new ModelBuilder(name);
  build(builder);
  const identity = new THREE.Matrix4();

  const parts = builder.parts.map((part) => {
    const exact = offsetWorldGeometry(part, 0);
    const bvh = new MeshBVH(exact.clone());
    return {
      name: part.name,
      box: exact.boundingBox.clone(),
      bvh,
      exact,
      shrunk: offsetWorldGeometry(part, -PENETRATION_M),
    };
  });

  const collisions = [];
  const parent = parts.map((_, i) => i);
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));

  for (let i = 0; i < parts.length; i++) {
    for (let j = i + 1; j < parts.length; j++) {
      const a = parts[i];
      const b = parts[j];
      if (!a.box.clone().expandByScalar(CONTACT_M * 2).intersectsBox(b.box)) continue;

      const closest = a.bvh.closestPointToGeometry(b.exact, identity, {}, {}, 0, CONTACT_M);
      if (!closest || closest.distance > CONTACT_M) continue;
      parent[find(i)] = find(j);

      const penetrating =
        a.bvh.intersectsGeometry(b.shrunk, identity) || b.bvh.intersectsGeometry(a.shrunk, identity);
      if (penetrating && !sameAssembly(name, a.name, b.name)) {
        collisions.push(`${a.name} x ${b.name}`);
      }
    }
  }

  const groups = new Map();
  parts.forEach((part, i) => {
    const root = find(i);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(part);
  });
  const floating = [...groups.values()]
    .filter((group) => !group.some((part) => part.box.min.y < CONTACT_M))
    .map((group) => group.map((part) => part.name).join(', '));

  return { name, parts: parts.length, collisions, floating };
}

let problems = 0;
for (const model of STATION_MODELS) {
  const report = auditModel(model);
  problems += report.collisions.length + report.floating.length;
  console.log(`[audit] ${report.name}: ${report.parts} parts`);
  for (const line of report.collisions) console.log(`  collision  ${line}`);
  for (const line of report.floating) console.log(`  floating   ${line}`);
  if (!report.collisions.length && !report.floating.length) console.log('  ok');
}

if (problems > 0) {
  console.log(`[audit] ${problems} issue(s) found`);
  process.exitCode = 1;
} else {
  console.log('[audit] all station models are clean: no collisions, no floating parts');
}
