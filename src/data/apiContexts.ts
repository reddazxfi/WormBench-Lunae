import type { FunctionDef, RunContext } from '../types/wormbench';

export interface RunContextMeta {
  id: RunContext;
  label: string;
  shortLabel: string;
  summary: string;
  where: string;
  avoid: string;
  /** Tailwind classes for dark mode badge */
  darkBadge: string;
  /** Tailwind classes for light mode badge */
  lightBadge: string;
  /** Hex accent for standalone HTML docs */
  accentHex: string;
}

export const RUN_CONTEXT_META: Record<RunContext, RunContextMeta> = {
  setup: {
    id: 'setup',
    label: 'Setup — install(ctx)',
    shortLabel: 'Setup',
    summary: 'Runs once when the profile loads your component inside install(ctx).',
    where: 'Top-level module load or install(ctx)',
    avoid: 'Do not register hooks or replace weapons mid-frame inside simulation or draw callbacks.',
    darkBadge: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
    lightBadge: 'bg-violet-100 text-violet-800 border-violet-300',
    accentHex: '#a78bfa',
  },
  simulation: {
    id: 'simulation',
    label: 'Simulation Callbacks',
    shortLabel: 'Simulation',
    summary: 'Deterministic match logic: wa.on.frame, wa.on.hurt, wa.on.missile_frame, actor on() handlers, etc.',
    where: 'Simulation hooks and actor/cursor/weapon callbacks',
    avoid: 'Never call from wa.on.draw or wa.on.hud — mutating game state during render breaks determinism.',
    darkBadge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    lightBadge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    accentHex: '#34d399',
  },
  draw: {
    id: 'draw',
    label: 'Draw Callbacks',
    shortLabel: 'Draw',
    summary: 'World-space rendering inside wa.on.draw, after simulation frames are done.',
    where: 'wa.on.draw only',
    avoid: 'Do not mutate simulation state here: the frame is already simulated.',
    darkBadge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    lightBadge: 'bg-sky-100 text-sky-800 border-sky-300',
    accentHex: '#38bdf8',
  },
  hud: {
    id: 'hud',
    label: 'HUD Callbacks',
    shortLabel: 'HUD',
    summary: 'Screen-space rendering and input inside wa.on.hud.',
    where: 'wa.on.hud only',
    avoid: 'HUD drawing is per-machine and must not drive synchronized gameplay.',
    darkBadge: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30',
    lightBadge: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-300',
    accentHex: '#e879f9',
  },
  local: {
    id: 'local',
    label: 'Client-Local (Any Phase)',
    shortLabel: 'Local',
    summary: 'Per-machine effects such as camera, audio, windows, and input. Callable in any phase, never synchronized.',
    where: 'install(ctx), simulation callbacks, wa.on.draw, or wa.on.hud',
    avoid: 'Never branch simulation logic on local values such as zoom, camera, or audio state.',
    darkBadge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    lightBadge: 'bg-amber-100 text-amber-800 border-amber-300',
    accentHex: '#fbbf24',
  },
  any: {
    id: 'any',
    label: 'Anywhere',
    shortLabel: 'Anywhere',
    summary: 'Pure utilities, math, logging, and asset key lookups safe in any callback or setup.',
    where: 'install(ctx), simulation callbacks, wa.on.draw, wa.on.hud',
    avoid: 'None — safe in every execution phase.',
    darkBadge: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
    lightBadge: 'bg-slate-200 text-slate-700 border-slate-300',
    accentHex: '#94a3b8',
  },
};

export interface FunctionSectionDef {
  id: string;
  title: string;
  description: string;
  prefixes: string[];
}

/**
 * Canonical grouping for the 150+ built-in functions, shared between the
 * in-editor sidebar tree and the generated HTML documentation.
 */
