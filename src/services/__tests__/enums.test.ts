// Enums-tab data: class-qualified string enums round-trip into the symbol
// tree unchanged (parser.ts passes BUILTIN_ENUMERATIONS through), and the
// state_label table must stay generated from the engine's own WORM_STATES.
import { describe, it, expect } from 'vitest';
import { BUILTIN_ENUMERATIONS } from '../../data/wormbenchDefinitions';
import { WORM_STATES, READABLE_WORM_STATES, SETTABLE_WORM_STATES } from '../../data/wormStates';
import { parseAndValidate } from '../parser';

describe('builtin enumerations', () => {
  it('keeps the core enums and the documented verb vocabularies', () => {
    const names = BUILTIN_ENUMERATIONS.map((e) => e.name);
    expect(names).toEqual([
      'wa.msg',
      'wa.depth',
      'WorldHandle.kind',
      'WormEntity.state_label',
      'WormEntity.set_state',
      'wa.world.trace targets',
      'wa.camera.follow',
      'wa.hud.key names',
      'wa.keys names',
      'MissileEntity.action',
      'MissileEntity.state',
      'MissileEntity.homing_kind',
      'wa.crates.set_drop',
      'wa.hud.text font',
      'wa.hud.text color',
      'wa.hud.text align',
      'wa.cpu.hold',
      'wa.panel.set_layout rows',
      'wa.fog.get channels',
      'wa.scheme settings',
    ]);
  });

  it('lists all 10 kind_name() values including the null handle', () => {
    const kind = BUILTIN_ENUMERATIONS.find((e) => e.name === 'WorldHandle.kind');
    expect(kind?.values.map((v) => v.name)).toEqual([
      'none', 'mine', 'missile', 'crate', 'worm', 'oil', 'grave', 'arrow', 'land', 'object',
    ]);
  });

  it('derives state_label from WORM_STATES so it cannot drift', () => {
    const label = BUILTIN_ENUMERATIONS.find((e) => e.name === 'WormEntity.state_label');
    expect(label?.values.map((v) => v.name)).toEqual(WORM_STATES.map((s) => s.name));
    expect(label?.values.length).toBe(32);
  });

  it('lists exactly the five states set_state accepts', () => {
    const settable = BUILTIN_ENUMERATIONS.find((e) => e.name === 'WormEntity.set_state');
    expect(settable?.values.map((v) => v.name)).toEqual(SETTABLE_WORM_STATES.map((s) => s.name));
  });

  it('does not confuse state_label with readable/settable states', () => {
    // worm.state reads back 31 names; set_state accepts 5. state_label is the
    // 32-entry debug table — a superset of neither.
    expect(READABLE_WORM_STATES.length).toBe(31);
    expect(SETTABLE_WORM_STATES.length).toBe(5);
    expect(WORM_STATES.length).toBe(32);
  });

  it('exposes the enums through the parsed symbol tree', () => {
    const { symbols } = parseAndValidate('local x = 1');
    expect(symbols.enums.map((e) => e.name)).toContain('WorldHandle.kind');
    expect(symbols.enums.map((e) => e.name)).toContain('WormEntity.state_label');
  });
});

// Missile behaviour labels (engine f3e0db07, `game::missile_state`). The value
// sets are transcribed from `action_name`, `HomingState::phase_name`,
// `RoamState::state_name`, `DigState::state_name` and `HomingState::kind_name`,
// so a value the engine cannot emit — or one it emits that we drop — fails here.
describe('missile state vocabularies', () => {
  const values = (name: string) =>
    BUILTIN_ENUMERATIONS.find((e) => e.name === name)?.values.map((v) => v.name);

  it('lists the six action codes and their names', () => {
    expect(values('MissileEntity.action')).toEqual([
      'none', 'homing', 'standard', 'roam', 'dig', 'cluster',
    ]);
  });

  it('lists every state name the engine can derive, and no others', () => {
    // Homing phases, roam modes, dig phases: derived per action, never mixed.
    expect(values('MissileEntity.state')).toEqual([
      'arming', 'locked', 'expired',
      'walking', 'airborne', 'underwater', 'flying', 'swimming', 'falling',
      'diving', 'digging', 'done',
    ]);
  });

  it('lists the two homing kinds', () => {
    expect(values('MissileEntity.homing_kind')).toEqual(['lock', 'pigeon']);
  });

  it('shares only incidental words with worm.state, never a whole vocabulary', () => {
    // The failure this guards: a pack treating `m.state` like `worm.state`.
    // The vocabularies do collide on two words, and that is not a bug to
    // paper over: a worm really does report "walking" (0x66) and "falling"
    // (0x7E), and a roaming animal really does report "walking" and
    // "falling". So `m.state` can never be read without `m.action` beside it,
    // which is exactly what `verbs.md` and the class members say.
    const missile = new Set(values('MissileEntity.state'));
    const shared = WORM_STATES.map((s) => s.name).filter((s) => missile.has(s));
    expect(shared.sort()).toEqual(['falling', 'walking']);
    expect(shared.length).toBeLessThan(missile.size);
  });

  it('qualifies the shared words in their descriptions', () => {
    // A bare "walking" chip in the docs pane would teach the wrong lesson, so
    // each colliding value names the action it belongs to.
    const state = BUILTIN_ENUMERATIONS.find((e) => e.name === 'MissileEntity.state');
    for (const name of ['walking', 'falling']) {
      expect(state?.values.find((v) => v.name === name)?.description).toMatch(/^Roam:/);
    }
  });

  it('does not offer a cluster or standard phase, because the engine has none', () => {
    // `MissileState::state_name` returns None unless homing/roam/dig is set, so
    // documenting a phase for "none", "standard" or "cluster" would be a lie.
    const state = values('MissileEntity.state') ?? [];
    expect(state).not.toContain('none');
    expect(state).not.toContain('standard');
    expect(state).not.toContain('cluster');
  });
});
