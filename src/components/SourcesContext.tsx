import {useI18n} from '../i18n';
import type {CampaignResearch} from '../types/research';

export default function SourcesContext({research}: {research: CampaignResearch}) {
  const {t} = useI18n();
  return <section id="sources" className="panel" aria-labelledby="sources-title">
    <div className="eyebrow">{t('05 / SOURCES & CONTEXT')}</div>
    <h2 id="sources-title">{t('Sources & Context')}</h2>
    <p className="hint">{t("Evidence and research notes for this campaign. Expand a topic to review sources, dates, and limits; unfinished research is not a factual conclusion.")}</p>
    {research.topics.map(topic => <details className="research-topic" key={topic.id}>
      <summary>{t(topic.title)}{topic.status === 'research-in-progress' && <span className="research-status"> {t(" — Research in progress")}</span>}</summary>
      <p>{t(topic.summary)}</p>
      {topic.limitations && <p className="hint">{t(topic.limitations)}</p>}
      {topic.entries.map(entry => <article className="research-entry" key={entry.id} aria-labelledby={`research-${entry.id}`}>
        <h3 id={`research-${entry.id}`}>{t(entry.title)}</h3>
        <p className="hint">{t("Subjects: ")}{entry.subjects.join(', ')}</p>
        <p>{t(entry.summary)}</p>
        {entry.limitations && <p className="hint">{t(entry.limitations)}</p>}
        <ul className="research-sources">
          {entry.sources.map(source => <li key={source.id}>
            <a href={source.url} target="_blank" rel="noopener noreferrer">{t(source.title)} ↗</a>
            <p className="hint">{source.publisher} · {source.kind === 'primary' ? t("Primary source") : t("Secondary source")}<br/>
              {source.date ? <>{t(source.date.label)}: <time dateTime={source.date.value}>{source.date.value}</time>. </> : t("Publication/event date not confirmed. ")}
              {source.status === 'verified' ? <>{t("Last verified: ")}<time dateTime={source.lastVerified}>{source.lastVerified}</time>.</> : <>{t("Pending verification.")}{source.lastChecked && <> {t(" Last checked: ")}<time dateTime={source.lastChecked}>{source.lastChecked}</time>.</>}</>}
            </p>
            {source.notes && <p className="hint">{t(source.notes)}</p>}
          </li>)}
        </ul>
      </article>)}
    </details>)}
    <details className="research-topic">
      <summary>{t("How we evaluate evidence")}</summary>
      <dl>{research.methodology.map(item => <div key={item.id}><dt>{t(item.title)}</dt><dd>{t(item.description)}</dd></div>)}</dl>
    </details>
  </section>;
}
