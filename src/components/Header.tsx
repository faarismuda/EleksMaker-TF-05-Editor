import { Keyboard, Palette, Download, Upload, LogOut } from 'lucide-react';
import type { ConnectionStatus } from '../lib/hid';

interface HeaderProps {
  activeTab: 'main' | 'rgb';
  onTabChange: (tab: 'main' | 'rgb') => void;
  onLoadConfig: () => void;
  onWriteConfig: () => void;
  status: ConnectionStatus;
  writeProgress: number;
  onDisconnect: () => void;
}

export default function Header({ activeTab, onTabChange, onLoadConfig, onWriteConfig, status, writeProgress, onDisconnect }: HeaderProps) {
  return (
    <header style={{
      position: 'sticky',
      top: 0,
      zIndex: 10,
      height: '64px',
      borderBottom: '1px solid var(--border-dim)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 24px',
      backgroundColor: 'var(--bg-app)'
    }}>
      {writeProgress > 0 && writeProgress < 100 && (
        <div style={{ position: 'absolute', bottom: 0, left: 0, height: '2px', backgroundColor: 'var(--accent)', width: `${writeProgress}%`, transition: 'width 0.2s' }} />
      )}
      <div style={{ display: 'flex', alignItems: 'center', gap: '32px' }}>
        <h1 style={{ fontSize: '16px', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ 
            width: '8px', 
            height: '8px', 
            borderRadius: '50%', 
            backgroundColor: status === 'connected' ? 'var(--accent)' : status === 'connecting' ? 'yellow' : 'red', 
            boxShadow: status === 'connected' ? '0 0 8px var(--accent)' : 'none',
            animation: status === 'connecting' ? 'pulse 1.5s infinite' : 'none'
          }} />
          TF-05
        </h1>
        
        <nav className="desktop-tabs" style={{ display: 'flex', gap: '8px' }}>
          <TabButton 
            active={activeTab === 'main'} 
            onClick={() => onTabChange('main')}
            icon={<Keyboard size={16} />}
            label="Main Key"
          />

          <TabButton 
            active={activeTab === 'rgb'} 
            onClick={() => onTabChange('rgb')}
            icon={<Palette size={16} />}
            label="RGB"
          />
        </nav>
      </div>

      <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
        <ActionButton icon={<Download size={16} />} label="Load Config" onClick={onLoadConfig} />
        <ActionButton icon={<Upload size={16} />} label="Write Config" onClick={onWriteConfig} primary />
        <button onClick={onDisconnect} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }} title="Disconnect">
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}

function TabButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className="transition-all"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '8px 16px',
        borderRadius: '6px',
        fontSize: '14px',
        fontWeight: 500,
        color: active ? 'var(--text-main)' : 'var(--text-muted)',
        backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
      }}
    >
      {icon}
      {label}
    </button>
  );
}

function ActionButton({ icon, label, onClick, primary = false }: { icon: React.ReactNode, label: string, onClick: () => void, primary?: boolean }) {
  return (
    <button 
      onClick={onClick}
      className={`header-btn ${primary ? 'primary-btn' : 'secondary-btn'}`}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '8px 16px',
        borderRadius: '6px',
        fontSize: '13px',
        fontWeight: 600,
        color: primary ? '#000' : 'var(--text-main)',
        backgroundColor: primary ? 'var(--accent)' : 'var(--bg-surface)',
        border: `1px solid ${primary ? 'var(--accent)' : 'var(--border-dim)'}`
      }}
    >
      {icon}
      <span className="hide-on-mobile">{label}</span>
    </button>
  );
}
