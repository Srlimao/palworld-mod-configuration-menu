import { useState, useEffect } from 'react';
import DownloadCard from '../../components/shared/DownloadCard/DownloadCard';
import HUDPreview from './components/HUDPreview';
import GlobalTab from './components/GlobalTab';
import SectionTab from './components/SectionTab';
import ChangelogView from '../changelog/ChangelogView';
import styles from './styles/hud.module.css';
import { DEFAULT_CONFIG, normalizeConfig } from './utils/hudConfigHelpers';
import schemaData from './utils/HUDLocator.schema.json';
export default function HUDLocatorConfig({ initialConfig, changelogData, user, onShowToast }) {
  const [config, setConfig] = useState(() => {
    if (initialConfig && (initialConfig.Global || initialConfig.Players || initialConfig.Relics)) {
      return normalizeConfig(initialConfig);
    }
    return DEFAULT_CONFIG;
  });
  const [activeTab, setActiveTab] = useState('Global');
  const [showChangelog, setShowChangelog] = useState(false);
  const [hasUpdateAlert, setHasUpdateAlert] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (changelogData?.version) {
      const lastRead = localStorage.getItem('mcm_read_version_HUDLocator');
      setHasUpdateAlert(!lastRead || lastRead !== changelogData.version);
    }
  }, [changelogData]);

  useEffect(() => {
    if (user) {
      fetch('/api/config/getMyConfig?mod=HUDLocator')
        .then(res => res.json())
        .then(data => {
          if (!data.error) {
            setConfig(normalizeConfig(data));
          }
        })
        .catch(err => console.error("Failed to load config from server:", err));
    }
  }, [user]);

  useEffect(() => {
    if (!config.Global.Enabled && activeTab !== 'Global') {
      setActiveTab('Global');
    }
  }, [config.Global.Enabled, activeTab]);

  const openChangelog = () => {
    setShowChangelog(true);
    if (hasUpdateAlert && changelogData?.version) {
      setHasUpdateAlert(false);
      localStorage.setItem('mcm_read_version_HUDLocator', changelogData.version);
    }
  };

  const saveToCloud = async () => {
    setIsSaving(true);
    try {
      const res = await fetch('/api/config/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mod: 'HUDLocator', config })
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

  const updateSectionConfig = (section, key, value) => {
    setConfig(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: value
      }
    }));
  };

  const updateStyleConfig = (section, key, value) => {
    setConfig(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        Style: {
          ...prev[section].Style,
          [key]: value
        }
      }
    }));
  };

  return (
    <>
      <div className={styles.panel}>
        <div className={styles.panelTitle}>
          <span>⚙️ HUD Locator Settings</span>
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

        <div className={styles.tabs}>
          {Object.keys(schemaData.schema)
            .filter(tab => config.Global.Enabled || tab === 'Global')
            .map(tab => {
              const section = config[tab];
              const isEnabled = tab === 'Global' 
                ? config.Global.Enabled 
                : section?.Filter !== undefined 
                  ? section.Filter !== 'None' 
                  : (section?.Enabled ?? false);
              const tabIcons = {
                Global: '🌐',
                Players: '👥',
                Relics: '🔥',
                Chests: '📦',
                Eggs: '🥚',
                Caves: '🪨',
                Loot: '💎',
                Notes: '📜'
              };
              return (
                <button 
                  key={tab}
                  className={`${styles.tabBtn} ${activeTab === tab ? styles.active : ''} ${!isEnabled ? styles.disabledTab : ''}`}
                  onClick={() => setActiveTab(tab)}
                >
                  <span className={styles.tabContent}>
                    <span>{tabIcons[tab] || '⚙️'}</span>
                    <span>{tab}</span>
                    <span className={`${styles.statusDot} ${isEnabled ? styles.statusEnabled : styles.statusDisabled}`} />
                  </span>
                </button>
              );
            })}
        </div>

        {activeTab === 'Global' ? (
          <GlobalTab config={config} updateSectionConfig={updateSectionConfig} />
        ) : (
          <SectionTab 
            key={activeTab}
            activeTab={activeTab} 
            config={config} 
            updateSectionConfig={updateSectionConfig} 
            updateStyleConfig={updateStyleConfig} 
          />
        )}
      </div>

      <div className={styles.previewContainer}>
        <HUDPreview config={config} />
        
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
