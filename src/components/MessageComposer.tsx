import {useI18n} from '../i18n';
import {useState} from 'react';
import MultiOfficeContact from './MultiOfficeContact';
import {templateLabels} from '../lib/messages';
import type {Campaign, Legislator, State, TemplateId} from '../types';

type Props = {campaign: Campaign; officials: Legislator[]; state: State; officialId: string; onOfficialChange: (id: string) => void};

export default function MessageComposer({campaign, officials, state, officialId, onOfficialChange}: Props) {
  const {t} = useI18n();
  const [kind, setKind] = useState<TemplateId>('short');
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  return <section id="contact" className="panel" aria-labelledby="compose-title">
    <div className="section-heading">
      <div><div className="eyebrow">{t('01 / EMAIL, FORM & PHONE')}</div><h2 id="compose-title">{t('Email, Form & Phone')}</h2></div>
      <span className="pill">{t("Private in your browser")}</span>
    </div>
    <div className="fields">
      <label>{t("Congressional office")}<select value={officialId} onChange={e => onOfficialChange(e.target.value)}>
          {officials.map(o => <option key={o.id} value={o.id}>{o.name} — {o.chamber === 'senate' ? t("Senate") : t("House {0}-{1}", {0: o.state, 1: o.district})}</option>)}
        </select>
      </label>
      <label>{t("Message length")}<select value={kind} onChange={e => setKind(e.target.value as TemplateId)}>
          {(Object.keys(templateLabels) as TemplateId[]).map(k => <option value={k} key={k}>{t(templateLabels[k])}</option>)}
        </select>
      </label>
    </div>
    <div className="fields">
      <label>{t("Your name (optional)")}<input value={name} onChange={e => setName(e.target.value)} placeholder={t("Your name")}/></label>
      <label>{t("City (optional)")}<input value={city} onChange={e => setCity(e.target.value)} placeholder={t("City in {0}", {0: state.name})}/></label>
    </div>
    <p className="hint">{t('Changing length or language updates untouched templates and preserves edited drafts. Reset to apply your selections to an edited draft.')}</p>
    <MultiOfficeContact officials={officials} state={state} officialId={officialId} campaign={campaign} kind={kind} sender={{name, city}}/>
  </section>;
}
