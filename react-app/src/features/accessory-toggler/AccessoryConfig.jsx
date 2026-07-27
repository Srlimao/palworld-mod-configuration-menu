import { useState, useEffect } from 'react';
import DownloadCard from '../../components/shared/DownloadCard/DownloadCard';
import ChangelogView from '../changelog/ChangelogView';
import GeneralTab from './components/GeneralTab';
import StyleTab from './components/StyleTab';
import AccessoryPreview from './components/AccessoryPreview';
import styles from './styles/accessory.module.css';
import { DEFAULT_CONFIG, normalizeConfig } from './utils/accessoryConfigHelpers';
import schemaData from './AccessoryToggler.schema.json';

export default function AccessoryConfig({ initialConfig, changelogData, user, onShowToast }) {
  const [config, setConfig] = useState(() => {
    if (initialConfig) {
      return normalizeConfig(initialConfig);
    }
    return DEFAULT_CONFIG;
  });
  const [subTab, setSubTab] = useState('General');
  const [showChangelog, setShowChangelog] = useState(false);
  const [hasUpdateAlert, setHasUpdateAlert] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (changelogData?.version) {
      const lastRead = localStorage.getItem('mcm_read_version_AccessoryToggler');
      setHasUpdateAlert(!lastRead || lastRead !== changelogData.version);
    }
  }, [changelogData]);

  useEffect(() => {
    if (user) {
      fetch('/api/config/getMyConfig?mod=AccessoryToggler')
        .then(res => res.json())
        .then(data => {
          if (!data.error) {
            setConfig(normalizeConfig(data));
          }
        })
        .catch(err => console.error("Failed to load config from server:", err));
    }
  }, [user]);

  const openChangelog = () => {
    setShowChangelog(true);
    if (hasUpdateAlert && changelogData?.version) {
      setHasUpdateAlert(false);
      localStorage.setItem('mcm_read_version_AccessoryToggler', changelogData.version);
    }
  };

  const saveToCloud = async () => {
    setIsSaving(true);
    try {
      const res = await fetch('/api/config/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mod: 'AccessoryToggler', config })
      });
      const data = await res.json();
      if (data.success) {
        onShowToast?.('success', 'Configuration saved to cloud successfully!');
      } else {
        onShowToast?.('error', 'Failed to save configuration: ' + (data.error || 'Unknown error'));
      }
    } catch (err) {
      console.error(err);
      onShowToast?.('error', 'Network error when trying to save configuration.');
    } finally {
      setIsSaving(false);
    }
  };

  const updateConfig = (key, value) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  const updateKeyBind = (key, value) => {
    setConfig(prev => ({
      ...prev,
      KeyBinds: { ...prev.KeyBinds, [key]: value }
    }));
  };

  const schemaProperties = schemaData.schema;

  return (
    <>
      <div className={styles.panel}>
        <div className={styles.panelTitle}>
          <span>⚙️ Accessory Toggler Settings</span>
          <div className={styles.changelogBtnWrapper}>
            {hasUpdateAlert && (
              <div className={styles.tooltip}>
                An update has been detected. Please ensure this mod is updated to the latest version before proceeding.
                <div className={styles.tooltipArrow}></div>
              </div>
            )}
            <button 
              className={styles.btnSecondary} 
              style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem', width: 'auto', borderRadius: '20px' }} 
              onClick={openChangelog}
            >
              <span className={styles.iconWrapper}>
                📜
                {hasUpdateAlert && <span className={styles.redDot}></span>}
              </span>
              Changelog
            </button>
          </div>
        </div>

        {!user && (
          <div className={styles.dropZone} style={{ cursor: 'default' }}>
            <div className={styles.dropZoneText}>
              Please <strong>Login with Steam</strong> above to manage your configuration.
            </div>
          </div>
        )}

        {/* Master Enabled above tabs */}
        <div className={styles.formRow} style={{ marginBottom: '0.85rem' }}>
          {schemaProperties.Enabled && (
            <div 
              className={`${styles.formGroup} ${styles.checkboxGroup}`} 
              onClick={() => updateConfig('Enabled', !config.Enabled)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  updateConfig('Enabled', !config.Enabled);
                }
              }}
              style={{ width: '100%', marginBottom: 0 }}
              role="checkbox"
              aria-checked={config.Enabled}
              tabIndex={0}
            >
              <input type="checkbox" checked={config.Enabled} tabIndex={-1} readOnly />
              <span className={styles.checkboxText}>Master Enabled</span>
            </div>
          )}
        </div>

        {/* Render settings only when master is active */}
        {config.Enabled && (
          <>
            {/* Sub-tabs Selector */}
            <div className={styles.subTabs}>
              <button 
                type="button" 
                className={`${styles.subTabBtn} ${subTab === 'General' ? styles.active : ''}`}
                onClick={() => setSubTab('General')}
              >
                General Settings
              </button>
              <button 
                type="button" 
                className={`${styles.subTabBtn} ${subTab === 'Style' ? styles.active : ''}`}
                onClick={() => setSubTab('Style')}
              >
                Style Customization
              </button>
            </div>

            {subTab === 'General' ? (
              <GeneralTab 
                config={config} 
                updateConfig={updateConfig} 
                updateKeyBind={updateKeyBind} 
                schemaProperties={schemaProperties} 
              />
            ) : (
              <StyleTab 
                config={config} 
                updateConfig={updateConfig} 
                schemaProperties={schemaProperties} 
              />
            )}
          </>
        )}
      </div>

      <div className={styles.previewContainer}>
        <AccessoryPreview config={config} updateConfig={updateConfig} />
        
        <DownloadCard 
          styles={styles}
          user={user}
          onSave={saveToCloud}
          isSaving={isSaving}
        />
      </div>

      <ChangelogView 
        changelogData={changelogData} 
        isOpen={showChangelog} 
        onClose={() => setShowChangelog(false)} 
      />
    </>
  );
}
