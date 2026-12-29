// The structured tables an API call accepts, as documentation AND as autocomplete
// data: what you may write inside `wa.weapons.launch{ ... }`, `missile = { ... }`,
// `wa.actors.spawn{ ... }`, and the weapon-spec groups of `wa.weapons.replace`.
//
// WHY THIS FILE EXISTS
// The Enumerations list answers "what values does this name take". It cannot
// answer "what keys does this TABLE take", which is the question `wa.weapons.launch`
// and `wa.actors.spawn` actually raise: the arguments are nested records, not
// parameters. This is that answer, kept beside the enums so one search finds both.
//
// WHERE THE DATA COMES FROM
//   * Weapon record fields (`missile.*`, `clusters.*`, `fires.*`, `handling.*`,
//     `mine.*`, `gun.*`, `strike.*`, `jet_pack.*`): generated into
//     `recordFields.ts` from crates/weapons/src/record.rs, via the JSON that crate
//     publishes for its own web editor. Nothing here is transcribed by hand.
//   * `wa.weapons.launch` top level: `launch_args()` in
//     crates/lua-host/src/api.rs -- including the API 4 keys it now REJECTS and
//     the `missile.*` path each one moved to.
//   * `wa.actors.spawn`: `parse_spawn()` / `runtime_spawn()` in
//     crates/lua-host/src/spawn.rs.
//   * `a.light` / `wa.fog.light` / `wa.fog.set`: the 0.9.11 release verb list
//     (`spec/verbs 9.11 api 4.0.txt`). The vendored engine snapshot predates fog,
//     so those three are marked as list-sourced rather than source-verified.
//
// WHAT THIS FILE IS NOT
// It is not a validator. The checker owns the rules it can prove; a table key
// missing here must never become an error in the editor. Autocomplete only ever
// OFFERS these names.
//
// Descriptions are short and deliberately conservative. Where the engine's own
// table gives no prose (most leaves), the note says what the field is for without
// inventing a range or a unit the source does not state.

import { RECORD_ACTIONS, RECORD_FIELDS, type RecordFieldRow } from './recordFields';

export type FieldKind =
  | 'int'
  | 'bool'
  | 'sprite'
  | 'string'
  | 'number'
  | 'enum'
  | 'table'
  | 'handle'
  | 'function'
  | 'any';

export interface TableField {
  /** The key as written in Lua, e.g. `explosion` or `trace_pct`. */
  name: string;
  kind: FieldKind;
  /** Display type when `kind` alone is not the whole story. */
  type?: string;
  description?: string;
  /** Accepted names, for enum-ish fields (record enums and named strings). */
  values?: [string, number | string][];
  children?: TableField[];
  /** Weapon-record families this field exists in. */
  families?: string[];
  /** Missile action that must be set for the field to apply (`bounce`, `homing`). */
  action?: string;
  /** Strike munition that uses a strike body field (`mines`, `missiles`). */
  munition?: string;
  /** Engine record offset, shown as provenance on record leaves. */
  offset?: number;
  /** The engine rejects the call without it. */
  required?: boolean;
  /** Removed in API 4: what to write instead. */
  gone?: string;
}

export interface TableDoc {
  /** Marker for the doc pane and the tree; the shape is not a class or an enum. */
  tableDoc: true;
  /** The call or record this documents; also what autocomplete matches. */
  id: string;
  title: string;
  summary: string;
  /** Every spelling that takes this shape. */
  usedBy: string[];
  /** Where the shape was read from, with the file. */
  source: string;
  fields: TableField[];
  /** A ready-to-insert snippet, when one can be written honestly. */
  example?: string;
  /** A caveat the card shows under the summary. */
  note?: string;
}

// ---------------------------------------------------------------------------
// Weapon records
// ---------------------------------------------------------------------------

/** Short notes for record leaves, keyed by the path BELOW its group. */
const RECORD_NOTES: Record<string, string> = {
  aims: 'Weapon takes aim before firing.',
  creates_projectile: 'Firing creates a projectile rather than a hitscan.',
  type: 'WA fire type (+0x30). Selects the record family with `method`.',
  subtype: 'WA fire subtype (+0x34); selects the worm aim sheet and related behavior.',
  method: 'WA fire method (+0x38): 2 hitscan, 3 projectile, and so on.',
  shots: 'Shots per turn.',
  ends_turn: 'Firing ends the turn.',
  retreat: 'Retreat time after firing, in ms.',
  plane: 'Stock sprite name or ID for the strike plane.',
  count: 'Number of munitions dropped by the strike.',
  spacing: 'Horizontal spacing between munitions, in px.',
  collision_shape: 'Collision outline preset, 1 to 41 (2 is a mine\'s, 3 a worm\'s). Anything else is an error, in named fields, raw, .wep and launch.',
  munition: 'Munition the strike drops: `mines` (0) or `missiles` (2); `1` is the cut Worm Strike, which ignores the body fields. Fields for another munition are ignored with one log warning per weapon.',
  proximity: 'Detection radius, in px.',
  arm: 'Arm delay, in ms.',
  detects: 'Detection flags.',
  fuse: 'Fuse time, in ms.',
  'explosion.bias': 'Downward pixel offset of the blast.',
  'explosion.push_pct': 'Push force, in percent.',
  'explosion.power': 'Blast power (damage dealt).',
  'explosion.variation': 'Random variation applied to the blast.',
  bullets: 'Bullets fired per shot.',
  damage: 'Damage per bullet.',
  collides: 'Body collision flags.',
  sprite: 'Flight sprite: stock sprite name or ID.',
  animation: 'Flight animation rate.',
  'trail.sprite': 'Smoke trail sprite (0 disables the trail).',
  'trail.power': 'Trail emission strength.',
  'trail.speed': 'Trail emission speed.',
  speed_pct: 'Speed as a percentage of the slot default.',
  wind_pct: 'Wind influence on the body, in percent.',
  random_motion: 'Random sideways jitter during flight.',
  gravity_pct: 'Gravity applied to the body, in percent.',
  countdown: 'Countdown before the fuse starts, in ms.',
  flight_sound: 'Stock sound ID played during flight.',
  'explosion_sound.enabled': 'Play a sound on explosion.',
  'explosion_sound.sound': 'Stock sound ID for the explosion.',
  'explosion_sound.before': 'Delay before the explosion sound, in ms.',
  explode_on_space: 'Pressing Space explodes it in mid-flight.',
  action: 'Body behavior; determines which +0xA8 fields apply.',
  burst: 'What the body bursts into when it ends.',
  angle: 'Launch angle of the cluster fan.',
  spread: 'Spread of the cluster fan, in degrees.',
  'bit.sprite_count': 'Number of distinct cluster sprites in the fan. Must be at least 1 when the weapon bursts into clusters (0 is allowed when it does not).',
  'bit.explosion.power': 'Blast power of each cluster.',
  'bit.explosion.bias': 'Downward pixel offset of each cluster blast.',
  'bit.explosion.push_pct': 'Push force of each cluster blast, in percent.',
  'bit.explosion.variation': 'Random variation of each cluster blast.',
  'bit.trail.sprite': 'Smoke trail sprite for each cluster.',
  'bit.trail.power': 'Trail strength for each cluster.',
  'bit.trail.speed': 'Trail speed for each cluster.',
  'bit.speed_pct': 'Cluster speed, in percent.',
  'bit.wind_pct': 'Wind influence on each cluster, in percent.',
  'bit.gravity_pct': 'Gravity on each cluster, in percent.',
  'bit.fuse': 'Fuse time of each cluster, in ms.',
  'bit.countdown': 'Countdown before each cluster fuse starts, in ms.',
  'bit.flight_sound': 'Stock sound ID for each cluster in flight.',
  'bit.explode_on_space': 'Pressing Space explodes each cluster.',
  'bit.burst': 'What each cluster bursts into.',
};

const GROUP_NOTES: Record<string, string> = {
  fires: 'Fire type and method: selects the weapon record family.',
  handling: 'Turn handling: shots, retreat, and whether firing ends the turn.',
  missile: 'Missile body: blast, art, trail, physics, action, and burst.',
  clusters: 'Cluster fan a missile bursts into, including per-cluster settings.',
  mine: 'Mine record: proximity, arming, and blast (also a mine strike\'s body when `strike.munition` is `mines`).',
  gun: 'Hitscan gun record: bullets and damage.',
  strike: 'Strike record: plane, munitions, and spacing. Body fields follow `strike.munition`; fields for another munition are ignored with a log warning.',
  jet_pack: 'Jet pack record: fuel.',
  utility: 'Native turn utility effect: low gravity, fast walk, laser sight, invisibility, damage x2, crate spy, double turn time, or crate shower.',
  parachute: 'Parachute record: wind response.',
  sheep: 'Roaming sheep record: flight sprites and sounds.',
  fire_punch: 'Fire Punch record: damage and knockback.',
  drill: 'Drill record: duration.',
  arrow: 'Arrow record: damage.',
  baseball_bat: 'Baseball Bat record: damage and knockback scale.',
  flame_thrower: 'Flame Thrower record: flames, spread generations, and burn.',
  armageddon: 'Armageddon meteors: missile body offset 4 bytes early; applies when fires.subtype = 24.',
};

/**
 * The group names `record_table::GROUPS` accepts (record_table.rs:11). All 17
 * are writable through `wa.weapons.replace`; the older list stopped at
 * `jet_pack`, which made every special group a false `spec-key-typo`.
 */
export const RECORD_GROUPS = [
  'fires',
  'handling',
  'missile',
  'clusters',
  'mine',
  'gun',
  'strike',
  'jet_pack',
  'utility',
  'parachute',
  'sheep',
  'fire_punch',
  'drill',
  'arrow',
  'baseball_bat',
  'flame_thrower',
  'armageddon',
] as const;

function noteFor(group: string, relative: string): string | undefined {
  // `clusters.bit.*` reuses the missile body's notes on purpose: it IS the same
  // body, at a different offset.
  const normalized = relative
    .replace(/^bit\./, '')
    .replace(/^meteor\./, '')
    .replace(/^homing\.(sprite|animation|trail\.sprite|trail\.power|trail\.speed)$/, '$1');
  return RECORD_NOTES[relative] ?? RECORD_NOTES[normalized];
}

/** Nested fields for one record group, e.g. everything under `missile.`. */
function recordTree(prefix: string): TableField[] {
  const root: TableField[] = [];
  const byPath = new Map<string, TableField>();

  for (const row of RECORD_FIELDS as RecordFieldRow[]) {
    if (!row.path.startsWith(`${prefix}.`)) continue;
    const relative = row.path.slice(prefix.length + 1).split('.');
    let scope = root;
    let key = '';

    relative.forEach((part, i) => {
      key = key ? `${key}.${part}` : part;
      const isLeaf = i === relative.length - 1;
      let node = byPath.get(key);
      if (!node) {
        node = { name: part, kind: isLeaf ? row.kind : 'table' };
        if (!isLeaf) node.children = [];
        byPath.set(key, node);
        scope.push(node);
      }
      if (isLeaf) {
        node.kind = row.kind;
        node.values = row.values;
        node.families = row.families;
        node.action = row.action === null ? undefined : RECORD_ACTIONS[row.action];
        node.munition = row.munition === 0 ? 'mines' : row.munition === 2 ? 'missiles' : undefined;
        node.offset = row.off;
        node.description = noteFor(prefix, key);
      } else {
        scope = node.children!;
        // A parent inherits the union of its children's families, which is what
        // "does this group apply to my weapon" asks.
        node.families = Array.from(new Set([...(node.families ?? []), ...row.families]));
      }
    });
  }

  return root;
}

/** The top-level record groups, for `wa.weapons.replace` / `wa.weapons.data`. */
function recordGroups(): TableField[] {
  return RECORD_GROUPS.map((group) => {
    const children = recordTree(group);
    // `fires.herd` is a record_table alias, not a raw field in the engine's
    // generated field table: it writes native herding (+0x34) on a placed or
    // thrown weapon, and `wa.weapons.data` reports it back alongside
    // `fires.subtype`. Add it here so completion offers it, but leave the
    // generated RECORD_FIELDS untouched.
    if (group === 'fires') {
      children.push({
        name: 'herd',
        kind: 'bool',
        description:
          'Native WA herding for a placed or thrown weapon (`fires.type = 2`: Dynamite, Mine, Sheep, Mad Cow, Canister): keys 1..5, the Herd Size HUD, one ammo per body launched. Equivalent to `fires.subtype = 1`; can\'t be combined with `fires.subtype` or a raw `[0x34]` write. Non-placed weapons refuse it.',
      });
    }
    return {
      name: group,
      kind: 'table' as const,
      description: GROUP_NOTES[group],
      children,
      families: children.length > 0 ? children[0].families : undefined,
    };
  });
}

/** `Family::name()` in crates/weapons/src/record.rs, what `fires.as` reports. */
const RECORD_FAMILIES = ['none', 'missile', 'gun', 'arrow', 'spray', 'mine', 'strike', 'special'] as const;

/**
 * The groups `wa.weapons.data` returns. `to_table` adds one field that is not in
 * the field table and cannot be written: `fires.as`, the family the fire type
 * and method select. It belongs in the read-back doc only -- offering it in
 * `replace` would suggest a write the engine ignores.
 */
function dataGroups(): TableField[] {
  const groups = recordGroups();
  const fires = groups.find((g) => g.name === 'fires');
  if (fires?.children) {
    fires.children = [
      {
        name: 'as',
        kind: 'enum',
        type: 'family',
        values: RECORD_FAMILIES.map((f) => [f, f] as [string, string]),
        description:
          'Read-only: family selected by fire type and method. Can\'t be set in a spec.',
      },
      ...fires.children,
    ];
  }
  return [
    {
      name: 'ends_invisibility',
      kind: 'bool',
      description:
        'Whether using this weapon ends team and per-worm Invisibility. Defaults to WA behavior (weapons that create projectiles end it; rope, Girder, Teleport, Prod, Freeze, Jet Pack, and utilities don\'t).',
    },
    ...groups,
  ];
}

// ---------------------------------------------------------------------------
// The docs
// ---------------------------------------------------------------------------

/**
 * Top-level claim keys of a weapon spec, from `table_to_claim()` (api.rs) and the
 * `specKeys.ts` list. These are the keys OUTSIDE the record groups.
 *
 * `patch` is deliberately absent: API 4 rejects it with "patch is gone", and
 * offering it in autocomplete would be advice the engine refuses.
 */
