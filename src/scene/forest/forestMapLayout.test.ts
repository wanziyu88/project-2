import { describe, expect, it } from 'vitest';
import { createForestFixtures } from './forestFixtures';
import { reconcileForestMap, presentForestMap } from './forestMapLayout';
import { buildMapPlotParts } from './forestAssets';

describe('continuous forest map', () => {
  it('preserves history and maintains a connected unique layout', () => {
    const records = createForestFixtures();
    const before = JSON.stringify(records);
    const layout = reconcileForestMap(records);
    const cells = Object.values(layout.slots);
    expect(new Set(cells.map(p => p.join(','))).size).toBe(records.length);
    for(const project of new Set(records.map(r=>r.projectId))) {
      const group=records.filter(r=>r.projectId===project).map(r=>layout.slots[r.id]);
      const seen=new Set([group[0].join(',')]);
      for(let i=0;i<group.length;i++) for(const p of group)
        if(group.some(q=>seen.has(q.join(',')) && Math.abs(q[0]-p[0])+Math.abs(q[1]-p[1])===1))seen.add(p.join(','));
      expect(seen.size).toBe(group.length);
    }
    expect(presentForestMap(records,layout).map(r=>r.id)).toEqual(records.map(r=>r.id));
    expect(JSON.stringify(records)).toBe(before);
  });
  it('keeps existing slots on append and impact edits, with 4/6/8/10/12 active cells', () => {
    const records = createForestFixtures();
    const old = reconcileForestMap(records.slice(0,6));
    const next = reconcileForestMap(records,old);
    for(const [id,p] of Object.entries(old.slots)) expect(next.slots[id]).toEqual(p);
    const record = presentForestMap(records,next)[0];
    for(const impact of [1,2,3,4,5] as const) {
      const tiles = buildMapPlotParts({...record,impact,mapEdges:undefined}).filter(p=>p.intro?.ground);
      expect(tiles).toHaveLength(12);
      expect(tiles.filter(p=>p.color!=='#B8DED5')).toHaveLength(2+impact*2);
    }
  });
});