export const FUNCTION_SECTIONS: FunctionSectionDef[] = [
  {
    id: 'hooks',
    title: 'Event Hooks (wa.on)',
    description: 'Register callbacks for match ticks, hits, turns, missiles, HUD, and rendering.',
    prefixes: ['wa.on.'],
  },
  {
    id: 'world',
    title: 'World & Magnetism',
    description: 'World dimensions, gravity, wind, retreat timer, physics queries, and magnetic fields.',
    prefixes: ['wa.world.', 'wa.magnetism.'],
  },
  {
    id: 'land',
    title: 'Land & Map',
    description: 'Terrain raycasts, solid checks, cutting/stamping craters, and map metadata.',
    prefixes: ['wa.land.', 'wa.map.'],
  },
  {
    id: 'weapons',
    title: 'Weapons, Missiles & Fire',
    description: 'Weapon overrides, custom weapons, missile launching, and fire entities.',
    prefixes: ['wa.weapons.', 'wa.missiles.', 'wa.fire.'],
  },
  {
    id: 'actors',
    title: 'Actors, Worms & Cursor',
    description: 'Spawning/querying LuaActors, worm queries/spawning, and synchronized land cursor.',
    prefixes: ['wa.actors.', 'wa.worms.', 'wa.cursor.'],
  },
  {
    id: 'objects',
    title: 'Match Objects',
    description: 'Crates, mines, oil drums, graves, and world target arrows.',
    prefixes: ['wa.crates.', 'wa.mines.', 'wa.oil.', 'wa.graves.', 'wa.arrows.'],
  },
  {
    id: 'draw',
    title: 'Drawing, Fog & Camera',
    description: 'World-space Direct3D 9 primitives, fog-of-war lights, ripples, and camera follow.',
    prefixes: ['wa.draw.', 'wa.fog.', 'wa.view.', 'wa.camera.'],
  },
  {
    id: 'hud',
    title: 'HUD & Panels',
    description: 'HUD text, banners, weapon tray, screen drawing, WA windows, and debug panels.',
    prefixes: ['wa.hud.', 'wa.panel.'],
  },
  {
    id: 'audio',
    title: 'Audio & Assets',
    description: 'Spatial WAV playback, stock voices, music pitch/tempo, sprites, and asset existence.',
    prefixes: ['wa.sound.', 'wa.music.', 'wa.sprites.', 'wa.assets.'],
  },
  {
    id: 'diagnostics',
    title: 'Diagnostics / Engine Internals',
    description: 'Profiling hooks compiled into diagnostics builds only. Not available in release builds.',
    prefixes: ['wa.perf.'],
  },
  {
    id: 'core',
    title: 'Inventory, Teams & Core',
    description: 'Virtual inventories, CPU takeover, team queries, deterministic RNG, math, logging, and module loading.',
    prefixes: ['wa.inventory.', 'wa.teams.', 'wa.cpu.', 'wa.math.', 'wa.log', 'wa.random', 'wa.sorted', 'require'],
  },
  {
    id: 'input',
    title: 'Input & Actions',
    description: 'Lockstep full-keyboard input (wa.keys) and the action keys a component declares for its players to rebind (ctx.key).',
    prefixes: ['wa.keys.'],
  },
];

/**
 * Preferred verb order inside each section. It follows the engine's own
 * grouping rather than declaration order, so related verbs stay together
 * (turn hooks, then frame hooks; panel state before panel input).
 * Functions without an entry keep their declaration order at the end.
 */