const WEAPON_CLAIM_FIELDS: TableField[] = [
  { name: 'id', kind: 'string', description: 'Weapon ID being claimed, like "px.javelin".' },
  { name: 'name', kind: 'string', description: 'Display name shown on the panel.' },
  { name: 'copy_from', kind: 'string', type: 'weapon id', description: 'Base record to copy from (placed weapon or `stock.<name>`). A stock base is copied at its default Power: a higher scheme Power and the Upgraded switches don\'t carry into the copy. Mutually exclusive with `wep`.' },
  { name: 'wep', kind: 'string', type: 'mod path', description: 'Project X `.wep` file to import firing data from. Uses its weapon name by default. Mutually exclusive with `copy_from`.' },
  { name: 'hold_as', kind: 'string', type: 'stock weapon id', description: 'Stock weapon (`stock.<name>`) whose held pose the worm uses when the missile sprite is hidden. Special weapons don\'t provide a pose.' },
  { name: 'panel_icon', kind: 'sprite', description: 'Panel icon: `.png` path or stock icon name.' },
  { name: 'icon', kind: 'sprite', description: 'Alias of `panel_icon`.' },
  { name: 'panel_icons', kind: 'table', type: 'stock icon names', description: 'Extra panel icons for variant states.' },
  { name: 'is_weapon', kind: 'bool', description: 'Default true. Set false for a non-weapon claim.' },
  { name: 'crosshair', kind: 'bool', description: 'Default true. Set false to keep WA\'s aiming crosshair undrawn while this weapon is out, for a weapon that draws its own.' },
  { name: 'collects_crates', kind: 'bool', description: 'Default true. Set false so missiles pass through crates instead of collecting them for the firing team.' },
  { name: 'ends_invisibility', kind: 'bool', description: 'Whether using this weapon ends team and per-worm Invisibility. Defaults to WA behavior (weapons that create projectiles end it; rope, Girder, Teleport, Prod, Freeze, Jet Pack, and utilities don\'t).' },
  { name: 'eat_fire', kind: 'bool', description: 'Default false. Consumes the fire key in the Lua handler.' },
  { name: 'click_finish', kind: 'bool', description: 'Default true. A click finishes the shot immediately.' },
  {
    name: 'click',
    kind: 'enum',
    type: '"homing"',
    values: [['homing', 'homing']],
    description:
      '`"homing"`: shows the target cursor on selection, marks the target on click, and fires on Space. `on_fire` receives `target = { x, y }`. Mutually exclusive with `eat_fire`, `on_click`, and `on_select.cursor`.',
  },
  { name: 'fire_repeat', kind: 'int', description: '1 to 20 shots at once. Default 1.' },
  {
    name: 'stock_fire_choice',
    kind: 'table',
    description: 'Hold Ctrl to fire an alternate weapon while this slot is selected.',
    children: [
      { name: 'held', kind: 'enum', type: '"ctrl"', values: [['ctrl', 'ctrl']], required: true, description: 'Only accepted value.' },
      { name: 'alternate', kind: 'string', type: 'weapon id', required: true, description: 'Weapon fired while Ctrl is held.' },
    ],
  },
  { name: 'sprites', kind: 'table', type: 'mod paths', description: 'Mod-relative `.png` sprite sheets installed by this weapon.' },
  { name: 'sounds', kind: 'table', type: 'mod paths', description: 'Mod-relative WAV files installed by this weapon.' },
  { name: 'worm_sprites', kind: 'table', description: 'Worm pose art: `pow = "sprites/equip"`, or one sheet per team colour.' },
  {
    name: 'worm_sprites_toggle',
    kind: 'table',
    description: 'Alternate worm pose sheets shown while the worm\'s `+` toggle is active. With `off_key = "minus_key"`, `+` turns the toggle on and `-` turns it off (`+` wins while both are down). The toggle is one per worm for all weapons; a weapon sharing another\'s mode declares it with `worm_sprites = {}`.',
    children: [
      { name: 'key', kind: 'enum', type: '"plus_key"', values: [['plus_key', 'plus_key']], required: true, description: 'Only accepted value.' },
      { name: 'off_key', kind: 'enum', type: '"minus_key"', values: [['minus_key', 'minus_key']], description: 'Turns the toggle on/off instead of flipping: `+` turns it on, `-` turns it off. Optional.' },
      { name: 'worm_sprites', kind: 'table', description: 'Pose-to-path table in the same format as `worm_sprites`; may be empty to share a mode with no sheets of its own.' },
    ],
  },
  {
    name: 'worm_sprites_team_tint',
    kind: 'table',
    description: 'One overlay per pose tinted by the worm\'s team colour instead of six separate sheets.',
    children: [
      { name: 'worm_sprites', kind: 'table', description: 'One overlay path per pose (reused across all six teams).' },
      { name: 'colours', kind: 'table', description: 'Six team colours (red to cyan) used to tint the overlay.' },
    ],
  },
  { name: 'cluster_sprite', kind: 'sprite', description: 'Mod sprite sheet for clusters in a replace/overlay weapon. Uses a WA sprite slot.' },
  { name: 'cluster_homing_sprite', kind: 'sprite', description: 'Mod sprite sheet drawn while a homing cluster is homing. Uses a WA sprite slot.' },
  {
    name: 'cluster_homing',
    kind: 'enum',
    type: '"stock.homing_missile" | "stock.homing_pigeon" | "stock.magic_bullet"',
    values: [['stock.homing_missile', 'stock.homing_missile'], ['stock.homing_pigeon', 'stock.homing_pigeon'], ['stock.magic_bullet', 'stock.magic_bullet']],
    description: 'Makes clusters home like the named stock weapon, applying its homing setup before record fields adjust it.',
  },
  { name: 'sprite_overrides', kind: 'table', description: 'Sprite sheet replacements keyed by stock sprite name.' },
  {
    name: 'hold',
    kind: 'table',
    description: 'Held-weapon art and geometry.',
    children: [
      { name: 'sheet', kind: 'sprite', required: true, description: 'Hold sprite sheet.' },
      { name: 'sheets', kind: 'table', type: 'mod paths', description: 'Extra hold sheets bundled with the weapon.' },
      { name: 'hand', kind: 'sprite', description: 'Hand sprite.' },
      { name: 'flash', kind: 'table', type: '{ sheet, out, side, scale, frames }', description: 'Muzzle flash.' },
      { name: 'static', kind: 'table', type: '{ weap, hand }', description: 'Fixed hold angles instead of animated ones.' },
      { name: 'frames', kind: 'int', description: 'Frames in the hold animation. Default 1.' },
      { name: 'anim_speed', kind: 'number', description: 'Hold animation speed. Default 1.' },
      { name: 'hand_scale', kind: 'number', description: 'Hand scale. Default 1.' },
      { name: 'hand_rotation', kind: 'number', description: 'Hand rotation. Default 1.' },
      { name: 'hand_radius', kind: 'number', description: 'Hand orbit radius. Default 1.' },
      { name: 'hand_radial_rotation', kind: 'number', description: 'Hand rotation while orbiting. Default 1.' },
      { name: 'draw_hand', kind: 'bool', description: 'Default true. Set false to load the hand sheet without drawing it.' },
      { name: 'weap_scale', kind: 'number', description: 'Weapon scale. Default 1.' },
      { name: 'weap_rotation', kind: 'number', description: 'Weapon rotation. Default 1.' },
      { name: 'weap_radius', kind: 'number', description: 'Weapon orbit radius. Default 1.' },
      { name: 'weap_radial_rotation', kind: 'number', description: 'Weapon rotation while orbiting. Default 1.' },
      { name: 'keep_while_firing', kind: 'bool', description: 'Keep held art visible while firing.' },
      { name: 'thrown', kind: 'bool', description: 'Weapon is thrown rather than held.' },
      { name: 'put_away', kind: 'bool', description: 'Draw the put-away pose.' },
    ],
  },
  { name: 'on_click', kind: 'function', type: 'function | { on = function }', description: 'Click handler function (or `{ on = function }`); spawn actors inside it with `wa.actors.spawn`.' },
  { name: 'params', kind: 'table', description: 'Drawing parameters for the weapon.', children: [
    { name: 'layer', kind: 'int', description: 'Draw layer.' },
    { name: 'depth', kind: 'int', description: 'Draw depth.' },
    { name: 'depth_prefix', kind: 'string', description: 'Depth prefix.' },
    { name: 'gpu_prefix', kind: 'string', description: 'Prefix for GPU sheet names.' },
    { name: 'truecolor_prefix', kind: 'string', description: 'Prefix for true-colour sheet names.' },
    { name: 'reserve_prefix', kind: 'string', description: 'Prefix for reserved sprite names.' },
    { name: 'worm_art', kind: 'table', type: 'mod paths', description: 'Sprites drawn in place of the worm.' },
    { name: 'worm_sprites_animate', kind: 'bool', description: 'Animate worm-pose sheets.' },
  ] },
  {
    name: 'projectile',
    kind: 'table',
    description:
      'Overlay weapon: replaces a stock slot projectile with a custom record built by `wa.weapons.launch`. Only these eight keys are accepted.',
    children: [
      { name: 'copy_from', kind: 'string', type: 'weapon id', description: 'Base stock missile weapon (required).' },
      { name: 'fires', kind: 'table', description: 'Overlay fire type and method.', children: recordTree('fires') },
      { name: 'missile', kind: 'table', description: 'Overlay missile body.', children: recordTree('missile') },
      { name: 'clusters', kind: 'table', description: 'Overlay cluster fan.', children: recordTree('clusters') },
      { name: 'sprite', kind: 'sprite', description: 'Mod-relative flight sprite sheet.' },
      { name: 'cluster_sprite', kind: 'sprite', description: 'Mod-relative cluster sprite sheet. Uses a WA sprite slot.' },
      { name: 'params', kind: 'table', description: 'Flat drawing params (sprite_columns, layer, depth, ...).' },
      { name: 'sprites', kind: 'table', type: 'mod paths', description: 'Extra sheets installed by the overlay.' },
    ],
  },
  {
    name: 'sheep_sprites',
    kind: 'table',
    type: 'two mod paths',
    description:
      'Two flying-sheep sheets `{ first, second }` as mod-relative `.png` paths. Use `sheep.flight_1` / `sheep.flight_2` for stock sprites.',
  },
  { name: 'raw', kind: 'table', type: '[offset] = int', description: 'Raw dword writes by record offset, like `[0x50] = 7`. Checked for the offset, fire type, collision shape (1..41) and, on a cluster burst, sprite count (at least 1); any other wrong value can crash the game.' },
];

const LAUNCH_GONE: TableField[] = [
  { name: 'damage', kind: 'int', gone: 'missile.explosion.power' },
  { name: 'sprite', kind: 'sprite', gone: 'missile.sprite' },
  { name: 'fuse', kind: 'int', gone: 'missile.fuse' },
  { name: 'sound', kind: 'int', gone: 'missile.flight_sound' },
  { name: 'explode_into', kind: 'string', gone: 'missile.burst' },
  { name: 'countdown', kind: 'int', gone: 'missile.countdown' },
  { name: 'explode_on_space', kind: 'bool', gone: 'missile.explode_on_space' },
  { name: 'terrain_keep_pct', kind: 'int', gone: 'missile.bounce.terrain_keep_pct' },
];

const LAUNCH: TableDoc = {
  tableDoc: true,
  id: 'wa.weapons.launch',
  title: 'Weapon launch',
  summary:
    'Launches a native WA missile from a weapon record with native lockstep, wind, trail, and collision.',
  usedBy: ['wa.weapons.launch'],
  source: 'crates/lua-host/src/api.rs `launch_args()` + record_table.rs `launch_writes()`',
  note:
    'Pass record overrides under `missile` and `clusters`. Flat keys like `damage` or `fuse` are rejected.',
  example: `local id = wa.weapons.launch({
  weapon = "stock.bazooka",
  owner = worm,
  x = worm.x,
  y = worm.y - 16,
  vx = 0,
  vy = 0,
  missile = {
    explosion = { power = 50 },
    fuse = 5000,
    trail = { sprite = 0 },
  },
})`,
  fields: [
    { name: 'weapon', kind: 'string', type: 'weapon id', required: true, description: 'Placed weapon ID (`px.javelin`) or `stock.<name>` to copy the record from.' },
    { name: 'owner', kind: 'handle', type: 'worm handle', required: true, description: 'Firing worm (required; 0 is rejected).' },
    { name: 'x', kind: 'number', type: 'px', required: true, description: 'Spawn point X.' },
    { name: 'y', kind: 'number', type: 'px', required: true, description: 'Spawn point Y.' },
    { name: 'vx', kind: 'number', type: 'px/frame', description: 'Initial horizontal speed. Default 0.' },
    { name: 'vy', kind: 'number', type: 'px/frame', description: 'Initial vertical speed. Default 0.' },
    { name: 'missile', kind: 'table', description: 'Missile body: blast, art, trail, physics, action, and burst.', children: recordTree('missile') },
    { name: 'clusters', kind: 'table', description: 'Cluster fan when the body bursts into clusters.', children: recordTree('clusters') },
    ...LAUNCH_GONE,
  ],
};

const WEAPON_SPEC: TableDoc = {
  tableDoc: true,
  id: 'wa.weapons.replace',
  title: 'Weapon spec (replace)',
  summary:
    'Table passed to `wa.weapons.replace`. Claim keys sit at the top level; record groups hold the weapon data.',
  usedBy: ['wa.weapons.replace'],
  source: 'crates/lua-host/src/api.rs `table_to_claim()` + crates/weapons/src/record.rs',
  note:
    '`wa.weapons.replace` claims the slot assigned to this weapon component; don\'t pass a slot index.',
  example: `wa.weapons.replace({
  copy_from = "stock.bazooka",
  name = "Heavy Bazooka",
  missile = {
    explosion = { power = 80, push_pct = 60 },
    gravity_pct = 90,
  },
})`,
  fields: [...WEAPON_CLAIM_FIELDS, ...recordGroups()],
};

const WEAPON_DATA: TableDoc = {
  tableDoc: true,
  id: 'wa.weapons.data',
  title: 'Weapon record (as read back)',
  summary:
    'Table returned by `wa.weapons.data(id)`: named weapon record fields grouped the same way as `wa.weapons.replace`, plus read-only `fires.as`.',
  usedBy: ['wa.weapons.data'],
  source: 'crates/lua-host/src/record_table.rs `to_table()` + crates/weapons/src/record.rs',
  note: 'Read-only. Action-specific fields (`bounce`, `homing`) only appear when the record uses that action.',
  fields: dataGroups(),
};

