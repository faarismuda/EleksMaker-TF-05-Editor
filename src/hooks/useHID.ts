import { useState, useEffect, useCallback } from 'react';
import {
  hidDevice,
  type KeyConfig,
  type ModeConfig,
  type ConnectionStatus,
} from '../lib/hid';

export type { KeyConfig, ModeConfig, ConnectionStatus };

export interface UseHIDReturn {
  status: ConnectionStatus;
  keyConfigs: Record<number, KeyConfig>;
  rgbColors: Record<number, string>;
  ledEffect: number;
  lightEnabled: boolean;
  modeConfig: ModeConfig | null;
  writeProgress: number;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  readAllConfig: () => Promise<void>;
  writeAllConfig: () => Promise<void>;
  toggleLight: () => Promise<void>;
  updateKeyConfig: (keyNum: number, config: KeyConfig) => void;
  updateRgbColor: (keyNum: number, color: string) => void;
  updateAllRgbColors: (color: string) => void;
  updateLedEffect: (effect: number) => void;
}

export function useHID(
  onNotification?: (msg: string, type: 'success' | 'error' | 'info') => void
): UseHIDReturn {
  const [status, setStatus] = useState<ConnectionStatus>(hidDevice.connected ? 'connected' : 'disconnected');
  const [keyConfigs, setKeyConfigs] = useState<Record<number, KeyConfig>>({});
  const [rgbColors, setRgbColors] = useState<Record<number, string>>({});
  const [ledEffect, setLedEffect] = useState<number>(0);
  const [lightEnabled, setLightEnabled] = useState<boolean>(true);
  const [modeConfig, setModeConfig] = useState<ModeConfig | null>(null);
  const [writeProgress, setWriteProgress] = useState<number>(0);

  useEffect(() => {
    const removeListener = hidDevice.on((event, data) => {
      if (event === 'disconnected') {
        setStatus('disconnected');
        onNotification?.('Device disconnected', 'info');
      } else if (event === 'error') {
        onNotification?.(String(data), 'error');
      }
    });
    return () => removeListener();
  }, [onNotification]);

  const readAllConfig = useCallback(async () => {
    try {
      // Read mode config
      const mode = await hidDevice.readModeConfig();
      if (mode) setModeConfig(mode);

      // Read key configs (raw KeyConfig format)
      const keys = await hidDevice.readKeyConfigs();
      setKeyConfigs(keys);

      // Read RGB config
      const rgb = await hidDevice.readRgbConfig();
      if (rgb) {
        setLedEffect(rgb.ledEffect > 1 ? rgb.ledEffect : 3);
        const newRgb: Record<number, string> = {};
        for (let i = 0; i < 5; i++) {
          const b = rgb.colors[i * 3] || 0;
          const r = rgb.colors[i * 3 + 1] || 0;
          const g = rgb.colors[i * 3 + 2] || 0;
          newRgb[i + 1] = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
        }
        setRgbColors(newRgb);
        // Light state from firmware response[2]: 0x03=ON, 0x01=OFF
        setLightEnabled(rgb.lightEnabled);
      }

      onNotification?.('Configuration loaded from device', 'success');
    } catch (e: any) {
      onNotification?.('Failed to read config: ' + e.message, 'error');
    }
  }, [onNotification]);

  const connect = useCallback(async () => {
    setStatus('connecting');
    try {
      const ok = await hidDevice.connect();
      if (ok) {
        setStatus('connected');
        await readAllConfig();
      } else {
        setStatus('error');
      }
    } catch (e: any) {
      setStatus('error');
      onNotification?.('Connection error: ' + e.message, 'error');
    }
  }, [readAllConfig, onNotification]);

  const disconnect = useCallback(async () => {
    await hidDevice.disconnect();
    setStatus('disconnected');
  }, []);

  const writeAllConfig = useCallback(async () => {
    try {
      setWriteProgress(0);

      // NOTE: We intentionally do NOT call writeModeConfig() here.
      // Mode config and RGB color data share the same byte positions in the device's
      // config block. readModeConfig() parses color bytes as mode values (e.g., Key1_Green
      // becomes rgbGroup=204, Key4_Red becomes ledEffect=255), and writing those back
      // corrupts the firmware state. RGB enablement is handled by writeRgbConfig() instead.
      setWriteProgress(10);

      // Write key configs (already in raw KeyConfig format)
      await hidDevice.writeAllKeyConfigs(keyConfigs, (p) => {
        setWriteProgress(10 + Math.round(p * 0.7));
      });

      // Write RGB config
      const colorsArr: number[] = new Array(15).fill(0);
      for (let i = 0; i < 5; i++) {
        const hex = rgbColors[i + 1] || '#000000';
        const r = parseInt(hex.substring(1, 3), 16) || 0;
        const g = parseInt(hex.substring(3, 5), 16) || 0;
        const b = parseInt(hex.substring(5, 7), 16) || 0;
        // BRG order for device
        colorsArr[i * 3] = b;
        colorsArr[i * 3 + 1] = r;
        colorsArr[i * 3 + 2] = g;
      }
      const effectToUse = (ledEffect && ledEffect > 1) ? ledEffect : 3;
      await hidDevice.writeRgbConfig(colorsArr, effectToUse, lightEnabled);

      setWriteProgress(100);
      setTimeout(() => setWriteProgress(0), 1000);
      onNotification?.('Configuration saved to device', 'success');
    } catch (e: any) {
      setWriteProgress(0);
      onNotification?.('Failed to write config: ' + e.message, 'error');
    }
  }, [modeConfig, keyConfigs, rgbColors, ledEffect, lightEnabled, onNotification]);

  const updateKeyConfig = useCallback((keyNum: number, config: KeyConfig) => {
    setKeyConfigs(prev => ({ ...prev, [keyNum]: config }));
  }, []);

  const updateRgbColor = useCallback((keyNum: number, color: string) => {
    setRgbColors(prev => ({ ...prev, [keyNum]: color }));
  }, []);

  const updateAllRgbColors = useCallback((color: string) => {
    setRgbColors(prev => {
      const next = { ...prev };
      for (let i = 1; i <= 5; i++) next[i] = color;
      return next;
    });
  }, []);

  const updateLedEffect = useCallback((effect: number) => {
    setLedEffect(effect);
  }, []);

  const toggleLight = useCallback(async () => {
    const newState = !lightEnabled;
    try {
      if (!newState) {
        // Send OFF (all black colors & buffer[7]=0)
        await hidDevice.writeRgbConfig(new Array(15).fill(0), 1, false);
      } else {
        // Send ON (user colors)
        const colorsArr: number[] = new Array(15).fill(0);
        let hasNonZeroColor = false;
        for (let i = 0; i < 5; i++) {
          const hex = rgbColors[i + 1] || '#ffffff';
          const r = parseInt(hex.substring(1, 3), 16) || 0;
          const g = parseInt(hex.substring(3, 5), 16) || 0;
          const b = parseInt(hex.substring(5, 7), 16) || 0;
          if (r > 0 || g > 0 || b > 0) hasNonZeroColor = true;
          colorsArr[i * 3] = b;
          colorsArr[i * 3 + 1] = r;
          colorsArr[i * 3 + 2] = g;
        }
        // If all colors are zero/black, default to white (#ffffff) when turning ON
        if (!hasNonZeroColor) {
          colorsArr.fill(255);
          const defaultRgb: Record<number, string> = {};
          for (let i = 1; i <= 5; i++) defaultRgb[i] = '#ffffff';
          setRgbColors(defaultRgb);
        }
        
        // When turning ON, we use ledEffect 3 (Rainbow) as fallback if it was 0 or 1,
        // because 1 might be interpreted as OFF or a static blank effect by firmware.
        const effectToUse = (ledEffect && ledEffect > 1) ? ledEffect : 3;
        
        await hidDevice.writeRgbConfig(colorsArr, effectToUse, true);
        setLedEffect(effectToUse);
      }
      setLightEnabled(newState);
      onNotification?.(`Light ${newState ? 'enabled' : 'disabled'}`, 'success');
    } catch (e: any) {
      onNotification?.('Failed to toggle light: ' + e.message, 'error');
    }
  }, [lightEnabled, rgbColors, ledEffect, onNotification]);

  return {
    status,
    keyConfigs,
    rgbColors,
    ledEffect,
    lightEnabled,
    modeConfig,
    writeProgress,
    connect,
    disconnect,
    readAllConfig,
    writeAllConfig,
    toggleLight,
    updateKeyConfig,
    updateRgbColor,
    updateAllRgbColors,
    updateLedEffect,
  };
}
