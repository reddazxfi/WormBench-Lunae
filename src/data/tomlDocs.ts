/**
 * `mod.toml`: the bundle manifest a mod folder loads from.
 *
 * Every claim here is read off the engine's own reader, not guessed:
 * `crates/weapons/src/components.rs` (`BundleManifest`, `Component`,
 * `OptionDecl` and `validate`), `crates/weapons/src/panel.rs`
 * (`PanelPosition`, `PanelRow`, `F_ROWS`) and
 * `crates/gfx/src/sheet_settings.rs` (`SpriteSettings`). Each field names the
 * source it came from, so a later engine change can be traced back.
 *
 * Read-only on purpose: the sidebar shows this and jumps the editor to the
 * key, but never writes TOML. A half-correct snippet refuses the whole
 * bundle, so the tree stays a reference.
 */

export type TomlFieldKind =
  | 'string'
  | 'int'
  | 'bool'
  | 'array'
  | 'table'
  | 'enum'
  | 'inline';

export interface TomlField {
  /** The TOML key, exactly as written in the file, e.g. `api_version`. */
  name: string;
  /** What it is for, as a heading. Falls back to `name`. */
  title?: string;
  kind: TomlFieldKind;
  /** The accepted values or range, e.g. `"weapon" | "feature"`. */
  type?: string;
  required?: boolean;
  /** What the engine uses when the key is absent. */
  fallback?: string;
  values?: [string, string][];
  description: string;
  example?: string;
  /** Where the engine reads it, for tracing a claim back. */
  source: string;
  /** This field's own sub-keys, for an inline table like `default_position`. */
  children?: TomlField[];
}

export interface TomlSection {
  /** Anchor and tree key: `bundle`, `components`, … */
  id: string;
  title: string;
  /** The TOML heading this section documents, e.g. `[[components]]`. */
  heading: string;
  lead: string;
  fields: TomlField[];
}

export interface TomlDoc {
  id: string;
  /** File name the editor matches against, e.g. `mod.toml`. */
  file: string;
  title: string;
  summary: string;
  /** A small, valid manifest, the shape the sections below fill in. */
  example: string;
  sections: TomlSection[];
}

const SRC = 'crates/weapons/src/components.rs';

const BUNDLE: TomlSection = {
  id: 'bundle',
  title: 'Bundle',
  heading: 'top level',
  lead: 'Keys outside any table. They name the bundle and state which engine reads it.',
  fields: [
    {
      name: 'id',
      title: 'Bundle id',
      kind: 'string',
      required: true,
      description:
        'Identifies the whole bundle, and other bundles name it in `dependencies` and `replaces`. It has to hold something other than spaces, and the stock bundle id is reserved. Keep to lowercase letters, digits, `.`, `_` and `-`, which is what a `dependencies` or `replaces` entry has to look like to name it.',
      example: 'id = "core.projectx"',
      source: `${SRC} (parse_bundle, valid_id)`,
    },
    {
      name: 'name',
      title: 'Display name',
      kind: 'string',
      fallback: 'The id',
      description:
        'What players read in the loader, so it can hold capitals and spaces. A bundle without one shows its id.',
      example: 'name = "Project X ports"',
      source: `${SRC} (BundleManifest::name)`,
    },
    {
      name: 'version',
      title: 'Version',
      kind: 'string',
      fallback: '"0.1.0"',
      description: 'The bundle\u2019s version as text. The loader shows it next to the name.',
      example: 'version = "1.2.0"',
      source: `${SRC} (default_version)`,
    },
    {
      name: 'author',
      title: 'Author',
      kind: 'string',
      description:
        'Who made the bundle, as one line of text. A component\u2019s `authors` credit the people behind that single weapon.',
      example: 'author = "0rang3"',
      source: `${SRC} (BundleManifest::author)`,
    },
    {
      name: 'mod_icon',
      title: 'Loader icon',
      kind: 'array',
      type: 'one PNG path, or an array of them',
      description:
        'Bundle-relative PNG paths. The first one that reads becomes the picture the loader shows, so an array lets a bundle carry a few and keep one manifest.',
      example: 'mod_icon = ["icon.png", "icon_alt.png"]',
      source: `${SRC} (one_or_many_strings)`,
    },
    {
      name: 'api_version',
      title: 'API version',
      kind: 'int',
      type: '5',
      required: true,
      description:
        'The Lua API the bundle\u2019s scripts are written for. It has to equal the engine\u2019s own, which is 5 for WormBench 1.0. A mismatch refuses the bundle with a message naming what changed.',
      example: 'api_version = 5',
      source: 'crates/weapons/src/lib.rs (API_VERSION), components.rs (validate)',
    },
    {
      name: 'format_version',
      title: 'Manifest format',
      kind: 'int',
      type: '2',
      required: true,
      description:
        'Which manifest layout this file uses. 2 is the component bundle with `[[components]]` blocks. 1 is the older flat pack. Any other number refuses the bundle.',
      example: 'format_version = 2',
      source: `${SRC} (COMPONENTS_FORMAT)`,
    },
    {
      name: 'debug_input',
      title: 'Test input',
      kind: 'bool',
      fallback: 'false',
      description:
        'Lets test code drive a worm\u2019s input directly. A network round refuses a bundle that sets it, so leave it out of anything shipped.',
      source: `${SRC} (BundleManifest::debug_input)`,
    },
  ],
};

