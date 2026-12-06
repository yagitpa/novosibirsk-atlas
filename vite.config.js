import {defineConfig} from 'vite';
import fs from 'node:fs/promises';
const mapFiles = [
  'novosibirsk-full.svg', 'novosibirsk-full.geojson',
  'key-objects-2026.svg', 'key-objects-2026.geojson', 'key-objects-2026.csv',
  'key-objects-osm.geojson', 'ANALYSIS.md', 'photo-credits.json',
  'facts-and-sources.json', 'texture-credits.json', 'download-metadata.json',
];

export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 800 },
  plugins: [{
    name: 'atlas-map-deliverables',
    async closeBundle() {
      await fs.mkdir('dist/map', { recursive: true });
      await Promise.all(mapFiles.map(name => fs.copyFile(`map/${name}`, `dist/map/${name}`)));
    },
  }],
});
