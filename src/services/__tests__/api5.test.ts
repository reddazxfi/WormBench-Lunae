import { describe, it, expect } from 'vitest';
import { parseAndValidate } from '../parser';
import {
  BUILTIN_CLASSES,
  BUILTIN_ENUMERATIONS,
  BUILTIN_FUNCTIONS,
  BUILTIN_VARIABLES,
} from '../../data/wormbenchDefinitions';
import { fieldAt, findTableDoc } from '../../data/tableDocs';
import { resolveRunContextInfo } from '../../data/apiContexts';

/** Every rule a snippet raised. */
const rulesOf = (src: string): string[] =>
  parseAndValidate(src).diagnostics.map((d) => d.rule ?? '');

/**
 * The 1.0 verb review, as the editor sees it.
 *
 * The engine tree is between releases while the maintainer finishes the review,
 * so this pins what has already moved: the renamed and removed verbs, the actor
 * properties that replaced one-field setters, and the new engine verbs the
 * editor must not report as typos. When the next `api_version` lands, this file
 * is the place to re-check the public surface.
 */
describe('1.0 verb review: the new surface is real', () => {
  const silent = [
    // Weather layers, in the engine since 1.0.
    'wa.on.draw(function()\n  wa.draw.tiles({ sprite = "sprites/rain", size = 8, x = 0, y = 0, view = { x = 0, y = 0, w = 100, h = 100 } })\nend)',
    'wa.on.draw(function()\n  wa.draw.flakes({ sprite = "sprites/snow", frames = { 0, 1 }, cell = 24, size = 3, view = { x = 0, y = 0, w = 100, h = 100 } })\nend)',
    'wa.on.draw(function()\n  wa.draw.puffs({ sprite = "sprites/cloud", rows = 3, y = 20, spacing = 120, gap = 40, view = { x = 0, y = 0, w = 100, h = 100 } })\nend)',
    // A draw brush, created once and drawn from wa.on.draw.
    'local b = wa.draw.brush({ sprite = "sprites/Glow.png", blend = "add" })\nwa.on.draw(function() b:box(10, 20, 8, 6, 0.5) end)',
    'local b = wa.draw.brush({ sprite = "sprites/Glow.png" })\nwa.on.draw(function() b:boxes({}, 0) end)',
    'local b = wa.draw.brush({ sprite = "sprites/Glow.png" })\nwa.on.draw(function() b:quads({}, 0) end)',
    // WA's utility tray, the arrow fields and the arrow-land event (1.0 RC5).
    'local u = wa.hud.utilities.add({ weapon = "stock.low_gravity", team = 1 })\nu:remove()',
    'local function f(worm)\n  local u = wa.hud.utilities.add({ weapon = "stock.low_gravity", worm = worm })\n  return u:is_open()\nend',
    'wa.on.arrow_land(function(ev)\n  local a, x, frame, weapon = ev.arrow, ev.x, ev.frame, ev.weapon\nend)',
    'local function f(arrow)\n  arrow.visible = false\n  local frame, weapon = arrow.frame, arrow.weapon\nend',
    'local e = wa.hud.tray.add({ text = "F4", team = 1, greyed = true })\ne:set({ greyed = false })',
    'local function f(worm) wa.sound.play(worm, 8, { pitch = 3 }) end',
    // Screen-space HUD drawing.
    'wa.on.hud(function()\n  local w, h = wa.hud.size()\n  wa.hud.rect({ x = 0, y = 0, w = 120, h = 24 })\n  wa.hud.sprite({ sprite = "sprites/icon", x = 8, y = 8 })\n  wa.hud.text({ text = "Turn 3", x = 8, y = 8 })\nend)',
    // A pack's own panel.
    'local replaced = wa.panel.replace()',
    'wa.on.hud(function()\n  local m = wa.panel.mouse()\n  wa.panel.capture()\n  wa.panel.select("px.javelin")\nend)',
    // Crate odds and team surrender.
    'local odds = wa.crates.odds()',
    'wa.crates.set_odds({ weapon = 60, health = 25, utility = 15 })',
    'local shares = wa.crates.shares()',
    'wa.crates.set_shares({ ["px.javelin"] = 40, ["stock.bazooka"] = false })',
    'wa.crates.set_drop("pop", { pitch = 3, height = { min = 30, max = 50 } })',
    'wa.crates.set_drop(false)',
    'local panel = wa.panel.stock()',
    'wa.teams.surrender(2)',
    'local gone = wa.teams.surrendered(2)',
    // Renamed and new handle members.
    'local function f(worm) worm:hit(10) end',
    'local function f(a) a:remove() end',
    'local function f(a) a.gravity = 1; a.visible = false; a.camera = 2 end',
    'local function f(a) a:gfx({ angle = 45, scale = 2, tint = 0xFF8000, blend = "add" }) end',
    'local function f(worm) worm:release(0, 0) end',
    // 1.0 adds these on the worm and on the view/sound namespaces.
    'local function f(worm) worm.mass = 2; worm.shape = "mine" end',
    'local function f(worm) worm:commit_health(); worm:die{ settled = true }; worm:teleport_pose() end',
    'local sky = wa.world.sky()',
    'local function f(worm) worm:take{ fire = true, turn = "freeze" }; worm:set_state("falling") end',
    'wa.on.hud(function() wa.hud.line("Score", { font = "medium", color = "yellow" }) end)',
    'local h = wa.sound.ambient({ path = "sounds/rain.wav", volume = 0.6 })',
    'local function f(h) h:set({ volume = 0.3, fade_ms = 500 }); h:stop({ fade_ms = 500 }) end',
    'wa.view.disable_zoom()',
    // A weapon claim's new pose source.
    'wa.weapons.replace({ copy_from = "stock.bazooka", hold_as = "stock.grenade" })',
    'wa.weapons.replace({ copy_from = "stock.bazooka", collects_crates = false })',
    // 1.0 RC6: the frame event, point explosions and fields, this machine's keys and panel.
    'wa.on.frame(function()\n  local n = wa.world.frame()\nend)',
    'wa.on.frame(function()\n  wa.world.explode({ x = 100, y = 200, owner = "none" })\nend)',
    'wa.on.hud(function()\n  local held = wa.hud.key("shift")\n  local closed = wa.panel.close()\nend)',
    'local field = wa.magnetism.field({ x = 100, y = 200 })\nwa.on.frame(function() field:move(120, 200) end)',
    'local mine = wa.mines.spawn({ owner = "none", x = 100, y = 200 })',
    'local hit = wa.world.trace({ x0 = 0, y0 = 0, x1 = 10, y1 = 10, with = { "actors", "missiles" }, grab = { "worm" } })',
    // Actors sleep, and report what they are; worms carry the selected weapon's shot count.
    'local function f(a)\n  a:sleep(30, { near = 64 })\n  return a.alive, a.grab\nend',
    'local function f(a) a.grab = "worm" end',
    'local function f(worm)\n  worm.shots = 3\n  return worm.shots_used\nend',
    'local function f(object) return object.alive end',
    'local function f(mine) mine.fuse = -1 end',
    // Post-1.0 DLLs: map layers, missile contacts, HUD band, land columns.
    'local info = wa.map.info()\nlocal objects = wa.map.objects("px.sentry")\nlocal one = wa.map.object("blue_spawn")',
    'wa.on.missile_contact(function(m, ev)\n  local other, weapon, x, y = ev.other, ev.weapon, ev.x, ev.y\nend, { weapons = { "px.javelin" } })',
    'wa.on.hud(function()\n  local y = wa.hud.reserve(28)\nend)',
    'local runs = wa.land.column(100, 0, 2000)',
    // occluded_by, glow and the brush frame size.
    'local function f(worm)\n  wa.on.draw(function()\n    wa.draw.quad({ points = { { 0, 0 }, { 1, 0 }, { 1, 1 }, { 0, 1 } }, occluded_by = { "terrain", "water" }, glow = true, visibility = worm })\n  end)\nend',
    'local b = wa.draw.brush({ sprite = "sprites/Glow.png", occluded_by = { "water" } })\nwa.on.draw(function()\n  local w, h = b.width, b.height\nend)',
    // Kept draws.
    'local b = wa.draw.brush({ sprite = "sprites/Glow.png" })\nlocal kept = b:keep({ on_land = true })\nwa.on.draw(function()\n  kept:boxes({}, 0)\n  kept:quads({}, 0)\n  kept:clear()\n  kept:remove()\nend)',
    // Object wind and a mine\'s disarm.
    'local function f(object)\n  object.wind = 0.5\n  return object.wind\nend',
    'local function f(mine)\n  return mine:disarm()\nend',
    // A light\'s colour, and a release that counts as landing.
    'local function f(a) a.light = { circle = 120, color = 0xFF4030 } end',
    'local light = wa.fog.light({ x = 0, y = 0, circle = 100, color = 0x00FF00 })',
    'local function f(worm) worm:release(0, 0, { landed = true }) end',
    // Post-1.0 DLLs: point sounds, body loops, is_bit, herding, poison and over_labels.
    'local v = wa.sound.play({ x = 812, y = 340 }, "sounds/boom.wav")\nv:move(820, 340)',
    'local function f(worm)\n  local hum = wa.sound.loop(worm, "sounds/hum.wav", { volume = 0.8, pitch = 1.2 })\n  hum:set({ volume = 0.4, fade_ms = 300 })\n  hum:stop({ fade_ms = 500 })\nend',
    'local function f(m) return m.is_bit end',
    'wa.on.missile_contact(function(m, ev)\n  return m.is_bit, ev.is_bit\nend, { weapons = { "px.javelin" } })',
    'local function f(object) return object.is_bit end',
    'local function f(worm)\n  worm.herd = 5\n  return worm.herd, worm.poisoned\nend',
    'local function f(worm)\n  wa.on.draw(function()\n    wa.draw.quad({ points = { { 0, 0 }, { 1, 0 }, { 1, 1 }, { 0, 1 } }, sprite = "wbrth1", depth = wa.depth.FRONT, over_labels = true })\n  end)\nend',
    // Post-1.0 DLLs: KeySync, the full keyboard through the lockstep.
    'wa.keys.watch({ "e", "f13", "lshift", "numpad5", 0x45 })',
    'wa.keys.watch("semicolon")\nwa.keys.watch(0x04)',
    'wa.keys.watch({ "#36", "0x37", "scrolllock" })',
    'wa.on.frame(function()\n  local held = wa.keys.pressed("e")\n  if wa.keys.pressed_now(0x45) then\n    wa.log("edge " .. tostring(held))\n  end\nend)',
    // Action keys: declared in mod.toml, read through the install parameter.
    'return {\n  install = function(ctx)\n    wa.log("dash is " .. ctx.key_label("dash"))\n    if ctx.key("dash") then wa.log("held") end\n    if ctx.key_now("dash") then wa.log("edge") end\n  end,\n}',
    // Post-1.0 DLLs: team names, CPU teams, indestructible land, cure, equip-style picks.
    'local function f(worm)\n  return wa.teams.name(worm.team)\nend',
    'local level = wa.cpu.level(2)\nwa.cpu.hold(2, "skip")\nwa.cpu.hold(2, true)\nwa.cpu.hold(2, false)\nlocal held = wa.cpu.held(2)',
    'local covered = wa.land.set_indestructible({ shape = "circle", x = 100, y = 200, radius = 32 })',
    'local function f(worm)\n  return worm:cure{ animation = true }\nend',
    'local function f(worm)\n  return worm:equip("stock.bazooka", { instant = false })\nend',
    // Post-1.0 DLLs: wa.scheme, normal gravity, only_worms, fire decay, enemy pan, toggle off_key.
    'local g = wa.scheme.gravity\nlocal turn = wa.scheme.turn_time\nlocal rw = wa.scheme.rubberworm_gravity_type',
    'local function f(object)\n  object.normal_gravity = true\n  return object.normal_gravity\nend',
    'local function f(worm)\n  return wa.actors.spawn({ owner = worm, body = { mask = { worms = true, only_worms = true } } })\nend',
    'local function f(worm)\n  return wa.fire.spawn({ owner = worm, x = 0, y = 0, decay_mode = "instant" })\nend',
    'wa.fog.set({ hide_enemy_pan = true })',
    'wa.weapons.replace({ copy_from = "stock.bazooka", worm_sprites_toggle = { key = "plus_key", off_key = "minus_key", worm_sprites = {} } })',
    // Post-1.0 next-waters DLLs: water, explosions, land edits, fire put-out and scoped draw fx.
    'wa.on.frame(function()\n  local rose = wa.world.raise_water(16, { holds_turn = false })\nend)',
    'wa.on.hud(function()\n  local theme = wa.world.water_theme()\n  if theme then local body, source = theme.body, theme.source end\nend)',
    'wa.on.frame(function()\n  local out = wa.fire.extinguish({ x = 100, y = 200, radius = 64 })\n  local more = wa.fire.extinguish(function(x, y) return y > 30 end)\nend)',
    'wa.on.explosion(function(ev)\n  if ev.team ~= 0 then ev.damage = ev.damage * 0.5; ev.push_pct = 80 end\nend)',
    'wa.on.land_change(function(ev)\n  local kind, x, y, radius = ev.kind, ev.x, ev.y, ev.radius\nend)',
    'local function f(a, drum, crate)\n  a.tint = 0xFF8000\n  a.visible = false\n  drum.tint = { color = 0x05020A, glow = 0.75 }\n  crate.visible = false\n  crate.tint = 0xFFAA00\nend',
    'local function f(worm, drum)\n  wa.on.draw(function()\n    wa.draw.quad({ points = { { 0, 0 }, { 1, 0 }, { 1, 1 }, { 0, 1 } }, visibility = drum, tint = true })\n    local b = wa.draw.brush({ sprite = "sprites/Glow.png", tint = true })\n    b:box(10, 20, 8, 6, 0, 0, 0xFFFFFFFF, worm)\n    wa.draw.fx({ x = 50, y = 40, width = 20, height = 10, kind = "glitch", affects = { "actors", "water" } })\n  end)\nend',
  ];

  it.each(silent)('%s is real 1.0 API and produces no finding', (src) => {
    expect(rulesOf(src)).toEqual([]);
  });
});