const SPAWN: TableDoc = {
  tableDoc: true,
  id: 'wa.actors.spawn',
  title: 'Actor spawn',
  summary:
    'Spawns a native LuaActor with only the behaviors specified in this table. Pass `owner = parent` to spawn a child actor.',
  usedBy: ['wa.actors.spawn'],
  source: 'crates/lua-host/src/spawn.rs `parse_spawn()` + `runtime_spawn()`',
  note: 'All collision settings live under `body`. Top-level collision keys (`kind`, `from`, `on_explode`, `collide*`, `mask*`, `shape`, `as_object`, `solid`) error.',
  example: `local a = wa.actors.spawn({
  sprite = "sprites/blade.png",
  x = 100,
  y = 200,
  origin = "center",
  gravity = 1,
  owner = worm,
  body = { shape = "worm", hits = { land = true }, hit_by = "all" },
})`,
  fields: [
    { name: 'x', kind: 'number', type: 'px', description: 'Spawn X.' },
    { name: 'y', kind: 'number', type: 'px', description: 'Spawn Y.' },
    { name: 'vx', kind: 'number', type: 'px/frame', description: 'Initial horizontal speed. Default 0.' },
    { name: 'vy', kind: 'number', type: 'px/frame', description: 'Initial vertical speed. Default 0.' },
    { name: 'owner', kind: 'handle', type: 'worm or actor handle', description: 'Owning worm or actor. Defaults to the callback worm or actor (`"none"` for neutral; required when the callback has neither).' },
    { name: 'sprite', kind: 'sprite', type: 'name | false | true', description: 'Sprite sheet. `false` hides it; `true` keeps the inherited sheet.' },
    { name: 'visibility', kind: 'handle', type: 'worm | actor | object', description: 'Draw the actor only where that entity is visible.' },
    { name: 'frame', kind: 'int', description: 'Starting animation frame.' },
    { name: 'origin', kind: 'enum', type: '"center" | "bottom"', values: [['center', 'center'], ['bottom', 'bottom']], description: 'Sprite anchor point. Default "center".' },
    {
      name: 'body',
      kind: 'table',
      description: 'Collision body: shape, outgoing movement, incoming attackers, push response, collision layer, and stamped mask. Without `body`, nothing collides with or hits the actor.',
      children: [
        { name: 'physics', kind: 'enum', type: '"mine"', values: [['mine', 'mine']], description: 'Uses stock mine physics (defaults `gravity = 1` and `persist = true`).' },
        { name: 'shape', kind: 'enum', type: '"worm" | "missile" | "sprite" | mod path', values: [['worm', 'worm'], ['missile', 'missile'], ['sprite', 'sprite']], description: 'Collision outline. Default `"worm"`, or `"missile"` with `physics = "mine"`. An image path works with `sprite = false` without using a sprite slot.' },
        { name: 'hits', kind: 'table', description: 'Outgoing movement layers: `land`, `worms`, `mines`, `crates`, `objects`, `missiles`. Defaults to `{}`.', children: [
          { name: 'land', kind: 'bool' },
          { name: 'worms', kind: 'bool' },
          { name: 'mines', kind: 'bool' },
          { name: 'crates', kind: 'bool' },
          { name: 'objects', kind: 'bool' },
          { name: 'missiles', kind: 'bool' },
        ] },
        { name: 'hit_by', kind: 'any', type: 'string | table', description: '"all" or { worms, missiles, arrows, mines, actors, bullets, melee, fire, dragon_ball, blasts }. Defaults to "all".' },
        { name: 'pushed_by', kind: 'table', description: 'Knockback scale (0..1) per attacker category: `worms`, `missiles`, `arrows`, `mines`, `actors`. Omitted entries use 1.' },
        { name: 'layer', kind: 'enum', type: '"object" | "missile"', values: [['object', 'object'], ['missile', 'missile']], description: 'Collision layer: `"object"` (layer 17: oil-drum layer) or `"missile"` (layer 15). Default `"object"`.' },
        { name: 'mask', kind: 'any', type: 'true | table', description: 'Stamps the opaque outline into the collision grid each frame (`true` for all, or `{ worms, land, weapons, actors, rope }`). `only_worms = true` beside `worms` (`{ worms = true, only_worms = true }`, optionally with `rope`) makes an outline only worms collide with, including a worm\'s own shots; refused with `weapons` or `actors`, and `wa.world.trace` / `wa.land.column` don\'t meet it while `worm:fits` does. Default false.' },
      ],
    },
    { name: 'visible', kind: 'bool', description: 'Default true.' },
    { name: 'gravity', kind: 'number', type: 'factor', description: 'Gravity scale factor (`1` normal, `0` none). Default 0.' },
    { name: 'magnetic', kind: 'number', type: '0..1000', description: 'Automatic magnetic response multiplier. Default 0 (opted out); fields sum in creation order before movement.' },
    { name: 'grab', kind: 'any', type: 'true | false | "worm" | "projectile"', description: 'How pickup tools treat this actor: `true` (object, default), `false` (ignore), `"worm"` (represents owner), or `"projectile"` (in flight).' },
    { name: 'holds_turn', kind: 'bool', description: 'Post-1.0. Default false. With true, WA waits for the actor as it waits for a moving mine: no damage is shown and the next turn doesn\'t start until the actor is gone or lets go (`a.holds_turn = false`). An actor that never lets go stops the match. Older DLLs ignore the spawn field.' },
    { name: 'loop', kind: 'bool', description: 'Loop the animation. Default false.' },
    { name: 'damage_terrain', kind: 'bool', description: 'Explosion damages terrain. Defaults to true when `explode` is set.' },
    { name: 'damage_worms', kind: 'bool', description: 'Explosion damages worms. Defaults to true when `explode` is set.' },
    { name: 'persist', kind: 'bool', description: 'Survives its explosion. Default false.' },
    { name: 'drown', kind: 'bool', description: 'Drowns in water. Default false. Frees the actor once it reaches the water, after its brain\'s frame call there when it has one (`ev.in_water`, `a:in_water()`), so it can remove itself first; 1.0 drowned only brainless actors and still does for replays it recorded.' },
    { name: 'cursor', kind: 'bool', description: 'Follow the world cursor. Default false.' },
    { name: 'on', kind: 'function', type: 'function | { frame, land, hit, touched, contact }', description: 'Event callbacks. A bare function is the `frame` handler; a table sets `frame`, `land`, `hit`, `touched` (something ran into this actor), and `contact` (this actor ran into something). After `a:sleep`, `frame` receives `ev.slept`.' },
    {
      name: 'explode',
      kind: 'table',
      type: 'bool | table',
      description: 'Explode on removal. `true` uses defaults; a table overrides them.',
      children: [
        { name: 'damage', kind: 'int', description: 'Damage. Default 50.' },
        { name: 'id', kind: 'int', description: 'Explosion ID. Default 100.' },
        { name: 'below', kind: 'bool', description: 'Place the blast 1 px lower. Default true.' },
        { name: 'now', kind: 'bool', description: 'Explode immediately. Default false.' },
      ],
    },
  ],
};

const LIGHT_SPEC: TableDoc = {
  tableDoc: true,
  id: 'a.light',
  title: 'Fog light',
  summary:
    'Light spec for `a.light` and `wa.fog.light`. Visual only; never affects simulation.',
  usedBy: ['a.light', 'wa.fog.light'],
  source: 'crates/lua-host/src/api.rs (bind_fog) + crates/lua-host/src/light.rs',
  note:
    '`a.light` also accepts a preset string (`"projectile"`) or `false` to disable; `wa.fog.light` requires a table. Call `wa.fog.defaults()` for all defaults.',
  fields: [
    { name: 'kind', kind: 'enum', type: '"worm" | "animal" | "projectile" | "crate" | string', values: [['worm', 'worm'], ['animal', 'animal'], ['projectile', 'projectile'], ['crate', 'crate']], description: 'Light preset. Visible world actors default to the profile projectile light; invisible, cursor, and screen-space actors start with none.' },
    { name: 'mode', kind: 'enum', type: '"light" | "dark" | "shadow"', values: [['light', 'light'], ['dark', 'dark'], ['shadow', 'shadow']], description: '`light` (default) lights the area; `dark` shades what its cast sees; `shadow` shades what is occluded within reach. Darkness overrides light.' },
    { name: 'circle', kind: 'int', type: '0..700 px', description: 'Lit circle radius. Omitted geometry defaults from `kind`.' },
    { name: 'cone', kind: 'table', description: 'Directional light cone. Omitted geometry defaults from `kind`.', children: [
      { name: 'length', kind: 'number', description: 'Cone length.' },
      { name: 'width', kind: 'number', description: 'Cone width.' },
      { name: 'toward', kind: 'enum', type: 'velocity | angle | facing | degrees', values: [['velocity', 'velocity'], ['angle', 'angle'], ['facing', 'facing'], ['degrees', 'degrees']], description: 'Cone direction. Default `velocity`; free lights require numeric degrees.' },
    ] },
    { name: 'shadow_cast', kind: 'bool', description: 'Whether the light casts shadows. Defaults from `kind`.' },
    { name: 'seen_by', kind: 'enum', type: '"owner" | "everyone"', values: [['owner', 'owner'], ['everyone', 'everyone']], description: 'Who sees the light. Default `owner` (owning worm\'s side per `view_ownership`, or everyone if unowned).' },
    { name: 'discover', kind: 'bool', description: 'Record terrain memory where lit. Requires `seen_by = "owner"`; dark and shadow lights never record memory.' },
    { name: 'color', kind: 'int', type: '0xRRGGBB', description: 'Optional light tint colour (24-bit RGB).' },
    { name: 'strength', kind: 'int', type: '0..255', description: 'Strength of a dark or shadow light.' },
    { name: 'owner_strength', kind: 'int', type: '0..255', description: 'Strength seen by the owner\'s side (dark and shadow only).' },
    { name: 'reach', kind: 'int', type: '0..700 px', description: 'Maximum cast reach. `circle` (<= `reach`) sets how far darkness spreads inside it.' },
    { name: 'without_fog', kind: 'bool', description: 'Dark and shadow only: draw even when fog is disabled.' },
    { name: 'into_terrain', kind: 'table', type: '{ depth, falloff }', description: 'Dark only: extends darkness `depth` px into reached terrain, fading over `falloff` px (0..32 each).' },
    { name: 'fill', kind: 'table', type: 'true | { flow = px }', description: 'Fill the whole circle, or flow out up to 2x reach instead of a hard edge.' },
    // Free-light extras (wa.fog.light).
    { name: 'x', kind: 'number', type: 'px', description: 'Free light only: X.' },
    { name: 'y', kind: 'number', type: 'px', description: 'Free light only: Y.' },
    { name: 'owner', kind: 'handle', type: 'worm', description: 'Free light only: owning worm for visibility. Default: everyone.' },
    { name: 'fade', kind: 'int', type: 'ms', description: 'Free light only: duration before the circle closes and the light is removed.' },
  ],
};

const FOG_SETTINGS: TableDoc = {
  tableDoc: true,
  id: 'wa.fog.set',
  title: 'Fog settings',
  summary: 'Updates live fog settings starting from current values.',
  usedBy: ['wa.fog.set'],
  source: 'crates/lua-host/src/api.rs (bind_fog, fog_value)',
  note:
    'Call `wa.fog.defaults()` for the full list of settings and defaults. Invalid keys or values error without changing the fog.',
  fields: [
    { name: 'circle_radius', kind: 'number', type: 'px', description: 'Worm awareness circle radius. Default 250.' },
    { name: 'cone_width', kind: 'number', type: 'degrees', description: 'Worm aim cone width. Default 45.' },
    { name: 'cone_length', kind: 'number', type: 'px', description: 'Worm aim cone reach. Default 0.' },
    { name: 'shadow_cast', kind: 'bool', description: 'Terrain blocks worm vision. Default true.' },
    { name: 'discover', kind: 'enum', type: 'off | texture | live | premapped', description: 'Terrain memory mode. Default texture (1).' },
    { name: 'view_ownership', kind: 'enum', type: 'alliance | active | everyone', description: 'Whose vision lights the map. Default active (1).' },
    { name: 'animal_circle_radius', kind: 'number', type: 'px', description: 'Animal awareness circle radius. Default 150.' },
    { name: 'animal_cone_length', kind: 'number', type: 'px', description: 'Animal cone reach. Default 0.' },
    { name: 'animal_cone_width', kind: 'number', type: 'degrees', description: 'Animal cone width. Default 45.' },
    { name: 'proj_circle', kind: 'number', type: 'px', description: 'Projectile awareness padding. Default 5.' },
    { name: 'proj_cone_length', kind: 'number', type: 'px', description: 'Projectile cone reach. Default 0.' },
    { name: 'proj_cone_width', kind: 'number', type: 'degrees', description: 'Projectile cone width. Default 45.' },
    { name: 'proj_shadow_cast', kind: 'bool', description: 'Projectile vision casts shadows. Default false.' },
    { name: 'explosion_circle', kind: 'number', type: 'px', description: 'Explosion light radius. Default 40.' },
    { name: 'explosion_shadow_cast', kind: 'bool', description: 'Explosion light casts shadows. Default true.' },
    { name: 'crate_circle', kind: 'number', type: 'px', description: 'Crate awareness circle radius. Default 20.' },
    { name: 'spectator_mode', kind: 'bool', description: 'Reveal the map to spectators. Default true.' },
    { name: 'placement_vision', kind: 'bool', description: 'Map visible during worm placement. Default false.' },
    { name: 'fog_floor', kind: 'int', type: '0..100 %', description: 'Minimum brightness everywhere. 100 fully lights the map and disables terrain memory. Default 0.' },
    { name: 'explosion_ownership', kind: 'enum', type: 'everyone | active', description: 'Who sees explosion light. Default everyone (0).' },
    { name: 'proj_ownership', kind: 'enum', type: 'everyone | active', description: 'Who sees projectile light. Default everyone (0).' },
    { name: 'crate_shadow_cast', kind: 'bool', description: 'Crate vision casts shadows. Default true.' },
    { name: 'hide_enemy_hud', kind: 'bool', description: 'Hide other sides\' HUD. Default false.' },
    { name: 'hide_enemy_pan', kind: 'bool', description: 'Play every positional sound from the middle during a turn of a side the viewer doesn\'t own (between turns, the side that played last). Volume is kept. Default false.' },
  ],
};

const BRUSH_SPEC: TableDoc = {
  tableDoc: true,
  id: 'wa.draw.brush',
  title: 'Draw brush',
  summary:
    'Pre-configured sprite brush so `brush:box`, `brush:boxes`, and `brush:quads` don\'t allocate per-frame tables.',
  usedBy: ['wa.draw.brush'],
  source: 'crates/lua-host/src/brush.rs (wa.draw.brush)',
  note:
    'Pass `visibility` (a worm, actor or world object) to `brush:box`, `brush:boxes`, or `brush:quads`. `sprite` is required. Draw methods work inside `wa.on.draw` only. `brush:keep` returns a handle the engine draws every frame (fill it with `kept:boxes` / `kept:quads`); a brush with `glow` or `tint` can\'t be kept. `brush.width` / `brush.height` give a frame size inside `wa.on.draw`.',
  example: `local glow = wa.draw.brush({
  sprite = "sprites/Glow.png",
  blend = "add",
})

wa.on.draw(function()
  glow:box(x, y, 24, 24, angle)
end)`,
  fields: [
    { name: 'sprite', kind: 'sprite', required: true, description: 'Sprite sheet to draw (mod paths resolve against the creating mod; a stock sprite by Gfx.dir name once listed in `wa.assets.load{ wa_sprites }`).' },
    { name: 'frame', kind: 'int', description: 'Default frame for every draw. Default 0.' },
    { name: 'blend', kind: 'enum', type: 'blend mode', values: [['alpha', 'alpha'], ['add', 'add']], description: 'Alpha (default) or additive.' },
    { name: 'depth', kind: 'int', description: 'Draw depth (like `wa.draw.quad`). Defaults to the GPU objects band.' },
    { name: 'color', kind: 'int', type: '0xAARRGGBB', description: 'Tint for all four corners. Default 0xFFFFFFFF.' },
    { name: 'colors', kind: 'table', type: '{ c1, c2, c3, c4 }', description: 'Per-corner tint; overrides `color`.' },
    { name: 'uv', kind: 'table', type: '{ u0, v0, u1, v1 }', description: 'Frame sub-rectangle (0..1 each). Defaults to the full frame.' },
    { name: 'occluded_by', kind: 'table', type: '{ "terrain", "water" }', description: 'What hides the draw besides its depth: solid land, WA\'s front water.' },
    { name: 'glow', kind: 'bool', description: 'Draws the tint glow of each draw\'s visibility entity (worm, actor or world object) behind it. A brush with glow or tint can\'t be kept.' },
    { name: 'tint', kind: 'bool', description: 'Inherits the visibility entity\'s full tint (colour, blend, light and glow); defaults to `glow`. Needs a visibility entity; a brush with glow or tint can\'t be kept.' },
    { name: 'over_labels', kind: 'bool', description: 'Front draws only: draw over the worms\' name, team and health labels too, still under fog and darkness. Errors with `depth` at `wa.depth.FRONT` or further, or with `occluded_by` water.' },
  ],
};