export const FUNCTION_ORDER: string[] = [
  'wa.on.turn_start', 'wa.on.turn_retreat', 'wa.on.turn_end', 'wa.on.turn_cleanup',
  'wa.on.frame', 'wa.on.worm_message', 'wa.on.hurt', 'wa.on.explosion', 'wa.on.death', 'wa.on.body_move',
  'wa.on.skim', 'wa.on.contact', 'wa.on.missile_frame', 'wa.on.missile_contact',
  'wa.on.land_change', 'wa.on.weapon_grant', 'wa.on.oil_explode', 'wa.on.arrow_land', 'wa.on.draw', 'wa.on.hud',

  'wa.world.blast', 'wa.world.cavern', 'wa.world.collides', 'wa.world.electrical_nearby',
  'wa.world.electrical_trace', 'wa.world.explode', 'wa.world.frame', 'wa.world.gravity',
  'wa.world.set_gravity', 'wa.world.is_local_alliance', 'wa.world.keys', 'wa.world.networked',
  'wa.world.placing', 'wa.world.pointer', 'wa.world.retreat', 'wa.world.set_retreat',
  'wa.world.size', 'wa.world.sky', 'wa.world.speed', 'wa.world.set_speed', 'wa.world.trace',
  'wa.world.turn_clock', 'wa.world.set_turn_clock', 'wa.world.view', 'wa.world.water',
  'wa.world.water_theme', 'wa.world.raise_water',
  'wa.world.wind', 'wa.world.set_wind', 'wa.world.worm_selecting',
  'wa.magnetism.field', 'wa.magnetism.sample',

  'wa.land.column', 'wa.land.cut', 'wa.land.set_indestructible', 'wa.land.solid', 'wa.land.stamp', 'wa.land.trace',
  'wa.map.info', 'wa.map.object', 'wa.map.objects',

  'wa.weapons.click', 'wa.weapons.data', 'wa.weapons.fire', 'wa.weapons.fire_bullet',
  'wa.weapons.hold_sheet', 'wa.weapons.launch', 'wa.weapons.notify_grant', 'wa.weapons.panel_icon',
  'wa.weapons.replace', 'wa.weapons.retarget', 'wa.weapons.set_selectable', 'wa.weapons.visual',
  'wa.missiles.all', 'wa.fire.extinguish', 'wa.fire.repel', 'wa.fire.spawn',

  'wa.actors.all', 'wa.actors.spawn', 'wa.cursor.spawn',
  'wa.worms.all', 'wa.worms.nearest', 'wa.worms.spawn',

  'wa.arrows.all', 'wa.arrows.spawn', 'wa.crates.all', 'wa.crates.spawn', 'wa.crates.odds',
  'wa.crates.set_odds', 'wa.crates.shares', 'wa.crates.set_shares', 'wa.crates.set_drop',
  'wa.graves.all', 'wa.mines.all', 'wa.mines.spawn', 'wa.oil.all', 'wa.oil.spawn',

  'wa.draw.brush', 'wa.draw.quad', 'wa.draw.ribbon', 'wa.draw.fx', 'wa.draw.trail', 'wa.draw.tiles',
  'wa.draw.flakes', 'wa.draw.puffs', 'wa.draw.fraction',
  'wa.camera.follow', 'wa.camera.look',
  'wa.fog.defaults', 'wa.fog.enabled', 'wa.fog.enable', 'wa.fog.get', 'wa.fog.set',
  'wa.fog.light', 'wa.fog.shade', 'wa.fog.visible',
  'wa.view.disable_zoom', 'wa.view.ripple',

  'wa.hud.fps_counter', 'wa.hud.key', 'wa.hud.line', 'wa.hud.message_top', 'wa.hud.rect',
  'wa.hud.reserve', 'wa.hud.size', 'wa.hud.sprite', 'wa.hud.text', 'wa.hud.tray.add',
  'wa.hud.utilities.add', 'wa.hud.window',
  'wa.panel.capture', 'wa.panel.close', 'wa.panel.layout', 'wa.panel.set_layout',
  'wa.panel.mouse', 'wa.panel.replace', 'wa.panel.select', 'wa.panel.stock',

  'wa.assets.load', 'wa.music.set_pitch', 'wa.sound.ambient', 'wa.sound.loop',
  'wa.sound.play', 'wa.sprites.key',

  'require', 'wa.log', 'wa.draw.random', 'wa.random', 'wa.sorted',
  'wa.math.atan', 'wa.math.cos', 'wa.math.sin',
  'wa.inventory.create', 'wa.teams.surrender', 'wa.teams.surrendered', 'wa.teams.name',
  'wa.cpu.level', 'wa.cpu.hold', 'wa.cpu.held',

  'wa.keys.watch', 'wa.keys.pressed', 'wa.keys.pressed_now',

  'wa.perf.enable',
];

