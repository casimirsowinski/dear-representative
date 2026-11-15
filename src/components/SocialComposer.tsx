import {useI18n} from '../i18n';
import {useEffect, useReducer, useRef, useState} from 'react';
import {createDraft, draftReducer, type DraftOrigin} from '../lib/draft';
import DraftUndo, {DraftUndoStatus} from './DraftUndo';
import type {Campaign, Legislator, State} from '../types';
import {renderBody} from '../lib/messages';
import {copyText} from '../lib/clipboard';
import {countGraphemes, socialPlatforms, type ComposerPlatform} from '../lib/social';

export default function SocialComposer({campaign, official, state, officials = [official]}: {campaign: Campaign; official: Legislator; state: State; officials?: Legislator[]}) {
  const {t, language} = useI18n();
  const [platform, setPlatform] = useState<ComposerPlatform>('bluesky');
  const origin: DraftOrigin = {campaignId: campaign.id, officialId: official.id, chamber: official.chamber, stateCode: state.code, template: 'empty', platform, language};
  const [draftState, dispatch] = useReducer(draftReducer, undefined, () => createDraft('', origin));
  const draft = draftState.text;
  const editor = useRef<HTMLTextAreaElement>(null);
  const [status, setStatus] = useState('');
  const revision = useRef(0);
  const count = platform === 'bluesky' ? countGraphemes(draft) : null;

  useEffect(() => {
    revision.current++; setStatus('');
    if (draftState.edited || draftState.origin.language === language) return;
    const recipient = officials.find(o => o.id === draftState.origin.officialId);
    if (!recipient) return;
    dispatch({type:'language', text:draftState.origin.template === 'empty' ? '' : renderBody(campaign, recipient, state, draftState.origin.template, language), origin:{...draftState.origin, language}});
  }, [language]);
  function updateDraft(text: string) {
    revision.current++;
    dispatch({type: 'edit', text});
    setStatus('');
  }
  function importTemplate() {
    revision.current++;
    setStatus('');
    dispatch({type: 'replace', text: renderBody(campaign, official, state, 'short', language), origin: {...origin, template: 'short'}});
  }
  function reset() {
    revision.current++;
    setStatus('');
    dispatch({type: 'replace', text: '', origin});
  }
  function undo() {
    revision.current++;
    setStatus('');
    dispatch({type: 'undo'});
    editor.current?.focus();
  }
  async function copy() {
    const copiedRevision = revision.current;
    const copied = await copyText(draft);
    if (revision.current === copiedRevision) setStatus(copied ? t("Social draft copied.") : t("Copy unavailable. Select and copy the social draft manually."));
  }

  return <div className="social-composer">
    <p className="hint">{t("Social posts may be public. Social profiles are separate from congressional correspondence channels; a response is not guaranteed. External platforms have their own privacy practices.")}</p>
    <p className="hint" id="social-recipient">{t("Selected office: ")}{official.name}{t(". Your social draft is retained when switching officials or platforms. Review recipient references and mentions before posting.")}</p>
    <label>{t("Social platform")}<select value={platform} onChange={e => {setPlatform(e.target.value as ComposerPlatform); setStatus('');}}>
        {Object.entries(socialPlatforms).map(([id, p]) => <option key={id} value={id}>{p.label}</option>)}
      </select>
    </label>
    <label className="wide">{t("Your social draft")}<textarea ref={editor} rows={6} lang={draftState.origin.language ?? 'en'} value={draft} onChange={e => updateDraft(e.target.value)} aria-describedby="social-recipient social-limit social-open"/>
    </label>
    <p className="hint" id="social-limit">{platform === 'bluesky'
      ? count === null ? t("Bluesky allows 300 grapheme clusters. Exact counting is unavailable in this browser; check the final length on Bluesky.")
        : t("{0} / 300 grapheme clusters{1}", {0: count, 1: count > 300 ? t(" — over the Bluesky limit; shorten your draft before posting.") : '.'})
      : t("Twitter has a standard limit of 280 weighted characters. Emoji, some scripts, and links count differently. Check the final length on Twitter; no exact Twitter counter is provided.")}</p>
    <p className="hint">{t("Importing uses the existing letter’s short body, which may need shortening. No sender details or social handles are added.")}</p>
    <div className="actions">
      <button type="button" disabled={!draft.length} onClick={copy}>{t("Copy social draft")}</button>
      <button type="button" className="button secondary" onClick={reset}>{t("Reset social draft")}</button>
      <DraftUndo available={draftState.undo !== null} label="social" onUndo={undo}/>
      <button type="button" className="button secondary" onClick={importTemplate}>{t("Use existing short template")}</button>
      <a href={socialPlatforms[platform].url} target="_blank" rel="noopener noreferrer">{t("Open ")}{socialPlatforms[platform].label} ↗</a>
    </div>
    <DraftUndoStatus available={draftState.undo !== null} label="social"/>
    <p className="hint" id="social-open">{t("Copy places text on your device clipboard. Opening a platform does not send your draft. Paste, review, and submit there yourself.")}</p>
    <p className="hint" role="status" aria-live="polite">{status}</p>
  </div>;
}