const FIRE_BULLET: TableDoc = {
  tableDoc: true,
  id: 'wa.weapons.fire_bullet',
  title: 'Hitscan round',
  summary: 'Fires a native hitscan bullet using a stock gun template.',
  usedBy: ['wa.weapons.fire_bullet'],
  source: 'crates/lua-host/src/api.rs (wa.weapons.fire_bullet)',
  fields: [
    { name: 'weapon', kind: 'string', type: 'stock.<name>', required: true, description: 'Template: `stock.shotgun`, `stock.handgun`, `stock.uzi`, or `stock.minigun`.' },
    { name: 'owner', kind: 'handle', type: 'worm', required: true, description: 'Firing worm (must be alive).' },
    { name: 'x', kind: 'int', type: 'px', required: true, description: 'Start X.' },
    { name: 'y', kind: 'int', type: 'px', required: true, description: 'Start Y.' },
    { name: 'dx', kind: 'number', description: 'Direction X.' },
    { name: 'dy', kind: 'number', description: 'Direction Y.' },
    { name: 'damage', kind: 'int', description: 'Bullet damage.' },
    { name: 'ignore', kind: 'handle', type: 'entity', description: 'Entity the bullet passes through.' },
  ],
};

const ASSETS_LOAD: TableDoc = {
  tableDoc: true,
  id: 'wa.assets.load',
  title: 'Component assets',
  summary: 'Loads sprites and sounds for a component during `install`.',
  usedBy: ['wa.assets.load'],
  source: 'crates/lua-host/src/api.rs (wa.assets.load)',
  fields: [
    { name: 'sprites', kind: 'table', type: 'string[]', description: 'Mod-relative sprite paths.' },
    { name: 'sounds', kind: 'table', type: 'string[]', description: 'Mod-relative WAV paths, or `soundbank/<Bank>/<Line>` for stock soundbank lines. Only declared lines are loaded.' },
    { name: 'gpu_prefix', kind: 'string', description: 'Prefix stripped when uploading sheets, like `"sprites/"`.' },
    { name: 'wa_sprites', kind: 'table', type: 'string[]', description: 'Stock sprites to copy into the match atlas by Gfx.dir name (`wbrth1`) or group (`worm`) for full-colour drawing.' },
    {
      name: 'worm_glow',
      kind: 'any',
      type: 'true | { radius, pad, gain }',
      description: 'Match-wide worm glow shape (also applied to placed weapon worm sheets).',
      children: [
        { name: 'radius', kind: 'int', type: 'px', description: 'Blur radius (uses default if omitted).' },
        { name: 'pad', kind: 'int', type: 'px', description: 'Padding around the blur (defaults from `radius`).' },
        { name: 'gain', kind: 'number', description: 'Glow intensity (uses default if omitted).' },
      ],
    },
  ],
};

const HUD_WINDOW: TableDoc = {
  tableDoc: true,
  id: 'wa.hud.window',
  title: 'HUD window',
  summary:
    'WA-styled text window sized to its content and open until closed or match end.',
  usedBy: ['wa.hud.window'],
  source: 'crates/lua-host/src/hud_window.rs',
  note:
    'Max 32 open. Fades out while the weapon panel is open unless `over_panel = true`.',
  example: `local window = wa.hud.window({
  text = "Turn 3",
  x = 10,
  y = 10,
  align = "top_left",
  font = "standard",
  color = "yellow",
  max_width = 240,
})
window:set({ text = "Turn 4" })
window:close()`,
  fields: [
    { name: 'text', kind: 'string', description: 'Window text (`\\n` for line breaks). Use `text` or `lines`.' },
    { name: 'lines', kind: 'table', type: '{ string | { text, color } }[]', description: 'Line entries, optionally with per-line `color`. Use `text` or `lines`.' },
    { name: 'x', kind: 'number', type: 'px', description: 'Horizontal offset from the `align` anchor. Default 0.' },
    { name: 'y', kind: 'number', type: 'px', description: 'Vertical offset from the `align` anchor. Default 0.' },
    {
      name: 'align',
      kind: 'enum',
      type: 'screen anchor',
      values: [
        ['top_left', 'top_left'], ['top', 'top'], ['top_right', 'top_right'],
        ['left', 'left'], ['center', 'center'], ['right', 'right'],
        ['bottom_left', 'bottom_left'], ['bottom', 'bottom'], ['bottom_right', 'bottom_right'],
      ],
      description: 'Screen and box anchor point that `x` and `y` offset from.',
    },
    { name: 'font', kind: 'enum', type: 'font', values: [['small', 'small'], ['standard', 'standard'], ['medium', 'medium']], description: 'WA font: `small`, `standard` (round timer font), or `medium`.' },
    { name: 'color', kind: 'enum', type: 'colour', values: [['white', 'white'], ['grey', 'grey'], ['red', 'red'], ['blue', 'blue'], ['green', 'green'], ['yellow', 'yellow'], ['purple', 'purple'], ['cyan', 'cyan']], description: 'Text colour.' },
    { name: 'border', kind: 'enum', type: 'colour | none', values: [['white', 'white'], ['grey', 'grey'], ['red', 'red'], ['blue', 'blue'], ['green', 'green'], ['yellow', 'yellow'], ['purple', 'purple'], ['cyan', 'cyan'], ['none', 'none']], description: 'Box border colour, or `none`.' },
    { name: 'max_width', kind: 'int', type: 'px', description: 'Word-wrap width in px.' },
    { name: 'to', kind: 'enum', type: 'audience', values: [['all', 'all'], ['active', 'active'], ['coalition', 'coalition']], description: 'Audience: everyone, active player, or active coalition.' },
    { name: 'alliance', kind: 'int', type: '0..5', description: 'Coalition index when `to = "coalition"` (0 red .. 5 cyan).' },
    { name: 'over_panel', kind: 'bool', description: 'Keep drawing while the weapon panel is open.' },
  ],
};

const WORLD_SWEEP: TableDoc = {
  tableDoc: true,
  id: 'wa.world.trace',
  title: 'World sweep / overlap',
  summary: 'Sweeps a circle against terrain and world objects, or tests one circle for overlap.',
  usedBy: ['wa.world.trace', 'wa.world.collides'],
  source: 'crates/lua-host/src/spawn.rs (shape_query)',
  note: 'Positions are pixels. radius is a whole number of pixels, 0 to 64. Omit with to test terrain only.',
  example: 'local hit = wa.world.trace({\n  x0 = worm.x, y0 = worm.y, x1 = aim_x, y1 = aim_y,\n  radius = 6, with = { "terrain", "worms" },\n})',
  fields: [
    { name: 'x0', kind: 'number', type: 'px', required: true, description: 'Sweep start X. Required by wa.world.trace.' },
    { name: 'y0', kind: 'number', type: 'px', required: true, description: 'Sweep start Y. Required by wa.world.trace.' },
    { name: 'x1', kind: 'number', type: 'px', required: true, description: 'Sweep end X. Required by wa.world.trace.' },
    { name: 'y1', kind: 'number', type: 'px', required: true, description: 'Sweep end Y. Required by wa.world.trace.' },
    { name: 'x', kind: 'number', type: 'px', description: 'Overlap centre X, for wa.world.collides instead of x0/y0/x1/y1.' },
    { name: 'y', kind: 'number', type: 'px', description: 'Overlap centre Y, for wa.world.collides instead of x0/y0/x1/y1.' },
    { name: 'radius', kind: 'int', type: '0..64 px', description: 'Swept or tested circle radius; whole pixels. Default 0.' },
    {
      name: 'with',
      kind: 'table',
      type: '{ target, ... }',
      values: [
        ['terrain', 'terrain'], ['worms', 'worms'], ['crates', 'crates'], ['oil', 'oil'],
        ['mines', 'mines'], ['graves', 'graves'], ['actors', 'actors'], ['missiles', 'missiles'],
      ],
      description: 'What the circle tests against. Defaults to { "terrain" }.',
    },
    { name: 'ignore', kind: 'table', type: '{ handle, ... }', description: 'World handles or entities to leave out of the test.' },
    {
      name: 'grab',
      kind: 'table',
      type: '{ "object" | "worm" | "projectile", ... }',
      values: [['object', 'object'], ['worm', 'worm'], ['projectile', 'projectile']],
      description: 'For wa.world.trace: only actors whose grab matches one of these. Left out, every actor is tested.',
    },
  ],
};

const WORLD_BLAST: TableDoc = {
  tableDoc: true,
  id: 'wa.world.blast',
  title: 'World blast & explosion',
  summary: 'Deals radial damage with linear falloff from body centres and cuts a terrain crater.',
  usedBy: ['wa.world.blast', 'wa.world.explode'],
  source: 'crates/lua-host/src/spawn.rs (blast spec)',
  note: 'Simulation callbacks only. Distances are pixels. damage is 0..10000, radius 1..8192, push_pct 0..1000, and terrain_radius 0..200.',
  example: 'wa.world.blast({ x = worm.x, y = worm.y, owner = worm, damage = 60, radius = 120, terrain_radius = 60 })',
  fields: [
    { name: 'x', kind: 'number', type: 'px', required: true, description: 'Blast centre X.' },
    { name: 'y', kind: 'number', type: 'px', required: true, description: 'Blast centre Y.' },
    { name: 'owner', kind: 'handle', type: 'worm | actor', description: 'Owner credited with the blast; defaults to the callback worm.' },
    { name: 'damage', kind: 'int', type: '0..10000', description: 'Maximum damage at the centre. Default 90.' },
    { name: 'radius', kind: 'int', type: '1..8192 px', description: 'Damage and push radius. Default 184.' },
    { name: 'push_pct', kind: 'int', type: '0..1000', description: 'Push force as a percentage. Default 60.' },
    { name: 'terrain_radius', kind: 'int', type: '0..200 px', description: 'Crater radius; 0 cuts no terrain. Default 90 for blast, 0 for explode.' },
    { name: 'kind', kind: 'string', description: 'Optional explosion kind name forwarded to the blast.' },
  ],
};

const MAGNETISM_FIELD: TableDoc = {
  tableDoc: true,
  id: 'wa.magnetism.field',
  title: 'Magnetic field',
  summary: 'Registers a match-wide magnetic field on an actor or at a fixed point.',
  usedBy: ['wa.magnetism.field'],
  source: 'crates/lua-host/src/magnetism.rs',
  note: 'Simulation callbacks only. Fields sum across mods and vanish when their source does. Max 256 per match.',
  example: 'local field = wa.magnetism.field({ source = magnet_actor, range = 170, strength = 14000, polarity = "repel" })',
  fields: [
    { name: 'source', kind: 'handle', type: 'actor', description: 'Live actor the field follows. Use this or x/y, not both.' },
    { name: 'x', kind: 'number', type: 'px', description: 'Point field X.' },
    { name: 'y', kind: 'number', type: 'px', description: 'Point field Y.' },
    { name: 'range', kind: 'number', type: 'px', description: 'Reach of the field. Default 170.' },
    { name: 'strength', kind: 'number', description: 'Field strength before distance falloff. Default 14000.' },
    { name: 'max_force', kind: 'number', type: 'px/frame', description: 'Clamp on the force applied per body. Default 12.' },
    { name: 'softening', kind: 'number', description: 'Softens the force near the centre to avoid singularities. Default 5.' },
    { name: 'polarity', kind: 'enum', values: [['repel', 'repel'], ['attract', 'attract']], description: 'Push bodies away or pull them in. Default "repel".' },
    { name: 'enabled', kind: 'bool', description: 'Whether the field acts right away. Default true.' },
    { name: 'native', kind: 'bool', description: 'Let the native engine apply the field; false leaves it to Lua. Default true.' },
  ],
};

const CRATE_SPAWN: TableDoc = {
  tableDoc: true,
  id: 'wa.crates.spawn',
  title: 'Crate spawn',
  summary: 'Spawns a weapon, utility, or health crate delivered by chute, teleport, or immediately.',
  usedBy: ['wa.crates.spawn'],
  source: 'crates/lua-host/src/api.rs (crate_args)',
  note: 'Simulation callbacks only. Weapon and utility crates draw from the match crate deck unless contents is set.',
  example: 'local crate = wa.crates.spawn({ x = worm.x, y = worm.y, kind = "health", health = 40, drop = "teleport" })',
  fields: [
    { name: 'x', kind: 'number', type: 'px', required: true, description: 'Crate X.' },
    { name: 'y', kind: 'number', type: 'px', required: true, description: 'Crate Y.' },
    { name: 'kind', kind: 'enum', values: [['weapon', 'weapon'], ['utility', 'utility'], ['health', 'health']], description: 'Crate kind. Default "weapon".' },
    { name: 'contents', kind: 'string', type: 'weapon id', description: 'Weapon the crate holds, instead of drawing from the deck.' },
    { name: 'amount', kind: 'int', type: '-1..99', description: 'Ammo in the crate; -1 means infinite. Requires contents.' },
    { name: 'health', kind: 'int', type: '1..1000', description: 'Health restored by a health crate. Default 25; health crates only.' },
    { name: 'drop', kind: 'enum', values: [['chute', 'chute'], ['teleport', 'teleport'], ['none', 'none']], description: 'Delivery style. Default "chute"; "none" places it immediately.' },
  ],
};

const CRATE_ODDS: TableDoc = {
  tableDoc: true,
  id: 'wa.crates.set_odds',
  title: 'Crate drop odds',
  summary: 'Each kind chance per turn drop, in percent; the remainder is no crate.',
  usedBy: ['wa.crates.odds', 'wa.crates.set_odds'],
  source: 'crates/lua-host/src/api.rs (bind_crate_odds)',
  note: 'Simulation callbacks only. Applies to spawned, mystery, and Crate Shower crates for the rest of the round.',
  example: 'wa.crates.set_odds({ weapon = 50, health = 25, utility = 10 })',
  fields: [
    { name: 'weapon', kind: 'int', type: '0..100 %', description: 'Chance of a weapon crate per turn drop.' },
    { name: 'health', kind: 'int', type: '0..100 %', description: 'Chance of a health crate per turn drop.' },
    { name: 'utility', kind: 'int', type: '0..100 %', description: 'Chance of a utility crate per turn drop.' },
  ],
};

const CRATE_SHARES: TableDoc = {
  tableDoc: true,
  id: 'wa.crates.set_shares',
  title: 'Crate weapon shares',
  summary: 'Each weapon share of its kind crates, in percent, with round-start weights for the rest.',
  usedBy: ['wa.crates.shares', 'wa.crates.set_shares'],
  source: 'crates/lua-host/src/api.rs (bind_crate_odds)',
  note: 'Simulation callbacks only. A value of false restores that weapon round-start weighting. Remaining weapons split the rest by their round-start weights.',
  example: 'wa.crates.set_shares({ ["px.javelin"] = 40, ["stock.bazooka"] = false })',
  fields: [
    { name: '["<weapon id>"]', kind: 'int', type: '0..100 % | false', description: 'Share for one weapon ID, or false to restore its round-start weighting.' },
  ],
};

