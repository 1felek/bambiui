import { readFileSync } from 'node:fs';

// Frozen browser keys and synthetic legacy bytes, not the retired models or recovery's selector.
export const keys = Object.freeze({
  systems: 'bambiui.systems.v1',
  mirror: 'bambiui.design-system.v1',
  index: 'bambiui.composer.projects.v1',
  documents: 'bambiui.composer.document.v1.',
  pageEditor: 'bambiui.examples.page-editor.bundle.v1',
  roadmap: 'bambiui.roadmap-submissions.v1',
});

const savedPage = readFileSync(new URL('../app/studio/compatibility/saved-page.fixture.json', import.meta.url), 'utf8');
const { designSystem } = JSON.parse(savedPage);
const docKey = id => keys.documents + id;
const system = name => ({ ...designSystem, name });
const raw = value => ` \t${JSON.stringify(value, null, 2)}\n\t `;
const project = (id, systemId) => raw({
  version: 1, revision: 7, document: { version: 1, id, systemId, name: 'Synthetic project — İğne 🦌 " \\', pages: [] },
});
export const roadmapCanary = 'QA roadmap canary — keep out of recovery';

export function recoveryFixture({ damaged = false } = {}) {
  return {
    [keys.systems]: raw({ version: damaged ? 99 : 1, activeId: 'qa-active', systems: [
      { id: 'qa-active', system: system('Synthetic active — 雪') },
      { id: 'qa-inactive', system: system('Synthetic inactive — 🦌') },
    ] }),
    [keys.mirror]: damaged ? '\n{"invalid mirror": "雪 🦌",\t' : raw(system('Synthetic stale mirror — İğne')),
    [keys.index]: damaged ? '\t{ malformed index 🦌\n' : raw({ version: 1, activeProjectId: 'active', projectIds: ['active', 'inactive', 'missing', 'future'] }),
    [docKey('active')]: project('active', 'qa-active'),
    [docKey('inactive')]: project('inactive', 'qa-inactive'),
    [docKey('orphan')]: project('orphan', 'qa-missing-system'),
    [docKey('broken-orphan')]: ' \n{"broken":"İğne 🦌", "unfinished":\t',
    [docKey('empty-orphan')]: '',
    [docKey('future')]: raw({ version: 99, revision: 17, document: { future: '雪' } }),
    [keys.pageEditor]: savedPage,
    [keys.roadmap]: raw([{ id: 'system-only-canary', title: roadmapCanary, detail: 'Synthetic local suggestion', kind: 'feature', column: 'new', local: true }]),
    'another-app.private': 'PRIVATE-CANARY-must-not-export',
    [keys.index + '.private']: 'PRIVATE-INDEX-NEAR-MATCH',
    [keys.documents]: 'PRIVATE-EMPTY-SUFFIX',
    [keys.systems + '.private']: 'PRIVATE-SYSTEM-NEAR-MATCH',
  };
}

// Enumerate the expected keys independently of any production allowlist or prefix test.
const exportedKeys = [keys.systems, keys.mirror, keys.index, keys.pageEditor,
  ...['active', 'inactive', 'orphan', 'broken-orphan', 'empty-orphan', 'future'].map(docKey)].sort();

export function recoveryRecords(entries) {
  return exportedKeys.map(key => ({ key, raw: entries[key] }));
}
