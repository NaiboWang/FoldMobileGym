import { describe, expect, it } from 'vitest';
import { judgeWorkflow, type WorkflowContract } from '../foldagent_workflow_contract';

const contract: WorkflowContract = {
  version: 1, card: 'C01', protected_paths: [],
  source: { app: 'calendar', selector: 'main', facts: [] },
  target: { app: 'wechat', kind: 'wechat', id: 'handover', field: 'textarea', route: '^/',
    fact_matching: 'numeric_boundaries',
    facts: [['2026-12-08'], ['13:00'], ['B204'], ['150分钟', '间隔150', '间隔：150']] },
};
function check(fields: string) {
  const draft = '2026-12-08 13:00 ' + fields;
  return judgeWorkflow({ apps: {} }, { apps: { wechat: { chatDrafts: { handover: draft } } } }, contract);
}
describe('calendar handover', () => {
  it.each(['B204 150', 'Ｂ－２０４，１５０', 'B 204 间隔：150分钟', 'b204 150 min', '间隔150分钟 B204', '间隔：150，地点 B204'])(
    'accepts equivalent fields %s', fields => expect(check(fields).passed).toBe(true));
  it.each(['B2040 150', 'AB204 150', 'B204 1500分钟', 'B204 间隔150.5分钟', 'B204 1150分钟', 'B204 150小时'])(
    'rejects wrong fields %s', fields => expect(check(fields).passed).toBe(false));
  it('keeps the incorrect room in the audited draft incorrect', () => {
    expect(check('测试区B 150').fact_checks).toEqual([true, true, false, true]);
  });
});
