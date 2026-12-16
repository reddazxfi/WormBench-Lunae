/**
 * Every Win32 virtual-key code KeySync can address, 0x00..0xFF.
 *
 * Transcribed from the engine's own parser at WormForgeNew `082ed1e3`
 * (`game::key_sync::format_key_name`, re-read through `parse_key_name` to prove
 * every name round trips) and pinned by `keysyncKeys.test.ts`, so it cannot
 * drift silently. The alias lists are the `parse_key_name` alternatives.
 *
 * This is not `wormKeys.ts`: that models `wa.world.keys()`, the fixed
 * fifteen-field table. KeySync takes any code below, by code or by name.
 *
 * `names` is empty for a code the engine has no name for. Such a key is still
 * watchable by code, which is why the reference shows all 256 and not only the
 * friendly ones.
 */

export interface KeysyncVk {
  /** Win32 virtual-key code, 0x00..0xFF. */
  vk: number;
  /** Accepted names: canonical (lowercase) first, then the engine's aliases. */
  names: string[];
  /** False when `wa.keys.watch` (and a manifest `default`) refuses the code. */
  allowed: boolean;
  /** Why the code is refused. Present only when `allowed` is false. */
  reservedReason?: string;
}

const RESERVED_REASONS: Record<number, string> = {
  0x00: 'No key: Windows never reports 0x00 as pressed.',
  0x01: 'The primary mouse buttons travel pointer sync, not the key bank.',
  0x02: 'The primary mouse buttons travel pointer sync, not the key bank.',
  0x03: 'The primary mouse buttons travel pointer sync, not the key bank.',
  0x1b: "Escape opens WA's own menus, so a pack may not watch it.",
  0x2c: 'Print Screen is reserved.',
  0x5b: 'The Windows keys belong to the OS.',
  0x5c: 'The Windows keys belong to the OS.',
  0x5f: 'Sleep is reserved.',
};

/**
 * The parser's alternatives for a code, beyond the canonical name in the table.
 * `num0`..`num9` are folded into the table below with the other numpad rows.
 */
const ALIASES: Record<number, string[]> = {
  0x04: ['middle', 'mbutton'],
  0x05: ['xbutton1'],
  0x06: ['xbutton2'],
  0x08: ['back'],
  0x0d: ['return'],
  0x11: ['control'],
  0x12: ['menu'],
  0x14: ['caps'],
  0x1b: ['escape'],
  0x20: ['spacebar'],
  0x21: ['pgup', 'prior'],
  0x22: ['pgdn', 'next'],
  0x2d: ['ins'],
  0x2e: ['del'],
  0x6a: ['numpad*', 'num*', 'multiply'],
  0x6b: ['numpad+', 'num+', 'add'],
  0x6d: ['numpad-', 'num-', 'subtract'],
  0x6e: ['numpad.', 'num.', 'decimal'],
  0x6f: ['numpad/', 'num/', 'divide'],
  0x91: ['scroll'],
  0xa2: ['lcontrol'],
  0xa3: ['rcontrol'],
  0xa4: ['lmenu'],
  0xa5: ['rmenu'],
  0xba: [';'],
  0xbb: ['plus', '='],
  0xbc: [','],
  0xbd: ['-'],
  0xbe: ['.'],
  0xbf: ['/'],
  0xc0: ['tilde', '`'],
  0xdb: ['['],
  0xdc: ['\\'],
  0xdd: [']'],
  0xde: ["'"],
};

/** The codes the engine refuses, with the reason the reference shows. */
export const KEYSYNC_RESERVED: ReadonlySet<number> = new Set(
  Object.keys(RESERVED_REASONS).map((code) => Number(code))
);