const COMPONENTS: TomlSection = {
  id: 'components',
  title: 'Components',
  heading: '[[components]]',
  lead: 'One block per weapon or feature the bundle offers. Each block stands alone: a component that breaks a rule refuses the bundle and names itself in the error.',
  fields: [
    {
      name: 'id',
      title: 'Component id',
      kind: 'string',
      required: true,
      description:
        'Identifies the component across every installed bundle, up to 64 characters of lowercase letters, digits, `.`, `_` and `-`. `stock.*` is reserved for the stock weapons, and a repeated id refuses the bundle.',
      example: 'id = "core.double_bazooka"',
      source: `${SRC} (validate)`,
    },
    {
      name: 'type',
      title: 'Component type',
      kind: 'enum',
      type: '"weapon" | "feature"',
      required: true,
      values: [
        ['weapon', 'Takes a place on the weapons panel.'],
        ['feature', 'An add-on: hooks, rules and settings, with no panel slot.'],
      ],
      description:
        'What the component is. The type decides which other keys it accepts: `entry` suits both, `default_position` and `icon` belong to a weapon, `before_weapons` and `weapon_options` to a feature.',
      example: 'type = "weapon"',
      source: `${SRC} (ComponentKind)`,
    },
    {
      name: 'entry',
      title: 'Lua entry',
      kind: 'string',
      required: true,
      description:
        'The component\u2019s Lua file, relative to the bundle root, named as `require` names it. It has to be a `.lua` path of plain segments inside the bundle.',
      example: 'entry = "weapons/double_bazooka.lua"',
      source: `${SRC} (valid_entry)`,
    },
    {
      name: 'name',
      title: 'Component name',
      kind: 'string',
      description: 'What players read for this component in the loader\u2019s list.',
      example: 'name = "Double Bazooka"',
      source: `${SRC} (Component::name)`,
    },
    {
      name: 'description',
      title: 'Description',
      kind: 'string',
      description: 'A line or two about the component, shown under its name.',
      source: `${SRC} (Component::description)`,
    },
    {
      name: 'authors',
      title: 'Authors',
      kind: 'array',
      description:
        'Who made this component, credited apart from the bundle author. A port of someone else\u2019s weapon names them here.',
      example: 'authors = ["0rang3", "ZED"]',
      source: `${SRC} (Component::authors)`,
    },
    {
      name: 'credits',
      title: 'Credits',
      kind: 'string',
      description: 'More credit in words, e.g. `"modified by 0rang3"` or `"laser sight by ZED"`.',
      source: `${SRC} (Component::credits)`,
    },
    {
      name: 'default_position',
      title: 'Default panel slot',
      kind: 'inline',
      type: '{ row, column }',
      description:
        'Weapons only. Where the weapon goes when it is added without a chosen position. Without it, an added weapon takes the first free slot. Any weapon may go at any position; this only sets the default.',
      example: 'default_position = { row = "F2", column = 3 }',
      source: 'crates/weapons/src/panel.rs (PanelPosition, PanelRow, F_ROWS, MAX_COLUMNS)',
      children: [
        {
          name: 'row',
          kind: 'enum',
          type: '"F1".."F12" | "utility"',
          required: true,
          description:
            'Which strip of the panel: one of the twelve stock F rows, or `utility` for WA\u2019s row 0, Jet Pack through Crate Shower.',
          example: 'row = "F2"',
          source: 'crates/weapons/src/panel.rs (PanelRow)',
        },
        {
          name: 'column',
          kind: 'int',
          type: '1..10',
          required: true,
          description:
            'How far along the row, counting from 1. The stock rows hold five slots each, six for F5, and utility nine. A column past the row\u2019s own count is valid and widens the panel, up to ten.',
          example: 'column = 3',
          source: 'crates/weapons/src/panel.rs (F_ROWS, UTILITY_COUNT, MAX_COLUMNS)',
        },
      ],
    },
    {
      name: 'icon',
      title: 'Loader icon',
      kind: 'string',
      type: 'a stock weapon name, or a 32x32 PNG path',
      description:
        'Weapons only. The loader\u2019s picture of the weapon. A stock weapon\u2019s name reads that icon from the player\u2019s Gfx folder. A `.png` names a file inside the bundle.',
      example: 'icon = "bazooka"',
      source: `${SRC} (Component::icon, parse_stock_weapon)`,
    },
    {
      name: 'before_weapons',
      title: 'Install first',
      kind: 'bool',
      fallback: 'false',
      description:
        'Features only. Installs the feature before the weapons, so its hooks run first. Rules that deal or take weapons need this. Every other component installs after them.',
      source: `${SRC} (Component::before_weapons)`,
    },
    {
      name: 'launches',
      title: 'Launched weapons',
      kind: 'array',
      description:
        'Weapon ids this component\u2019s code launches with `wa.weapons.launch`. A launched weapon the profile doesn\u2019t place still gets a slot and installs, but off the panel: no team holds it and no crate brings it.',
      example: 'launches = ["core.double_bazooka"]',
      source: `${SRC} (Component::launches)`,
    },
    {
      name: 'requires',
      title: 'Requires',
      kind: 'array',
      description:
        'Component ids that have to be selected along with this one. Selecting it alone is refused.',
      example: 'requires = ["core.projectx_rules"]',
      source: `${SRC} (Component::requires)`,
    },
    {
      name: 'conflicts',
      title: 'Conflicts',
      kind: 'array',
      description: 'Component ids that can\u2019t be selected together with this one. Selecting both is refused.',
      source: `${SRC} (Component::conflicts)`,
    },
    {
      name: 'diagnostics',
      title: 'Diagnostics build',
      kind: 'bool',
      fallback: 'false',
      description:
        'Marks a component that needs a DLL built with the internal diagnostics feature. A release build refuses it.',
      source: `${SRC} (Component::diagnostics)`,
    },
  ],
};