const FUNCTION_ORDER_INDEX = new Map(FUNCTION_ORDER.map((name, index) => [name, index]));

/** Sort rank for a function; unknown names sort after the curated order. */
export function functionOrderIndex(name: string): number {
  return FUNCTION_ORDER_INDEX.get(name) ?? FUNCTION_ORDER.length;
}

/** Functions compiled only in diagnostics builds. */
export const DIAGNOSTICS_FUNCTIONS = new Set<string>(['wa.perf.enable']);

export function sectionForFunctionName(name: string): FunctionSectionDef {
  for (const sec of FUNCTION_SECTIONS) {
    if (sec.prefixes.some((p) => (p.endsWith('.') ? name.startsWith(p) : name === p || name.startsWith(`${p}.`)))) {
      return sec;
    }
  }
  return FUNCTION_SECTIONS[FUNCTION_SECTIONS.length - 1];
}

export interface GroupedFunctions {
  section: FunctionSectionDef;
  functions: FunctionDef[];
}

export function groupFunctionsBySection(funcs: FunctionDef[]): GroupedFunctions[] {
  const buckets = new Map<string, FunctionDef[]>();
  for (const sec of FUNCTION_SECTIONS) {
    buckets.set(sec.id, []);
  }
  for (const fn of funcs) {
    const sec = sectionForFunctionName(fn.name);
    buckets.get(sec.id)!.push(fn);
  }
  return FUNCTION_SECTIONS
    .map((section) => ({
      section,
      functions: (buckets.get(section.id) ?? []).sort((a, b) => {
        const delta = functionOrderIndex(a.name) - functionOrderIndex(b.name);
        return delta !== 0 ? delta : a.name.localeCompare(b.name);
      }),
    }))
    .filter((g) => g.functions.length > 0);
}

export interface ResolvedRunContext {
  contexts: RunContext[];
  note?: string;
}

/**
 * Per-symbol overrides for functions, variables, and class members whose
 * execution context differs from their namespace default or carries a nuance.
 */
