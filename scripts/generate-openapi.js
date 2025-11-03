import fs from 'fs';
import yaml from 'js-yaml';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

try {
  const yamlFile = fs.readFileSync(path.join(__dirname, '../openapi.yaml'), 'utf8');
  const json = yaml.load(yamlFile);
  
  fs.writeFileSync(
    path.join(__dirname, '../openapi.json'),
    JSON.stringify(json, null, 2)
  );
  
  console.log('OpenAPI JSON generated successfully');
} catch (error) {
  console.error('Error generating OpenAPI JSON:', error);
  process.exit(1);
}

