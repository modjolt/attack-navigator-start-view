// Small, obviously fake ATT&CK-style data for the checks: 3 demo tactics, 9 demo techniques
// (2 with demo sub-techniques), a demo layer, and the Navigator config.json files the checks serve.
// Nothing here is real ATT&CK content; every ID is in the unused 9000 range.
const T0 = "2026-01-01T00:00:00.000Z";
const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const ref = (id, path) => [{ source_name: "mitre-attack", external_id: id, url: `https://example.invalid/${path}/${id.replace(".", "/")}` }];
const tactics = [
  ["TA9001", "Demo Entry", "demo-entry"],
  ["TA9002", "Demo Foothold", "demo-foothold"],
  ["TA9003", "Demo Exfiltration", "demo-exfiltration"],
];
const techniques = [
  ["T9001", "Example Phishing Link", "demo-entry"],
  ["T9002", "Example Exposed Service", "demo-entry"],
  ["T9003", "Example Valid Account", "demo-entry"],
  ["T9004", "Example Startup Script", "demo-foothold"],
  ["T9005", "Example Scheduled Job", "demo-foothold"],
  ["T9006", "Example Browser Extension", "demo-foothold"],
  ["T9007", "Example Cloud Upload", "demo-exfiltration"],
  ["T9008", "Example Removable Drive", "demo-exfiltration"],
  ["T9009", "Example DNS Tunnel", "demo-exfiltration"],
];
const subtechniques = [
  ["T9001.001", "Example Link in Chat", "demo-entry", "T9001"],
  ["T9001.002", "Example Link in Email", "demo-entry", "T9001"],
  ["T9004.001", "Example Login Hook", "demo-foothold", "T9004"],
];

export function bundle() {
  let n = 1;
  const objs = [];
  const tacticIds = [];
  for (const [id, name, short] of tactics) {
    const sid = `x-mitre-tactic--${uuid(n++)}`;
    tacticIds.push(sid);
    objs.push({ type: "x-mitre-tactic", spec_version: "2.1", id: sid, created: T0, modified: T0, name, description: `${name} (demo tactic).`,
      x_mitre_shortname: short, x_mitre_version: "1.0", x_mitre_domains: ["enterprise-attack"], external_references: ref(id, "tactics") });
  }
  objs.push({ type: "x-mitre-matrix", spec_version: "2.1", id: `x-mitre-matrix--${uuid(n++)}`, created: T0, modified: T0,
    name: "Demo Enterprise", description: "Demo matrix for checks.", tactic_refs: tacticIds, x_mitre_version: "1.0",
    x_mitre_domains: ["enterprise-attack"], external_references: ref("demo-enterprise", "matrices") });
  const sdoByAttack = new Map();
  for (const [id, name, phase, parent] of [...techniques.map((t) => [...t, null]), ...subtechniques]) {
    const sid = `attack-pattern--${uuid(n++)}`;
    sdoByAttack.set(id, sid);
    objs.push({ type: "attack-pattern", spec_version: "2.1", id: sid, created: T0, modified: T0, name, description: `${name} (demo technique).`,
      kill_chain_phases: [{ kill_chain_name: "mitre-attack", phase_name: phase }], x_mitre_platforms: ["Windows", "Linux"],
      x_mitre_is_subtechnique: !!parent, x_mitre_version: "1.0", x_mitre_domains: ["enterprise-attack"],
      external_references: ref(id, "techniques") });
    if (parent) objs.push({ type: "relationship", spec_version: "2.1", id: `relationship--${uuid(n++)}`, created: T0, modified: T0,
      relationship_type: "subtechnique-of", source_ref: sid, target_ref: sdoByAttack.get(parent) });
  }
  return { type: "bundle", id: `bundle--${uuid(999)}`, objects: objs };
}

// A layer as Navigator exports it; its own layout is the stock default (side, names, no IDs).
export function layer(name = "Demo layer", layout = { layout: "side", showID: false, showName: true }) {
  return {
    name, versions: { attack: "18", navigator: "5.3.2", layer: "4.5" }, domain: "enterprise-attack",
    description: "Fake demo data for the checks.", layout,
    techniques: [
      { techniqueID: "T9001", tactic: "demo-entry", score: 3, comment: "demo comment" },
      { techniqueID: "T9005", tactic: "demo-foothold", score: 1 },
      { techniqueID: "T9008", tactic: "demo-exfiltration", color: "#66b1ff" },
    ],
    gradient: { colors: ["#ff6666ff", "#ffe766ff", "#8ec843ff"], minValue: 0, maxValue: 3 },
  };
}

// Navigator's config.json, stock shape, pointed at the local demo data (no collection index, no network).
export function config(extra = {}, defaultLayers = []) {
  return {
    versions: { enabled: true, entries: [{ name: "Demo Data v18", version: "18",
      domains: [{ name: "Enterprise", identifier: "enterprise-attack", data: ["assets/demo-enterprise-attack.json"] }] }] },
    custom_context_menu_items: [],
    default_layers: { enabled: defaultLayers.length > 0, urls: defaultLayers },
    comment_color: "yellow", link_color: "blue", metadata_color: "purple", banner: "",
    customize_features: [], features: [{ name: "leave_site_dialog", enabled: false }],
    ...extra,
  };
}