const OPTIONS: TomlSection = {
  id: 'options',
  title: 'Options',
  heading: '[[components.options]]',
  lead: 'A setting the loader draws a control for. Each option is its own block, under the component that declares it.',
  fields: [
    {
      name: 'key',
      title: 'Option key',
      kind: 'string',
      required: true,
      description:
        'Up to 64 characters of lowercase letters, digits and `_`. This is how the component reads the value later, and declaring it twice under one component refuses the bundle.',
      example: 'key = "pool"',
      source: `${SRC} (valid_key)`,
    },
    {
      name: 'type',
      title: 'Control type',
      kind: 'enum',
      type: '"bool" | "int" | "choice"',
      required: true,
      values: [
        ['bool', 'A checkbox.'],
        ['int', 'A number control, with `min` and `max`.'],
        ['choice', 'A dropdown, with `choices`.'],
      ],
      description:
        'The control the loader draws for the option. The type decides which other keys the option accepts.',
      example: 'type = "int"',
      source: `${SRC} (OptionKind, RawOption::kind)`,
    },
    {
      name: 'label',
      title: 'Label',
      kind: 'string',
      required: true,
      description: 'The name shown next to the control. It has to hold more than spaces.',
      example: 'label = "Pool"',
      source: `${SRC} (validate)`,
    },
    {
      name: 'default',
      title: 'Default',
      kind: 'inline',
      type: 'true/false, a whole number, or one of `choices`',
      required: true,
      description:
        'The value a new profile starts with. The type decides what is accepted: a bool takes `true` or `false`, an int a whole number inside `min..max`, and a choice one of its own `choices`.',
      example: 'default = 100',
      source: `${SRC} (RawOption::default)`,
    },
    {
      name: 'description',
      title: 'Option description',
      kind: 'string',
      description: 'A line of help under the control.',
      source: `${SRC} (OptionDecl::description)`,
    },
    {
      name: 'min',
      title: 'Minimum',
      kind: 'int',
      type: 'int options only',
      description:
        'The lowest value an int option takes. An int needs both `min` and `max`, and `min` above `max` refuses the bundle.',
      example: 'min = 0',
      source: `${SRC} (RawOption::min)`,
    },
    {
      name: 'max',
      title: 'Maximum',
      kind: 'int',
      type: 'int options only',
      description: 'The highest value an int option takes.',
      example: 'max = 100',
      source: `${SRC} (RawOption::max)`,
    },
    {
      name: 'zero',
      title: 'Word for zero',
      kind: 'string',
      type: 'int options only, up to 16 characters',
      description:
        'A short word shown and taken in place of 0, e.g. `zero = "off"` for an amount whose 0 turns the thing off. It can\u2019t be a number, and 0 has to sit inside `min..max`.',
      example: 'zero = "off"',
      source: `${SRC} (RawOption::zero)`,
    },
    {
      name: 'choices',
      title: 'Choices',
      kind: 'array',
      type: 'choice options only',
      description: 'The list a `choice` dropdown offers. A choice needs it, and an empty list refuses the bundle.',
      example: 'choices = ["offensive", "defensive"]',
      source: `${SRC} (RawOption::choices)`,
    },
    {
      name: 'from_bool',
      title: 'Read booleans as',
      kind: 'array',
      type: 'choice options only, two of its choices',
      description:
        'For a choice that used to be a bool: the two choices a saved `false` and `true` read as, so profiles written before the change still load. The order is false then true.',
      example: 'from_bool = ["off", "on"]',
      source: `${SRC} (RawOption::from_bool)`,
    },
    {
      name: 'data',
      title: 'Weapon data field',
      kind: 'bool',
      fallback: 'false',
      type: 'int options only',
      description:
        'On a weapon, the option is that weapon\u2019s data field of the same key. It is an int, and 0 leaves the field unset. Setting it on anything but an int refuses the bundle.',
      source: `${SRC} (OptionDecl::data)`,
    },
    {
      name: 'shares',
      title: 'Shares a group',
      kind: 'string',
      type: 'int options from 0 to 100',
      description:
        'Groups options that split 100 between them, e.g. `shares = "sky"`. Setting one takes the difference from the others. A group needs two options or more, and a profile whose group doesn\u2019t add up to 100 is refused. Only a component\u2019s own options take it, not `weapon_options`.',
      example: 'shares = "sky"',
      source: `${SRC} (OptionDecl::shares, share_groups, rebalance_shares)`,
    },
  ],
};

