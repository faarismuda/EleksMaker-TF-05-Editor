import { Lightbulb, PowerOff } from 'lucide-react';

interface ColorPaletteProps {
  onSelectColor: (color: string) => void;
  onSelectAllColor: (color: string) => void;
  currentColor?: string;
  lightEnabled?: boolean;
  onToggleLight?: () => void;
}

export default function ColorPalette({ onSelectColor, onSelectAllColor, currentColor, lightEnabled, onToggleLight }: ColorPaletteProps) {
  const presetColors = [
    '#ff0055', '#ff5500', '#ffcc00', '#00ffcc', '#0055ff', '#aa00ff', '#ffffff'
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', backgroundColor: 'var(--bg-app)', borderTop: '1px solid var(--border-dim)' }}>
      <div style={{ padding: '16px 24px', borderBottom: '1px solid var(--border-dim)', backgroundColor: 'var(--bg-surface)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ fontSize: '14px', color: 'var(--text-main)', fontWeight: 600 }}>RGB Palette</h3>
        {onToggleLight && (
          <button
            onClick={onToggleLight}
            className="action-btn"
            style={{
              display: 'flex', alignItems: 'center', gap: '8px',
              padding: '6px 14px', borderRadius: '20px', fontSize: '12px', fontWeight: 600,
              border: '1px solid', borderColor: lightEnabled ? 'var(--accent)' : 'var(--border-dim)',
              cursor: 'pointer', transition: 'all 0.2s ease',
              backgroundColor: lightEnabled ? 'var(--accent)' : 'transparent',
              color: lightEnabled ? '#000' : 'var(--text-muted)',
              boxShadow: lightEnabled ? '0 0 12px var(--accent)' : 'none'
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center' }}>
              {lightEnabled ? <Lightbulb size={16} /> : <PowerOff size={16} />}
            </span>
            {lightEnabled ? 'ON' : 'OFF'}
          </button>
        )}
      </div>

      <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '32px' }}>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Presets & Custom Color</label>
            {currentColor && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--text-muted)' }}>
                <span>Current:</span>
                <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: currentColor, border: '1px solid var(--border-dim)' }} />
              </div>
            )}
          </div>
          
          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative', width: '40px', height: '40px' }} className="color-btn">
              <input 
                type="color" 
                title="Custom Color"
                value={currentColor || '#ff0000'}
                onChange={(e) => onSelectColor(e.target.value)}
                style={{
                  position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
                  opacity: 0, cursor: 'pointer', zIndex: 2
                }}
              />
              <div style={{
                position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
                borderRadius: '50%', background: 'conic-gradient(red, yellow, lime, aqua, blue, magenta, red)',
                border: '2px solid var(--border-dim)', zIndex: 1
              }} />
            </div>
            
            <div style={{ width: '1px', height: '32px', backgroundColor: 'var(--border-dim)', margin: '0 8px' }} />

            {presetColors.map(preset => {
              const isActive = currentColor === preset;
              return (
                <button
                  key={preset}
                  className="color-btn"
                  onClick={() => onSelectColor(preset)}
                  style={{
                    width: '40px', height: '40px', borderRadius: '50%',
                    backgroundColor: preset, 
                    border: `2px solid ${isActive ? '#fff' : 'var(--border-dim)'}`,
                    boxShadow: isActive ? `0 0 16px ${preset}` : `0 0 12px ${preset}40`, 
                    cursor: 'pointer',
                    transform: isActive ? 'scale(1.15)' : 'scale(1)',
                    transition: 'all 0.2s'
                  }}
                />
              );
            })}
          </div>
        </div>

        <div>
          <label style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '12px', display: 'block' }}>Actions</label>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button 
              className="action-btn"
              onClick={() => currentColor && onSelectAllColor(currentColor)}
              disabled={!currentColor || currentColor === '#000000'}
              style={{ 
                padding: '10px 16px', borderRadius: '6px', 
                backgroundColor: 'var(--bg-surface-elevated)',
                color: (!currentColor || currentColor === '#000000') ? 'var(--text-muted)' : 'var(--text-main)', 
                border: '1px solid var(--border-dim)',
                cursor: (!currentColor || currentColor === '#000000') ? 'not-allowed' : 'pointer'
              }}
            >
              Apply Color to All
            </button>
            <button 
              className="action-btn"
              onClick={() => onSelectColor('#000000')}
              style={{ padding: '10px 16px', borderRadius: '6px', color: 'var(--text-main)', border: '1px solid var(--border-dim)', backgroundColor: 'transparent' }}
            >
              Turn Off Key
            </button>
            <button 
              className="action-btn"
              onClick={() => onSelectAllColor('#000000')}
              style={{ padding: '10px 16px', borderRadius: '6px', color: '#ff4444', border: '1px solid var(--border-dim)', backgroundColor: 'transparent' }}
            >
              Turn Off All Keys
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