export const EXPLICIT_RUN_CONTEXTS: Record<string, ResolvedRunContext> = {
  // World & Magnetism
  'wa.world.view': {
    contexts: ['draw', 'hud'],
    note: 'Inside wa.on.draw or wa.on.hud only: the visible rect and zoom differ per machine.',
  },
  'wa.world.is_local_alliance': {
    contexts: ['draw', 'hud'],
    note: 'Inside wa.on.draw or wa.on.hud only: who is local differs per machine.',
  },
  'wa.world.sky': { contexts: ['any'] },
  'wa.world.size': { contexts: ['any'] },
  'wa.world.cavern': { contexts: ['any'] },
  'wa.world.water': { contexts: ['any'] },
  'wa.world.water_theme': {
    contexts: ['draw', 'hud'],
    note: 'Inside wa.on.draw or wa.on.hud only, never simulation: reads this machine\'s loaded water assets.',
  },
  'wa.world.raise_water': { contexts: ['simulation'], note: 'Simulation callbacks only.' },
  'wa.world.networked': { contexts: ['any'] },
  'wa.world.set_retreat': { contexts: ['simulation'], note: 'Simulation callbacks only.' },
  'wa.world.set_gravity': { contexts: ['simulation'], note: 'Simulation callbacks only.' },
  'wa.world.set_wind': { contexts: ['simulation'], note: 'Simulation callbacks only.' },
  'wa.world.set_turn_clock': { contexts: ['simulation'], note: 'Simulation callbacks only.' },
  'wa.world.blast': { contexts: ['simulation'], note: 'Simulation callbacks only.' },
  'wa.world.explode': { contexts: ['simulation'], note: 'Simulation callbacks only.' },
  'wa.world.set_speed': { contexts: ['simulation'], note: 'Simulation callbacks only.' },
  'wa.world.trace': { contexts: ['simulation'], note: 'Simulation callbacks only.' },
  'wa.world.collides': { contexts: ['simulation'], note: 'Simulation callbacks only.' },
  'wa.magnetism.field': { contexts: ['simulation'], note: 'Simulation callbacks only.' },
  'wa.magnetism.sample': {
    contexts: ['simulation', 'draw'],
    note: 'Point-only sampling works in draw/HUD callbacks; passing an actor requires a simulation callback.',
  },

  // Land & Map
  'wa.land.stamp': { contexts: ['simulation'], note: 'Simulation callbacks only.' },
  'wa.land.cut': { contexts: ['simulation'], note: 'Simulation callbacks only.' },
  'wa.land.set_indestructible': { contexts: ['setup', 'simulation'], note: 'Install or simulation callbacks only.' },
  'wa.map.info': { contexts: ['any'] },
  'wa.map.objects': { contexts: ['any'] },
  'wa.map.object': { contexts: ['any'] },

  // Weapons & Assets
  'wa.weapons.replace': { contexts: ['setup'], note: 'Must be called during install(ctx).' },
  'wa.weapons.retarget': { contexts: ['setup', 'simulation'], note: 'Refused inside wa.on.draw or wa.on.hud.' },
  'wa.weapons.panel_icon': { contexts: ['local'], note: 'Client-local; safe in any callback.' },
  'wa.weapons.hold_sheet': { contexts: ['local'], note: 'Client-local; safe in any callback.' },
  'wa.assets.load': { contexts: ['setup'], note: 'Must be called during install(ctx).' },

  // Draw, Fog & Camera
  'wa.draw.random': {
    contexts: ['draw', 'hud'],
    note: 'Inside wa.on.draw or wa.on.hud only; its numbers differ on every machine and never advance the synchronized RNG.',
  },
  'wa.draw.brush': {
    contexts: ['setup', 'local'],
    note: 'Create during install(ctx) or later; draw with it from wa.on.draw.',
  },
  'wa.draw.trail': {
    contexts: ['local'],
    note: 'Client-local visual: create once in setup or simulation, then push points from any callback. Rendered every frame.',
  },
  'wa.camera.follow': { contexts: ['local'], note: 'Client-local camera state; safe in any callback.' },
  'wa.camera.look': { contexts: ['simulation'], note: 'Simulation callbacks only.' },
  'wa.fire.extinguish': { contexts: ['simulation'], note: 'Simulation callbacks only.' },
  'wa.view.disable_zoom': { contexts: ['local'], note: 'Client-local camera state; safe in any callback.' },
  'wa.view.ripple': { contexts: ['local'], note: 'Client-local visual; safe in any callback.' },
  'wa.fog.visible': { contexts: ['draw', 'hud'], note: 'wa.on.draw or wa.on.hud only.' },
  'wa.fog.shade': { contexts: ['draw', 'hud'], note: 'wa.on.draw or wa.on.hud only.' },
  'wa.fog.enabled': { contexts: ['any'] },
  'wa.fog.get': { contexts: ['any'] },
  'wa.fog.defaults': { contexts: ['any'] },
  'wa.fog.enable': { contexts: ['setup', 'simulation'] },
  'wa.fog.set': { contexts: ['setup', 'simulation'] },
  'wa.fog.light': { contexts: ['simulation'] },

  // Panel & HUD
  'wa.panel.mouse': { contexts: ['hud'], note: 'Inside wa.on.hud only (local client input).' },
  'wa.panel.capture': { contexts: ['hud'], note: 'Inside wa.on.hud only.' },
  'wa.panel.select': { contexts: ['hud'], note: 'Inside wa.on.hud only.' },
  'wa.panel.stock': { contexts: ['hud'], note: 'Inside wa.on.hud only.' },
  'wa.panel.close': { contexts: ['hud'], note: 'Inside wa.on.hud only.' },
  'wa.panel.layout': { contexts: ['any'] },
  'wa.panel.set_layout': { contexts: ['simulation'], note: 'Simulation callbacks only.' },
  'wa.panel.replace': { contexts: ['any'], note: 'Call from setup or any callback; the custom panel then draws in the HUD.' },
  'wa.hud.key': { contexts: ['hud'], note: 'Inside wa.on.hud only; reads this machine\'s keyboard.' },
  'wa.hud.line': { contexts: ['hud'], note: 'Inside wa.on.hud only.' },
  'wa.hud.rect': { contexts: ['hud'], note: 'Inside wa.on.hud only.' },
  'wa.hud.reserve': { contexts: ['hud'], note: 'Inside wa.on.hud only.' },
  'wa.hud.sprite': { contexts: ['hud'], note: 'Inside wa.on.hud only.' },
  'wa.hud.text': { contexts: ['hud'], note: 'Inside wa.on.hud only.' },
  'wa.hud.size': { contexts: ['draw', 'hud'], note: 'wa.on.draw or wa.on.hud only.' },
  'wa.hud.message_top': { contexts: ['simulation'], note: 'Simulation callbacks only.' },
  'wa.hud.fps_counter': { contexts: ['setup', 'local'], note: 'Client-local; safe in any callback.' },
  'wa.hud.tray.add': { contexts: ['local'], note: 'Client-local; safe in any callback.' },
  'wa.hud.utilities.add': { contexts: ['local'], note: 'Client-local; safe in any callback.' },
  'wa.hud.window': { contexts: ['local'], note: 'Client-local; safe in any callback.' },

  // The install parameter, its component metadata/options, and its declared action keys.
  'ctx': { contexts: ['setup'], note: 'The install parameter: passed to install(ctx) once per component.' },
  'ctx.id': { contexts: ['setup'], note: 'Read inside install(ctx) (or captured as an upvalue).' },
  'ctx.bundle': { contexts: ['setup'], note: 'Read inside install(ctx) (or captured as an upvalue).' },
  'ctx.type': { contexts: ['setup'], note: 'Read inside install(ctx) (or captured as an upvalue).' },
  'ctx.selected': { contexts: ['setup'], note: 'Check which components are active in the profile.' },
  'ctx.weapons': { contexts: ['setup'], note: 'Placed weapon map; read inside install(ctx).' },
  'ctx.placed': { contexts: ['setup'], note: 'Ordered placed weapon list; read inside install(ctx).' },
  'ctx.position': { contexts: ['setup'], note: 'Weapon components only; nil when launch-only.' },
  'ctx.launch_only': { contexts: ['setup'], note: 'Weapon components only; true when not on the panel.' },
  'ctx.data': { contexts: ['setup'], note: 'Weapon components only; resolved weapon data table.' },
  'ctx.option': { contexts: ['setup'], note: 'Read a declared component option inside install(ctx).' },
  'ctx.options': { contexts: ['setup'], note: 'Table of all resolved component options.' },
  'ctx.weapon_options': { contexts: ['setup'], note: 'Feature components only; per-weapon options map.' },
  'ctx.key': {
    contexts: ['simulation'],
    note: "The active turn's player holding one of this component's declared actions; rebinding is local.",
  },
  'ctx.key_now': { contexts: ['simulation'], note: 'A one-frame edge; read it in simulation callbacks.' },
  'ctx.key_label': {
    contexts: ['hud'],
    note: "This machine's key name for the action: for HUD text only, never to branch simulation logic.",
  },

  // Input & Actions
  'wa.keys.watch': {
    contexts: ['setup'],
    note: "While the pack installs only: an error in simulation or after the watch set locks. The engine unites every pack's keys.",
  },
  'wa.keys.pressed': {
    contexts: ['simulation'],
    note: "The active turn's synchronized state; a key held across a turn change is suppressed until released.",
  },
  'wa.keys.pressed_now': {
    contexts: ['simulation'],
    note: 'A one-frame rising edge. Read it in simulation callbacks, not after the frame has advanced.',
  },

  // Audio & Camera
  'wa.sound.play': { contexts: ['local'], note: 'Client-local audio; safe in any callback.' },
  'wa.sound.loop': { contexts: ['local'], note: 'Client-local audio; safe in any callback.' },
  'wa.sound.ambient': { contexts: ['local'], note: 'Client-local audio; safe in any callback.' },
  'wa.music.set_pitch': { contexts: ['local'], note: 'Client-local audio; safe in any callback.' },

  // Core
  'wa.random': { contexts: ['simulation'], note: 'Uses WA shared deterministic RNG; do not call in draw/HUD.' },
  'wa.perf.enable': { contexts: ['any'], note: 'Diagnostics builds only; not available in release builds.' },
  'wa.inventory.create': { contexts: ['setup', 'simulation'], note: 'Works while loading; refused inside wa.on.draw or wa.on.hud.' },
  'wa.cpu.level': { contexts: ['any'] },
  'wa.cpu.hold': { contexts: ['simulation'], note: 'Simulation callbacks only.' },
  'wa.cpu.held': { contexts: ['any'] },
};

