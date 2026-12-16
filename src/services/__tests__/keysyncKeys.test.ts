import { describe, it, expect } from 'vitest';
import {
  KEYSYNC_VKS,
  KEYSYNC_RESERVED,
  KEYSYNC_NAME_TO_VK,
  KEYSYNC_VK_BY_CODE,
  resolveKeysyncKey,
} from '../../data/keysyncKeys';

/**
 * Pins `keysyncKeys.ts` to the engine's own parser (`082ed1e3`).
 *
 * The reference lists all 256 virtual-key codes because `wa.keys.watch` accepts
 * any code, named or not. That makes the table the one place a wrong entry
 * would teach a pack author a key the engine cannot parse, so every claim the
 * UI makes is checked here rather than eyeballed.
 */
describe('keysyncKeys: the KeySync key table', () => {
  it('covers exactly 0x00..0xFF once, ascending', () => {
    expect(KEYSYNC_VKS).toHaveLength(256);
    expect(KEYSYNC_VKS.map((entry) => entry.vk)).toEqual([...Array(256).keys()]);
  });

  it('has no duplicate name across codes', () => {
    const seen = new Set<string>();
    for (const entry of KEYSYNC_VKS) {
      for (const name of entry.names) {
        expect(seen.has(name), `"${name}" is claimed twice`).toBe(false);
        seen.add(name);
        // The parser lowercases, so a mixed-case name would never match.
        expect(name).toBe(name.toLowerCase());
      }
    }
    expect(KEYSYNC_NAME_TO_VK.size).toBe(seen.size);
  });

  it('names nothing it cannot parse back to the same code', () => {
    for (const entry of KEYSYNC_VKS) {
      for (const name of entry.names) {
        expect(resolveKeysyncKey(name)?.vk, name).toBe(entry.vk);
      }
    }
  });

  it('refuses exactly the engine\u2019s reserved set, each with a reason', () => {
    const reserved = KEYSYNC_VKS.filter((entry) => !entry.allowed).map((entry) => entry.vk);
    expect(reserved).toEqual([0x00, 0x01, 0x02, 0x03, 0x1b, 0x2c, 0x5b, 0x5c, 0x5f]);
    expect([...KEYSYNC_RESERVED].sort((a, b) => a - b)).toEqual(reserved);
    for (const entry of KEYSYNC_VKS.filter((e) => !e.allowed)) {
      expect(entry.reservedReason, `0x${entry.vk.toString(16)} needs a reason`).toBeTruthy();
    }
    for (const entry of KEYSYNC_VKS.filter((e) => e.allowed)) {
      expect(entry.reservedReason).toBeUndefined();
    }
  });

  it('keeps Escape named but refused, and MB3-MB5 allowed', () => {
    const esc = KEYSYNC_VK_BY_CODE.get(0x1b)!;
    expect(esc.names).toContain('esc');
    expect(esc.names).toContain('escape');
    expect(esc.allowed).toBe(false);
    for (const vk of [0x04, 0x05, 0x06]) {
      expect(KEYSYNC_VK_BY_CODE.get(vk)!.allowed, `0x${vk.toString(16)}`).toBe(true);
    }
    expect(KEYSYNC_VK_BY_CODE.get(0x04)!.names).toContain('mb3');
  });

  it('names the keys the reference highlights', () => {
    const cases: [string, number][] = [
      ['a', 0x41],
      ['z', 0x5a],
      ['f13', 0x7c],
      ['f24', 0x87],
      ['numpad5', 0x65],
      ['numpaddivide', 0x6f],
      ['mb4', 0x05],
      ['lshift', 0xa0],
      ['ralt', 0xa5],
      ['semicolon', 0xba],
      ['numlock', 0x90],
      ['scrolllock', 0x91],
      ['pageup', 0x21],
      ['backspace', 0x08],
    ];
    for (const [name, vk] of cases) expect(KEYSYNC_NAME_TO_VK.get(name), name).toBe(vk);
  });

  it('keeps a bare one-digit string a key and a longer one a code', () => {
    // The engine tries the decimal branch before any name, so the reference must
    // never present a bare decimal as a key name.
    expect(resolveKeysyncKey('0')).toEqual({ vk: 0x30, note: expect.stringContaining('digit') });
    expect(resolveKeysyncKey('9')?.vk).toBe(0x39);
    expect(resolveKeysyncKey('75')).toEqual({ vk: 0x4b, note: expect.stringContaining('decimal') });
    expect(resolveKeysyncKey('16')?.vk).toBe(0x10);
    expect(resolveKeysyncKey('007')?.vk).toBe(0x07);
    expect(resolveKeysyncKey('256')).toBeNull();
    expect(resolveKeysyncKey('#75')?.vk).toBe(0x4b);
    expect(resolveKeysyncKey('0x4B')?.vk).toBe(0x4b);
    expect(resolveKeysyncKey('0x')).toBeNull();
    expect(resolveKeysyncKey('#')).toBeNull();
    expect(resolveKeysyncKey('#300')).toBeNull();
    expect(resolveKeysyncKey('')).toBeNull();
    expect(resolveKeysyncKey('not a key')).toBeNull();
  });

  it('is case-insensitive and trims, the way the parser is', () => {
    expect(resolveKeysyncKey('  F13  ')?.vk).toBe(0x7c);
    expect(resolveKeysyncKey('LShift')?.vk).toBe(0xa0);
  });
});
