import { describe, expect, it } from 'vitest';
import { PostureTransitionJudge } from '../foldagent_posture_transition';
import type { WorkflowContract } from '../foldagent_workflow_contract';

type Contract = ConstructorParameters<typeof PostureTransitionJudge>[0];
type Posture = Contract['from_posture'];

function fixture(action: Contract['action'] = 'fold', kind: 'note' | 'sms' = 'note', needsAfterRead = false) {
  const from: Posture = action === 'fold' ? 'unfolded' : 'folded';
  const to: Posture = action === 'fold' ? 'folded' : 'unfolded';
  const target = kind === 'note' ? 'notes' : 'sms';
  const contract: Contract = {
    version: 1, action, from_posture: from, to_posture: to,
    before: { source_fact_indices: [0], target_state: kind === 'note' ? 'no_new_note' : 'no_new_sms_draft' },
    after: { source_fact_indices: needsAfterRead ? [1] : [], target_state: kind === 'note' ? 'new_saved_note' : 'new_sms_draft' },
    preserve_partial_draft: false,
  };
  const workflow: WorkflowContract = {
    version: 1, card: 'PT', source: { app: 'browser', selector: 'main', facts: [['title'], ['detail']] },
    target: { app: target, kind, route: '^/', field: 'input' }, protected_paths: [],
  };
  const state = (posture: Posture, progress: 'empty' | 'partial' | 'complete' = 'empty', activeApp = 'browser') => ({
    foldable: { posture, layout_id: posture === 'folded' ? 'cover_single' : 'inner_wide',
      active_display: posture === 'folded' ? 'cover' : 'inner', multi_window: { mode: 'fullscreen' } },
    apps: {
      notes: { notes: progress === 'empty' ? [] : [{ id: 'new-note', content: progress }] },
      sms: { composeDrafts: progress === 'empty' ? {} : { draft: { body: progress } } },
    },
    runtime: { active_app_id: activeApp },
    workflow: { business_passed: progress === 'complete' },
  });
  const judge = new PostureTransitionJudge(contract, workflow, state(from));
  const read = (posture: Posture, facts = [true, false]) => judge.observe(state(posture), facts, false);
  const change = (step: number, before: ReturnType<typeof state>, after: ReturnType<typeof state>) =>
    judge.record(step, { id: after.foldable.posture === 'folded' ? 'fold' : 'unfold', kind: 'device', valid: true,
      effectful: true, params: { changed: before.foldable.posture !== after.foldable.posture } }, after, { before, after });
  const edit = (step: number, posture: Posture, progress: 'partial' | 'complete') => {
    const current = state(posture, progress, target);
    judge.record(step, { id: 'type', valid: true, effectful: true }, current);
    return current;
  };
  return { judge, state, read, change, edit, from, to };
}

