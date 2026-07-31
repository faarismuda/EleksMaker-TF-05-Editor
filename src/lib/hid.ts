/**
 * EleksMaker TouchFish HID Communication Layer
 * Reverse-engineered from TouchFish_en.exe (Python 3.10 / PySide2)
 * 
 * Protocol: USB HID via WebHID API
 * - Vendor ID: 0x2B86 (EleksMaker)
 * - Usage Page: 0xFFB1 (vendor-defined)
 * - Page/Report ID: 4 (default)
 * - Write buffer: 60 bytes
 * - Read buffer: 64 bytes
 */

// ─── Constants ───────────────────────────────────────────────────────────────

export const VENDOR_ID = 0x2B86;
export const USAGE_PAGE = 0xFFB1;
export const DEFAULT_PAGE_ID = 4;
export const WRITE_BUFFER_SIZE = 60;
export const READ_BUFFER_SIZE = 64;
export const INTER_WRITE_DELAY_MS = 600;
export const MODE_WRITE_DELAY_MS = 1000; // firmware needs 1s after mode write (disassembly: time.sleep(1))
export const READ_TIMEOUT_MS = 3000;
export const RGB_WRITE_DELAY_MS = 1600;

// Command IDs (buffer[1])
export const CMD_READ = 0;
export const CMD_WRITE = 1;
export const CMD_RESET = 2;
export const CMD_PING = 3;
export const CMD_RELOAD = 4;

// Read sub-commands (buffer[2])
export const READ_MODE = 0;
export const READ_RGB = 1;
export const READ_KEYS_1_3 = 0xF1; // 241
export const READ_KEYS_4_5 = 0xF2; // 242
export const READ_KEYS_6_8 = 0xF3; // 243

// Key types (buffer[4] in key write)
export const KEY_TYPE_KEYBOARD = 1;
export const KEY_TYPE_MEDIA = 2;
export const KEY_TYPE_MOUSE = 3;
export const KEY_TYPE_MACRO = 4;
export const KEY_TYPE_GESTURE = 5;

// Modifier bitmask (buffer[7] for keyboard type)
export const MOD_CTRL = 0x01;
export const MOD_SHIFT = 0x02;
export const MOD_ALT = 0x04;
export const MOD_GUI = 0x08; // Windows/Meta key

// Key IDs (buffer[2] in key write) — maps UI key number to protocol key_id
export const KEY_ID_MAP: Record<number, number> = {
  1: 2, 2: 3, 3: 4, 4: 5, 5: 6, // Buttons
  6: 7, 7: 8, 8: 9,              // Knobs
};

// ─── Types ───────────────────────────────────────────────────────────────────

export interface KeyConfig {
  keyType: number;       // 1=keyboard, 2=media, 3=mouse, 4=macro, 5=gesture
  modifiers: number;     // Bitmask: Ctrl=1, Shift=2, Alt=4, GUI=8
  keycode: number;       // HID keycode (for keyboard type)
  mediaCode: number;     // Consumer control code (for media type)
  raw?: number[];        // Raw payload for mouse/macro/gesture
}

export interface ModeConfig {
  modeIndex: number;      // 0-14
  rgbGroup: number;       // 0=off, 1-6
  scanSpeed: number;      // 1-255 ms
  longPress: number;      // 100-10000 ms (stored as /100)
  resolutionX: number;    // 50-4000
  resolutionY: number;    // 50-4000
  ledEffect: number;      // 0-4
}

export interface DeviceState {
  connected: boolean;
  modeConfig: ModeConfig | null;
  keyConfigs: Record<number, KeyConfig>;  // key 1-8
  rgbColors: string[];                     // hex colors for 5 keys
  ledEffect: number;
}

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export type HIDEventCallback = (event: 'connected' | 'disconnected' | 'data' | 'error', data?: any) => void;

// ─── Media Key Mappings ──────────────────────────────────────────────────────

