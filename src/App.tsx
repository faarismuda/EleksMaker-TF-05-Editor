import { useState, useCallback } from 'react';
import Header from './components/Header';
import ConnectScreen from './components/ConnectScreen';
import MacropadEditor from './components/MacropadEditor';
import { Keyboard, Palette } from 'lucide-react';
import Toast from './components/Toast';
import { useHID } from './hooks/useHID';

function App() {
  const [activeTab, setActiveTab] = useState<'main' | 'rgb'>('main');
  const [toast, setToast] = useState<{message: string, type: 'success' | 'info' | 'error'} | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'info' | 'error' = 'info') => {
    setToast({ message, type });
  }, []);

  const hid = useHID(showToast);

  const handleConnect = async () => {
    try {
      if ('hid' in navigator) {
        await hid.connect();
      } else {
        showToast('WebHID is not supported in this browser. Please use a Chromium-based browser.', 'error');
      }
    } catch (e: any) {
      console.error(e);
      showToast(e.message || 'Connection failed', 'error');
    }
  };

  const handleLoadConfig = async () => {
    try {
      await hid.readAllConfig();
    } catch (e: any) {
      showToast('Failed to load configuration', 'error');
    }
  };

  const handleWriteConfig = async () => {
    try {
      await hid.writeAllConfig();
    } catch (e: any) {
      showToast('Failed to save configuration', 'error');
    }
  };

  const connected = hid.status === 'connected';

  return (
    <div className="app-wrapper">
      {connected && (
        <Header 
          activeTab={activeTab} 
          onTabChange={setActiveTab} 
          onLoadConfig={handleLoadConfig}
          onWriteConfig={handleWriteConfig}
          status={hid.status}
          writeProgress={hid.writeProgress}
          onDisconnect={hid.disconnect}
        />
      )}
      
      <main className="editor-container" style={{ position: 'relative' }}>
        {!connected ? (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
            <ConnectScreen onConnect={handleConnect} />
          </div>
        ) : (
          <MacropadEditor 
            activeTab={activeTab} 
            keyConfigs={hid.keyConfigs}
            rgbColors={hid.rgbColors}
            ledEffect={hid.ledEffect}
            lightEnabled={hid.lightEnabled}
            updateKeyConfig={hid.updateKeyConfig}
            updateRgbColor={hid.updateRgbColor}
            updateAllRgbColors={hid.updateAllRgbColors}
            updateLedEffect={hid.updateLedEffect}
            toggleLight={hid.toggleLight}
          />
        )}
      </main>

      {connected && (
        <div className="mobile-nav">
          <button className={`mobile-nav-btn ${activeTab === 'main' ? 'active' : ''}`} onClick={() => setActiveTab('main')}>
            <Keyboard size={20} />
            <span>Main Key</span>
          </button>
          <button className={`mobile-nav-btn ${activeTab === 'rgb' ? 'active' : ''}`} onClick={() => setActiveTab('rgb')}>
            <Palette size={20} />
            <span>RGB Colors</span>
          </button>
        </div>
      )}

      {toast && (
        <Toast 
          message={toast.message} 
          type={toast.type} 
          onClose={() => setToast(null)} 
        />
      )}
    </div>
  );
}

export default App;