describe('1.0 verb review: the removed surface is caught', () => {
  it('flags worm:hurt (now worm:hit)', () => {
    const d = parseAndValidate('local function f(worm) worm:hurt(10) end').diagnostics.find(
      (x) => x.rule === 'worm-api'
    );
    expect(d?.message).toContain('hurt');
  });

  it('flags a:despawn (now a:remove)', () => {
    const d = parseAndValidate('local function f(a) a:despawn() end').diagnostics.find(
      (x) => x.rule === 'actor-api'
    );
    expect(d?.message).toContain('despawn');
  });

  it('flags a:gravity() (now the a.gravity factor)', () => {
    const d = parseAndValidate('local function f(a) a:gravity() end').diagnostics.find(
      (x) => x.rule === 'actor-api'
    );
    expect(d?.message).toContain('gravity');
  });

  it('flags a:angle, a:scale, a:tint and a:blend (now a:gfx)', () => {
    for (const call of ['a:angle(45)', 'a:scale(2)', 'a:tint(0xFF0000)', 'a:blend("add")']) {
      expect(
        parseAndValidate(`local function f(a) ${call} end`).diagnostics.some(
          (x) => x.rule === 'actor-api'
        ),
        call
      ).toBe(true);
    }
  });

  it('flags worm:air_fire', () => {
    const d = parseAndValidate('local function f(worm) worm:air_fire(true) end').diagnostics.find(
      (x) => x.rule === 'worm-api'
    );
    expect(d?.message).toContain('air_fire');
  });

  it('flags worm:drop (now worm:release(0, 0))', () => {
    const d = parseAndValidate('local function f(worm) worm:drop() end').diagnostics.find(
      (x) => x.rule === 'worm-api'
    );
    expect(d?.message).toContain('drop');
  });

  it('flags wa.on.gravity_before and wa.on.gravity_after', () => {
    for (const hook of ['gravity_before', 'gravity_after']) {
      const d = parseAndValidate(`wa.on.${hook}(function(m) m.vx = 0 end)`).diagnostics.find(
        (x) => x.rule === 'wa-namespace-typo'
      );
      expect(d, hook).toBeTruthy();
      expect(d?.message).toContain(`wa.on.${hook}`);
    }
  });

  it('flags a:advance (now a:frame with your own counter)', () => {
    const d = parseAndValidate('local function f(a) a:advance() end').diagnostics.find(
      (x) => x.rule === 'actor-api'
    );
    expect(d?.message).toContain('advance');
  });

  it('flags worm:allow_death (now worm:die{ settled = true })', () => {
    const d = parseAndValidate('local function f(worm) worm:allow_death() end').diagnostics.find(
      (x) => x.rule === 'worm-api'
    );
    expect(d?.message).toContain('allow_death');
  });

  it('flags wa.actors.kind', () => {
    const d = parseAndValidate('wa.actors.kind("sentry")').diagnostics.find(
      (x) => x.rule === 'wa-namespace-typo'
    );
    expect(d?.message).toContain('wa.actors.kind');
  });

  it('flags a misspelled brush method', () => {
    const d = parseAndValidate(
      'local brush = wa.draw.brush({ sprite = "sprites/Glow.png" })\nwa.on.draw(function() brush:boxx(1, 2, 3, 4) end)'
    ).diagnostics.find((x) => x.rule === 'brush-api');
    expect(d?.message).toContain('boxx');
  });

  it('flags wa.draw.quads (now brush:boxes or brush:quads)', () => {
    const d = parseAndValidate(
      'wa.on.draw(function() wa.draw.quads({ quads = {}, sprite = "spark" }) end)'
    ).diagnostics.find((x) => x.rule === 'wa-namespace-typo');
    expect(d?.message).toContain('wa.draw.quads');
  });

  it('flags wa.weapons.register (gone in 1.0; use wa.weapons.replace)', () => {
    const d = parseAndValidate('wa.weapons.register({ id = "x" })').diagnostics.find(
      (x) => x.rule === 'wa-namespace-typo'
    );
    expect(d?.message).toContain('wa.weapons.register');
  });

  it('flags wa.map.deal (removed: a map script gives its weapons)', () => {
    const d = parseAndValidate('local deal = wa.map.deal()').diagnostics.find(
      (x) => x.rule === 'wa-namespace-typo'
    );
    expect(d?.message).toContain('deal');
  });

  it('flags a claim key 1.0 removed, and accepts hold_as', () => {
    for (const key of ['actor', 'airborne']) {
      const d = parseAndValidate(
        `wa.weapons.replace({ ${key} = ${key === 'airborne' ? 'true' : '"drop"'} })`
      ).diagnostics.find((x) => x.rule === 'spec-key-typo');
      expect(d, key).toBeTruthy();
    }
    expect(
      parseAndValidate('wa.weapons.replace({ hold_as = "stock.grenade" })').diagnostics
    ).toEqual([]);
  });
});