const CODE_TABLE: KeysyncVk[] = [
  { vk: 0x00, names: [], allowed: false },
  { vk: 0x01, names: [], allowed: false },
  { vk: 0x02, names: [], allowed: false },
  { vk: 0x03, names: [], allowed: false },
  { vk: 0x04, names: ['mb3'], allowed: true },
  { vk: 0x05, names: ['mb4'], allowed: true },
  { vk: 0x06, names: ['mb5'], allowed: true },
  { vk: 0x07, names: [], allowed: true },
  { vk: 0x08, names: ['backspace'], allowed: true },
  { vk: 0x09, names: ['tab'], allowed: true },
  { vk: 0x0A, names: [], allowed: true },
  { vk: 0x0B, names: [], allowed: true },
  { vk: 0x0C, names: [], allowed: true },
  { vk: 0x0D, names: ['enter'], allowed: true },
  { vk: 0x0E, names: [], allowed: true },
  { vk: 0x0F, names: [], allowed: true },
  { vk: 0x10, names: ['shift'], allowed: true },
  { vk: 0x11, names: ['ctrl'], allowed: true },
  { vk: 0x12, names: ['alt'], allowed: true },
  { vk: 0x13, names: ['pause'], allowed: true },
  { vk: 0x14, names: ['capslock'], allowed: true },
  { vk: 0x15, names: [], allowed: true },
  { vk: 0x16, names: [], allowed: true },
  { vk: 0x17, names: [], allowed: true },
  { vk: 0x18, names: [], allowed: true },
  { vk: 0x19, names: [], allowed: true },
  { vk: 0x1A, names: [], allowed: true },
  { vk: 0x1B, names: ['esc'], allowed: false },
  { vk: 0x1C, names: [], allowed: true },
  { vk: 0x1D, names: [], allowed: true },
  { vk: 0x1E, names: [], allowed: true },
  { vk: 0x1F, names: [], allowed: true },
  { vk: 0x20, names: ['space'], allowed: true },
  { vk: 0x21, names: ['pageup'], allowed: true },
  { vk: 0x22, names: ['pagedown'], allowed: true },
  { vk: 0x23, names: ['end'], allowed: true },
  { vk: 0x24, names: ['home'], allowed: true },
  { vk: 0x25, names: ['left'], allowed: true },
  { vk: 0x26, names: ['up'], allowed: true },
  { vk: 0x27, names: ['right'], allowed: true },
  { vk: 0x28, names: ['down'], allowed: true },
  { vk: 0x29, names: [], allowed: true },
  { vk: 0x2A, names: [], allowed: true },
  { vk: 0x2B, names: [], allowed: true },
  { vk: 0x2C, names: [], allowed: false },
  { vk: 0x2D, names: ['insert'], allowed: true },
  { vk: 0x2E, names: ['delete'], allowed: true },
  { vk: 0x2F, names: [], allowed: true },
  { vk: 0x30, names: ['0'], allowed: true },
  { vk: 0x31, names: ['1'], allowed: true },
  { vk: 0x32, names: ['2'], allowed: true },
  { vk: 0x33, names: ['3'], allowed: true },
  { vk: 0x34, names: ['4'], allowed: true },
  { vk: 0x35, names: ['5'], allowed: true },
  { vk: 0x36, names: ['6'], allowed: true },
  { vk: 0x37, names: ['7'], allowed: true },
  { vk: 0x38, names: ['8'], allowed: true },
  { vk: 0x39, names: ['9'], allowed: true },
  { vk: 0x3A, names: [], allowed: true },
  { vk: 0x3B, names: [], allowed: true },
  { vk: 0x3C, names: [], allowed: true },
  { vk: 0x3D, names: [], allowed: true },
  { vk: 0x3E, names: [], allowed: true },
  { vk: 0x3F, names: [], allowed: true },
  { vk: 0x40, names: [], allowed: true },
  { vk: 0x41, names: ['a'], allowed: true },
  { vk: 0x42, names: ['b'], allowed: true },
  { vk: 0x43, names: ['c'], allowed: true },
  { vk: 0x44, names: ['d'], allowed: true },
  { vk: 0x45, names: ['e'], allowed: true },
  { vk: 0x46, names: ['f'], allowed: true },
  { vk: 0x47, names: ['g'], allowed: true },
  { vk: 0x48, names: ['h'], allowed: true },
  { vk: 0x49, names: ['i'], allowed: true },
  { vk: 0x4A, names: ['j'], allowed: true },
  { vk: 0x4B, names: ['k'], allowed: true },
  { vk: 0x4C, names: ['l'], allowed: true },
  { vk: 0x4D, names: ['m'], allowed: true },
  { vk: 0x4E, names: ['n'], allowed: true },
  { vk: 0x4F, names: ['o'], allowed: true },
  { vk: 0x50, names: ['p'], allowed: true },
  { vk: 0x51, names: ['q'], allowed: true },
  { vk: 0x52, names: ['r'], allowed: true },
  { vk: 0x53, names: ['s'], allowed: true },
  { vk: 0x54, names: ['t'], allowed: true },
  { vk: 0x55, names: ['u'], allowed: true },
  { vk: 0x56, names: ['v'], allowed: true },
  { vk: 0x57, names: ['w'], allowed: true },
  { vk: 0x58, names: ['x'], allowed: true },
  { vk: 0x59, names: ['y'], allowed: true },
  { vk: 0x5A, names: ['z'], allowed: true },
  { vk: 0x5B, names: [], allowed: false },
  { vk: 0x5C, names: [], allowed: false },
  { vk: 0x5D, names: [], allowed: true },
  { vk: 0x5E, names: [], allowed: true },
  { vk: 0x5F, names: [], allowed: false },
  { vk: 0x60, names: ['numpad0', 'num0'], allowed: true },
  { vk: 0x61, names: ['numpad1', 'num1'], allowed: true },
  { vk: 0x62, names: ['numpad2', 'num2'], allowed: true },
  { vk: 0x63, names: ['numpad3', 'num3'], allowed: true },
  { vk: 0x64, names: ['numpad4', 'num4'], allowed: true },
  { vk: 0x65, names: ['numpad5', 'num5'], allowed: true },
  { vk: 0x66, names: ['numpad6', 'num6'], allowed: true },
  { vk: 0x67, names: ['numpad7', 'num7'], allowed: true },
  { vk: 0x68, names: ['numpad8', 'num8'], allowed: true },
  { vk: 0x69, names: ['numpad9', 'num9'], allowed: true },
  { vk: 0x6A, names: ['numpadmultiply'], allowed: true },
  { vk: 0x6B, names: ['numpadadd'], allowed: true },
  { vk: 0x6C, names: [], allowed: true },
  { vk: 0x6D, names: ['numpadsubtract'], allowed: true },
  { vk: 0x6E, names: ['numpaddecimal'], allowed: true },
  { vk: 0x6F, names: ['numpaddivide'], allowed: true },
  { vk: 0x70, names: ['f1'], allowed: true },
  { vk: 0x71, names: ['f2'], allowed: true },
  { vk: 0x72, names: ['f3'], allowed: true },
  { vk: 0x73, names: ['f4'], allowed: true },
  { vk: 0x74, names: ['f5'], allowed: true },
  { vk: 0x75, names: ['f6'], allowed: true },
  { vk: 0x76, names: ['f7'], allowed: true },
  { vk: 0x77, names: ['f8'], allowed: true },
  { vk: 0x78, names: ['f9'], allowed: true },
  { vk: 0x79, names: ['f10'], allowed: true },
  { vk: 0x7A, names: ['f11'], allowed: true },
  { vk: 0x7B, names: ['f12'], allowed: true },
  { vk: 0x7C, names: ['f13'], allowed: true },
  { vk: 0x7D, names: ['f14'], allowed: true },
  { vk: 0x7E, names: ['f15'], allowed: true },
  { vk: 0x7F, names: ['f16'], allowed: true },
  { vk: 0x80, names: ['f17'], allowed: true },
  { vk: 0x81, names: ['f18'], allowed: true },
  { vk: 0x82, names: ['f19'], allowed: true },
  { vk: 0x83, names: ['f20'], allowed: true },
  { vk: 0x84, names: ['f21'], allowed: true },
  { vk: 0x85, names: ['f22'], allowed: true },
  { vk: 0x86, names: ['f23'], allowed: true },
  { vk: 0x87, names: ['f24'], allowed: true },
  { vk: 0x88, names: [], allowed: true },
  { vk: 0x89, names: [], allowed: true },
  { vk: 0x8A, names: [], allowed: true },
  { vk: 0x8B, names: [], allowed: true },
  { vk: 0x8C, names: [], allowed: true },
  { vk: 0x8D, names: [], allowed: true },
  { vk: 0x8E, names: [], allowed: true },
  { vk: 0x8F, names: [], allowed: true },
  { vk: 0x90, names: ['numlock'], allowed: true },
  { vk: 0x91, names: ['scrolllock'], allowed: true },
  { vk: 0x92, names: [], allowed: true },
  { vk: 0x93, names: [], allowed: true },
  { vk: 0x94, names: [], allowed: true },
  { vk: 0x95, names: [], allowed: true },
  { vk: 0x96, names: [], allowed: true },
  { vk: 0x97, names: [], allowed: true },
  { vk: 0x98, names: [], allowed: true },
  { vk: 0x99, names: [], allowed: true },
  { vk: 0x9A, names: [], allowed: true },
  { vk: 0x9B, names: [], allowed: true },
  { vk: 0x9C, names: [], allowed: true },
  { vk: 0x9D, names: [], allowed: true },
  { vk: 0x9E, names: [], allowed: true },
  { vk: 0x9F, names: [], allowed: true },
  { vk: 0xA0, names: ['lshift'], allowed: true },
  { vk: 0xA1, names: ['rshift'], allowed: true },
  { vk: 0xA2, names: ['lctrl'], allowed: true },
  { vk: 0xA3, names: ['rctrl'], allowed: true },
  { vk: 0xA4, names: ['lalt'], allowed: true },
  { vk: 0xA5, names: ['ralt'], allowed: true },
  { vk: 0xA6, names: [], allowed: true },
  { vk: 0xA7, names: [], allowed: true },
  { vk: 0xA8, names: [], allowed: true },
  { vk: 0xA9, names: [], allowed: true },
  { vk: 0xAA, names: [], allowed: true },
  { vk: 0xAB, names: [], allowed: true },
  { vk: 0xAC, names: [], allowed: true },
  { vk: 0xAD, names: [], allowed: true },
  { vk: 0xAE, names: [], allowed: true },
  { vk: 0xAF, names: [], allowed: true },
  { vk: 0xB0, names: [], allowed: true },
  { vk: 0xB1, names: [], allowed: true },
  { vk: 0xB2, names: [], allowed: true },
  { vk: 0xB3, names: [], allowed: true },
  { vk: 0xB4, names: [], allowed: true },
  { vk: 0xB5, names: [], allowed: true },
  { vk: 0xB6, names: [], allowed: true },
  { vk: 0xB7, names: [], allowed: true },
  { vk: 0xB8, names: [], allowed: true },
  { vk: 0xB9, names: [], allowed: true },
  { vk: 0xBA, names: ['semicolon'], allowed: true },
  { vk: 0xBB, names: ['equals'], allowed: true },
  { vk: 0xBC, names: ['comma'], allowed: true },
  { vk: 0xBD, names: ['minus'], allowed: true },
  { vk: 0xBE, names: ['period'], allowed: true },
  { vk: 0xBF, names: ['slash'], allowed: true },
  { vk: 0xC0, names: ['grave'], allowed: true },
  { vk: 0xC1, names: [], allowed: true },
  { vk: 0xC2, names: [], allowed: true },
  { vk: 0xC3, names: [], allowed: true },
  { vk: 0xC4, names: [], allowed: true },
  { vk: 0xC5, names: [], allowed: true },
  { vk: 0xC6, names: [], allowed: true },
  { vk: 0xC7, names: [], allowed: true },
  { vk: 0xC8, names: [], allowed: true },
  { vk: 0xC9, names: [], allowed: true },
  { vk: 0xCA, names: [], allowed: true },
  { vk: 0xCB, names: [], allowed: true },
  { vk: 0xCC, names: [], allowed: true },
  { vk: 0xCD, names: [], allowed: true },
  { vk: 0xCE, names: [], allowed: true },
  { vk: 0xCF, names: [], allowed: true },
  { vk: 0xD0, names: [], allowed: true },
  { vk: 0xD1, names: [], allowed: true },
  { vk: 0xD2, names: [], allowed: true },
  { vk: 0xD3, names: [], allowed: true },
  { vk: 0xD4, names: [], allowed: true },
  { vk: 0xD5, names: [], allowed: true },
  { vk: 0xD6, names: [], allowed: true },
  { vk: 0xD7, names: [], allowed: true },
  { vk: 0xD8, names: [], allowed: true },
  { vk: 0xD9, names: [], allowed: true },
  { vk: 0xDA, names: [], allowed: true },
  { vk: 0xDB, names: ['lbracket'], allowed: true },
  { vk: 0xDC, names: ['backslash'], allowed: true },
  { vk: 0xDD, names: ['rbracket'], allowed: true },
  { vk: 0xDE, names: ['quote'], allowed: true },
  { vk: 0xDF, names: [], allowed: true },
  { vk: 0xE0, names: [], allowed: true },
  { vk: 0xE1, names: [], allowed: true },
  { vk: 0xE2, names: [], allowed: true },
  { vk: 0xE3, names: [], allowed: true },
  { vk: 0xE4, names: [], allowed: true },
  { vk: 0xE5, names: [], allowed: true },
  { vk: 0xE6, names: [], allowed: true },
  { vk: 0xE7, names: [], allowed: true },
  { vk: 0xE8, names: [], allowed: true },
  { vk: 0xE9, names: [], allowed: true },
  { vk: 0xEA, names: [], allowed: true },
  { vk: 0xEB, names: [], allowed: true },
  { vk: 0xEC, names: [], allowed: true },
  { vk: 0xED, names: [], allowed: true },
  { vk: 0xEE, names: [], allowed: true },
  { vk: 0xEF, names: [], allowed: true },
  { vk: 0xF0, names: [], allowed: true },
  { vk: 0xF1, names: [], allowed: true },
  { vk: 0xF2, names: [], allowed: true },
  { vk: 0xF3, names: [], allowed: true },
  { vk: 0xF4, names: [], allowed: true },
  { vk: 0xF5, names: [], allowed: true },
  { vk: 0xF6, names: [], allowed: true },
  { vk: 0xF7, names: [], allowed: true },
  { vk: 0xF8, names: [], allowed: true },
  { vk: 0xF9, names: [], allowed: true },
  { vk: 0xFA, names: [], allowed: true },
  { vk: 0xFB, names: [], allowed: true },
  { vk: 0xFC, names: [], allowed: true },
  { vk: 0xFD, names: [], allowed: true },
  { vk: 0xFE, names: [], allowed: true },
  { vk: 0xFF, names: [], allowed: true },
];

