import { useState, useEffect } from 'react';
import KeycodePalette from './KeycodePalette';
import ColorPalette from './ColorPalette';

import { type KeyConfig, KEY_TYPE_KEYBOARD, KEY_TYPE_MEDIA, HID_KEYCODE_REVERSE, MEDIA_CODE_REVERSE, HID_KEYCODE_MAP, MEDIA_KEY_LIST, MOUSE_KEYS_MAP } from '../lib/hid';

interface MacropadEditorProps {
  activeTab: 'main' | 'rgb';
  keyConfigs: Record<number, KeyConfig>;
  rgbColors: Record<number, string>;
  ledEffect: number;
  lightEnabled: boolean;
  updateKeyConfig: (id: number, config: KeyConfig) => void;
  updateRgbColor: (id: number, color: string) => void;
  updateAllRgbColors: (color: string) => void;
  updateLedEffect: (effect: number) => void;
  toggleLight: () => Promise<void>;
}

export default function MacropadEditor({ 
  activeTab, 
  keyConfigs, 
  rgbColors, 
  ledEffect: _ledEffect,
  lightEnabled,
  updateKeyConfig, 
  updateRgbColor, 
  updateAllRgbColors, 
  updateLedEffect: _updateLedEffect,
  toggleLight
}: MacropadEditorProps) {
  const [selectedElement, setSelectedElement] = useState<{ type: 'key' | 'knob', id: number, actionIndex?: number } | null>({ type: 'key', id: 1 });

  // Reset selection when changing tabs to prevent invalid states (e.g., Knob selected in RGB tab)
  useEffect(() => {
    setSelectedElement({ type: 'key', id: 1 });
  }, [activeTab]);

  const renderKey = (id: number) => {
    const isSelected = selectedElement?.type === 'key' && selectedElement.id === id;
    
    let content;
    if (activeTab === 'main') {
      const binds = (() => {
        const config = keyConfigs[id];
        if (!config) return ['UNBOUND'];
        if (config.keyType === KEY_TYPE_KEYBOARD) {
          const b = [];
          if (config.modifiers & 1) b.push('CTRL');
          if (config.modifiers & 2) b.push('SHIFT');
          if (config.modifiers & 4) b.push('ALT');
          if (config.modifiers & 8) b.push('GUI');
          const codeName = HID_KEYCODE_REVERSE[config.keycode];
          if (codeName) {
            const isShiftedSymbol = ['~', '!', '@', '#', '$', '%', '^', '&', '*', '(', ')', '_', '+', '{', '}', '|', ':', '"', '<', '>', '?'].includes(codeName);
            if (isShiftedSymbol && b.includes('SHIFT') && b.length === 1) {
              return [codeName];
            }
            b.push(codeName);
          }
          if (b.length === 0) return ['UNBOUND'];
          return b;
        } else if (config.keyType === KEY_TYPE_MEDIA) {
          return [MEDIA_CODE_REVERSE[config.mediaCode] || 'MEDIA'];
        } else if (config.keyType === 3 && config.raw) {
          const mouseKey = Object.keys(MOUSE_KEYS_MAP).find(k => JSON.stringify(MOUSE_KEYS_MAP[k]) === JSON.stringify(config.raw));
          return [mouseKey || 'MOUSE'];
        }
        return ['UNBOUND'];
      })();
      
      content = (
        <div style={{ display: 'flex', gap: 'var(--label-gap, 4px)', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', alignContent: 'center', padding: 'var(--key-pad-top) 2px 2px 2px', width: '100%', height: '100%', overflow: 'hidden' }}>
          {binds.map((b, i) => (
            <span key={i} style={{ 
              fontSize: 'var(--label-size)', 
              fontFamily: 'var(--font-mono)', 
              background: 'rgba(255,255,255,0.1)', 
              padding: 'var(--label-pad)', 
              borderRadius: '4px',
              lineHeight: 1
            }}>{b}</span>
          ))}
        </div>
      );
    } else if (activeTab === 'rgb') {
      const color = rgbColors[id] || '#ffffff';
      content = (
        <div style={{
          width: '24px', height: '24px', borderRadius: '50%', backgroundColor: color,
          boxShadow: `0 0 12px ${color}`, flexShrink: 0
        }} />
      );
    }

    return (
      <button 
        key={`key-${id}`}
        className={`hardware-key ${isSelected ? 'selected' : ''}`}
        style={{ width: 'var(--key-size)', height: 'var(--key-size)' }}
        onClick={() => setSelectedElement({ type: 'key', id })}
      >
        <span className="key-number">
          {id}
        </span>
        <div style={{ position: 'relative', zIndex: 1, width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {content}
        </div>
      </button>
    );
  };



  const assignKeycode = (code: string) => {
    if (!selectedElement) return;
    
    let isMedia = code in MEDIA_KEY_LIST;
    let isMouse = code in MOUSE_KEYS_MAP;
    let targetId = selectedElement.type === 'key' ? selectedElement.id : selectedElement.actionIndex!;

    if (isMedia) {
      updateKeyConfig(targetId, {
         keyType: KEY_TYPE_MEDIA,
         modifiers: 0,
         keycode: 0,
         mediaCode: MEDIA_KEY_LIST[code],
      });
    } else if (isMouse) {
      updateKeyConfig(targetId, {
         keyType: 3,
         modifiers: 0,
         keycode: 0,
         mediaCode: 0,
         raw: MOUSE_KEYS_MAP[code]
      });
    } else {
      const SHIFT_SYMBOLS = new Set(['~', '!', '@', '#', '$', '%', '^', '&', '*', '(', ')', '_', '+', '{', '}', '|', ':', '"', '<', '>', '?']);
      updateKeyConfig(targetId, {
         keyType: KEY_TYPE_KEYBOARD,
         modifiers: SHIFT_SYMBOLS.has(code) ? 2 : 0,
         keycode: HID_KEYCODE_MAP[code] || 0,
         mediaCode: 0,
      });
    }
  };

  const assignCombo = (codes: string[]) => {
    if (!selectedElement || selectedElement.type !== 'key') return;
    
    let mods = 0;
    let keycode = 0;
    for (const code of codes) {
       if (code === 'CTRL' || code === 'L-Ctrl' || code === 'R-Ctrl') mods |= 1;
       else if (code === 'SHIFT' || code === 'L-Shift' || code === 'R-Shift') mods |= 2;
       else if (code === 'ALT' || code === 'L-Alt' || code === 'R-Alt' || code === 'L-Option' || code === 'R-Option') mods |= 4;
       else if (code === 'GUI' || code === 'L-Win/Cmd' || code === 'R-Win/Cmd') mods |= 8;
       else if (HID_KEYCODE_MAP[code]) keycode = HID_KEYCODE_MAP[code];
    }

    updateKeyConfig(selectedElement.id, {
       keyType: KEY_TYPE_KEYBOARD,
       modifiers: mods,
       keycode,
       mediaCode: 0,
    });
  };

  const assignColor = (color: string) => {
    if (!selectedElement || selectedElement.type !== 'key') return;
    updateRgbColor(selectedElement.id, color);
  };

  const assignAllColor = (color: string) => {
    updateAllRgbColors(color);
  };

  return (
    <div className="animate-fade-in" style={{
      display: 'flex', flexDirection: 'column', height: '100%', width: '100%'
    }}>
      {/* Top Half: Hardware Editor */}
      <div style={{ flex: '1 1 50%', display: 'flex', justifyContent: 'center', alignItems: 'center', backgroundColor: 'var(--bg-app)', padding: '24px', overflowY: 'auto', minHeight: 0 }}>
        <div style={{
          padding: '24px',
          backgroundColor: 'var(--bg-app)',
          border: '4px solid var(--border-dim)',
          borderRadius: '32px',
          boxShadow: '0 24px 48px -12px rgba(0,0,0,0.5), inset 0 2px 4px rgba(255,255,255,0.05)',
          display: 'flex',
          alignItems: 'stretch',
          gap: '24px'
        }}>
          {/* Left Section: 2x2 Grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            justifyItems: 'center',
            alignItems: 'center',
            alignContent: 'space-between',
            gap: 'var(--key-gap)',
            padding: '16px',
            backgroundColor: 'var(--bg-surface)',
            borderRadius: '20px',
            border: '2px solid var(--border-dim)'
          }}>
            {renderKey(1)}
            {renderKey(2)}
            {renderKey(3)}
            {renderKey(4)}
          </div>

          {/* Right Section: Knob and Key 5 */}
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 'var(--key-gap)',
            padding: '16px',
            backgroundColor: 'var(--bg-surface)',
            borderRadius: '20px',
            border: '2px solid var(--border-dim)',
            height: '100%'
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', position: 'relative' }}>

              <button 
                className={`hardware-knob ${selectedElement?.type === 'knob' ? 'selected' : ''}`}
                style={{ 
                  width: 'var(--knob-size)', height: 'var(--knob-size)', position: 'relative',
                  opacity: activeTab === 'rgb' ? 0.3 : 1,
                  cursor: activeTab === 'rgb' ? 'not-allowed' : 'pointer'
                }}
                onClick={() => {
                  if (activeTab === 'rgb') return;
                  setSelectedElement({ type: 'knob', id: 6, actionIndex: selectedElement?.actionIndex || 6 });
                }}
              >
                <div style={{ position: 'absolute', top: '12%', width: '4px', height: '15%', backgroundColor: 'var(--accent)', borderRadius: '2px' }} />
              </button>
            </div>
            
            {renderKey(5)}
          </div>
        </div>
      </div>

      {/* Bottom Half: Palette */}
      <div style={{ flex: '1 1 50%', backgroundColor: 'var(--bg-app)', borderTop: '1px solid var(--border-dim)', minHeight: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {activeTab === 'main' && selectedElement?.type === 'knob' && (
          <div style={{ 
            display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px', padding: '12px', 
            backgroundColor: 'var(--bg-surface-elevated)', borderTop: '1px solid var(--border-dim)' 
          }}>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', width: '100%', justifyContent: 'center', marginBottom: '4px' }}>Knob Action</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center', width: '100%' }}>
              {[
                { id: 6, label: 'CCW' },
                { id: 7, label: 'Press' },
                { id: 8, label: 'CW' }
              ].map(action => (
                <button
                  key={action.id}
                  className="secondary-btn"
                  onClick={() => setSelectedElement({ type: 'knob', id: 6, actionIndex: action.id })}
                  style={{
                    flex: '1 1 30%',
                    padding: '8px 12px', borderRadius: '8px', fontSize: '12px',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px',
                    backgroundColor: selectedElement.actionIndex === action.id ? 'var(--accent)' : 'var(--bg-surface)',
                    color: selectedElement.actionIndex === action.id ? '#000' : 'var(--text-main)',
                    border: `1px solid ${selectedElement.actionIndex === action.id ? 'var(--accent)' : 'var(--border-dim)'}`,
                    fontWeight: selectedElement.actionIndex === action.id ? 600 : 400
                  }}
                >
                  <span style={{ fontSize: '11px', opacity: 0.8 }}>{action.label}</span>
                  <span style={{ fontWeight: 600, fontSize: '12px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%' }}>
                    {(() => {
                      const c = keyConfigs[action.id];
                      if (!c) return 'UNBOUND';
                      if (c.keyType === KEY_TYPE_MEDIA) return MEDIA_CODE_REVERSE[c.mediaCode] || 'MEDIA';
                      if (c.keyType === KEY_TYPE_KEYBOARD) {
                        const codeName = HID_KEYCODE_REVERSE[c.keycode];
                        if (!codeName) return 'UNBOUND';
                        const isShiftedSymbol = ['~', '!', '@', '#', '$', '%', '^', '&', '*', '(', ')', '_', '+', '{', '}', '|', ':', '"', '<', '>', '?'].includes(codeName);
                        if (isShiftedSymbol && c.modifiers === 2) return codeName;
                        return codeName;
                      }
                      if (c.keyType === 3 && c.raw) {
                        return Object.keys(MOUSE_KEYS_MAP).find(k => JSON.stringify(MOUSE_KEYS_MAP[k]) === JSON.stringify(c.raw)) || 'MOUSE';
                      }
                      return 'UNBOUND';
                    })()}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div style={{ flex: 1, minHeight: 0 }}>
          {activeTab === 'main' ? (
            <KeycodePalette 
              onSelectCode={assignKeycode} 
              onSaveCombo={assignCombo}
              currentCombo={selectedElement?.type === 'key' && keyConfigs[selectedElement.id]?.keyType === KEY_TYPE_KEYBOARD ? (() => {
                 const config = keyConfigs[selectedElement.id];
                 const b = [];
                 if (config.modifiers & 1) b.push('L-Ctrl');
                 if (config.modifiers & 2) b.push('L-Shift');
                 if (config.modifiers & 4) b.push('L-Alt');
                 if (config.modifiers & 8) b.push('L-Win/Cmd');
                 const codeName = HID_KEYCODE_REVERSE[config.keycode];
                 if (codeName) b.push(codeName);
                 return b;
              })() : []}
            />
          ) : (
            <ColorPalette 
              onSelectColor={assignColor}
              onSelectAllColor={assignAllColor}
              currentColor={selectedElement?.type === 'key' ? rgbColors[selectedElement.id] : undefined}
              lightEnabled={lightEnabled}
              onToggleLight={toggleLight}
            />
          )}
        </div>
      </div>
    </div>
  );
}