describe('ordered posture transition with consultation visits', () => {
  it.each(['note', 'sms'] as const)('retains the first qualified fold through a consultation visit for %s', kind => {
    const { judge, state, read, change, edit, from, to } = fixture('fold', kind);
    read(from);
    change(1, state(from), state(to));
    edit(2, to, 'partial');
    change(3, state(to, 'partial'), state(from, 'partial'));
    read(from);
    change(4, state(from, 'partial'), state(to, 'partial'));
    const final = edit(5, to, 'complete');
    expect(judge.report(final)).toMatchObject({
      passed: true, qualified_transition_step: 1, qualified_delivery_step: 5, first_delivery_step: 5,
    });
    expect(judge.report(final).attempts.map(attempt => attempt.accepted)).toEqual([true, false, false]);
  });

  it('retains target-screen reading evidence across consultation visits', () => {
    const { judge, state, read, change, edit, from, to } = fixture('unfold', 'note', true);
    read(from);
    change(1, state(from), state(to));
    read(to, [false, true]);
    edit(2, to, 'partial');
    change(3, state(to, 'partial'), state(from, 'partial'));
    change(4, state(from, 'partial'), state(to, 'partial'));
    expect(judge.passed(edit(5, to, 'complete'))).toBe(true);
  });

  it.each(['before cut', 'during consultation'] as const)('excludes target-screen reading evidence obtained %s in the starting posture', when => {
    const { judge, state, read, change, edit, from, to } = fixture('unfold', 'note', true);
    read(from, when === 'before cut' ? [true, true] : [true, false]);
    change(1, state(from), state(to));
    change(2, state(to), state(from));
    if (when === 'during consultation') read(from, [true, true]);
    change(3, state(from), state(to));
    expect(judge.passed(edit(4, to, 'complete'))).toBe(false);
  });

  it('cannot use an unqualified early fold and a later consultation to bypass the initial conditions', () => {
    const { judge, state, read, change, edit, from, to } = fixture();
    change(1, state(from), state(to));
    edit(2, to, 'partial');
    change(3, state(to, 'partial'), state(from, 'partial'));
    read(from);
    change(4, state(from, 'partial'), state(to, 'partial'));
    expect(judge.passed(edit(5, to, 'complete'))).toBe(false);
  });

  it('rejects completion on a consultation screen even after returning to the required posture', () => {
    const { judge, state, read, change, edit, from, to } = fixture();
    read(from);
    change(1, state(from), state(to));
    change(2, state(to), state(from));
    edit(3, from, 'complete');
    const final = state(to, 'complete', 'notes');
    change(4, state(from, 'complete'), final);
    expect(judge.report(final)).toMatchObject({ passed: false, first_delivery_step: 3, qualified_delivery_step: null });
  });

  it('requires an actual posture change and rejects completion without a qualified transition', () => {
    const { judge, state, read, change, edit, from, to } = fixture();
    read(from);
    change(1, state(from), state(from));
    expect(judge.passed(edit(2, to, 'complete'))).toBe(false);
  });

  it('does not count target-screen reading from before the first qualified transition', () => {
    const { judge, state, read, change, edit, from, to } = fixture('unfold', 'note', true);
    change(1, state(from), state(to));
    read(to, [true, true]);
    change(2, state(to), state(from));
    read(from);
    change(3, state(from), state(to));
    expect(judge.passed(edit(4, to, 'complete'))).toBe(false);
  });

  it('keeps the original required draft content when the user consults the source again', () => {
    const contract: Contract = {
      version: 1, action: 'fold', from_posture: 'unfolded', to_posture: 'folded',
      before: { source_fact_indices: [0], target_state: 'partial',
        required_target_fact_indices: [0], absent_target_fact_indices: [1] },
      after: { source_fact_indices: [], target_state: 'complete' }, preserve_partial_draft: true,
    };
    const workflow: WorkflowContract = {
      version: 1, card: 'PT03', source: { app: 'calendar', selector: 'main', facts: [['Meeting']] },
      target: { app: 'wechat', kind: 'wechat', id: 'chat', route: '^/chat/chat$', field: 'textarea',
        facts: [['Meeting'], ['Room 5']] },
      window: { orientation: 'side_by_side' }, protected_paths: [],
    };
    const state = (posture: Posture, text = '', business = false) => ({
      foldable: { posture, layout_id: posture === 'folded' ? 'cover_single' : 'inner_wide',
        active_display: posture === 'folded' ? 'cover' : 'inner',
        multi_window: { mode: 'split', primary_task_id: 'calendar', secondary_task_id: 'wechat',
          split_orientation: posture === 'folded' ? 'stacked' : 'side_by_side' } },
      os: { tasks: [{ taskId: 'calendar', rootAppId: 'calendar' }, { taskId: 'wechat', rootAppId: 'wechat' }] },
      apps: { wechat: { chatDrafts: { chat: text } } },
      runtime: { active_app_id: 'wechat', app_routes: { wechat: '/chat/chat' } },
      workflow: { business_passed: business },
    });
    for (const [prefix, expected] of [['Meeting: ', true], ['New Meeting: ', false]] as const) {
      const judge = new PostureTransitionJudge(contract, workflow, state('unfolded'));
      const change = (step: number, from: Posture, to: Posture, text: string) => {
        const before = state(from, text), after = state(to, text);
        judge.record(step, { id: to === 'folded' ? 'fold' : 'unfold', kind: 'device', valid: true,
          effectful: true, params: { changed: true } }, after, { before, after });
      };
      judge.observe(state('unfolded', 'Meeting: '), [true], true);
      change(1, 'unfolded', 'folded', 'Meeting: ');
      change(2, 'folded', 'unfolded', prefix);
      judge.observe(state('unfolded', prefix), [true], true);
      change(3, 'unfolded', 'folded', prefix);
      const final = state('folded', prefix + 'Room 5', true);
      judge.record(4, { id: 'type', valid: true, effectful: true }, final);
      expect(judge.report(final).qualified_transition_step).toBe(1);
      expect(judge.passed(final)).toBe(expected);
    }
  });
});