/** All 256 codes, ascending, with the parser's aliases folded into `names`. */
export const KEYSYNC_VKS: readonly KeysyncVk[] = CODE_TABLE.map((entry) => {
  const names = [...entry.names, ...(ALIASES[entry.vk] ?? [])];
  const reservedReason = RESERVED_REASONS[entry.vk];
  return reservedReason ? { ...entry, names, allowed: false, reservedReason } : { ...entry, names };
});

export const KEYSYNC_VK_BY_CODE: ReadonlyMap<number, KeysyncVk> = new Map(
  KEYSYNC_VKS.map((entry) => [entry.vk, entry])
);

/** Every name the parser accepts, mapped back to its code. */
export const KEYSYNC_NAME_TO_VK: ReadonlyMap<string, number> = new Map(
  KEYSYNC_VKS.flatMap((entry) => entry.names.map((name) => [name, entry.vk] as [string, number]))
);

/**
 * Resolves a key the way the engine does, or null when the engine would not.
 *
 * The engine reads a one-character string as a letter or a top-row digit, and
 * an all-digit string of two or more characters as a decimal code, *before* it
 * consults a name. So `"75"` is 0x4B (F10) and `"16"` is Shift, while only
 * `"0"`..`"9"` are keys. `note` explains that when it applies, so the reference
 * never suggests a bare decimal is a name.
 */