const CRATE_DROP: TableDoc = {
  tableDoc: true,
  id: 'wa.crates.set_drop',
  title: 'Crate drop style',
  summary: 'Makes crates pop into place with an optional pitch and height, or restores the stock drops.',
  usedBy: ['wa.crates.set_drop'],
  source: 'crates/lua-host/src/api.rs (crate_drop)',
  note: 'Simulation callbacks only. Call with "pop" and a table, or with false/nothing to restore WA chutes and teleports.',
  example: 'wa.crates.set_drop("pop", { pitch = 4, height = { min = 16, max = 48 } })',
  fields: [
    { name: 'how', kind: 'enum', type: 'first argument', values: [['pop', 'pop'], ['false', 'false']], description: '"pop" uses this style; false restores the stock drops.' },
    { name: 'pitch', kind: 'number', type: '0..12 semitones', description: 'Pitch shift of the pop sound. Default 0.' },
    { name: 'height', kind: 'any', type: '0..100 px | { min, max }', description: 'Pop height in whole pixels, or a min/max range. Default 0.' },
  ],
};

const HUD_TRAY: TableDoc = {
  tableDoc: true,
  id: 'wa.hud.tray.add',
  title: 'HUD tray entry',
  summary: 'Adds a weapon or short text cell to the top-right HUD tray using weapon-panel styling.',
  usedBy: ['wa.hud.tray.add'],
  source: 'crates/lua-host/src/hud_tray.rs',
  note: 'Client-local; safe in any callback. Max 32 entries across all mods. Adding the same team + weapon/text returns the existing entry.',
  example: 'wa.hud.tray.add({ weapon = "stock.bazooka", team = 1, key = "TAB" })',
  fields: [
    { name: 'weapon', kind: 'string', type: 'weapon id', description: 'Placed or stock weapon whose icon and ammo the cell shows. Use this or text.' },
    { name: 'text', kind: 'string', type: '1..4 bytes', description: 'Short text cell instead of a weapon icon.' },
    { name: 'team', kind: 'int', type: '1..6', required: true, description: 'Team whose tray the entry belongs to, usually worm.team.' },
    { name: 'key', kind: 'string', type: 'up to 8 bytes', description: 'Key label shown under the cell. false clears it.' },
    { name: 'to', kind: 'enum', values: [['coalition', 'coalition'], ['active', 'active'], ['all', 'all']], description: 'Audience that sees the cell. Defaults to the turn team side.' },
    { name: 'lit', kind: 'bool', description: 'Keep the entry after its team runs out of ammo.' },
    { name: 'progress', kind: 'number', type: '0..1 | false', description: 'Fill the cell with a progress overlay; false clears it.' },
    { name: 'greyed', kind: 'bool', description: 'Draw the cell greyed out.' },
  ],
};

const HUD_UTILITIES: TableDoc = {
  tableDoc: true,
  id: 'wa.hud.utilities.add',
  title: 'HUD utility entry',
  summary: 'Adds a weapon icon to the stock utility tray above the wind bar.',
  usedBy: ['wa.hud.utilities.add'],
  source: 'crates/lua-host/src/hud_utilities.rs',
  note: 'Client-local; safe in any callback. Worm entries show on that worm turn and drop on death; team entries show on that team turn. Max 32 across all mods.',
  example: 'wa.hud.utilities.add({ weapon = "stock.low_gravity", team = 1 })',
  fields: [
    { name: 'weapon', kind: 'string', type: 'weapon id', required: true, description: 'Placed or stock weapon ID whose icon is shown.' },
    { name: 'worm', kind: 'handle', type: 'worm', description: 'Show while this worm has the turn. Use this or team, not both.' },
    { name: 'team', kind: 'int', type: '1..6', description: 'Show while this team has the turn. Use this or worm, not both.' },
  ],
};

const SOUND_PLAY: TableDoc = {
  tableDoc: true,
  id: 'wa.sound.play',
  title: 'Sound playback options',
  summary: 'Optional third argument of `wa.sound.play(target, id, opts)`: pitch offset and WA sound flags.',
  usedBy: ['wa.sound.play'],
  source: 'crates/lua-host/src/spawn.rs (bind_sound, sound_point)',
  note: 'Client-local; safe in any callback. Returns a movable `SoundVoice` only when `target` is a `{ x, y }` point (entity targets return `nil`). `pitch` works only when `id` is a numeric stock sound ID; passing `pitch` with a string path raises an error.',
  example: 'wa.sound.play(worm, 12, { pitch = 2, flags = 8 })',
  fields: [
    { name: 'pitch', kind: 'number', type: '-24..24 semitones', description: 'Playback pitch offset in semitones (numeric stock sound IDs only).' },
    { name: 'flags', kind: 'int', description: 'WA sound flags passed through to the voice. Default 8.' },
  ],
};

const WEAPONS_FIRE: TableDoc = {
  tableDoc: true,
  id: 'wa.weapons.fire',
  title: 'Weapon fire event',
  summary: 'Calls a placed weapon on_fire handler by ID without wind-up or ammo cost.',
  usedBy: ['wa.weapons.fire'],
  source: 'crates/lua-host/src/api.rs (weapons.fire)',
  note: 'Simulation callbacks only. Positions are pixels and speeds are pixels per frame. Extra keys are passed through to on_fire.',
  example: 'wa.weapons.fire({ weapon = "stock.baseball_bat", worm = worm, x = worm.x, y = worm.y })',
  fields: [
    { name: 'weapon', kind: 'string', type: 'weapon id', required: true, description: 'Placed weapon whose on_fire handler runs.' },
    { name: 'worm', kind: 'handle', type: 'worm', required: true, description: 'Worm firing the weapon.' },
    { name: 'x', kind: 'number', type: 'px', description: 'Fire origin X; defaults to the worm position.' },
    { name: 'y', kind: 'number', type: 'px', description: 'Fire origin Y; defaults to the worm position.' },
    { name: 'vx', kind: 'number', type: 'px/frame', description: 'Aim velocity X forwarded to the handler. Default 0.' },
    { name: 'vy', kind: 'number', type: 'px/frame', description: 'Aim velocity Y forwarded to the handler. Default 0.' },
    { name: 'extra', kind: 'any', description: 'Any other key (for example `damage`) is copied into the event table untouched.' },
  ],
};

const DRAW_TILES: TableDoc = {
  tableDoc: true,
  id: 'wa.draw.tiles',
  title: 'Tile layer',
  summary: 'Draws a slanted grid of square tiles across a world rect.',
  usedBy: ['wa.draw.tiles'],
  source: 'crates/lua-host/src/weather_layers.rs',
  note: 'Inside wa.on.draw only. size is at least 1 px; frame = -1 skips drawing. The layer fades in over fade px below from.',
  example: 'wa.draw.tiles({ sprite = "sprites/rain", size = 8, x = 0, y = -40, slant = 2, view = view })',
  fields: [
    { name: 'sprite', kind: 'sprite', required: true, description: 'Sprite sheet to draw.' },
    { name: 'view', kind: 'table', type: 'world rect', required: true, description: 'Rect to cover, usually the view passed to wa.on.draw.' },
    { name: 'size', kind: 'number', type: '>= 1 px', description: 'Tile width and height.' },
    { name: 'x', kind: 'number', type: 'px', description: 'Grid anchor X.' },
    { name: 'y', kind: 'number', type: 'px', description: 'Grid anchor Y.' },
    { name: 'slant', kind: 'number', type: 'px per px', description: 'Horizontal shift per vertical pixel.' },
    { name: 'frame', kind: 'int', description: 'Tile frame; -1 skips drawing. One tile in thin shows frame - 1.' },
    { name: 'thin', kind: 'number', type: '0..1', description: 'Fraction of tiles that use the thin variant.' },
    { name: 'depth', kind: 'int', description: 'Draw depth.' },
    { name: 'blend', kind: 'enum', values: [['alpha', 'alpha'], ['add', 'add']], description: 'Blend mode.' },
    { name: 'color', kind: 'int', type: '0xAARRGGBB', description: 'Tile tint.' },
    { name: 'from', kind: 'number', type: 'px', description: 'Y below which the layer draws.' },
    { name: 'fade', kind: 'number', type: 'px', description: 'Fade-in distance below from.' },
    { name: 'to', kind: 'number', type: 'px', description: 'Y at which the layer stops.' },
  ],
};

const DRAW_FLAKES: TableDoc = {
  tableDoc: true,
  id: 'wa.draw.flakes',
  title: 'Flake layer',
  summary: 'Draws deterministic scattered flakes over a world rect, one grid layer per class factor.',
  usedBy: ['wa.draw.flakes'],
  source: 'crates/lua-host/src/weather_layers.rs',
  note: 'Inside wa.on.draw only. A cell spawns a flake when its hash is under keep (out of 65536); the hash also picks offset, sway, size, alpha, and frame.',
  example: 'wa.draw.flakes({ sprite = "sprites/snow", frames = { 0, 1 }, cell = 24, size = 3, view = view })',
  fields: [
    { name: 'sprite', kind: 'sprite', required: true, description: 'Sprite sheet to draw.' },
    { name: 'view', kind: 'table', type: 'world rect', required: true, description: 'Rect to cover.' },
    { name: 'frames', kind: 'table', type: '{ int, int }', description: 'Two frame indices the hash chooses between.' },
    { name: 'classes', kind: 'table', type: '{ number, ... }', description: 'Parallax factors; one grid layer is drawn per factor.' },
    { name: 'cell', kind: 'number', type: 'px', description: 'Grid cell size.' },
    { name: 'size', kind: 'number', type: 'px', description: 'Flake size.' },
    { name: 'sway', kind: 'number', type: 'px', description: 'Horizontal sway amplitude.' },
    { name: 'alpha', kind: 'int', type: '0..255', description: 'Flake opacity.' },
    { name: 'x', kind: 'number', type: 'px', description: 'Grid anchor X.' },
    { name: 'y', kind: 'number', type: 'px', description: 'Grid anchor Y.' },
    { name: 'drift', kind: 'number', type: 'px/frame', description: 'Horizontal drift per frame.' },
    { name: 'fall', kind: 'number', type: 'px/frame', description: 'Vertical fall per frame.' },
    { name: 'seed', kind: 'int', description: 'Hash seed for the scatter.' },
    { name: 'keep', kind: 'int', type: '0..65536', description: 'Spawn threshold: a cell keeps a flake when its hash is below this.' },
    { name: 'now', kind: 'number', type: 'ms', description: 'Animation clock.' },
    { name: 'from', kind: 'number', type: 'px', description: 'Y below which the layer draws.' },
    { name: 'fade', kind: 'number', type: 'px', description: 'Fade-in distance below from.' },
    { name: 'depth', kind: 'int', description: 'Draw depth.' },
    { name: 'blend', kind: 'enum', values: [['alpha', 'alpha'], ['add', 'add']], description: 'Blend mode.' },
  ],
};

const DRAW_PUFFS: TableDoc = {
  tableDoc: true,
  id: 'wa.draw.puffs',
  title: 'Cloud puff band',
  summary: 'Draws rows of cloud puffs across a world rect.',
  usedBy: ['wa.draw.puffs'],
  source: 'crates/lua-host/src/weather_layers.rs',
  note: 'Inside wa.on.draw only. spacing is at least 1 px; alpha is 0..1.',
  example: 'wa.draw.puffs({ sprite = "sprites/cloud", rows = 3, y = 20, spacing = 120, gap = 40, view = view })',
  fields: [
    { name: 'sprite', kind: 'sprite', required: true, description: 'Cloud sprite.' },
    { name: 'view', kind: 'table', type: 'world rect', required: true, description: 'Rect to cover.' },
    { name: 'rows', kind: 'int', description: 'Number of rows.' },
    { name: 'y', kind: 'number', type: 'px', description: 'Y of the first row.' },
    { name: 'spacing', kind: 'number', type: '>= 1 px', description: 'Horizontal distance between puffs.' },
    { name: 'gap', kind: 'number', type: 'px', description: 'Vertical distance between rows.' },
    { name: 'drift', kind: 'number', type: 'px/frame', description: 'Horizontal drift per frame.' },
    { name: 'now', kind: 'number', type: 'ms', description: 'Animation clock.' },
    { name: 'frame', kind: 'int', description: 'Sprite frame.' },
    { name: 'color', kind: 'int', type: '0xRRGGBB', description: 'Puff tint.' },
    { name: 'alpha', kind: 'number', type: '0..1', description: 'Puff opacity.' },
    { name: 'depth', kind: 'int', description: 'Draw depth.' },
    { name: 'blend', kind: 'enum', values: [['alpha', 'alpha'], ['add', 'add']], description: 'Blend mode.' },
  ],
};

const LAND_CUT: TableDoc = {
  tableDoc: true,
  id: 'wa.land.cut',
  title: 'Terrain cut',
  summary: 'Cuts terrain with a circle, drill, blowtorch tunnel, or sprite-shaped mask.',
  usedBy: ['wa.land.cut'],
  source: 'crates/lua-host/src/spawn.rs (land.cut)',
  note: 'Simulation callbacks only. A sprite cut removes its opaque pixels; radius is capped at 200.',
  example: 'wa.land.cut({ x = worm.x, y = worm.y, shape = "circle", radius = 24 })',
  fields: [
    { name: 'x', kind: 'number', type: 'px', required: true, description: 'Cut centre X.' },
    { name: 'y', kind: 'number', type: 'px', required: true, description: 'Cut centre Y.' },
    { name: 'shape', kind: 'enum', values: [['circle', 'circle'], ['drill', 'drill'], ['torch', 'torch'], ['sprite', 'sprite']], description: 'Cut shape. Default "circle".' },
    { name: 'radius', kind: 'int', type: '1..200 px', description: 'Cut radius.' },
    { name: 'facing', kind: 'int', type: '-1 | 1', description: 'Drill or torch direction.' },
    { name: 'angle', kind: 'number', type: '-1..1', description: 'Drill or torch angle.' },
    { name: 'sprite', kind: 'sprite', description: 'Mask sprite for shape "sprite".' },
    { name: 'frame', kind: 'int', description: 'Mask frame.' },
  ],
};

const LAND_STAMP: TableDoc = {
  tableDoc: true,
  id: 'wa.land.stamp',
  title: 'Terrain stamp',
  summary: 'Stamps a sprite frame into terrain collision and graphics, optionally buried under the surface.',
  usedBy: ['wa.land.stamp'],
  source: 'crates/lua-host/src/spawn.rs (land.stamp)',
  note: 'Simulation callbacks only. true_colour blends the sprite colour instead of using its mask.',
  example: 'wa.land.stamp({ sprite = "sprites/javelin_stamp.png", frame = 0, x = worm.x, y = worm.y })',
  fields: [
    { name: 'sprite', kind: 'sprite', required: true, description: 'Sprite to stamp.' },
    { name: 'frame', kind: 'int', description: 'Sprite frame.' },
    { name: 'x', kind: 'number', type: 'px', required: true, description: 'Stamp X.' },
    { name: 'y', kind: 'number', type: 'px', required: true, description: 'Stamp Y.' },
    { name: 'buried', kind: 'table', type: '{ soften = 1..32, blend = "dither" | "mix" }', description: 'Bury the stamp beneath existing terrain.' },
    { name: 'true_colour', kind: 'any', type: 'bool | { blend = 0..1 }', description: 'Keep sprite colour instead of a solid mask.' },
  ],
};