const WEAPON_OPTIONS: TomlSection = {
  id: 'weapon-options',
  title: 'Weapon options',
  heading: '[[components.weapon_options]]',
  lead: 'A feature\u2019s setting for each placed weapon, so one hook can be tuned per weapon instead of once for the match.',
  fields: [
    {
      name: 'key',
      title: 'Option key',
      kind: 'string',
      required: true,
      description:
        'Up to 64 characters of lowercase letters, digits and `_`, read the same way as a plain option key.',
      example: 'key = "pool"',
      source: `${SRC} (valid_key)`,
    },
    {
      name: 'type',
      title: 'Control type',
      kind: 'enum',
      type: '"bool" | "int" | "choice"',
      required: true,
      values: [
        ['bool', 'A checkbox.'],
        ['int', 'A number control, with `min` and `max`.'],
        ['choice', 'A dropdown, with `choices`.'],
      ],
      description:
        'The control the loader draws. It takes the same keys as a plain option, shown with that weapon\u2019s own settings.',
      example: 'type = "choice"',
      source: `${SRC} (OptionKind)`,
    },
    {
      name: 'label',
      title: 'Label',
      kind: 'string',
      required: true,
      description: 'The name shown next to the control.',
      example: 'label = "Pool"',
      source: `${SRC} (validate)`,
    },
    {
      name: 'default',
      title: 'Default',
      kind: 'inline',
      type: 'true/false, a whole number, or one of `choices`',
      required: true,
      description: 'The value each weapon starts with until its own is set.',
      example: 'default = "offensive"',
      source: `${SRC} (RawOption::default)`,
    },
    {
      name: 'description',
      title: 'Option description',
      kind: 'string',
      description: 'A line of help under the control.',
      source: `${SRC} (OptionDecl::description)`,
    },
    {
      name: 'min',
      title: 'Minimum',
      kind: 'int',
      type: 'int options only',
      description: 'The lowest value an int option takes. An int needs both `min` and `max`.',
      source: `${SRC} (RawOption::min)`,
    },
    {
      name: 'max',
      title: 'Maximum',
      kind: 'int',
      type: 'int options only',
      description: 'The highest value an int option takes.',
      source: `${SRC} (RawOption::max)`,
    },
    {
      name: 'zero',
      title: 'Word for zero',
      kind: 'string',
      type: 'int options only, up to 16 characters',
      description: 'A short word shown and taken in place of 0.',
      source: `${SRC} (RawOption::zero)`,
    },
    {
      name: 'choices',
      title: 'Choices',
      kind: 'array',
      type: 'choice options only',
      description: 'The list a `choice` dropdown offers.',
      example: 'choices = ["offensive", "defensive"]',
      source: `${SRC} (RawOption::choices)`,
    },
    {
      name: 'from_bool',
      title: 'Read booleans as',
      kind: 'array',
      type: 'choice options only, two of its choices',
      description: 'The two choices a saved `false` and `true` read as, for a choice that used to be a bool.',
      source: `${SRC} (RawOption::from_bool)`,
    },
    {
      name: 'data',
      title: 'Weapon data field',
      kind: 'bool',
      fallback: 'false',
      type: 'int options only',
      description: 'The option is the weapon\u2019s data field of the same key. It is an int, and 0 leaves the field unset.',
      source: `${SRC} (OptionDecl::data)`,
    },
  ],
};

