// Missile behaviour fields (engine f3e0db07, `game::missile_state`).
//
// The trap these guard is autocomplete: `m` in `wa.on.missile_frame` resolves
// through `handleRegistry`'s name table, so every field the popup offers comes
// out of `BUILTIN_CLASSES` -> `MissileEntity.members`. A field the engine sets
// but the members list omits is invisible; a field the list invents is offered
// and then reads nil. Both are silent, so they are pinned here.
import { describe, it, expect } from 'vitest';
import { BUILTIN_CLASSES } from '../../data/wormbenchDefinitions';
import { resolveByName, rowForClass } from '../../data/handleRegistry';

const missile = () => {
  const cls = BUILTIN_CLASSES.find((c) => c.name === 'MissileEntity');
  if (!cls) throw new Error('MissileEntity class is gone');
  return cls;
};
const member = (name: string) => missile().members.find((m) => m.name === name);

// Every field `dispatch::set_missile_state_fields` sets, plus the two labels
// `missile_frame` always sets. Transcribed from the engine, not from the docs.
const ALWAYS = ['action', 'state'];
const HOMING = ['homing', 'homing_kind', 'homing_arm_ms', 'homing_time_ms', 'target_x', 'target_y'];
const ROAM = ['roam_gas', 'roam_gas_delay_ms', 'underwater'];
const DIG = ['dig_ticks', 'dig_sprite'];

describe('MissileEntity behaviour fields', () => {
  it('offers every field the engine can set on m', () => {
    for (const name of [...ALWAYS, ...HOMING, ...ROAM, ...DIG]) {
      expect(member(name), `m.${name} is missing from MissileEntity.members`).toBeDefined();
    }
  });

  it('offers no state field twice, and none the engine never sets', () => {
    const names = missile().members.map((m) => m.name);
    expect(new Set(names).size).toBe(names.length);
    // `m.action`/`m.state` are read-only labels; the rest are read-only too.
    // None of them may be offered as writable, or a pack writes into the void.
    for (const name of [...ALWAYS, ...HOMING, ...ROAM, ...DIG]) {
      expect(member(name)?.kind).toBe('property');
    }
  });

  it('keeps the writable fields writable', () => {
    for (const name of ['x', 'y', 'vx', 'vy', 'sprite', 'collision_mask', 'damp']) {
      expect(member(name)?.kind).toBe('variable');
    }
  });

  it('is reachable from the autocomplete path, not just the array', () => {
    // CodeEditor resolves `m` by name; if that row stopped naming
    // MissileEntity the fields above would never be offered.
    expect(resolveByName('m')?.className).toBe('MissileEntity');
    expect(rowForClass('MissileEntity')?.className).toBe('MissileEntity');
  });

  it('describes the nil-outside-its-action rule on the gated fields', () => {
    // The one thing a reader gets wrong: reading m.target_x on a non-homing
    // missile and getting nil, or comparing m.state to a worm state.
    for (const name of ['target_x', 'dig_ticks', 'roam_gas']) {
      expect(member(name)?.description).toMatch(/only|nil/i);
    }
    expect(member('state')?.description).toMatch(/worm/i);
  });

  it('warns that m.sprite is not the behaviour art', () => {
    // WA draws the flying sheep, gassing skunk, locked homing missile and
    // digger from its own fields, so matching m.sprite fails on all of them.
    expect(member('sprite')?.description).toMatch(/flight sprite only/i);
  });
});