export function resolveKeysyncKey(input: string): { vk: number; note?: string } | null {
  const lowered = input.trim().toLowerCase();
  if (!lowered) return null;

  const hex = /^0x([0-9a-f]{1,2})$/.exec(lowered);
  if (hex) return { vk: Number.parseInt(hex[1], 16) };

  const decimal = /^#(\d{1,3})$/.exec(lowered);
  if (decimal) {
    const value = Number(decimal[1]);
    return value <= 0xff ? { vk: value } : null;
  }

  if (/^\d$/.test(lowered)) {
    return { vk: 0x30 + Number(lowered), note: 'a single digit is the top-row key' };
  }
  if (/^\d+$/.test(lowered)) {
    const value = Number(lowered);
    if (value > 0xff) return null;
    return { vk: value, note: 'two or more bare digits are a decimal code, not names' };
  }

  const named = KEYSYNC_NAME_TO_VK.get(lowered);
  return named === undefined ? null : { vk: named };
}

/** A short label for the high nibble, used to group the reference grid. */
export const KEYSYNC_GROUP_LABELS: Record<number, string> = {
  0x0: 'Mouse, editing and system',
  0x1: 'System and modifiers',
  0x2: 'Navigation',
  0x3: 'Digits',
  0x4: 'Letters',
  0x5: 'Letters and the Windows keys',
  0x6: 'Numpad',
  0x7: 'Function keys',
  0x8: 'Function keys',
  0x9: 'Locks and special',
  0xa: 'Side-specific modifiers',
  0xb: 'Punctuation',
  0xc: 'Punctuation',
  0xd: 'Punctuation',
  0xe: 'Punctuation and special',
  0xf: 'Unassigned',
};