export const MEDIA_KEY_LIST: Record<string, number> = {
  'None': 0x0000,
  'Mute': 0x00E2,
  'Volume +': 0x00E9,
  'Volume -': 0x00EA,
  'Calculator': 0x0191,
  'My Computer': 0x0194,
  'Mail': 0x0189,
  'Play/Pause': 0x00CD,
  'Stop': 0x00B7,
  'Next Track': 0x00B5,
  'Prev Track': 0x00B6,
  'Fast Forward': 0x00B3,
  'Rewind': 0x00B4,
  'Web Back': 0x0224,
  'Web Forward': 0x0225,
  'Web Stop': 0x0226,
  'Web Refresh': 0x0227,
  'Web Search': 0x021F,
  'Web Home': 0x0223,
  'Brightness +': 0x006F,
  'Brightness -': 0x0070,
  'Sleep': 0x0032,
  'Wake': 0x0033,
  'Power': 0x0030,
};

// Subset for knob rotation (K6, K8)
export const MEDIA_KEY_LIST_KNOB_ROTATE: Record<string, number> = {
  'None': 0x0000,
  'Volume +': 0x00E9,
  'Volume -': 0x00EA,
  'Brightness +': 0x006F,
  'Brightness -': 0x0070,
};

// Subset for knob press (K7)
export const MEDIA_KEY_LIST_KNOB_PRESS: Record<string, number> = {
  'None': 0x0000,
  'Mute': 0x00E2,
  'Calculator': 0x0191,
  'Explorer': 0x0193,
  'Game Center': 0x00D2,
  'Music Player': 0x0182,
  'Play/Pause': 0x00CD,
  'Stop': 0x00B7,
  'Screen Shot': 0x00D3,
  'Backward': 0x0222,
  'Forward': 0x0223,
  'Stop Loading': 0x0224,
  'Refresh': 0x0225,
  'Web Browser': 0x0221,
  'E-Mail': 0x0189,
};

export const MOUSE_KEYS_MAP: Record<string, number[]> = {
  // raw structure: [0, btn, X, Y, wheel]
  'Left Click': [0, 1, 0, 0, 0],
  'Right Click': [0, 2, 0, 0, 0],
  'Middle Click': [0, 4, 0, 0, 0],
  'Mouse Left': [0, 0, 0xF6, 0, 0], // -10 in two's complement (byte)
  'Mouse Right': [0, 0, 10, 0, 0],
  'Mouse Up': [0, 0, 0, 0xF6, 0],
  'Mouse Down': [0, 0, 0, 10, 0],
  'Scroll Up': [0, 0, 0, 0, 1],
  'Scroll Down': [0, 0, 0, 0, 0xFF], // -1
};

// ─── HID Keyboard Code Mapping ──────────────────────────────────────────────
// Standard USB HID keyboard usage table (subset of most common keys)

