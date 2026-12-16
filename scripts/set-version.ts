import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

let gitTag = '';

try {
  gitTag = execSync('git describe --tags --always').toString().trim();
} catch (error: any) {
  console.error('⚠️ Git versioning is not available, skipping version update:', error.message);
  process.exit(0);
}

const version = gitTag.startsWith('v') ? gitTag.slice(1) : '0.0.0';

const envFile = '.env';
const envPath = path.resolve(envFile);

const currentContent = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
const lines = currentContent.split('\n').filter(Boolean);

const VERSION_VARIABLE = 'APP_VERSION';

const withoutVersion = lines.filter((line) => !line.startsWith(`${VERSION_VARIABLE}=`));
const updatedContent = [`${VERSION_VARIABLE}=${version}`, ...withoutVersion];

fs.writeFileSync(envPath, updatedContent.join('\n') + '\n');

console.log(`✅ Updated ${envFile} with ${VERSION_VARIABLE}=${version}`);
