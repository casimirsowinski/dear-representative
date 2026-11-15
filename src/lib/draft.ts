import type {Chamber, TemplateId} from '../types';

export interface DraftOrigin {
  language?: import('../i18n').Language;
  campaignId: string;
  officialId: string;
  chamber: Chamber;
  stateCode: string;
  template: TemplateId | 'empty';
  platform?: 'bluesky' | 'x';
}
export interface DraftSnapshot {
  edited: boolean;
  text: string;
  baseline: string;
  origin: DraftOrigin;
}
export interface DraftState extends DraftSnapshot {
  undo: DraftSnapshot | null;
}
export type DraftAction =
  | {type: 'edit'; text: string}
  | {type: 'replace'; text: string; origin: DraftOrigin}
  | {type: 'language'; text: string; origin: DraftOrigin}
  | {type: 'undo'};

export function createDraft(text: string, origin: DraftOrigin): DraftState {
  return {text, baseline: text, origin, edited:false, undo: null};
}

// Recipient/platform/length selections are not draft actions. Language changes
// may regenerate untouched drafts, retaining Undo; manual edits stay protected
// even if the visitor types the baseline text again. Reset releases that ownership.
export function draftReducer(state: DraftState, action: DraftAction): DraftState {
  switch (action.type) {
    case 'edit':
      return action.text === state.text ? state : {...state, text: action.text, edited:true, undo: null};
    case 'language':
      return state.edited ? state : {...createDraft(action.text, action.origin), undo:state.undo};
    case 'replace':
      if (action.text === state.text && !state.edited) return state;
      return {...createDraft(action.text, action.origin), undo: {
        text: state.text, baseline: state.baseline, origin: state.origin, edited:state.edited,
      }};
    case 'undo':
      return state.undo ? {...state.undo, undo: null} : state;
  }
}