describe('post-1.0 engine surface in the editor tables', () => {
  it('documents wa.scheme and every setting a profile may set', () => {
    expect(BUILTIN_VARIABLES.some((v) => v.name === 'wa.scheme')).toBe(true);
    const settings = BUILTIN_ENUMERATIONS.find((e) => e.name === 'wa.scheme settings');
    expect(settings?.values).toHaveLength(103);
    const names = settings!.values.map((v) => v.name);
    expect(names).toEqual(expect.arrayContaining(['turn_time', 'gravity', 'rubberworm_gravity_type']));
    expect(names).not.toContain('automatic_replays'); // WormBench forces it
  });

  it('documents object.normal_gravity as a WorldHandle variable', () => {
    const cls = BUILTIN_CLASSES.find((c) => c.name === 'WorldHandle')!;
    const member = cls.members.find((m) => m.name === 'normal_gravity');
    expect(member?.kind).toBe('variable');
    expect(member?.returnType).toContain('bool');
  });

  it('documents decay_mode, hide_enemy_pan, only_worms and drown', () => {
    const fire = findTableDoc('wa.fire.spawn')!;
    expect(fieldAt(fire, ['decay_mode'])?.kind).toBe('enum');
    const fog = findTableDoc('wa.fog.set')!;
    expect(fieldAt(fog, ['hide_enemy_pan'])?.kind).toBe('bool');
    const spawn = findTableDoc('wa.actors.spawn')!;
    expect(fieldAt(spawn, ['body', 'mask'])?.description).toContain('only_worms');
    expect(fieldAt(spawn, ['drown'])?.description).toContain('ev.in_water');
  });

  it('documents worm_sprites_toggle.off_key and copy_from default Power', () => {
    const spec = findTableDoc('wa.weapons.replace')!;
    expect(fieldAt(spec, ['worm_sprites_toggle', 'off_key'])?.values?.[0]?.[0]).toBe('minus_key');
    expect(fieldAt(spec, ['copy_from'])?.description).toContain('default Power');
  });

  it('documents a.holds_turn and fire.spawn camera', () => {
    const actor = BUILTIN_CLASSES.find((c) => c.name === 'LuaActor')!;
    expect(actor.members.find((m) => m.name === 'holds_turn')?.kind).toBe('variable');
    const spawn = findTableDoc('wa.actors.spawn')!;
    expect(fieldAt(spawn, ['holds_turn'])?.kind).toBe('bool');
    const fire = findTableDoc('wa.fire.spawn')!;
    expect(fieldAt(fire, ['camera'])?.description).toContain('priority 6');
    expect(fire.fields.find((f) => f.name === 'camera')?.kind).toBe('any');
  });

  it('keeps drawing and simulation calls apart', () => {
    expect(resolveRunContextInfo('wa.draw.random').contexts).toEqual(['draw', 'hud']);
    const draw = findTableDoc('wa.weapons.replace')!;
    expect(fieldAt(draw, ['raw'])?.description).toContain('collision shape');
    const inv = findTableDoc('wa.inventory.create')!;
    expect(inv.note).toContain('wa.on.draw');
  });

  it('marks strike body fields with their munition and checks record values', () => {
    const spec = findTableDoc('wa.weapons.replace')!;
    expect(fieldAt(spec, ['mine', 'proximity'])?.munition).toBe('mines');
    expect(fieldAt(spec, ['missile', 'collision_shape'])?.munition).toBe('missiles');
    expect(fieldAt(spec, ['missile', 'collision_shape'])?.description).toContain('1 to 41');
    expect(fieldAt(spec, ['strike', 'munition'])?.description).toContain('Worm Strike');
    expect(fieldAt(spec, ['clusters', 'bit', 'sprite_count'])?.description).toContain('at least 1');
  });

  it('documents the next-waters verbs, events and context rules', () => {
    const names = BUILTIN_FUNCTIONS.map((f) => f.name);
    expect(names).toEqual(
      expect.arrayContaining([
        'wa.draw.fx',
        'wa.fire.extinguish',
        'wa.on.explosion',
        'wa.on.land_change',
        'wa.world.raise_water',
        'wa.world.water_theme',
      ])
    );
    expect(resolveRunContextInfo('wa.world.water_theme').contexts).toEqual(['draw', 'hud']);
    expect(resolveRunContextInfo('wa.world.raise_water').contexts).toEqual(['simulation']);
    expect(resolveRunContextInfo('wa.fire.extinguish').contexts).toEqual(['simulation']);
    expect(resolveRunContextInfo('wa.draw.fx').contexts).toEqual(['draw']);
  });

  it('documents draw fx options, tint inheritance and new object fields', () => {
    const fx = findTableDoc('wa.draw.fx')!;
    expect(fieldAt(fx, ['kind'])?.values?.map(([v]) => v)).toContain('glitch');
    expect(fieldAt(fx, ['affects'])?.description).toContain('actors');
    expect(fx.note).toContain('wa.on.draw');

    const brush = findTableDoc('wa.draw.brush')!;
    expect(fieldAt(brush, ['tint'])?.kind).toBe('bool');
    expect(fieldAt(brush, ['visibility'])).toBeNull();
    expect(brush.note).toContain('glow` or `tint');

    const quad = findTableDoc('wa.draw.quad')!;
    expect(fieldAt(quad, ['tint'])?.kind).toBe('bool');
    expect(fieldAt(quad, ['visibility'])?.type).toContain('actor');

    const spawn = findTableDoc('wa.actors.spawn')!;
    expect(fieldAt(spawn, ['visibility'])?.type).toContain('actor');

    const ext = findTableDoc('wa.fire.extinguish')!;
    expect(fieldAt(ext, ['radius'])?.description).toContain('8192');

    const raise = findTableDoc('wa.world.raise_water')!;
    expect(fieldAt(raise, ['holds_turn'])?.kind).toBe('bool');
    expect(raise.note).toContain('12 frames');

    const actor = BUILTIN_CLASSES.find((c) => c.name === 'LuaActor')!;
    expect(actor.members.find((m) => m.name === 'tint')?.kind).toBe('variable');
    const object = BUILTIN_CLASSES.find((c) => c.name === 'WorldHandle')!;
    expect(object.members.find((m) => m.name === 'tint')?.kind).toBe('variable');
    expect(object.members.find((m) => m.name === 'visible')?.description).toContain('crates');
  });
});