/**
 * Resolves the RunContext(s) and optional note for a symbol.
 */
export function resolveRunContextInfo(
  name: string,
  explicit?: RunContext | RunContext[],
  explicitNote?: string
): ResolvedRunContext {
  if (explicit) {
    return {
      contexts: Array.isArray(explicit) ? explicit : [explicit],
      note: explicitNote,
    };
  }
  const override = EXPLICIT_RUN_CONTEXTS[name];
  if (override) {
    return {
      contexts: override.contexts,
      note: explicitNote ?? override.note,
    };
  }
  if (name.startsWith('wa.on.')) {
    return { contexts: ['setup'], note: 'Register while loading or in setup; adding a hook inside wa.on.draw or wa.on.hud is an error.' };
  }
  if (name.startsWith('wa.keys.')) {
    return { contexts: ['simulation'], note: 'Synchronized input: read it in simulation callbacks.' };
  }
  // ctx.* is only ever the install parameter, so it lives in setup. The
  // action-key reads are already in EXPLICIT_RUN_CONTEXTS.
  if (name === 'ctx' || name.startsWith('ctx.')) return { contexts: ['setup'] };
  if (name.startsWith('wa.draw.')) return { contexts: ['draw'], note: 'Inside wa.on.draw only.' };
  if (name.startsWith('wa.hud.')) return { contexts: ['hud'], note: 'Inside wa.on.hud only.' };
  if (
    name.startsWith('wa.camera.') ||
    name.startsWith('wa.music.') ||
    name.startsWith('wa.view.') ||
    name.startsWith('wa.sound.') ||
    name.startsWith('wa.panel.')
  ) {
    return { contexts: ['local'], note: 'Client-local; safe in any callback.' };
  }
  if (
    name.startsWith('wa.math.') ||
    name === 'wa.log' ||
    name === 'wa.sorted' ||
    name === 'wa.sprites.key' ||
    name === 'require'
  ) {
    return { contexts: ['any'] };
  }
  return { contexts: ['simulation'] };
}

export function resolveRunContexts(
  name: string,
  explicit?: RunContext | RunContext[]
): RunContext[] {
  return resolveRunContextInfo(name, explicit).contexts;
}