const RELATIONS: TomlSection = {
  id: 'relations',
  title: 'Requirements & sharing',
  heading: 'top level and [[components]]',
  lead: 'What the bundle needs from other bundles, and what it offers them. These keys decide whether a bundle installs at all.',
  fields: [
    {
      name: 'dependencies',
      title: 'Dependencies',
      kind: 'array',
      description:
        'Bundle ids whose public modules and assets this one may import. An id has to be valid, can\u2019t name this bundle, and can\u2019t repeat. A missing bundle is refused at load.',
      example: 'dependencies = ["wf-lib"]',
      source: `${SRC} (BundleManifest::dependencies, validate)`,
    },
    {
      name: 'replaces',
      title: 'Replaces',
      kind: 'array',
      description:
        'Bundle ids this one takes over. Installing it from the catalogue retires them, so two packs claiming the same weapons can\u2019t both be installed. An id has to be valid, can\u2019t name this bundle, and can\u2019t repeat.',
      example: 'replaces = ["core.projectx_old"]',
      source: `${SRC} (BundleManifest::replaces, pack_install::retire_replaced)`,
    },
    {
      name: 'exports',
      title: 'Exports',
      kind: 'table',
      type: '[exports] table, name = "path.lua"',
      description:
        'Public module names other bundles `require`. Each name has to start with `wf-lib/`, and each value a pack-relative `.lua` entry. The private file stays private; only the name is shared.',
      example: '[exports]\n"wf-lib/px" = "lib/px.lua"',
      source: `${SRC} (BundleManifest::exports, libraries::module_name)`,
    },
    {
      name: 'asset_namespace',
      title: 'Asset namespace',
      kind: 'string',
      type: '"wf-lib/name"',
      description:
        'Qualified asset prefix, e.g. `wf-lib/px`, that dependents resolve assets through. It has to be exactly two segments starting with `wf-lib/`.',
      example: 'asset_namespace = "wf-lib/px"',
      source: `${SRC} (BundleManifest::asset_namespace)`,
    },
  ],
};

const SPRITES: TomlSection = {
  id: 'sprites',
  title: 'Sprites',
  heading: '[sprites."path"]',
  lead: 'Timing for a bundle\u2019s own sprite sheets, read with the manifest rather than per file. A sheet left out keeps the original slicing and timing.',
  fields: [
    {
      name: 'frames',
      title: 'Frames',
      kind: 'int',
      type: 'above 0',
      description:
        'How many vertical frames the strip holds, for a sheet whose cells aren\u2019t square. Only valid on a `.png`. A sheet with no `frames` is sliced by its cell shape as before.',
      example: 'frames = 8',
      source: 'crates/gfx/src/sheet_settings.rs (SpriteSettings::validate)',
    },
    {
      name: 'fps',
      title: 'Frame rate',
      kind: 'int',
      type: '1..50',
      description: 'How many frames play each second. A value outside 1 to 50 refuses the bundle.',
      example: 'fps = 12',
      source: 'crates/gfx/src/sheet_settings.rs (SpriteSettings::validate)',
    },
    {
      name: 'play',
      title: 'Playback',
      kind: 'enum',
      type: '"loop" | "once" | "pingpong"',
      values: [
        ['loop', 'Restart from the first frame at the end.'],
        ['once', 'Hold the last frame.'],
        ['pingpong', 'Run forward, then back.'],
      ],
      description:
        'How the sheet plays. A sheet that declares nothing plays as its file or folder already said, and ping-pong becomes ordinary looping for the shapes that share it.',
      example: 'play = "loop"',
      source: 'crates/gfx/src/sheet_settings.rs (SpritePlay)',
    },
  ],
};

