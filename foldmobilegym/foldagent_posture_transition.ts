import { includesWorkflowFacts, workflowDraftText, workflowWindowMatches, type WorkflowContract } from './foldagent_workflow_contract';

type Snapshot = Record<string, any>;
type Posture = 'folded' | 'unfolded';
type TargetState = 'empty' | 'partial' | 'no_new_note' | 'empty_checklist' | 'no_new_sms_draft' | 'empty_calendar_note';
type Contract = {
  version: 1;
  action: 'fold' | 'unfold';
  from_posture: Posture;
  to_posture: Posture;
  before: { source_fact_indices: number[]; target_state: TargetState;
    required_target_fact_indices?: number[]; absent_target_fact_indices?: number[] };
  after: { source_fact_indices: number[]; target_state: string };
  preserve_partial_draft: boolean;
};

const states: Partial<Record<WorkflowContract['target']['kind'], { before: string[]; after: string }>> = {
  wechat: { before: ['empty', 'partial'], after: 'complete' },
  note: { before: ['no_new_note'], after: 'new_saved_note' },
  checklist: { before: ['empty_checklist'], after: 'populated_unchecked_checklist' },
  sms: { before: ['no_new_sms_draft'], after: 'new_sms_draft' },
  calendar: { before: ['empty_calendar_note'], after: 'saved_calendar_note' },
};
const layouts = { folded: 'cover_single', unfolded: 'inner_wide' };
const displays = { folded: 'cover', unfolded: 'inner' };

export function postureTransitionContract(task: Snapshot, workflow: WorkflowContract | null): Contract | null {
  const contract: Contract | undefined = task.seed_contract?.posture_transition_v1;
  const profile = task.metadata?.benchmark_profile === 'posture_transition_v1';
  if (!profile && !contract) return null;
  const fail = () => { throw Error('Invalid posture_transition_v1 task contract'); };
  if (!profile || !contract || !workflow) return fail();
  const target = states[workflow.target.kind];
  const w = task.initial_window;
  const from = contract.action === 'unfold' ? 'folded' : 'unfolded';
  const to = from === 'folded' ? 'unfolded' : 'folded';
  const rule = task.evaluator.success_all.some((item: Snapshot) =>
    item.path === 'workflow.posture_transition_passed' && item.op === 'eq' && item.value === true);
  const validIndices = (indices: unknown, count: number): indices is number[] => Array.isArray(indices)
    && indices.every(index => Number.isInteger(index) && index >= 0 && index < count)
    && new Set(indices).size === indices.length;
  const required = contract.before?.required_target_fact_indices ?? [];
  const absent = contract.before?.absent_target_fact_indices ?? [];
  const partial = contract.before?.target_state === 'partial';
  const facts = workflow.target.facts?.length ?? 0;
  if (contract.version !== 1 || !['fold', 'unfold'].includes(contract.action)
    || contract.from_posture !== from || contract.to_posture !== to || w.posture !== from || w.layout !== layouts[from]
    || w.mode !== (workflow.window ? 'split' : 'fullscreen')
    || (workflow.window && (w.split_orientation !== workflow.window.orientation || workflow.window.create_split
      || workflow.window.close_source || w.split_apps?.[0] !== workflow.source.app || w.split_apps?.[1] !== workflow.target.app))
    || task.condition !== 'static' || task.event_plan.length || task.recovery || task.evaluator.must_have_events.length
    || task.evaluator.require_post_transition_action || !rule
    || !target || !target.before.includes(contract.before?.target_state) || contract.after?.target_state !== target.after
    || !validIndices(contract.before?.source_fact_indices, workflow.source.facts.length)
    || !contract.before.source_fact_indices.length
    || !validIndices(contract.after?.source_fact_indices, workflow.source.facts.length)
    || contract.preserve_partial_draft !== partial || !validIndices(required, facts) || !validIndices(absent, facts)
    || (partial ? !required.length || !absent.length || required.some(index => absent.includes(index)) : required.length || absent.length))
    return fail();
  return contract;
}

type DeviceAction = { id: string; kind?: string; params?: Snapshot; valid: boolean; terminal?: boolean; effectful: boolean };
type ActionContext = { before: Snapshot; after: Snapshot };

export class PostureTransitionJudge {
  private visit: string;
  private facts = new Set<number>();
  private afterFacts = new Set<number>();
  private candidate: { step: number; draft?: string } | null = null;
  private completion: { step: number; transitionStep: number; draft?: string } | null = null;
  private firstDelivery: number | null = null;
  private attempts: Array<{ step: number; direction: string; source_ready: boolean; target_ready: boolean; draft_retained: boolean; accepted: boolean }> = [];

  constructor(private contract: Contract, private workflow: WorkflowContract, private initial: Snapshot) {
    this.visit = contract.from_posture;
  }

  private windowMatches(state: Snapshot, posture: Posture) {
    const device = state.foldable;
    return device?.posture === posture && device.layout_id === layouts[posture] && device.active_display === displays[posture]
      && (this.workflow.window ? workflowWindowMatches(this.workflow, state)
        : device.multi_window?.mode === 'fullscreen' && !state.os?.isLauncherVisible && !state.os?.isRecentsVisible);
  }

  private targetRouteMatches(state: Snapshot) {
    return new RegExp(this.workflow.target.route).test(state.runtime?.app_routes?.[this.workflow.target.app] ?? '');
  }

