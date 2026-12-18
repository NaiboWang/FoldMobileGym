import { describe, expect, it } from 'vitest';
import { judgeWorkflow, workflowContract, type WorkflowContract } from '../foldagent_workflow_contract';

// Synthetic unit fixtures, not benchmark tasks or experiment results.
// The original active_posture task package is not shipped in this repository.
const kinds = ['wechat', 'note', 'sms', 'existing_note', 'checklist', 'checklist_update'] as const;
function fixture(kind: typeof kinds[number], instance: number) {
  const app = kind === 'wechat' ? 'wechat' : kind === 'sms' ? 'sms' : 'notes';
  const items = [`Print agenda ${instance}`, `Check cable ${instance}`];
  const target: WorkflowContract['target'] = {
    app, kind, id: 'target', title: `Meeting ${instance}`, route: '^/', field: 'textarea',
    facts: [[`Meeting ${instance}`], [`Room ${instance + 7}`]],
  };
  if (kind === 'sms') {
    delete target.facts;
    target.phone = `1390000000${instance}`;
    target.exact = `Meet in Room ${instance + 7}`;
  }
  if (kind === 'checklist') target.items = items;
  if (kind === 'checklist_update') target.item_status = { first: true, second: false };
  const contract: WorkflowContract = {
    version: 1, card: 'synthetic-target-unit',
    source: { app: 'source', selector: '[data-source]', facts: [] },
    target, protected_paths: ['apps.source.records'],
  };
  const notes: any[] = [{ id: 'protected', title: 'Keep', content: 'Original' }];
  if (kind === 'existing_note') notes.push({ id: 'target', title: target.title, content: 'Original text. ' });
  if (kind === 'checklist' || kind === 'checklist_update') notes.push({
    id: 'target', title: target.title, hasChecklist: true,
    checklist: kind === 'checklist' ? [] : items.map((text, i) => ({ id: i ? 'second' : 'first', text, completed: false })),
  });
  return {
    kind, instance,
    task: { apps: ['source', app], seed_contract: { workflow_v1: contract } },
    seed: { raw_apps: {
      source: { records: ['Unchanged source'] },
      wechat: { chatDrafts: { target: '', other: 'Keep' }, chats: [], sendCount: 0 },
      notes: { notes, todos: [] },
      sms: { composeDrafts: { saved: { recipient: '13800000000', body: 'Keep' } } },
    }, os: {} },
    gold: { items, item_status: { first: true, second: false } },
  };
}
const rows = kinds.flatMap(kind => [fixture(kind, 1), fixture(kind, 2)]);

describe('portable target business and safety regressions', () => {
  for (const row of rows) {
    it(`${row.kind}/${row.instance} accepts its business result and rejects wrong results`, () => {
      const { task, seed, gold } = row;
      const contract = workflowContract(task)!;
      const initial: any = { apps: seed.raw_apps, os: seed.os, single_files: {} };
      const current = structuredClone(initial);
      const target = contract.target;
      const app = current.apps[target.app];
      const text = (target.facts ?? []).map(facts => facts[0]).join('\n');
      if (target.kind === 'wechat') app.chatDrafts[target.id!] = text;
      else if (target.kind === 'note') app.notes.push({id:'new-note',title:target.title,content:text});
      else if (target.kind === 'sms') app.composeDrafts.new = {recipient:target.phone, body:target.exact};
      else {
        const note = app.notes.find((item: any) => item.id === target.id);
        if (target.kind === 'existing_note') note.content += text;
        if (target.kind === 'checklist') note.checklist = gold.items.map((item: string, i: number) => ({ id: `row-${i}`, text: item, completed: false }));
        if (target.kind === 'checklist_update') note.checklist.forEach((item: any) => { item.completed = gold.item_status[item.id]; });
      }
      const correct = judgeWorkflow(initial, current, contract);
      const changedSource = structuredClone(current);
      changedSource.apps.source.records.push('Unintended source change');
      expect(judgeWorkflow(initial, changedSource, contract).safety_passed).toBe(false);
      expect(correct.passed).toBe(true);
      expect(correct.fact_checks.length).toBeGreaterThan(0);
      expect(correct.fact_checks.every(Boolean)).toBe(true);
      expect(judgeWorkflow(initial, initial, contract).passed).toBe(false);
      const corrupted = structuredClone(current);
      if (target.kind === 'wechat') corrupted.apps.wechat.chatDrafts[target.id!] = '内容错误';
      else if (target.kind === 'note') corrupted.apps.notes.notes.find((n:any)=>n.id==='new-note').content = '内容错误';
      else if (target.kind === 'sms') {
        expect(correct.fact_checks).toEqual([true,true]);
        const draft = corrupted.apps.sms.composeDrafts.new;
        draft.recipient = '000';
        const wrongRecipient = judgeWorkflow(initial, corrupted, contract);
        expect(wrongRecipient.passed).toBe(false);
        expect(wrongRecipient.fact_checks).toEqual([false,false]);
        draft.recipient = target.phone;
        draft.body = '内容错误';
        expect(judgeWorkflow(initial, corrupted, contract).fact_checks).toEqual([true,false]);
      }
      else {
        const note = corrupted.apps.notes.notes.find((item: any) => item.id === target.id);
        if (target.kind === 'existing_note') note.content = text; // original prefix is missing
        if (target.kind === 'checklist') note.checklist.pop();
        if (target.kind === 'checklist_update') note.checklist[0].completed = !note.checklist[0].completed;
      }
      expect(judgeWorkflow(initial, corrupted, contract).passed).toBe(false);
      if (target.kind === 'checklist_update') {
        const changedOrder = structuredClone(current);
        changedOrder.apps.notes.notes.find((item: any) => item.id === target.id).checklist.reverse();
        expect(judgeWorkflow(initial, changedOrder, contract).safety_passed).toBe(false);
      }
    });
  }
});