const MINE_SPAWN: TableDoc = {
  tableDoc: true,
  id: 'wa.mines.spawn',
  title: 'Mine spawn',
  summary: 'Spawns a stock mine that WA flies, arms, triggers, and explodes.',
  usedBy: ['wa.mines.spawn'],
  source: 'crates/lua-host/src/api.rs (mine_args)',
  note: 'Simulation callbacks only. owner = "none" creates a neutral map mine. Speeds are px/frame; fuse and arm are milliseconds.',
  example: 'local mine = wa.mines.spawn({ owner = worm, x = worm.x, y = worm.y, fuse = 400, damage = 50 })',
  fields: [
    { name: 'owner', kind: 'any', type: 'worm | actor | "none"', required: true, description: 'Mine owner, or "none" for a neutral mine.' },
    { name: 'x', kind: 'number', type: 'px', required: true, description: 'Spawn X.' },
    { name: 'y', kind: 'number', type: 'px', required: true, description: 'Spawn Y.' },
    { name: 'vx', kind: 'number', type: 'px/frame', description: 'Launch velocity X.' },
    { name: 'vy', kind: 'number', type: 'px/frame', description: 'Launch velocity Y.' },
    { name: 'fuse', kind: 'int', type: 'ms', description: 'Fuse time before detonation.' },
    { name: 'arm', kind: 'int', type: 'ms', description: 'Delay before the mine arms.' },
    { name: 'damage', kind: 'int', description: 'Explosion damage.' },
    { name: 'radius', kind: 'int', type: 'px', description: 'Explosion radius.' },
    { name: 'dud_proof', kind: 'bool', description: 'Never become a dud.' },
    { name: 'triggered', kind: 'bool', description: 'Start already triggered.' },
    { name: 'terrain_keep_speed_pct', kind: 'int', type: '0..1000 %', description: 'Speed kept after hitting terrain.' },
    { name: 'on_contact', kind: 'function', description: 'Called when the mine contacts something.' },
  ],
};

const OIL_SPAWN: TableDoc = {
  tableDoc: true,
  id: 'wa.oil.spawn',
  title: 'Oil drum spawn',
  summary: 'Spawns a stock oil drum, snapped onto terrain by default.',
  usedBy: ['wa.oil.spawn'],
  source: 'crates/lua-host/src/api.rs (oil.spawn)',
  note: 'Simulation callbacks only.',
  example: 'local drum = wa.oil.spawn({ x = worm.x, y = worm.y, snap = true })',
  fields: [
    { name: 'x', kind: 'number', type: 'px', required: true, description: 'Spawn X.' },
    { name: 'y', kind: 'number', type: 'px', required: true, description: 'Spawn Y.' },
    { name: 'snap', kind: 'bool', description: 'Drop onto terrain. Default true; false spawns at the exact point.' },
  ],
};

const CURSOR_SPAWN: TableDoc = {
  tableDoc: true,
  id: 'wa.cursor.spawn',
  title: 'Cursor actor spawn',
  summary: 'Creates a synchronized cursor actor that follows world pointer coordinates with cursor ease-in.',
  usedBy: ['wa.cursor.spawn'],
  source: 'crates/lua-host/src/spawn.rs (cursor.spawn)',
  note: 'Simulation callbacks only. The cursor is an actor; use its handle for movement and drawing.',
  example: 'wa.cursor.spawn({ owner = worm, on = function(c, ev) ... end })',
  fields: [
    { name: 'owner', kind: 'handle', type: 'worm', required: true, description: 'Worm that controls the cursor.' },
    { name: 'on', kind: 'function', type: 'function(c, ev)', description: 'Cursor event handler.' },
    { name: 'sprite', kind: 'sprite', description: 'Cursor sprite. Default "cursor".' },
    { name: 'x', kind: 'number', type: 'px', description: 'Initial X.' },
    { name: 'y', kind: 'number', type: 'px', description: 'Initial Y.' },
  ],
};

const WEAPON_RETARGET: TableDoc = {
  tableDoc: true,
  id: 'wa.weapons.retarget',
  title: 'Weapon retarget',
  summary: 'Swaps the flight and cluster sprites of a placed weapon at runtime.',
  usedBy: ['wa.weapons.retarget'],
  source: 'crates/lua-host/src/api.rs (weapons.retarget)',
  note: 'Setup or simulation callbacks only; refused inside `wa.on.draw` and `wa.on.hud`. Sprites use WA sprite names.',
  example: 'wa.weapons.retarget({ weapon = "stock.bazooka", sprite = "banana" })',
  fields: [
    { name: 'weapon', kind: 'string', type: 'weapon id', required: true, description: 'Placed weapon to retarget.' },
    { name: 'sprite', kind: 'sprite', description: 'Replacement flight sprite.' },
    { name: 'cluster_sprite', kind: 'sprite', description: 'Replacement cluster sprite.' },
  ],
};

const WEAPON_CLICK: TableDoc = {
  tableDoc: true,
  id: 'wa.weapons.click',
  title: 'Weapon click event',
  summary: 'Calls a placed weapon on_click handler by ID.',
  usedBy: ['wa.weapons.click'],
  source: 'crates/lua-host/src/api.rs (weapons.click)',
  note: 'Simulation callbacks only. Positions are px and speeds px/frame.',
  example: 'wa.weapons.click({ weapon = "stock.sheep_strike", worm = worm, x = worm.x, y = worm.y, vx = 5 })',
  fields: [
    { name: 'weapon', kind: 'string', type: 'weapon id', required: true, description: 'Placed weapon whose on_click handler runs.' },
    { name: 'worm', kind: 'handle', type: 'worm', required: true, description: 'Worm clicking.' },
    { name: 'x', kind: 'number', type: 'px', description: 'Click X.' },
    { name: 'y', kind: 'number', type: 'px', description: 'Click Y.' },
    { name: 'vx', kind: 'number', type: 'px/frame', description: 'Aim velocity X.' },
    { name: 'vy', kind: 'number', type: 'px/frame', description: 'Aim velocity Y.' },
  ],
};

const WEAPON_NOTIFY_GRANT: TableDoc = {
  tableDoc: true,
  id: 'wa.weapons.notify_grant',
  title: 'Weapon grant event',
  summary: 'Emits a weapon_grant event for script-granted weapons without changing ammo.',
  usedBy: ['wa.weapons.notify_grant'],
  source: 'crates/lua-host/src/grants.rs (notify)',
  note: 'Simulation callbacks only. items is a list of { weapon, amount } records.',
  example: 'wa.weapons.notify_grant({ worm = worm, items = { { weapon = "stock.grenade", amount = 2 } } })',
  fields: [
    { name: 'worm', kind: 'handle', type: 'worm', required: true, description: 'Worm receiving the grant.' },
    { name: 'items', kind: 'table', type: '{ { weapon, amount }, ... }', required: true, description: 'Weapons and amounts to report.' },
    { name: 'x', kind: 'number', type: 'px', description: 'Grant position X.' },
    { name: 'y', kind: 'number', type: 'px', description: 'Grant position Y.' },
  ],
};

const SOUND_AMBIENT: TableDoc = {
  tableDoc: true,
  id: 'wa.sound.ambient',
  title: 'Ambient sound',
  summary: 'Plays a global mod WAV with no position, pan, or distance attenuation.',
  usedBy: ['wa.sound.ambient'],
  source: 'crates/lua-host/src/ambient.rs (sound.ambient)',
  note: 'Client-local; safe in any callback. Loops by default and fades in over fade_ms.',
  example: 'local h = wa.sound.ambient({ path = "sounds/rain.wav", volume = 0.6 })',
  fields: [
    { name: 'path', kind: 'string', type: 'pack WAV', required: true, description: 'Pack-relative WAV path.' },
    { name: 'volume', kind: 'number', type: '0..1', description: 'Playback volume. Default 1.' },
    { name: 'fade_ms', kind: 'int', type: '0..60000 ms', description: 'Fade-in time. Default 0.' },
    { name: 'loop', kind: 'bool', description: 'Loop the sound. Default true.' },
  ],
};

const DRAW_QUAD: TableDoc = {
  tableDoc: true,
  id: 'wa.draw.quad',
  title: 'World quad',
  summary: 'Draws a world-space GPU quad with a solid colour, per-corner colours, or a sprite.',
  usedBy: ['wa.draw.quad'],
  source: 'crates/lua-host/src/api.rs (draw_quad_fn)',
  note: 'Inside wa.on.draw only. points is four { x, y } corners in order.',
  example: 'wa.draw.quad({ points = { {x1, y1}, {x2, y2}, {x3, y3}, {x4, y4} }, sprite = "laser", blend = "add" })',
  fields: [
    { name: 'points', kind: 'table', type: '{ {x,y}, {x,y}, {x,y}, {x,y} }', required: true, description: 'Four corners in order.' },
    { name: 'color', kind: 'int', type: '0xAARRGGBB', description: 'Flat fill colour.' },
    { name: 'colors', kind: 'table', type: '{ c1, c2, c3, c4 }', description: 'Per-corner colours.' },
    { name: 'sprite', kind: 'sprite', description: 'Texture to draw.' },
    { name: 'frame', kind: 'int', description: 'Sprite frame.' },
    { name: 'blend', kind: 'enum', values: [['alpha', 'alpha'], ['add', 'add']], description: 'Blend mode.' },
    { name: 'depth', kind: 'int', description: 'Draw depth.' },
    { name: 'uv', kind: 'table', type: '{ u0, v0, u1, v1 }', description: 'Texture coordinates.' },
    { name: 'occluded_by', kind: 'table', type: '{ "terrain", "water" }', description: 'Layers that hide the quad.' },
    { name: 'glow', kind: 'bool', description: 'Draws the visibility entity\'s tint glow behind it. Needs `visibility`.' },
    { name: 'tint', kind: 'bool', description: 'Inherits the visibility entity\'s full tint (colour, blend, light and glow); defaults to `glow`. Needs `visibility`.' },
    { name: 'over_labels', kind: 'bool', description: 'Draw over worm labels.' },
    { name: 'visibility', kind: 'handle', type: 'worm | actor | object', description: 'Only draw where this worm, actor or world object is visible.' },
  ],
};

const DRAW_RIBBON: TableDoc = {
  tableDoc: true,
  id: 'wa.draw.ribbon',
  title: 'World ribbon',
  summary: 'Draws a continuous textured ribbon with miter joints through a point list.',
  usedBy: ['wa.draw.ribbon'],
  source: 'crates/lua-host/src/api.rs (draw_ribbon_fn)',
  note: 'Inside wa.on.draw only. Each point may carry per-point width, colour, and U coordinate.',
  example: 'wa.draw.ribbon({ points = beam_points, sprite = "beam.png", blend = "add" })',
  fields: [
    { name: 'points', kind: 'table', type: '{ { x, y, width, color, u }, ... }', required: true, description: 'Ribbon centreline.' },
    { name: 'sprite', kind: 'sprite', description: 'Texture to draw.' },
    { name: 'frame', kind: 'int', description: 'Sprite frame.' },
    { name: 'blend', kind: 'enum', values: [['alpha', 'alpha'], ['add', 'add']], description: 'Blend mode.' },
    { name: 'depth', kind: 'int', description: 'Draw depth.' },
    { name: 'visibility', kind: 'handle', type: 'worm | actor | object', description: 'Only draw where this worm, actor or world object is visible.' },
  ],
};

const DRAW_FX: TableDoc = {
  tableDoc: true,
  id: 'wa.draw.fx',
  title: 'Scoped post-process effect',
  summary: 'Applies a GPU colour, pixelate or glitch effect inside a world-space quad.',
  usedBy: ['wa.draw.fx'],
  source: 'crates/lua-host/src/api.rs (draw_fx_fn)',
  note: 'Inside `wa.on.draw` only. Presentation only; never reaches the simulation. Effects are composed in draw order, including when quads overlap.',
  example: `wa.on.draw(function()
  wa.draw.fx({
    x = 400, y = 300, width = 160, height = 120,
    kind = "pixelate", size = 8,
    affects = { "terrain", "objects" },
  })
end)`,
  fields: [
    { name: 'points', kind: 'table', type: '{ {x,y}, {x,y}, {x,y}, {x,y} }', description: 'Four quad corners in world pixels, clockwise from the top-left; alternative to `x`/`y`/`width`/`height`.' },
    { name: 'x', kind: 'number', type: 'px', description: 'Quad centre X when `points` is omitted.' },
    { name: 'y', kind: 'number', type: 'px', description: 'Quad centre Y when `points` is omitted.' },
    { name: 'width', kind: 'number', type: 'px', description: 'Quad width when `points` is omitted; must be positive.' },
    { name: 'height', kind: 'number', type: 'px', description: 'Quad height when `points` is omitted; must be positive.' },
    { name: 'angle', kind: 'number', type: 'radians', description: 'Rotation of an `x`/`y`/`width`/`height` quad about its centre. Default 0.' },
    { name: 'kind', kind: 'enum', type: '"override" | "tint" | "invert" | "grayscale" | "pixelate" | "glitch"', values: [['override', 'override'], ['tint', 'tint'], ['invert', 'invert'], ['grayscale', 'grayscale'], ['pixelate', 'pixelate'], ['glitch', 'glitch']], description: 'Effect kind; one of `kind` or `mode` is required.' },
    { name: 'mode', kind: 'enum', type: 'alias for kind', values: [['override', 'override'], ['tint', 'tint'], ['invert', 'invert'], ['grayscale', 'grayscale'], ['pixelate', 'pixelate'], ['glitch', 'glitch']], description: 'Alternative spelling for `kind`.' },
    { name: 'mask', kind: 'sprite', description: 'Optional sprite used as an alpha mask for the effect.' },
    { name: 'frame', kind: 'int', description: 'Frame of the `mask` sprite. Default 0.' },
    { name: 'uv', kind: 'table', type: '{ u0, v0, u1, v1 }', description: 'Sub-rectangle of the mask frame (each 0..1). Defaults to the full frame.' },
    { name: 'strength', kind: 'number', type: '0..1', description: 'Effect blend strength. Default 1.' },
    { name: 'color', kind: 'int', type: '0xRRGGBB', description: 'Colour for `override` or `tint`. Default 0x000000 for override, 0xFFFFFF otherwise.' },
    { name: 'size', kind: 'number', type: '1..128 px', description: 'Pixelate cell size. Default 6.' },
    { name: 'bands', kind: 'number', type: '2..256', description: 'Glitch horizontal bands. Default 24.' },
    { name: 'shift', kind: 'number', type: '0..128 px', description: 'Glitch horizontal shift. Default 12.' },
    { name: 'chroma', kind: 'number', type: '0..64 px', description: 'Glitch RGB channel split. Default 4.' },
    { name: 'seed', kind: 'number', description: 'Glitch seed; finite. Default 0.' },
    { name: 'depth', kind: 'int', description: 'Draw depth, default 0x10000. Also chooses the default `affects` when that is omitted.' },
    { name: 'affects', kind: 'any', type: 'string | list | map', description: 'Layers the effect applies to: `background`/`bg`, `terrain`/`land`, `objects`/`worms`, `actors`/`actor`, `water`, or `all` (background + terrain + objects + water; actors is separate). List form `{ "terrain", "objects" }`, or bool map `{ terrain = true, water = false }`; forms cannot mix. Omitted: depth >= 0x180000 -> background; >= 0x100000 -> background + terrain; >= 0x10000 -> background + terrain + objects; else all.' },
  ],
};

