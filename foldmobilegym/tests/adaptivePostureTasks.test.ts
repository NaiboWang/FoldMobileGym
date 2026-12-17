import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { judgeWorkflow, workflowContract } from '../foldagent_workflow_contract';

const root = resolve(import.meta.dirname, '../..');
const read = (file: string) => JSON.parse(readFileSync(resolve(root, file), 'utf8'));
const rows = read('tasks/active_posture/adaptive_manifest.json').tasks;

describe('adaptive posture task fixtures', () => {
  for (const row of rows.filter((r: any) => ['B','C'].includes(r.group) && !r.design_card.endsWith('05'))) {
    it(`${row.design_card}/${row.instance} accepts its business result and rejects wrong results`, () => {
      const task = read(row.task), seed = read(row.seed), gold = read(row.gold);
      const contract = workflowContract(task)!;
      const initial = { apps: seed.raw_apps, os: seed.os, single_files: {} };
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
