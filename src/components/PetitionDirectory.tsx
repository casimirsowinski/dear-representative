import {useI18n} from '../i18n';
import {useState} from 'react';
import type {Petition} from '../types';
import {signatureSnapshot, signatureSourceLabels, sortPetitions} from '../lib/petitions';

export default function PetitionDirectory({petitions}: {petitions: Petition[]}) {
  const {t, language} = useI18n();
  const [scope, setScope] = useState('all');
  const visiblePetitions = sortPetitions(petitions).filter(p =>
    scope === 'all' || p.scope === scope || (scope !== 'both' && p.scope === 'both'),
  );

  return (
    <section id="petitions" className="panel" aria-labelledby="petitions-title">
      <div className="section-heading">
        <div>
          <div className="eyebrow">{t("03 / PETITIONS")}</div>
          <h2 id="petitions-title">{t("Petitions")}</h2>
        </div>
        <label className="filter">
          {t("Filter")}<select value={scope} onChange={e => setScope(e.target.value)}>
            <option value="all">{t("All")}</option>
            <option value="house">{t("House")}</option>
            <option value="senate">{t("Senate")}</option>
            <option value="both">{t("Both chambers")}</option>
          </select>
        </label>
      </div>
      <p>{t("External petitions are listed for reference, not endorsed. Sorted by recorded signature counts, highest first; unavailable counts follow. Counts are snapshots, not live totals or a measure of accuracy. Read each petition's text, organizer, and privacy terms before signing.")}</p>
      <div className="petitions">
        {visiblePetitions.map(p => (
          <article className="petition" key={p.id}>
            <div>
              <span className="tag">{p.scope === 'both' ? t("Both chambers") : p.scope === 'house' ? t("House") : t("Senate")}</span>
              <h3>{t(p.title)}</h3>
              <p>{t(p.description)}</p>
              <p className="petition-count">{signatureSnapshot(p) !== undefined
                ? t("{0} signatures", {0: signatureSnapshot(p)!.toLocaleString(language === 'es' ? 'es-US' : 'en-US')})
                : t("Signature count unavailable or unverified")}</p>
              <small>{p.platform}{p.organizer ? t(" · Organizer (display name): {0}", {0: p.organizer}) : t(" · Organizer unavailable")}</small>
              {signatureSnapshot(p) !== undefined && <p className="hint petition-metadata">
                {t("Snapshot · Checked ")}<time dateTime={p.checkedAt}>{p.checkedAt}</time> (UTC) · {t(signatureSourceLabels[p.signatureVerification!])}.
                {' '}<a href={p.signatureSourceUrl} target="_blank" rel="noopener noreferrer">{t("Count source")}</a>
              </p>}
              {p.verification?.status !== 'verified' && <p className="hint">{t("Petition title and destination not verified.")}</p>}
            </div>
            <a href={p.url} target="_blank" rel="noopener noreferrer">{t("View petition ↗")}</a>
          </article>
        ))}
      </div>
    </section>
  );
}