const HUD_SPRITE: TableDoc = {
  tableDoc: true,
  id: 'wa.hud.sprite',
  title: 'HUD sprite',
  summary: 'Draws a GPU sprite frame at 1:1 on screen, optionally clipped to part of the frame.',
  usedBy: ['wa.hud.sprite'],
  source: 'crates/lua-host/src/hud_draw.rs (sprite)',
  note: 'Inside wa.on.hud only. Positions are screen pixels; part clips from the frame top-left.',
  example: 'wa.hud.sprite({ sprite = "sprites/icon", x = 8, y = 8 })',
  fields: [
    { name: 'sprite', kind: 'sprite', required: true, description: 'Sprite to draw.' },
    { name: 'frame', kind: 'int', description: 'Sprite frame. Default 0.' },
    { name: 'x', kind: 'number', type: 'screen px', description: 'Top-left X.' },
    { name: 'y', kind: 'number', type: 'screen px', description: 'Top-left Y.' },
    { name: 'part', kind: 'table', type: '{ x, y, w, h }', description: 'Sub-rectangle of the frame.' },
    { name: 'color', kind: 'int', type: '0xFFFFFFFF', description: 'Tint.' },
  ],
};

const HUD_RECT: TableDoc = {
  tableDoc: true,
  id: 'wa.hud.rect',
  title: 'HUD rectangle',
  summary: 'Draws a filled screen-space rectangle.',
  usedBy: ['wa.hud.rect'],
  source: 'crates/lua-host/src/hud_draw.rs (rect)',
  note: 'Inside wa.on.hud only. Positions and size are screen pixels.',
  example: 'wa.hud.rect({ x = 0, y = 0, w = 120, h = 24, color = 0x80000000 })',
  fields: [
    { name: 'x', kind: 'number', type: 'screen px', description: 'Left edge.' },
    { name: 'y', kind: 'number', type: 'screen px', description: 'Top edge.' },
    { name: 'w', kind: 'number', type: 'screen px', description: 'Width.' },
    { name: 'h', kind: 'number', type: 'screen px', description: 'Height.' },
    { name: 'color', kind: 'int', type: '0xAARRGGBB', description: 'Fill colour. Default opaque white.' },
  ],
};

const HUD_TEXT: TableDoc = {
  tableDoc: true,
  id: 'wa.hud.text',
  title: 'HUD text',
  summary: 'Draws screen-space text in a WA font with a named colour and alignment.',
  usedBy: ['wa.hud.text'],
  source: 'crates/lua-host/src/hud_draw.rs (text)',
  note: 'Inside wa.on.hud only. Text is capped at 255 bytes; a newline starts a new line.',
  example: 'wa.hud.text({ text = "Turn 3", x = 8, y = 8, font = "medium" })',
  fields: [
    { name: 'text', kind: 'string', type: 'max 255 bytes', required: true, description: 'Text to draw.' },
    { name: 'x', kind: 'number', type: 'screen px', description: 'Anchor X, interpreted per align.' },
    { name: 'y', kind: 'number', type: 'screen px', description: 'Top edge.' },
    { name: 'font', kind: 'enum', values: [['small', 'small'], ['standard', 'standard'], ['medium', 'medium']], description: 'HUD font. Default "standard".' },
    { name: 'color', kind: 'enum', values: [['white', 'white'], ['grey', 'grey'], ['red', 'red'], ['blue', 'blue'], ['green', 'green'], ['yellow', 'yellow'], ['purple', 'purple'], ['cyan', 'cyan']], description: 'Text colour. Default "white".' },
    { name: 'align', kind: 'enum', values: [['left', 'left'], ['center', 'center'], ['right', 'right']], description: 'Horizontal alignment. Default "left".' },
  ],
};

const FIRE_SPAWN: TableDoc = {
  tableDoc: true,
  id: 'wa.fire.spawn',
  title: 'Fire spawn',
  summary: 'Spawns stock fire entities such as Petrol Bomb flames at a point.',
  usedBy: ['wa.fire.spawn'],
  source: 'crates/lua-host/src/api.rs (fire_args)',
  note: 'Simulation callbacks only. Omitted fields use WA defaults.',
  example: 'wa.fire.spawn({ owner = worm, x = target.x, y = target.y, damage = 20 })',
  fields: [
    { name: 'owner', kind: 'any', type: 'worm | actor', required: true, description: 'Fire owner.' },
    { name: 'x', kind: 'number', type: 'px', required: true, description: 'Spawn X.' },
    { name: 'y', kind: 'number', type: 'px', required: true, description: 'Spawn Y.' },
    { name: 'vx', kind: 'number', type: 'px/frame', description: 'Initial velocity X.' },
    { name: 'vy', kind: 'number', type: 'px/frame', description: 'Initial velocity Y.' },
    { name: 'count', kind: 'int', description: 'Number of flames.' },
    { name: 'duration', kind: 'int', type: 'ms', description: 'Flame lifetime.' },
    { name: 'up_power', kind: 'int', description: 'Native upward force.' },
    { name: 'damage', kind: 'int', description: 'Damage per flame.' },
    { name: 'decay_mode', kind: 'enum', type: '"at_turn_start" | "instant"', values: [['at_turn_start', 'at_turn_start'], ['instant', 'instant']], description: 'How its flames go out: `at_turn_start` (default, Petrol Bomb) or `instant` (Flamethrower, Napalm Strike, oil drum). `wa.fire.repel` moves only instant flames.' },
    { name: 'damage_scale', kind: 'number', description: 'Damage multiplier.' },
    { name: 'knock_scale', kind: 'number', description: 'Knockback multiplier.' },
    { name: 'tint', kind: 'int', type: '0xRRGGBB', description: 'Flame tint.' },
    { name: 'camera', kind: 'any', type: 'false | 0..13', description: 'Post-1.0. What becomes of the fire\'s camera requests, as `object.camera`: `false` keeps it from moving the camera, a priority `0..13` asks at that priority, nil asks as WA does. An `instant` fire asks at priority 6 every frame it burns; an `at_turn_start` one never asks. Display only; spread flames don\'t inherit it.' },
  ],
};

const FIRE_REPEL: TableDoc = {
  tableDoc: true,
  id: 'wa.fire.repel',
  title: 'Fire repel',
  summary: 'Pushes active WA flames within a circle using the native flame blast response.',
  usedBy: ['wa.fire.repel'],
  source: 'crates/lua-host/src/api.rs (fire.repel)',
  note: 'Simulation callbacks only. Moves only instant flames; no blast, sound, crate, or terrain damage is created.',
  example: 'local moved = wa.fire.repel({ x = x, y = y, radius = 80, power = 40 })',
  fields: [
    { name: 'x', kind: 'number', type: 'px', required: true, description: 'Circle centre X.' },
    { name: 'y', kind: 'number', type: 'px', required: true, description: 'Circle centre Y.' },
    { name: 'radius', kind: 'number', type: '1..8192 px', required: true, description: 'Repel radius.' },
    { name: 'power', kind: 'number', type: '0..1000', required: true, description: 'Repel strength.' },
  ],
};

const FIRE_EXTINGUISH: TableDoc = {
  tableDoc: true,
  id: 'wa.fire.extinguish',
  title: 'Fire extinguish',
  summary: 'Puts out live WA flames within a circle; alternatively pass a predicate function.',
  usedBy: ['wa.fire.extinguish'],
  source: 'crates/lua-host/src/api.rs (fire.extinguish)',
  note: 'Simulation callbacks only. `wa.fire.extinguish{ x, y, radius }` returns how many live flames it put out; `wa.fire.extinguish(function(x, y) return bool end)` receives each live flame\'s position in px and extinguishes it on any result other than `false` or `nil`. Both instant and melting fires (including Petrol Bomb fires) are affected.',
  example: 'local out = wa.fire.extinguish({ x = target.x, y = target.y, radius = 64 })',
  fields: [
    { name: 'x', kind: 'number', type: 'px', required: true, description: 'Circle centre X.' },
    { name: 'y', kind: 'number', type: 'px', required: true, description: 'Circle centre Y.' },
    { name: 'radius', kind: 'number', type: 'px', required: true, description: 'Radius above 0 and at most 8192 px.' },
  ],
};

const INVENTORY_CREATE: TableDoc = {
  tableDoc: true,
  id: 'wa.inventory.create',
  title: 'Inventory store',
  summary: 'Creates a mod-scoped virtual inventory store keyed by worm ID.',
  usedBy: ['wa.inventory.create'],
  source: 'crates/lua-host/src/api.rs (inventory.create)',
  note: 'Setup, install or simulation callbacks; refused inside `wa.on.draw` and `wa.on.hud`. The store can hold classes, drafting pools, and Highlander rules.',
  example: 'local inv = wa.inventory.create({ id = "loot", slots = { "stock.bazooka", "stock.grenade" } })',
  fields: [
    { name: 'id', kind: 'string', required: true, description: 'Store ID, unique within the mod.' },
    { name: 'slots', kind: 'table', type: '{ "weapon id", ... }', description: 'Weapon ids the store can hold, such as `stock.grenade` or `px.javelin`. Each one must be a list entry of its own; duplicates are refused.' },
  ],
};

const WORM_SPAWN: TableDoc = {
  tableDoc: true,
  id: 'wa.worms.spawn',
  title: 'Worm spawn',
  summary: 'Spawns a worm on a team, reusing a dead worm slot first.',
  usedBy: ['wa.worms.spawn'],
  source: 'crates/lua-host/src/api.rs (spawn_worm) + crates/engine/src/world.rs `spawn_worm()`',
  note: 'Simulation callbacks only. Takes the team\'s first free worm place, preferring one whose worm died. A team with every place taken refuses the spawn.',
  example: 'wa.worms.spawn({ team = worm.team, x = x, y = y, name = "Reinforcement", health = 200 })',
  fields: [
    { name: 'team', kind: 'int', type: '1..6', required: true, description: 'Team to join, usually `worm.team`.' },
    { name: 'x', kind: 'number', type: 'px', required: true, description: 'Spawn X.' },
    { name: 'y', kind: 'number', type: 'px', required: true, description: 'Spawn Y.' },
    { name: 'name', kind: 'string', type: 'max 31 bytes', description: 'Worm name. Default `"Worm"`.' },
    { name: 'health', kind: 'int', type: '1..1000', description: 'Starting health. Default 100.' },
  ],
};

const ARROW_SPAWN: TableDoc = {
  tableDoc: true,
  id: 'wa.arrows.spawn',
  title: 'Arrow spawn',
  summary: 'Spawns a stock arrow, or returns nil if the pool is full or the point is inside terrain.',
  usedBy: ['wa.arrows.spawn'],
  source: 'crates/lua-host/src/api.rs (spawn_arrow, arrow_args)',
  note: 'Simulation callbacks only. Speeds are px/frame.',
  example: 'local arrow = wa.arrows.spawn({ owner = worm, x = worm.x, y = worm.y, vx = 4, vy = -3 })',
  fields: [
    { name: 'owner', kind: 'any', type: 'worm | actor', required: true, description: 'Arrow owner.' },
    { name: 'x', kind: 'number', type: 'px', required: true, description: 'Spawn X.' },
    { name: 'y', kind: 'number', type: 'px', required: true, description: 'Spawn Y.' },
    { name: 'vx', kind: 'number', type: 'px/frame', description: 'Initial velocity X.' },
    { name: 'vy', kind: 'number', type: 'px/frame', description: 'Initial velocity Y.' },
    { name: 'damage', kind: 'int', description: 'Impact damage. Default 10.' },
    { name: 'gravity_pct', kind: 'int', type: 'percent', description: 'Gravity applied. Default 100.' },
  ],
};

const PANEL_LAYOUT_MOVE: TableDoc = {
  tableDoc: true,
  id: 'wa.panel.set_layout',
  title: 'Panel layout moves',
  summary: 'Moves placed weapons on the weapon panel, keyed by weapon ID.',
  usedBy: ['wa.panel.set_layout'],
  source: 'crates/lua-host/src/spawn.rs (wa.panel.set_layout)',
  note: 'Simulation callbacks only. F-keys and clicks update immediately.',
  example: 'wa.panel.set_layout({ ["px.javelin"] = { row = "F3", column = 3 } })',
  fields: [
    { name: '["<weapon id>"]', kind: 'table', type: '{ row, column }', description: 'New row (F1..F12 or "utility") and 1-based column.' },
  ],
};

const WEAPON_SELECTABLE: TableDoc = {
  tableDoc: true,
  id: 'wa.weapons.set_selectable',
  title: 'Weapon selectability',
  summary: 'Enables or disables selecting a placed weapon for one team.',
  usedBy: ['wa.weapons.set_selectable'],
  source: 'crates/lua-host/src/api.rs (weapons.set_selectable)',
  note: 'Simulation callbacks only. Disabled weapons are greyed out on the panel.',
  example: 'wa.weapons.set_selectable({ weapon = "px.javelin", team = 2, selectable = false })',
  fields: [
    { name: 'weapon', kind: 'string', type: 'weapon id', required: true, description: 'Placed weapon.' },
    { name: 'team', kind: 'int', type: '1..6', required: true, description: 'Team the rule applies to.' },
    { name: 'selectable', kind: 'bool', required: true, description: 'Whether the team may select it.' },
  ],
};

const DRAW_TRAIL: TableDoc = {
  tableDoc: true,
  id: 'wa.draw.trail',
  title: 'Persistent trail',
  summary: 'Creates a ribbon drawn every frame and fed points from any callback.',
  usedBy: ['wa.draw.trail'],
  source: 'crates/lua-host/src/trail.rs',
  note: 'Create once in setup or simulation; push points from any callback. Point i of n is oldest first.',
  example: 'local t = wa.draw.trail({ sprite = "spark", width = 8 })',
  fields: [
    { name: 'sprite', kind: 'sprite', required: true, description: 'Trail texture.' },
    { name: 'frame', kind: 'int', description: 'Sprite frame.' },
    { name: 'width', kind: 'number', type: 'px', description: 'Ribbon width.' },
    { name: 'glow', kind: 'bool', description: 'Add a glow pass.' },
    { name: 'glow_width', kind: 'number', type: 'px', description: 'Glow width.' },
    { name: 'color', kind: 'int', type: '0xAARRGGBB', description: 'Trail tint.' },
    { name: 'max', kind: 'int', description: 'Maximum retained points. Default 12.' },
    { name: 'shed', kind: 'int', description: 'Points dropped per frame. Default 2.' },
    { name: 'floor', kind: 'number', description: 'Minimum point width. Default 0.1.' },
    { name: 'blend', kind: 'enum', values: [['alpha', 'alpha'], ['add', 'add']], description: 'Blend mode.' },
    { name: 'depth', kind: 'int', description: 'Draw depth.' },
    { name: 'visibility', kind: 'handle', type: 'worm | actor | object', description: 'Only draw where this worm, actor or world object is visible.' },
  ],
};