export const HID_KEYCODE_MAP: Record<string, number> = {
  'A': 0x04, 'B': 0x05, 'C': 0x06, 'D': 0x07, 'E': 0x08,
  'F': 0x09, 'G': 0x0A, 'H': 0x0B, 'I': 0x0C, 'J': 0x0D,
  'K': 0x0E, 'L': 0x0F, 'M': 0x10, 'N': 0x11, 'O': 0x12,
  'P': 0x13, 'Q': 0x14, 'R': 0x15, 'S': 0x16, 'T': 0x17,
  'U': 0x18, 'V': 0x19, 'W': 0x1A, 'X': 0x1B, 'Y': 0x1C,
  'Z': 0x1D,
  '1': 0x1E, '2': 0x1F, '3': 0x20, '4': 0x21, '5': 0x22,
  '6': 0x23, '7': 0x24, '8': 0x25, '9': 0x26, '0': 0x27,
  'Enter': 0x28, 'Esc': 0x29, 'Backspace': 0x2A, 'Tab': 0x2B,
  'Space': 0x2C, '-': 0x2D, '=': 0x2E, '[': 0x2F, ']': 0x30,
  '\\': 0x31, ';': 0x33, "'": 0x34, '`': 0x35, ',': 0x36,
  '.': 0x37, '/': 0x38,
  'Caps Lock': 0x39,
  'F1': 0x3A, 'F2': 0x3B, 'F3': 0x3C, 'F4': 0x3D,
  'F5': 0x3E, 'F6': 0x3F, 'F7': 0x40, 'F8': 0x41,
  'F9': 0x42, 'F10': 0x43, 'F11': 0x44, 'F12': 0x45,
  'F13': 0x68, 'F14': 0x69, 'F15': 0x6A, 'F16': 0x6B,
  'F17': 0x6C, 'F18': 0x6D, 'F19': 0x6E, 'F20': 0x6F,
  'F21': 0x70, 'F22': 0x71, 'F23': 0x72, 'F24': 0x73,
  'Print Screen': 0x46, 'Scroll Lock': 0x47, 'Pause': 0x48,
  'Insert': 0x49, 'Home': 0x4A, 'Page Up': 0x4B,
  'Delete': 0x4C, 'End': 0x4D, 'Page Down': 0x4E,
  'Right': 0x4F, 'Left': 0x50, 'Down': 0x51, 'Up': 0x52,
  'Num Lock': 0x53,
  'Num /': 0x54, 'Num *': 0x55, 'Num -': 0x56, 'Num +': 0x57, 'Num Enter': 0x58,
  'Num 1': 0x59, 'Num 2': 0x5A, 'Num 3': 0x5B, 'Num 4': 0x5C, 'Num 5': 0x5D,
  'Num 6': 0x5E, 'Num 7': 0x5F, 'Num 8': 0x60, 'Num 9': 0x61, 'Num 0': 0x62,
  'Num .': 0x63, 'Num =': 0x67,
  'Menu': 0x65,
  'L-Ctrl': 0xE0, 'L-Shift': 0xE1, 'L-Alt': 0xE2, 'L-Win/Cmd': 0xE3,
  'R-Ctrl': 0xE4, 'R-Shift': 0xE5, 'R-Alt': 0xE6, 'R-Win/Cmd': 0xE7,
  'L-Option': 0xE2, 'R-Option': 0xE6,
  '~': 0x35, '!': 0x1E, '@': 0x1F, '#': 0x20, '$': 0x21, '%': 0x22, '^': 0x23, '&': 0x24, '*': 0x25, '(': 0x26, ')': 0x27, 
  '_': 0x2D, '+': 0x2E, '{': 0x2F, '}': 0x30, '|': 0x31, ':': 0x33, '"': 0x34, '<': 0x36, '>': 0x37, '?': 0x38,
};

// Reverse map: HID keycode → label
export const HID_KEYCODE_REVERSE: Record<number, string> = {};
for (const [label, code] of Object.entries(HID_KEYCODE_MAP)) {
  HID_KEYCODE_REVERSE[code] = label;
}

// Reverse media map
export const MEDIA_CODE_REVERSE: Record<number, string> = {};
for (const [label, code] of Object.entries(MEDIA_KEY_LIST)) {
  MEDIA_CODE_REVERSE[code] = label;
}

// ─── Utility Functions ───────────────────────────────────────────────────────

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

function createBuffer(size: number = WRITE_BUFFER_SIZE): number[] {
  return new Array(size).fill(0);
}

/** Decode low/high bytes back to 16-bit value */
function decodeLowHigh(low: number, high: number): number {
  return high * 255 + low;
}

// ─── Main HID Device Class ───────────────────────────────────────────────────

export class EleksMakerHID {
  private device: HIDDevice | null = null;
  private pageId: number = DEFAULT_PAGE_ID;
  private listeners: HIDEventCallback[] = [];
  private _connected: boolean = false;
  private pendingRead: ((data: number[]) => void) | null = null;

  get connected(): boolean {
    return this._connected;
  }

  // ── Event System ──

