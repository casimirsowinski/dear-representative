import {useI18n} from '../i18n';
export default function DraftUndo({available, label, onUndo}: {
  available: boolean;
  label: 'letter' | 'social';
  onUndo: () => void;
}) {
  const {t} = useI18n();
  return available ? <button type="button" className="button secondary" onClick={onUndo} aria-label={t(label === 'letter' ? 'Undo letter draft replacement' : 'Undo social draft replacement')}>{t("Undo")}</button> : null;
}

export function DraftUndoStatus({available, label}: {available: boolean; label: 'letter' | 'social'}) {
  const {t} = useI18n();
  return <div className="hint draft-undo-status" aria-live="polite" aria-atomic="true">
    {available && t(label === 'letter' ? 'Letter draft replaced. Undo is available until you edit or replace this draft.' : 'Social draft replaced. Undo is available until you edit or replace this draft.')}
  </div>;
}