const VIEW_RIPPLE: TableDoc = {
  tableDoc: true,
  id: 'wa.view.ripple',
  title: 'Screen ripple',
  summary: 'Starts a world-space screen ripple affecting terrain, water, worms, objects, actors, and names.',
  usedBy: ['wa.view.ripple'],
  source: 'crates/lua-host/src/view.rs',
  note: 'Client-local visual; safe in any callback. Position and wavelength are px.',
  example: 'local r = wa.view.ripple({ x = 100, y = 200, amplitude = 8 })',
  fields: [
    { name: 'x', kind: 'number', type: 'px', required: true, description: 'Ripple centre X.' },
    { name: 'y', kind: 'number', type: 'px', required: true, description: 'Ripple centre Y.' },
    { name: 'amplitude', kind: 'number', type: '0..64 px', description: 'Wave amplitude. Default 6.' },
    { name: 'wavelength', kind: 'number', type: '8..4096 px', description: 'Wave length. Default 48.' },
    { name: 'speed', kind: 'number', type: 'px/s', description: 'Expansion speed. Default 200.' },
    { name: 'duration_ms', kind: 'int', type: 'ms', description: 'Ripple lifetime. Default 600.' },
    { name: 'falloff', kind: 'number', type: 'px', description: 'Distance over which the wave fades. Defaults to wavelength.' },
  ],
};

const SOUND_LOOP_OPTS: TableDoc = {
  tableDoc: true,
  id: 'wa.sound.loop',
  title: 'Looping sound',
  summary: 'Third argument of `wa.sound.loop`: the volume, pitch and fade a loop starts with.',
  usedBy: ['wa.sound.loop'],
  source: 'crates/lua-host/src/ambient.rs (sound.loop)',
  note: 'All three optional. `LoopHandle:set` takes the same `volume`, `pitch` and `fade_ms` keys to change them mid-loop.',
  example: 'local hum = wa.sound.loop(worm, "sounds/hum.wav", { volume = 0.8, pitch = 1.25, fade_ms = 500 })',
  fields: [
    { name: 'volume', kind: 'number', type: '0..1', description: 'Starting volume. Default 1.' },
    { name: 'pitch', kind: 'number', type: '0.25..4', description: 'Starting playback rate. 1 is the WAV\'s own pitch.' },
    { name: 'fade_ms', kind: 'int', type: '0..60000 ms', description: 'Time to fade in from silence. Default 0.' },
  ],
};

const CAMERA_LOOK_OPTS: TableDoc = {
  tableDoc: true,
  id: 'wa.camera.look',
  title: 'Camera look',
  summary: 'Third argument of `wa.camera.look`: which request wins and what it follows.',
  usedBy: ['wa.camera.look'],
  source: 'crates/lua-host/src/view.rs (camera.look)',
  note: 'Safe in any callback; each peer runs its own camera. A higher `priority` wins over a lower one in the same frame.',
  example: 'wa.camera.look(target.x, target.y, { priority = 2, owner = worm })',
  fields: [
    { name: 'priority', kind: 'int', type: '0..13', description: 'Which request wins when several arrive in one frame. Default 0.' },
    { name: 'fixed', kind: 'bool', description: 'Hold the camera still at this point instead of following it.' },
    { name: 'owner', kind: 'handle', type: 'worm, actor or object', description: 'What the request belongs to, so a follow rule can tell whose view it is.' },
  ],
};

const PERF_ENABLE_OPTS: TableDoc = {
  tableDoc: true,
  id: 'wa.perf.enable',
  title: 'Profiler reports',
  summary: 'Optional argument of `wa.perf.enable`: which reports to write and how often.',
  usedBy: ['wa.perf.enable'],
  source: 'crates/lua-host/src/api.rs (wa.perf.enable)',
  note: 'Diagnostics builds only. A key left out keeps the default listed here.',
  example: 'wa.perf.enable({ profile = true, spikes = true, every = 5 })',
  fields: [
    { name: 'profile', kind: 'bool', description: 'Write a per-frame timing profile.' },
    { name: 'packs', kind: 'bool', description: 'Break the time down by mod.' },
    { name: 'spikes', kind: 'bool', description: 'Report frames that ran long.' },
    { name: 'natives', kind: 'bool', description: 'Report time inside native calls.' },
    { name: 'every', kind: 'int', type: '1..60 s', description: 'Seconds between reports.' },
  ],
};

const HUD_MESSAGE_TOP_OPTS: TableDoc = {
  tableDoc: true,
  id: 'wa.hud.message_top',
  title: 'Top message audience',
  summary: 'Second argument of `wa.hud.message_top`: who sees the message.',
  usedBy: ['wa.hud.message_top'],
  source: 'crates/lua-host/src/api.rs (hud_message_target)',
  note: 'Left out, every peer sees the message.',
  example: 'wa.hud.message_top("WormBench", { to = "coalition", alliance = 1 })',
  fields: [
    { name: 'to', kind: 'enum', type: '"all" | "active" | "coalition"', values: [['all', 'all'], ['active', 'active'], ['coalition', 'coalition']], description: 'Everyone, the team on the turn, or one alliance.' },
    { name: 'alliance', kind: 'int', description: 'Which alliance, with `to = "coalition"`.' },
  ],
};

const WORLD_EXPLODE: TableDoc = {
  tableDoc: true,
  id: 'wa.world.explode',
  title: 'World explosion',
  summary: 'Triggers a WA explosion at `(x, y)` without needing a live actor.',
  usedBy: ['wa.world.explode'],
  source: 'crates/lua-host/src/spawn.rs (world.explode)',
  note: 'Simulation callbacks only. `owner` defaults to the callback\'s own worm/actor; pass `"none"` for an unowned blast.',
  example: 'wa.world.explode({ x = 400, y = 300, owner = "none", damage = 45 })',
  fields: [
    { name: 'x', kind: 'number', type: 'px', required: true, description: 'Blast centre X.' },
    { name: 'y', kind: 'number', type: 'px', required: true, description: 'Blast centre Y.' },
    { name: 'owner', kind: 'handle', type: 'worm | actor | "none"', description: 'Owning entity for kill credit, or `"none"` for unowned.' },
    { name: 'damage', kind: 'int', type: '0..10000', description: 'Explosion damage. Default 50.' },
    { name: 'id', kind: 'int', type: '0..10000', description: 'Explosion ID (crater/effect style). Default 100.' },
    { name: 'below', kind: 'bool', description: 'Whether terrain below water can be cratered. Default true.' },
  ],
};

const WORLD_RAISE_WATER: TableDoc = {
  tableDoc: true,
  id: 'wa.world.raise_water',
  title: 'Raise water options',
  summary: 'Optional second argument of `wa.world.raise_water(px, opts)`: whether the next turn waits for the rise.',
  usedBy: ['wa.world.raise_water'],
  source: 'crates/lua-host/src/world.rs (raise_water)',
  note: 'Simulation callbacks only. Raises the sea permanently by `px` whole pixels (0..4096) and returns the pixels it actually rose; flooded rows are cleared from land, indestructible land included, as in Sudden Death. With the default `holds_turn = true` the next turn waits until 12 frames after the last rise; `{ holds_turn = false }` does not make it wait. Unknown options and non-boolean `holds_turn` error.',
  example: 'local rose = wa.world.raise_water(16, { holds_turn = false })',
  fields: [
    { name: 'holds_turn', kind: 'bool', description: 'Whether the next turn waits until 12 frames after the last rise. Default true.' },
  ],
};

const WORLD_COLLIDES: TableDoc = {
  tableDoc: true,
  id: 'wa.world.collides',
  title: 'Circle collision query',
  summary: 'Tests whether a circle at `(x, y)` overlaps terrain or matching objects.',
  usedBy: ['wa.world.collides'],
  source: 'crates/lua-host/src/spawn.rs (world.collides)',
  note: 'Safe in any callback. Returns `(hit, object_or_nil)`.',
  example: 'local hit, obj = wa.world.collides({ x = 400, y = 300, radius = 12, with = { "land", "worms" } })',
  fields: [
    { name: 'x', kind: 'number', type: 'px', required: true, description: 'Circle centre X.' },
    { name: 'y', kind: 'number', type: 'px', required: true, description: 'Circle centre Y.' },
    { name: 'radius', kind: 'number', type: 'px', required: true, description: 'Circle radius.' },
    { name: 'with', kind: 'table', type: 'string[]', description: 'Target list (same names as `wa.world.trace`).' },
    { name: 'ignore', kind: 'handle', type: 'entity | entity[]', description: 'Entity or array of entities to skip.' },
  ],
};

const LAND_SET_INDESTRUCTIBLE: TableDoc = {
  tableDoc: true,
  id: 'wa.land.set_indestructible',
  title: 'Indestructible terrain region',
  summary: 'Marks a circle, rectangle, or polygon outline of terrain indestructible.',
  usedBy: ['wa.land.set_indestructible'],
  source: 'crates/lua-host/src/spawn.rs (land_shape)',
  note: 'Simulation callbacks only. All coordinates and radii are in pixels.',
  example: 'wa.land.set_indestructible({ shape = "circle", x = 400, y = 300, radius = 64 })',
  fields: [
    { name: 'shape', kind: 'enum', type: '"circle" | "rectangle" | "outline"', required: true, values: [['circle', 'circle'], ['rectangle', 'rectangle'], ['outline', 'outline']], description: 'Region geometry.' },
    { name: 'x', kind: 'number', type: 'px', description: 'Circle centre X (`shape = "circle"`).' },
    { name: 'y', kind: 'number', type: 'px', description: 'Circle centre Y (`shape = "circle"`).' },
    { name: 'radius', kind: 'number', type: 'px (> 0)', description: 'Circle radius (`shape = "circle"`).' },
    { name: 'x1', kind: 'number', type: 'px', description: 'Rectangle left X (`shape = "rectangle"`).' },
    { name: 'y1', kind: 'number', type: 'px', description: 'Rectangle top Y (`shape = "rectangle"`).' },
    { name: 'x2', kind: 'number', type: 'px', description: 'Rectangle right X, must exceed `x1` (`shape = "rectangle"`).' },
    { name: 'y2', kind: 'number', type: 'px', description: 'Rectangle bottom Y, must exceed `y1` (`shape = "rectangle"`).' },
    { name: 'points', kind: 'table', type: '{ x, y }[] (3..1024)', description: 'Polygon vertices (`shape = "outline"`).' },
  ],
};

const HUD_LINE_OPTS: TableDoc = {
  tableDoc: true,
  id: 'wa.hud.line',
  title: 'HUD line options',
  summary: 'Optional second argument of `wa.hud.line(text, opts)`: font and colour.',
  usedBy: ['wa.hud.line'],
  source: 'crates/lua-host/src/hud_draw.rs (font_and_colour)',
  note: 'Call inside `wa.on.hud` only.',
  example: 'wa.hud.line("Score: 10", { font = "medium", color = "yellow" })',
  fields: [
    { name: 'font', kind: 'enum', type: '"small" | "standard" | "medium"', values: [['small', 'small'], ['standard', 'standard'], ['medium', 'medium']], description: 'HUD font size. Default `standard`.' },
    { name: 'color', kind: 'enum', type: '"white" | "grey" | "red" | "blue" | "green" | "yellow" | "purple" | "cyan"', values: [['white', 'white'], ['grey', 'grey'], ['red', 'red'], ['blue', 'blue'], ['green', 'green'], ['yellow', 'yellow'], ['purple', 'purple'], ['cyan', 'cyan']], description: 'HUD text colour. Default `white`.' },
  ],
};

const CAMERA_FOLLOW_OPTS: TableDoc = {
  tableDoc: true,
  id: 'wa.camera.follow',
  title: 'Camera follow options',
  summary: 'Optional second argument of `wa.camera.follow("owned", opts)`.',
  usedBy: ['wa.camera.follow'],
  source: 'crates/lua-host/src/camera.rs (camera.follow)',
  note: 'Only valid when the first argument is `"owned"` (`"all"` rejects an options table).',
  example: 'wa.camera.follow("owned", { public = false })',
  fields: [
    { name: 'public', kind: 'bool', description: 'Whether unowned objects still move the camera. Default true.' },
  ],
};

/** Every documented table shape, in the order the tree shows them. */
export const TABLE_DOCS: TableDoc[] = [
  LAUNCH,
  WEAPON_SPEC,
  WEAPON_DATA,
  SPAWN,
  LIGHT_SPEC,
  BRUSH_SPEC,
  FOG_SETTINGS,
  HUD_WINDOW,
  FIRE_BULLET,
  ASSETS_LOAD,
  WORLD_SWEEP,
  WORLD_BLAST,
  WORLD_EXPLODE,
  WORLD_RAISE_WATER,
  WORLD_COLLIDES,
  MAGNETISM_FIELD,
  CRATE_SPAWN,
  CRATE_ODDS,
  CRATE_SHARES,
  CRATE_DROP,
  HUD_TRAY,
  HUD_UTILITIES,
  HUD_LINE_OPTS,
  SOUND_PLAY,
  WEAPONS_FIRE,
  DRAW_TILES,
  DRAW_FLAKES,
  DRAW_PUFFS,
  LAND_CUT,
  LAND_STAMP,
  LAND_SET_INDESTRUCTIBLE,
  MINE_SPAWN,
  OIL_SPAWN,
  CURSOR_SPAWN,
  WEAPON_RETARGET,
  WEAPON_CLICK,
  WEAPON_NOTIFY_GRANT,
  SOUND_AMBIENT,
  DRAW_QUAD,
  DRAW_RIBBON,
  DRAW_FX,
  HUD_SPRITE,
  HUD_RECT,
  HUD_TEXT,
  FIRE_SPAWN,
  FIRE_REPEL,
  FIRE_EXTINGUISH,
  INVENTORY_CREATE,
  WORM_SPAWN,
  ARROW_SPAWN,
  PANEL_LAYOUT_MOVE,
  WEAPON_SELECTABLE,
  DRAW_TRAIL,
  VIEW_RIPPLE,
  SOUND_LOOP_OPTS,
  CAMERA_FOLLOW_OPTS,
  CAMERA_LOOK_OPTS,
  PERF_ENABLE_OPTS,
  HUD_MESSAGE_TOP_OPTS,
];

const BY_ID = new Map(TABLE_DOCS.map((d) => [d.id, d]));

export function findTableDoc(id: string): TableDoc | undefined {
  return BY_ID.get(id);
}

/** The doc for a call written in source, e.g. `wa.weapons.launch`. */
export function tableDocForCallee(callee: string): TableDoc | undefined {
  return BY_ID.get(callee) ?? TABLE_DOCS.find((d) => d.usedBy.includes(callee));
}

/** Every field in a doc, flattened, for the tree's search box. */
export function fieldPaths(fields: TableField[], prefix = ''): string[] {
  const out: string[] = [];
  for (const f of fields) {
    const path = prefix ? `${prefix}.${f.name}` : f.name;
    out.push(path);
    if (f.children) out.push(...fieldPaths(f.children, path));
  }
  return out;
}

/** The field at a path inside a doc, leaf or table, or null. */
export function fieldAt(doc: TableDoc, path: string[]): TableField | null {
  let current: TableField | undefined;
  let scope = doc.fields;
  for (const part of path) {
    current = scope.find((f) => f.name === part);
    if (!current) return null;
    scope = current.children ?? [];
  }
  return current ?? null;
}

/**
 * The keys valid inside the table at `path`, or null when `path` names no
 * table. A leaf has no keys, so it answers null rather than [].
 */
export function fieldsAtPath(doc: TableDoc, path: string[]): TableField[] | null {
  if (path.length === 0) return doc.fields;
  return fieldAt(doc, path)?.children ?? null;
}
