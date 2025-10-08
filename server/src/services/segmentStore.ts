import { join } from 'node:path';
import { stat } from 'node:fs/promises';
import { ensureDir, readJson, writeJson } from '../utils/fsHelpers';
import { config } from '../config';
import type { SegmentManifest } from './segmentRenderer';

const SEGMENTS_ROOT = join(config.dataRoot, 'segments');

export const segmentPaths = {
  root: SEGMENTS_ROOT,
  manifest: (id: string) => join(SEGMENTS_ROOT, id, 'manifest.json'),
  file: (id: string, filename: string) => join(SEGMENTS_ROOT, id, filename)
};

export class SegmentStore {
  async init(): Promise<void> {
    await ensureDir(SEGMENTS_ROOT);
  }

  async save(manifest: SegmentManifest): Promise<void> {
    await ensureDir(join(SEGMENTS_ROOT, manifest.id));
    await writeJson(segmentPaths.manifest(manifest.id), manifest);
  }

  async get(id: string): Promise<SegmentManifest | undefined> {
    return readJson<SegmentManifest>(segmentPaths.manifest(id));
  }

  async exists(id: string, filename: string): Promise<boolean> {
    try {
      await stat(segmentPaths.file(id, filename));
      return true;
    } catch {
      return false;
    }
  }
}