const EXAMPLE = `id = "core.projectx"
name = "Project X ports"
version = "1.0.0"
author = "0rang3"
mod_icon = "icon.png"
api_version = 5
format_version = 2

[[components]]
id = "core.projectx_rules"
type = "feature"
entry = "rules.lua"
name = "Project X rules"
before_weapons = true

  [[components.options]]
  key = "pool"
  type = "int"
  label = "Pool"
  min = 0
  max = 100
  default = 100
  shares = "pool_split"

  [[components.options]]
  key = "spare"
  type = "int"
  label = "Spare"
  min = 0
  max = 100
  default = 0
  shares = "pool_split"

[[components]]
id = "core.double_bazooka"
type = "weapon"
entry = "weapons/double_bazooka.lua"
name = "Double Bazooka"
icon = "bazooka"
default_position = { row = "F2", column = 3 }`;

export const TOML_SECTIONS: TomlSection[] = [
  BUNDLE,
  COMPONENTS,
  OPTIONS,
  WEAPON_OPTIONS,
  RELATIONS,
  SPRITES,
];

export const TOML_DOC: TomlDoc = {
  id: 'mod.toml',
  file: 'mod.toml',
  title: 'mod.toml',
  summary:
    'The bundle manifest: what the folder is called, which engine reads it, and the weapons and features it offers.',
  example: EXAMPLE,
  sections: TOML_SECTIONS,
};

const SECTION_BY_ID = new Map(TOML_SECTIONS.map((s) => [s.id, s]));

export function findTomlSection(id: string): TomlSection | undefined {
  return SECTION_BY_ID.get(id);
}

/** True for a buffer name that is a mod manifest, at any depth. */
export function isManifestPath(path: string | null | undefined): boolean {
  if (!path) return false;
  return path.replace(/\\/g, '/').split('/').pop()?.toLowerCase() === 'mod.toml';
}

/** Every field in the doc, flattened, for the tree's search box. */
export function tomlFieldPaths(): string[] {
  const out: string[] = [];
  for (const section of TOML_SECTIONS) {
    for (const field of section.fields) {
      out.push(field.name);
      for (const child of field.children ?? []) out.push(`${field.name}.${child.name}`);
    }
  }
  return out;
}

/** A single `mod.toml` key, resolved for the doc pane. */
export interface TomlCard {
  /** Marks the object as a TOML key, so the pane picks the right renderer. */
  tomlCard: true;
  sectionId: string;
  sectionTitle: string;
  heading: string;
  field: TomlField;
  section: TomlSection;
}

/**
 * The card for one key, or null when the selection names nothing.
 *
 * A field can also be one of an inline table's sub-keys (`default_position.row`),
 * which the tree shows under its parent.
 */
export function resolveTomlCard(sectionId: string, fieldName: string): TomlCard | null {
  const section = findTomlSection(sectionId);
  if (!section) return null;
  for (const field of section.fields) {
    if (field.name === fieldName) {
      return { tomlCard: true, sectionId, sectionTitle: section.title, heading: section.heading, field, section };
    }
    const child = field.children?.find((c) => `${field.name}.${c.name}` === fieldName);
    if (child) {
      return {
        tomlCard: true,
        sectionId,
        sectionTitle: section.title,
        heading: section.heading,
        field: { ...child, title: `${field.title ?? field.name} → ${child.title ?? child.name}` },
        section,
      };
    }
  }
  return null;
}

/** Narrows an unknown selection to a card. */
export function isTomlCard(value: unknown): value is TomlCard {
  return !!value && (value as TomlCard).tomlCard === true;
}
