import fs from 'fs';
import path from 'path';
import https from 'https';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper to determine the Palword mods directory path
export function getModsDirectory() {
  const relativePath = path.resolve(__dirname, '../../Palword');
  if (fs.existsSync(relativePath) && fs.statSync(relativePath).isDirectory()) {
    return relativePath;
  }
  const absolutePath = 'D:\\Mods\\Palword';
  if (fs.existsSync(absolutePath) && fs.statSync(absolutePath).isDirectory()) {
    return absolutePath;
  }
  throw new Error(`Could not find Palword mods directory. Checked relative path (${relativePath}) and absolute path (${absolutePath}).`);
}

// Scrapes the Steam Workshop changelog page for a published file ID
export function fetchSteamChangelog(publishedFileId) {
  return new Promise((resolve, reject) => {
    const url = `https://steamcommunity.com/sharedfiles/filedetails/changelog/${publishedFileId}`;
    https.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        const entries = [];
        const parts = data.split('class="detailBox workshopAnnouncement noFooter changeLogCtn"');
        
        for (let i = 1; i < parts.length; i++) {
          const part = parts[i];
          const headlineMatch = part.match(/<div class="changelog headline">[\s\S]*?Update:\s*([\s\S]*?)\s*<\/div>/i);
          const date = headlineMatch ? headlineMatch[1].trim() : '';

          const pRegex = /<p id="\d+">([\s\S]*?)<\/p>/gi;
          let pMatch;
          const paragraphs = [];
          while ((pMatch = pRegex.exec(part)) !== null) {
            let text = pMatch[1]
              .replace(/&quot;/g, '"')
              .replace(/&amp;/g, '&')
              .replace(/&lt;/g, '<')
              .replace(/&gt;/g, '>')
              .trim();
            paragraphs.push(text);
          }
          
          if (date && paragraphs.length > 0) {
            entries.push({
              date,
              changes: paragraphs
            });
          }
        }
        resolve(entries);
      });
    }).on('error', reject);
  });
}

// Scans D:\Mods\Palword for mods and fetches their changelogs
function getSteamWorkshopVersion(publishedFileId) {
  const paths = [
    `C:\\Program Files (x86)\\Steam\\steamapps\\workshop\\content\\1623730\\${publishedFileId}\\Info.json`,
    `D:\\SteamLibrary\\steamapps\\workshop\\content\\1623730\\${publishedFileId}\\Info.json`,
    `C:\\Program Files\\Steam\\steamapps\\workshop\\content\\1623730\\${publishedFileId}\\Info.json`
  ];
  for (const p of paths) {
    if (fs.existsSync(p)) {
      try {
        const info = JSON.parse(fs.readFileSync(p, 'utf-8'));
        if (info.Version) return info.Version;
      } catch (e) {
        // ignore parse error
      }
    }
  }
  return null;
}

// Scans D:\Mods\Palword for mods and fetches their changelogs
export async function getChangelogs() {
  const modsDir = getModsDirectory();
  const files = fs.readdirSync(modsDir);
  const changelogs = {};

  for (const filename of files) {
    const fullPath = path.join(modsDir, filename);
    if (fs.statSync(fullPath).isDirectory()) {
      const workshopJsonPath = path.join(fullPath, '.workshop.json');
      const infoJsonPath = path.join(fullPath, 'Info.json');

      if (fs.existsSync(workshopJsonPath)) {
        try {
          const workshopJson = JSON.parse(fs.readFileSync(workshopJsonPath, 'utf-8'));
          const publishedFileId = workshopJson.publishedfileid;
          
          if (publishedFileId) {
            let modName = filename;
            const steamVersion = getSteamWorkshopVersion(publishedFileId);
            let version = steamVersion || workshopJson.last_published_version || '1.0.0';

            // Try to load additional info from Info.json
            if (fs.existsSync(infoJsonPath)) {
              try {
                const infoJson = JSON.parse(fs.readFileSync(infoJsonPath, 'utf-8'));
                modName = infoJson.ModName || modName;
                if (!steamVersion) {
                  version = infoJson.Version || version;
                }
              } catch (e) {
                // Ignore parsing errors for Info.json
              }
            }

            const entries = await fetchSteamChangelog(publishedFileId);

            changelogs[filename] = {
              id: filename,
              name: modName,
              version: version,
              publishedFileId: publishedFileId,
              entries: entries
            };
          }
        } catch (err) {
          console.error(`Failed to process changelog for ${filename}:`, err);
        }
      }
    }
  }

  return changelogs;
}
