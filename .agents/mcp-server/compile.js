import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getChangelogs } from './scraper.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  console.log("Fetching changelogs from Steam Workshop...");
  try {
    const data = await getChangelogs();
    const targetPath = path.resolve(__dirname, '../react-app/public/changelog.json');
    
    // Ensure target directory exists
    const dir = path.dirname(targetPath);
    if (!fs.existsSync(dir)){
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(targetPath, JSON.stringify(data, null, 2), 'utf-8');
    console.log(`Successfully compiled and exported changelogs to: ${targetPath}`);
    console.log(Object.keys(data).map(k => `  - ${k}: ${data[k].entries.length} updates found`).join('\n'));
  } catch (err) {
    console.error("Compilation failed:", err);
    process.exit(1);
  }
}

main();
