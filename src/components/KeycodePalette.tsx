import { useState, useEffect } from 'react';

interface KeycodePaletteProps {
  onSelectCode: (code: string) => void;
  onSaveCombo: (codes: string[]) => void;
  currentCombo: string[]; // Pass the currently selected element's combo so we can edit it
}

export default function KeycodePalette({ onSelectCode, onSaveCombo, currentCombo }: KeycodePaletteProps) {
  const [activeTab, setActiveTab] = useState<'basic' | 'media' | 'special' | 'combo'>('basic');
  const [comboState, setComboState] = useState<string[]>(currentCombo.length ? currentCombo : []);

  useEffect(() => {
    setComboState(currentCombo.length ? currentCombo : []);
  }, [currentCombo]);

  const basicKeys = [
    // Alphabet
    'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M',
    'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
    // Numbers
    '1', '2', '3', '4', '5', '6', '7', '8', '9', '0',
    // Action / Control
    'Esc', 'Enter', 'Space', 'Tab', 'Backspace', 'Caps Lock', 'Menu',
    // Modifiers (Win & Mac)
    'L-Ctrl', 'R-Ctrl', 'L-Shift', 'R-Shift', 'L-Alt', 'R-Alt', 'L-Win/Cmd', 'R-Win/Cmd', 'L-Option', 'R-Option',
    // Punctuation
    '`', '-', '=', '[', ']', '\\', ';', '\'', ',', '.', '/',
    // Navigation
    'Up', 'Down', 'Left', 'Right', 'Insert', 'Delete', 'Home', 'End', 'Page Up', 'Page Down',
    // Function
    'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12',
    'F13', 'F14', 'F15', 'F16', 'F17', 'F18', 'F19', 'F20', 'F21', 'F22', 'F23', 'F24',
    // System
    'Print Screen', 'Scroll Lock', 'Pause',
    // Numpad
    'Num Lock', 'Num /', 'Num *', 'Num -', 'Num +', 'Num Enter', 'Num .', 'Num =',
    'Num 1', 'Num 2', 'Num 3', 'Num 4', 'Num 5', 'Num 6', 'Num 7', 'Num 8', 'Num 9', 'Num 0'
  ];

  const mediaKeys = [
    'Play/Pause', 'Stop', 'Next Track', 'Prev Track', 'Fast Forward', 'Rewind',
    'Volume +', 'Volume -', 'Mute'
  ];

  const specialKeys = [
    // System & OS
    'Brightness +', 'Brightness -', 'Sleep', 'Wake', 'Power',
    'Calculator', 'My Computer', 'Mail',
    // Web
    'Web Home', 'Web Search', 'Web Back', 'Web Forward', 'Web Refresh', 'Web Stop',
    // Mouse Emulation
    'Mouse Up', 'Mouse Down', 'Mouse Left', 'Mouse Right',
    'Left Click', 'Right Click', 'Middle Click',
    'Scroll Up', 'Scroll Down',
    // Shifted Symbols
    '~', '!', '@', '#', '$', '%', '^', '&', '*', '(', ')', '_', '+', '{', '}', '|', ':', '"', '<', '>', '?'
  ];

  const renderKeyButton = (code: string) => (
    <button
      key={code}
      onClick={() => {
        if (activeTab === 'combo') {
          if (comboState.length < 5) setComboState([...comboState, code]);
        } else {
          onSelectCode(code);
        }
      }}
      style={{
        padding: '12px',
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-dim)',
        borderRadius: '8px',
        color: 'var(--text-main)',
        fontSize: '12px',
        fontFamily: 'var(--font-mono)',
        cursor: 'pointer',
        transition: 'all 0.15s'
      }}
      onMouseOver={(e) => e.currentTarget.style.borderColor = 'var(--accent)'}
      onMouseOut={(e) => e.currentTarget.style.borderColor = 'var(--border-dim)'}
    >
      {code}
    </button>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', backgroundColor: 'var(--bg-app)', borderTop: '1px solid var(--border-dim)' }}>
      {/* Palette Tabs */}
      <div style={{ display: 'flex', gap: '8px', padding: '16px 24px', borderBottom: '1px solid var(--border-dim)', backgroundColor: 'var(--bg-surface)' }}>
        {(['basic', 'media', 'special', 'combo'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '8px 16px',
              borderRadius: '6px',
              backgroundColor: activeTab === tab ? 'var(--bg-surface-elevated)' : 'transparent',
              color: activeTab === tab ? 'var(--accent)' : 'var(--text-muted)',
              fontWeight: activeTab === tab ? 600 : 400,
              textTransform: 'capitalize'
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Palette Content */}
      <div style={{ padding: '24px', overflowY: 'auto', flex: 1 }}>
        {activeTab === 'basic' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))', gap: '8px' }}>
            {basicKeys.map(renderKeyButton)}
          </div>
        )}
        
        {activeTab === 'media' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '8px' }}>
            {mediaKeys.map(renderKeyButton)}
          </div>
        )}

        {activeTab === 'special' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '8px' }}>
            {specialKeys.map(renderKeyButton)}
          </div>
        )}

        {activeTab === 'combo' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
              Build a combo of up to 5 keys. Click keys from Basic or Media tabs to add them, or type below.
            </p>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
              {comboState.map((code, idx) => (
                <div key={idx} style={{ 
                  padding: '12px 16px', backgroundColor: 'var(--bg-surface)', border: '1px solid var(--accent)', 
                  borderRadius: '8px', fontFamily: 'var(--font-mono)' 
                }}>
                  {code}
                </div>
              ))}
              {comboState.length < 5 && (
                <div style={{ padding: '12px 16px', border: '1px dashed var(--border-dim)', borderRadius: '8px', color: 'var(--text-muted)' }}>
                  + Add Key
                </div>
              )}
            </div>
            
            <div style={{ display: 'flex', gap: '12px' }}>
              <button className="secondary-btn" onClick={() => setComboState([])} style={{ padding: '10px 16px', borderRadius: '6px', border: '1px solid var(--border-dim)' }}>
                Clear
              </button>
              <button 
                className="primary-btn"
                onClick={() => onSaveCombo(comboState)} 
                style={{ padding: '10px 24px', borderRadius: '6px', backgroundColor: 'var(--accent)', color: '#000', fontWeight: 600 }}
              >
                Assign Combo to Selected Key
              </button>
            </div>
            <hr style={{ borderColor: 'var(--border-dim)', opacity: 0.5, margin: '16px 0' }} />
            <h4 style={{ fontSize: '13px', color: 'var(--text-main)', marginBottom: '8px' }}>Basic Keys</h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(80px, 1fr))', gap: '8px' }}>
              {basicKeys.map(renderKeyButton)}
            </div>
            
            <h4 style={{ fontSize: '13px', color: 'var(--text-main)', margin: '16px 0 8px 0' }}>Media Keys</h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '8px' }}>
              {mediaKeys.map(renderKeyButton)}
            </div>

            <h4 style={{ fontSize: '13px', color: 'var(--text-main)', margin: '16px 0 8px 0' }}>Special Keys</h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '8px' }}>
              {specialKeys.map(renderKeyButton)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
