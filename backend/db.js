const fs = require('fs');
const path = require('path');
const { Firestore } = require('@google-cloud/firestore');

let dbType = 'local';
let firestoreDb = null;
const DEV_DB_FILE = path.join(__dirname, '.dev_db.json');

// Initialize Firestore if environment variables indicate production or Firestore is available
if (process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.PROJECT_ID || process.env.K_SERVICE) {
  try {
    const firestoreOptions = {};
    if (process.env.PROJECT_ID) {
      firestoreOptions.projectId = process.env.PROJECT_ID;
    }
    firestoreDb = new Firestore(firestoreOptions);
    dbType = 'firestore';
    console.log('Database: Connected to Google Cloud Firestore.');
  } catch (err) {
    console.error('Failed to initialize Firestore, falling back to local database file:', err);
  }
} else {
  console.log('Database: Using local JSON file-based database for development.');
}

// Local File Database helper functions
function readLocalDb() {
  if (!fs.existsSync(DEV_DB_FILE)) {
    return {};
  }
  try {
    const rawData = fs.readFileSync(DEV_DB_FILE, 'utf8');
    return JSON.parse(rawData);
  } catch (e) {
    console.error('Failed to parse local database file, returning empty database:', e);
    return {};
  }
}

function writeLocalDb(data) {
  try {
    fs.writeFileSync(DEV_DB_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (e) {
    console.error('Failed to write to local database file:', e);
  }
}

/**
 * Retrieves the configuration for a given userId and modName.
 * @param {string} userId
 * @param {string} modName
 * @returns {Promise<object|null>}
 */
async function getConfig(userId, modName) {
  if (dbType === 'firestore') {
    const docRef = firestoreDb.collection('user_configs').doc(`${userId}_${modName}`);
    const doc = await docRef.get();
    if (!doc.exists) {
      return null;
    }
    return doc.data().config || null;
  } else {
    const db = readLocalDb();
    const key = `${userId}_${modName}`;
    return db[key]?.config || null;
  }
}

/**
 * Saves the configuration for a given userId and modName.
 * @param {string} userId
 * @param {string} modName
 * @param {object} config
 * @returns {Promise<boolean>}
 */
async function saveConfig(userId, modName, config) {
  if (dbType === 'firestore') {
    const docRef = firestoreDb.collection('user_configs').doc(`${userId}_${modName}`);
    await docRef.set({
      userId,
      mod: modName,
      config,
      updatedAt: new Date().toISOString()
    });
    return true;
  } else {
    const db = readLocalDb();
    const key = `${userId}_${modName}`;
    db[key] = {
      userId,
      mod: modName,
      config,
      updatedAt: new Date().toISOString()
    };
    writeLocalDb(db);
    return true;
  }
}

module.exports = {
  getConfig,
  saveConfig,
  dbType
};
