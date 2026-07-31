import { Usb } from 'lucide-react';

interface ConnectScreenProps {
  onConnect: () => void;
}

export default function ConnectScreen({ onConnect }: ConnectScreenProps) {
  return (
    <div className="animate-fade-in" style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      width: '100%',
      maxWidth: '400px',
      padding: '0 24px',
      textAlign: 'center',
      gap: '24px'
    }}>
      <div style={{
        width: '64px',
        height: '64px',
        borderRadius: '16px',
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-dim)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 8px 16px -4px rgba(0, 0, 0, 0.4)'
      }}>
        <Usb size={32} color="var(--accent)" />
      </div>
      
      <div>
        <h1 style={{ fontSize: '24px', marginBottom: '8px' }}>Connect TF-05</h1>
        <p style={{ fontSize: '14px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
          Authorize your EleksMaker Touch Fish Keyboard to configure keys, knobs, and RGB lighting directly from your browser.
        </p>
      </div>

      {!('hid' in navigator) ? (
        <div style={{
          marginTop: '8px',
          padding: '16px',
          borderRadius: '8px',
          backgroundColor: 'rgba(255, 68, 68, 0.1)',
          border: '1px solid rgba(255, 68, 68, 0.3)',
          fontSize: '13px',
          color: '#ff6b6b',
          textAlign: 'center'
        }}>
          <strong>⚠️ Browser Not Supported</strong>
          <p style={{ marginTop: '8px', color: 'var(--text-muted)' }}>
            Your current browser does not support WebHID, which is required to communicate with the TF-05 Keyboard. 
            <br/><br/>
            Please open this page in a <strong>Chromium-based browser</strong> (such as Chrome, Edge, Brave, or Opera).
          </p>
        </div>
      ) : (
        <>
          <button 
            onClick={onConnect}
            className="primary-btn"
            style={{
              padding: '12px 24px',
              borderRadius: '8px',
              backgroundColor: 'var(--accent)',
              color: '#000',
              fontWeight: 600,
              fontSize: '15px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 4px 12px var(--accent-glow)'
            }}
          >
            Authorize Device
          </button>

          <div style={{
            marginTop: '16px',
            padding: '16px',
            borderRadius: '8px',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-dim)',
            fontSize: '12px',
            color: 'var(--text-muted)',
            textAlign: 'left'
          }}>
            <strong>Note:</strong> Your browser will prompt you to select a HID device. Look for a device containing <em>"TF-05"</em> or similar.
          </div>
        </>
      )}
    </div>
  );
}