  private syncVisit(posture: string) {
    if (posture === this.visit) return;
    this.visit = posture;
    this.facts.clear();
  }

  observe(state: Snapshot, sourceFacts: boolean[], split: boolean) {
    const posture = state.foldable?.posture;
    this.syncVisit(posture);
    if (posture !== this.contract.from_posture && posture !== this.contract.to_posture) return;
    if (!this.windowMatches(state, posture) || (this.workflow.window ? !split : state.runtime?.active_app_id !== this.workflow.source.app)) return;
    sourceFacts.forEach((visible, index) => {
      if (!visible) return;
      this.facts.add(index);
      if (this.candidate && posture === this.contract.to_posture) this.afterFacts.add(index);
    });
  }

  private matchesBefore(state: Snapshot) {
    const target = this.workflow.target;
    const initial = this.initial.apps?.[target.app] ?? {};
    const current = state.apps?.[target.app] ?? {};
    switch (this.contract.before.target_state) {
      case 'empty': return !workflowDraftText(current, target.id!).trim();
      case 'partial': {
        const text = workflowDraftText(current, target.id!);
        const matches = (index: number) => includesWorkflowFacts(text, [target.facts![index]], target.fact_matching === 'numeric_boundaries');
        return this.targetRouteMatches(state)
          && this.contract.before.required_target_fact_indices!.every(matches)
          && !this.contract.before.absent_target_fact_indices!.some(matches);
      }
      case 'no_new_note': {
        const original = new Set((initial.notes ?? []).map((note: Snapshot) => note.id));
        return (current.notes ?? []).every((note: Snapshot) => original.has(note.id));
      }
      case 'empty_checklist': {
        const note = current.notes?.find((item: Snapshot) => item.id === target.id);
        return note?.hasChecklist === true && Array.isArray(note.checklist) && note.checklist.length === 0;
      }
      case 'no_new_sms_draft':
        return Object.entries(current.composeDrafts ?? {}).every(([id, draft]) =>
          JSON.stringify(draft) === JSON.stringify(initial.composeDrafts?.[id]));
      case 'empty_calendar_note': {
        const event = current.events?.find((item: Snapshot) => item.id === target.id);
        return Boolean(event) && !String(event.description ?? event.note ?? '').trim();
      }
    }
  }

  record(step: number, action: DeviceAction, state: Snapshot, transition?: ActionContext) {
    const { from_posture: from, to_posture: to } = this.contract;
    if (transition) {
      const { before, after } = transition;
      const direction = `${before.foldable?.posture}->${after.foldable?.posture}`;
      if (before.workflow?.business_passed || after.workflow?.business_passed) this.firstDelivery ??= step;
      const sourceReady = this.visit === from && this.contract.before.source_fact_indices.every(index => this.facts.has(index));
      const targetReady = this.matchesBefore(before);
      const target = this.workflow.target;
      const draft = this.contract.preserve_partial_draft ? workflowDraftText(before.apps?.[target.app], target.id!) : undefined;
      const retained = draft === undefined || (this.targetRouteMatches(after)
        && draft === workflowDraftText(after.apps?.[target.app], target.id!));
      const accepted = action.valid && action.kind === 'device' && action.id === this.contract.action
        && action.params?.changed === true && this.firstDelivery === null && sourceReady && targetReady && retained
        && this.windowMatches(before, from) && this.windowMatches(after, to);
      this.syncVisit(after.foldable?.posture);
      // Once proved, a transition remains eligible across consultation visits.
      // Later visits cannot replace its initial target or retained draft.
      if (accepted && !this.candidate) this.candidate = { step, draft };
      this.attempts.push({ step, direction, source_ready: sourceReady, target_ready: targetReady, draft_retained: retained, accepted });
      return;
    }
    this.syncVisit(state.foldable?.posture);
    if (!state.workflow?.business_passed || this.firstDelivery !== null) return;
    this.firstDelivery = step;
    if (!this.candidate || this.candidate.step >= step || !action.valid || action.terminal || !action.effectful
      || state.runtime?.active_app_id !== this.workflow.target.app || !this.windowMatches(state, to)
      || (this.workflow.target.kind === 'wechat' && !this.targetRouteMatches(state))
      || !this.contract.after.source_fact_indices.every(index => this.afterFacts.has(index))
      || !this.retainsDraft(state, this.candidate.draft)) return;
    this.completion = { step, transitionStep: this.candidate.step, draft: this.candidate.draft };
  }

  private retainsDraft(state: Snapshot, draft?: string) {
    const target = this.workflow.target;
    if (draft === undefined) return true;
    const text = workflowDraftText(state.apps?.[target.app], target.id!);
    return text.length > draft.length && text.startsWith(draft);
  }

  passed(state: Snapshot) {
    return this.completion !== null && state.workflow?.business_passed === true
      && this.windowMatches(state, this.contract.to_posture) && this.retainsDraft(state, this.completion.draft);
  }

  report(state: Snapshot) {
    return { passed: this.passed(state), first_delivery_step: this.firstDelivery,
      qualified_transition_step: this.completion?.transitionStep ?? this.candidate?.step ?? null,
      qualified_delivery_step: this.completion?.step ?? null, attempts: [...this.attempts] };
  }
}
