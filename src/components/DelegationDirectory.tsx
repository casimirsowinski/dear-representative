import {useI18n} from '../i18n';
import type {Legislator, State} from '../types';
import ContactActions from './ContactActions';

export default function DelegationDirectory({officials, state}: {officials: Legislator[]; state: State}) {
  const {t} = useI18n();
  return (
    <section id="directory" className="panel" aria-labelledby="directory-title">
      <div className="eyebrow">{t("04 / DIRECTORY")}</div>
      <h2 id="directory-title">{t("Directory")}</h2>
      <p>{t('{0} congressional delegation', {0:state.name})}</p>
      <p>{t("House contact forms may limit submissions to district residents. Find your district using the ")}<a href="https://www.house.gov/representatives/find-your-representative" target="_blank" rel="noopener noreferrer">{t("official House lookup ↗")}</a>.</p>
      <div className="directory">
        {officials.map(o => (
          <article className="directory-card" key={o.id}>
            <strong>{o.name}</strong>
            <span>{o.chamber === 'senate' ? t("U.S. Senator") : t("House · {0}-{1}", {0: o.state, 1: o.district})}</span>
            <ContactActions official={o}/>
          </article>
        ))}
      </div>
    </section>
  );
}