  on(callback: HIDEventCallback): () => void {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter(l => l !== callback);
    };
  }

  private emit(event: 'connected' | 'disconnected' | 'data' | 'error', data?: any) {
    this.listeners.forEach(cb => cb(event, data));
  }

  // ── Connection ──

  async connect(): Promise<boolean> {
    try {
      if (!('hid' in navigator)) {
        throw new Error('WebHID API is not supported in this browser. Please use a Chromium-based browser.');
      }

      const devices = await navigator.hid.requestDevice({
        filters: [{ vendorId: VENDOR_ID, usagePage: USAGE_PAGE }],
      });

      if (devices.length === 0) {
        throw new Error('No EleksMaker device found. Please connect the macropad and try again.');
      }

      this.device = devices[0];

      if (!this.device.opened) {
        await this.device.open();
      }

      // Listen for input reports
      this.device.addEventListener('inputreport', this.handleInputReport.bind(this));

      // Listen for physical USB disconnect events
      if ('hid' in navigator) {
        navigator.hid.addEventListener('disconnect', this.handleDeviceDisconnect);
      }

      this._connected = true;
      this.emit('connected');
      console.log('[HID] Connected to EleksMaker device:', this.device.productName);
      return true;
    } catch (error: any) {
      console.error('[HID] Connection failed:', error);
      this.emit('error', error.message || 'Connection failed');
      return false;
    }
  }

  private handleDeviceDisconnect = (event: HIDConnectionEvent) => {
    if (this.device && event.device === this.device) {
      console.log('[HID] Physical device disconnect detected via WebHID event');
      this.disconnect();
    }
  };

  async disconnect(): Promise<void> {
    if ('hid' in navigator) {
      navigator.hid.removeEventListener('disconnect', this.handleDeviceDisconnect);
    }
    if (this.device) {
      try {
        await this.device.close();
      } catch (e) {
        // ignore close errors
      }
      this.device = null;
    }
    this._connected = false;
    this.emit('disconnected');
  }

  private handleInputReport(event: HIDInputReportEvent) {
    // IMPORTANT: event.data is a DataView which may have a non-zero byteOffset
    // into its underlying ArrayBuffer. We must respect byteOffset and byteLength.
    const rawData: number[] = [];
    for (let i = 0; i < event.data.byteLength; i++) {
      rawData.push(event.data.getUint8(i));
    }
    
    console.log(`[HID] ← Report ID: ${event.reportId}, Data (${rawData.length} bytes):`, 
      rawData.map(b => b.toString(16).padStart(2, '0')).join(' '));
    
    if (this.pendingRead) {
      this.pendingRead(rawData);
      this.pendingRead = null;
    }
    
    this.emit('data', rawData);
  }

  // ── Low-level I/O ──

  /** Write buffer to device */
  private async write(buffer: number[]): Promise<boolean> {
    if (!this.device || !this.device.opened) {
      throw new Error('Device not connected');
    }

    // Pad buffer to WRITE_BUFFER_SIZE
    while (buffer.length < WRITE_BUFFER_SIZE) {
      buffer.push(0);
    }

    console.log('[HID] → Sending:', buffer.map(b => b.toString(16).padStart(2, '0')).join(' '));

    try {
      // In hidapi (Python), h.write(buffer) uses buffer[0] as Report ID.
      // In WebHID, sendReport(reportId, data) takes them separately.
      // buffer[0] = page_id (Report ID), rest = actual data payload.
      const reportId = buffer[0];
      const payload = new Uint8Array(buffer.slice(1));
      await this.device.sendReport(reportId, payload);
      return true;
    } catch (error: any) {
      console.error('[HID] Write error:', error);
      this.emit('error', 'Write failed: ' + error.message);
      return false;
    }
  }

  /** Write buffer then wait for response with timeout */
  private async writeAndRead(buffer: number[], timeoutMs: number = READ_TIMEOUT_MS): Promise<number[] | null> {
    return new Promise(async (resolve) => {
      const timer = setTimeout(() => {
        this.pendingRead = null;
        console.warn('[HID] Read timeout after', timeoutMs, 'ms');
        resolve(null);
      }, timeoutMs);

      this.pendingRead = (data) => {
        clearTimeout(timer);
        resolve(data);
      };

      const success = await this.write(buffer);
      if (!success) {
        clearTimeout(timer);
        this.pendingRead = null;
        resolve(null);
      }
    });
  }

  // ── High-level Commands ──

  /** Ping the device and return response time in ms */
  async ping(): Promise<number | null> {
    const buffer = createBuffer();
    buffer[0] = this.pageId;
    buffer[1] = CMD_PING;

    const start = performance.now();
    const response = await this.writeAndRead(buffer);
    const elapsed = Math.round(performance.now() - start);

    if (response) {
      return elapsed;
    }
    return null;
  }

  /** Reset device to factory defaults */
  async reset(): Promise<boolean> {
    const buffer = createBuffer();
    buffer[0] = this.pageId;
    buffer[1] = CMD_RESET;
    buffer[2] = 1;
    return this.write(buffer);
  }

  /** Reload device configuration */
  async reload(): Promise<boolean> {
    const buffer = [this.pageId, CMD_RELOAD];
    const success = await this.write(buffer);
    await delay(INTER_WRITE_DELAY_MS);
    return success;
  }

  // ── Mode Configuration ──

  /** Read current mode configuration from device
   *
   * Verified offsets from disassembly of mian_button_r:
   *   hidapi info[N] = WebHID response[N-1] (hidapi prepends reportId)
   *     info[4]  = response[3]  = modeIndex
   *     info[7]  = response[6]  = rgbGroup (0=off, 1-6=light group)
   *     info[9]  = response[8]  = scanSpeed
   *     info[10] = response[9]  = longPress / 100
   *     info[11] = response[10] = resX low
   *     info[12] = response[11] = resX high
   *     info[13] = response[12] = resY low
   *     info[14] = response[13] = resY high
   *     info[15] = response[14] = ledEffect (0-4)
   */
  async readModeConfig(): Promise<ModeConfig | null> {
    const buffer = createBuffer();
    buffer[0] = this.pageId;
    buffer[1] = CMD_READ;
    buffer[2] = 0; // subcmd 0 – mode/RGB combined response

    const response = await this.writeAndRead(buffer);
    if (!response || !Array.isArray(response)) return null;

    const config: ModeConfig = {
      modeIndex:   response[3]  || 0,
      rgbGroup:    response[6]  || 0,
      scanSpeed:   response[8]  || 0,
      longPress:   (response[9] || 0) * 100,
      resolutionX: decodeLowHigh(response[10] || 0, response[11] || 0),
      resolutionY: decodeLowHigh(response[12] || 0, response[13] || 0),
      ledEffect:   response[14] || 0,
    };

    console.log('[HID] Read mode config:', JSON.stringify(config));
    return config;
  }

  /** Write mode configuration to device
   *
   * Verified offsets from disassembly of mian_button_w:
   *   buffer[1]=1, buffer[2]=0, buffer[21]=0  (discriminator: mode write)
   *   buffer[4]  = modeIndex
   *   buffer[7]  = rgbGroup (0=off, 1-6=light group — CRITICAL for RGB enable!)
   *   buffer[9]  = scanSpeed
   *   buffer[10] = longPress / 100
   *   buffer[11..14] = resolution (low/high encoding)
   *   buffer[15] = ledEffect (0-4)
   *   buffer[21] = 0  ← tells firmware this is a mode write, NOT an RGB write
   */
  async writeModeConfig(config: ModeConfig): Promise<boolean> {
    const buffer = createBuffer();
    buffer[0] = this.pageId;
    buffer[1] = CMD_WRITE;
    buffer[2] = 0;
    buffer[3] = 0;
    buffer[4] = config.modeIndex;
    buffer[7] = config.rgbGroup;
    buffer[9] = config.scanSpeed;
    buffer[10] = Math.floor((config.longPress || 0) / 100);
    buffer[11] = (config.resolutionX || 0) % 255;
    buffer[12] = Math.floor((config.resolutionX || 0) / 255);
    buffer[13] = (config.resolutionY || 0) % 255;
    buffer[14] = Math.floor((config.resolutionY || 0) / 255);
    buffer[15] = config.ledEffect;
    // buffer[21] stays 0 — this is how firmware distinguishes mode write from RGB write

    console.log('[HID] Writing mode config:', JSON.stringify(config));
    const success = await this.write(buffer);
    // Firmware needs 1000ms after mode write before reload (disassembly: time.sleep(1))
    await delay(MODE_WRITE_DELAY_MS);
    return success;
  }

  // ── Key Configuration ──

  /** Read key configurations for all 8 keys */
  async readKeyConfigs(): Promise<Record<number, KeyConfig>> {
    const configs: Record<number, KeyConfig> = {};

    // Read groups: 0xF1 (K1-K3), 0xF2 (K4-K5), 0xF3 (K6-K8)
    const groups: Array<{ subCmd: number; keys: number[] }> = [
      { subCmd: READ_KEYS_1_3, keys: [1, 2, 3] },
      { subCmd: READ_KEYS_4_5, keys: [4, 5] },
      { subCmd: READ_KEYS_6_8, keys: [6, 7, 8] },
    ];

    for (const group of groups) {
      const buffer = createBuffer(5);
      buffer[0] = this.pageId;
      buffer[1] = CMD_READ;
      buffer[2] = group.subCmd;

      const response = await this.writeAndRead(buffer);
      if (!response || !Array.isArray(response)) continue;

      // Response format (verified from device logs):
      // [0]   = echoed CMD (0x00 = read)
      // [1]   = echoed subcmd (0xF1/F2/F3)
      // [2]   = status (0x00)
      // [3-5] = type flag per key in group (1=keyboard, 2=media, 0=unbound)
      // [6+]  = key data blocks — VARIABLE SIZE per type:
      //
      // Keyboard block (10 bytes): type=01, data_len=04
      //   [+0] type(01) [+1] len(04) [+2] mode(01)
      //   [+3] modifier [+4] reserved [+5] keycode
      //   [+6] count(01) [+7..+9] padding
      //
      // Media block (8 bytes): type=02, data_len=03
      //   [+0] type(02) [+1] len(03) [+2] mode(02)
      //   [+3] media_low [+4] media_high [+5] flag(02)
      //   [+6..+7] padding

      let offset = 6; // data blocks start after 3-byte header + 3 type flags

      for (let i = 0; i < group.keys.length; i++) {
        const keyNum = group.keys[i];
        const typeFlag = response[3 + i] || 0;

        if (offset >= response.length) break;

        const blockType = response[offset]; // type byte within the block
        const dataLen = response[offset + 1] || 0; // data_len field

        if (typeFlag === 0 && blockType === 0) {
          // Unbound key — no data block, advance by keyboard-size (10) as padding
          configs[keyNum] = {
            keyType: KEY_TYPE_KEYBOARD,
            modifiers: 0,
            keycode: 0,
            mediaCode: 0,
          };
          offset += 10;
        } else if (blockType === KEY_TYPE_KEYBOARD) {
          // Keyboard: 10-byte block
          configs[keyNum] = {
            keyType: KEY_TYPE_KEYBOARD,
            modifiers: response[offset + 3] || 0,
            keycode: response[offset + 5] || 0,
            mediaCode: 0,
          };
          offset += 10;
        } else if (blockType === KEY_TYPE_MEDIA) {
          // Media: 8-byte block
          const mediaLow = response[offset + 3] || 0;
          const mediaHigh = response[offset + 4] || 0;
          configs[keyNum] = {
            keyType: KEY_TYPE_MEDIA,
            modifiers: 0,
            keycode: 0,
            mediaCode: decodeLowHigh(mediaLow, mediaHigh),
          };
          offset += 8;
        } else {
          // Unknown type — try to skip using data_len
          configs[keyNum] = {
            keyType: blockType,
            modifiers: 0,
            keycode: 0,
            mediaCode: 0,
          };
          offset += (dataLen >= 3 ? dataLen + 5 : 10);
        }

        console.log(`[HID] Parsed K${keyNum}: type=${blockType}, mod=${response[offset - (blockType === KEY_TYPE_MEDIA ? 5 : 7)]}, key=${response[offset - (blockType === KEY_TYPE_MEDIA ? 3 : 5)]}, raw=[${response.slice(offset - (blockType === KEY_TYPE_MEDIA ? 8 : 10), offset).map(b => b?.toString(16).padStart(2, '0')).join(' ')}]`);
      }

      await delay(100); // Small delay between read groups
    }

    return configs;
  }

  /** Write a single key configuration */
  async writeKeyConfig(keyNum: number, config: KeyConfig): Promise<boolean> {
    const keyId = KEY_ID_MAP[keyNum];
    if (!keyId) {
      console.error('[HID] Invalid key number:', keyNum);
      return false;
    }

    // Start building buffer with header
    const buffer: number[] = [this.pageId, CMD_WRITE, keyId, 0];

    if (config.keyType === KEY_TYPE_KEYBOARD) {
      // Keyboard key
      // Pad to 14 bytes total (index 4-13)
      for (let i = 4; i < 14; i++) buffer.push(0);
      buffer[4] = KEY_TYPE_KEYBOARD;
      buffer[5] = 4;  // data length
      buffer[6] = 1;  // sub-type: single key
      buffer[7] = config.modifiers & 0x0F;
      buffer[8] = 0;  // reserved
      buffer[9] = config.keycode & 0xFF;
      buffer[10] = 1; // key count
      buffer[11] = 0;
      buffer[12] = 0;
      buffer[13] = 0;
    } else if (config.keyType === KEY_TYPE_MEDIA) {
      // Media key
      buffer.push(KEY_TYPE_MEDIA);           // [4]
      buffer.push(3);                         // [5] data length
      buffer.push(2);                         // [6] sub-type: consumer
      buffer.push(config.mediaCode & 0xFF);   // [7] low byte
      buffer.push((config.mediaCode >> 8) & 0xFF); // [8] high byte
      buffer.push(2);                         // [9] type flag
      buffer.push(0);                         // [10]
      buffer.push(0);                         // [11]
    } else if (config.raw) {
      // Raw payload for mouse/macro/gesture
      buffer.push(...config.raw);
    }

    const success = await this.write(buffer);
    await delay(INTER_WRITE_DELAY_MS);
    return success;
  }

  /** Write all key configurations */
  async writeAllKeyConfigs(configs: Record<number, KeyConfig>, onProgress?: (percent: number) => void): Promise<boolean> {
    const keys = Object.keys(configs).map(Number).sort();
    const total = keys.length;

    for (let i = 0; i < total; i++) {
      const keyNum = keys[i];
      onProgress?.(Math.round(((i) / total) * 100));
      
      const success = await this.writeKeyConfig(keyNum, configs[keyNum]);
      if (!success) return false;
    }

    // CRITICAL: reload() tells the device to activate the new configuration.
    // Without this, keys are stored but the device continues using old bindings.
    console.log('[HID] All keys written, sending reload command...');
    await this.reload();

    onProgress?.(100);
    return true;
  }

  // ── RGB LED ──

  /** Read RGB configuration from device
   *
   * Verified from disassembly of rgb_r_func:
   *   rgb_r_func sends [page_id, 0, 0] (same as mode read).
   *   It then "rotates" the response left by 5, which in hidapi means
   *   discarding info[0..4] (reportId + 4 header bytes).
   *   After rotation: new_info[k] = info[k+5] = response[k+4] (in WebHID).
   *
   * So colors are at response[4..18] (NOT response[5..19]):
   *   response[4]  = Key1 Blue   (info[5]  = rgb_data[0])
   *   response[5]  = Key1 Red    (info[6]  = rgb_data[1])
   *   response[6]  = Key1 Green  (info[7]  = rgb_data[2])
   *   response[7]  = Key2 Blue   (info[8]  = rgb_data[3])
   *   ...
   *   response[18] = Key5 Green  (info[19] = rgb_data[14])
   *
   * LED effect (RGB-level) is at info[21] = response[20].
   *
   * NOTE: This response is shared with readModeConfig — the same
   * raw bytes are parsed differently for mode fields vs color data.
   */
  async readRgbConfig(): Promise<{ colors: number[]; ledEffect: number; lightEnabled: boolean } | null> {
    const buffer = createBuffer();
    buffer[0] = this.pageId;
    buffer[1] = CMD_READ;
    buffer[2] = 0; // subcmd 0

    const response = await this.writeAndRead(buffer);
    if (!response || !Array.isArray(response)) return null;

    // Colors at response[4..18] — 5 keys × 3 BRG channels
    const colors: number[] = [];
    for (let i = 0; i < 15; i++) {
      colors.push(response[4 + i] || 0);
    }

    // LED effect (RGB write variant) at response[20]
    const rgbLedEffect = response[20] || 0;

    console.log('[HID] Read RGB colors (response[4..18]):',
      colors.map(b => b.toString(16).padStart(2, '0')).join(' '),
      'ledEffect:', rgbLedEffect,
      'lightState (response[2]):', response[2]);

    return {
      colors,
      ledEffect: rgbLedEffect,
      // response[2] indicates light state: 0x03 = ON, 0x01 = OFF
      // (observed from original TouchFish app HID dumps)
      lightEnabled: (response[2] || 0) >= 0x03,
    };
  }

  /** Write RGB configuration to device
   *
   * @param colors Array of 15 BRG bytes (5 keys x 3 channels)
   * @param ledEffect Effect index (1..5)
   * @param enabled If false, sends all zero colors (black) and buffer[7]=0 to turn LEDs OFF.
   */
  async writeRgbConfig(colors: number[], ledEffect: number, enabled: boolean = true): Promise<boolean> {
    const buffer = createBuffer();
    buffer[0] = this.pageId;
    buffer[1] = CMD_WRITE;
    buffer[2] = 0;
    buffer[3] = 0;

    if (!enabled) {
      // Light OFF: Send all zero colors (black) + buffer[7]=0 + ledEffect=1
      buffer[21] = 1;
      for (let i = 0; i < 15; i++) {
        buffer[5 + i] = 0;
      }
      console.log('[HID] Writing RGB OFF (sending black colors & buffer[7]=0)');
    } else {
      // Light ON: Send color data + active ledEffect (> 1, fallback to 3) + guard buffer[7] >= 1
      buffer[21] = (ledEffect && ledEffect > 1) ? ledEffect : 3;
      for (let i = 0; i < Math.min(colors.length, 15); i++) {
        buffer[5 + i] = colors[i] & 0xFF;
      }

      // GUARD: buffer[7] is both Key1_Green AND rgbGroup (light enable).
      // If Key1_Green == 0 (e.g., #FF0000 pure red), force to 1 to keep light enabled.
      // We force it to 1 because 0 completely disables the LED driver.
      if (buffer[7] === 0) {
        buffer[7] = 1;
        console.log('[HID] Forced buffer[7]=1 (Key1_Green was 0, would disable light)');
      }

      console.log('[HID] Writing RGB colors:', buffer.slice(5, 20).map(b => b.toString(16).padStart(2, '0')).join(' '),
        'effect:', buffer[21], 'at buffer[21]');
    }

    const success = await this.write(buffer);

    // Exact timing from disassembly: 1.6s sleep, then reload
    if (success) {
      await delay(RGB_WRITE_DELAY_MS); // 1600ms
      await this.reload();
    }

    return success;
  }

  /** Send raw HID data (for debugging/advanced usage) */
  async sendRaw(hexData: string): Promise<number[] | null> {
    const parts = hexData.trim().split(/\s+/);
    const bytes = parts.map(p => parseInt(p.replace('0x', ''), 16));

    if (bytes.some(isNaN)) {
      console.error('[HID] Invalid hex data');
      return null;
    }

    return this.writeAndRead(bytes);
  }
}

// ─── Singleton Instance ──────────────────────────────────────────────────────

export const hidDevice = new EleksMakerHID();
