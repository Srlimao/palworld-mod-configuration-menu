export default function DownloadCard({ styles, user, onSave, isSaving }) {
  return (
    <div className={`${styles.panel} ${styles.actions}`}>
      {user ? (
        <button
          className={`${styles.btn} ${styles.btnPrimary}`}
          onClick={onSave}
          disabled={isSaving}
          aria-busy={isSaving}
          style={isSaving ? { opacity: 0.7, cursor: 'not-allowed' } : {}}
        >
          {isSaving ? '⏳ Saving...' : '☁️ Save to Cloud'}
        </button>
      ) : (
        <button className={`${styles.btn} ${styles.btnPrimary}`} disabled style={{ opacity: 0.5, cursor: 'not-allowed' }}>
          🔒 Login to Save
        </button>
      )}
      <div className="reload-tip">
        💡 Your config will be automatically synced when you launch the game.
      </div>
    </div>
  );
}