describe('wa.*.all near is positional', () => {
  const verbs = ['worms', 'crates', 'mines', 'missiles', 'oil', 'graves', 'arrows', 'actors'];

  it.each(verbs)('reports named keys on wa.%s.all as an error at near', (verb) => {
    const src = `wa.${verb}.all({ near = { x = 1, y = 2, r = 3 } })`;
    const d = parseAndValidate(src).diagnostics;
    expect(d).toHaveLength(1);
    expect(d[0]).toMatchObject({
      rule: 'near-positional',
      severity: 'error',
      line: 1,
      column: src.indexOf('near') + 1,
    });
    expect(d[0].message).toContain('positional list');
    expect(d[0].detail).toContain('aborts the callback');
  });

  it('checks the brace call form and missing positional values', () => {
    expect(rulesOf('wa.worms.all{ near = { x = 1, y = 2, r = 3 } }')).toEqual(['near-positional']);
    expect(rulesOf('wa.worms.all({ near = { 1, 2 } })')).toEqual(['near-positional']);
  });

  it('accepts positional near and leaves dynamic or variable tables alone', () => {
    expect(rulesOf('wa.worms.all({ near = { 1, 2, 3 } })')).toEqual([]);
    expect(rulesOf('local s = { x = 0, y = 0 }\nwa.actors.all({ near = { s.x, s.y, 64 } })')).toEqual([]);
    expect(rulesOf('wa.worms.all{ near = { [1] = 1, [2] = 2, [3] = 3 } }')).toEqual([]);
    expect(rulesOf('wa.worms.all({ near = { 1, 2, 3, x = 9 } })')).toEqual([]);
    expect(rulesOf('local i = 1\nwa.worms.all({ near = { [i] = 1 } })')).toEqual([]);
    expect(rulesOf('local near = { 1, 2, 3 }\nwa.worms.all({ near = near })')).toEqual([]);
    expect(rulesOf('wa.weapons.replace({ near = { x = 1, y = 2, r = 3 } })')).not.toContain(
      'near-positional'
    );
  });
});
