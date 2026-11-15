import {useI18n} from '../i18n';
import {useEffect, useRef, useState, type ReactNode} from 'react';
import type {Legislator, Verification} from '../types';
import {contactLabels, formatPhone, materialRestrictions, phoneHref} from '../lib/contacts';
import {copyPhoneText} from '../lib/clipboard';
import {officialSocialAccounts, socialPlatforms, type ComposerPlatform} from '../lib/social';

function Sources({verification}: {verification: Verification}) {
  const {t} = useI18n();
  return <>
    <span>{verification.status === 'verified' ? t("Verified {0}", {0: verification.lastVerified}) : t("Not verified")}</span>
    {verification.sourceUrls.map((url, i) => <a key={url} href={url} target="_blank" rel="noopener noreferrer">{t("Source ")}{i + 1}</a>)}
  </>;
}

export default function ContactActions({official, variant = 'directory', children}: {children?: ReactNode; official: Legislator; variant?: 'directory' | 'selected' | 'compact'}) {
  const {t, language} = useI18n();
  const revision = useRef(0);
  useEffect(() => {revision.current++; setCopyStatus('');}, [language]);
  const compact = variant === 'compact';
  const [copyStatus, setCopyStatus] = useState('');
  const socialAccounts = officialSocialAccounts(official);
  const form = official.contacts.filter(c => c.kind === 'contact-form').find(c => !compact || c.status === 'verified');
  const phone = official.contacts.filter(c => c.kind === 'phone').find(c => c.office === 'washington-dc' && (!compact || c.status === 'verified'));
  const website = official.contacts.find(c => c.kind === 'website');
  const email = official.contacts.find(c => c.kind === 'email');
  const notices = official.contactRestrictions.filter(r =>
    [form?.id, phone?.id, email?.id].some(id => id && materialRestrictions([r], id).length > 0),
  );

  async function copyPhone() {
    if (!phone) return;
    const copiedRevision = ++revision.current;
    setCopyStatus('');
    const copied = await copyPhoneText(formatPhone(phone.number));
    if (copiedRevision !== revision.current) return;
    setCopyStatus(copied ? t("Number copied.") : t("Copy unavailable. Select and copy the displayed number, or press and hold it on your phone."));
  }

  const socialProfiles = (<div className="social-profiles">
        <span className="hint">{t("Official-office social profiles (separate from correspondence channels)")}</span>
        {socialAccounts.length ? socialAccounts.map(account => <a key={account.id} href={account.profileUrl} target="_blank" rel="noopener noreferrer">
          {socialPlatforms[account.platform as ComposerPlatform].label}: @{account.handle} ↗
        </a>) : <span className="hint">{t("No verified official-office Bluesky or Twitter profile recorded.")}</span>}
      </div>);

  return (
    <div className={`contact-actions contact-actions--${variant}`} role="group" aria-label={t("Contact {0}", {0: official.name})}>
      {compact && <div className="selected-contact-heading"><h4>{official.name}</h4><p>{official.chamber === 'senate' ? t("U.S. Senator") : t("U.S. Representative · {0}-{1}", {0: official.state, 1: official.district})}</p></div>}
      {variant === 'selected' && <div className="selected-contact-heading">
        <div className="selected-contact-label">{t("Selected representative")}</div>
        <h3>{official.name}</h3>
        <p>{official.chamber === 'senate' ? t("U.S. Senator") : t("U.S. Representative · {0}-{1}", {0: official.state, 1: official.district})}</p>
      </div>}
      {children}
      {form ? <a className={compact ? "button contact-primary" : "contact-primary"} aria-label={compact ? t("Open official form for {0}", {0: official.name}) : undefined} href={form.url} target="_blank" rel="noopener noreferrer">
        {compact ? t("Open official form ↗") : t("Official contact form ↗")}{form.status !== 'verified' && t(" (unverified link)")}
      </a> : <p className="hint">{t("Contact-form URL not verified.")}</p>}
      {phone ? <div className="contact-phone">
        <span className="contact-location">Washington, D.C.</span>
        <div className="contact-phone-actions">
          <a className={compact ? "button secondary contact-phone-link" : "contact-phone-link"} href={phoneHref(phone.number)} aria-label={t("{0} — Call {1}'s Washington, D.C. office", {0: formatPhone(phone.number), 1: official.name})}>{compact && t("Call: ")}{formatPhone(phone.number)}</a>
          <button type="button" className="button secondary" onClick={copyPhone} aria-label={t("Copy {0}'s Washington, D.C. phone number", {0: official.name})}>{t("Copy")}</button>
        </div>
        {phone.status !== 'verified' && <span className="hint">{t("Phone number unverified")}</span>}
        <span className="hint copy-status" role="status" aria-live="polite" aria-atomic="true">{copyStatus}</span>
      </div> : <p className="hint">{t("Washington, D.C. phone number not verified.")}</p>}
      {!compact && website && <a href={website.url} target="_blank" rel="noopener noreferrer">{t("Official website ↗")}{website.status !== 'verified' && t(" (unverified link)")}</a>}
      {!compact && email && <a href={`mailto:${email.address}`}>{t("Direct email: ")}{email.address}{email.status !== 'verified' && t(" (unverified)")}</a>}
      {!compact && notices.map((r, i) => <p className="hint contact-notice" key={i}>{t(r.description)}</p>)}
      {!compact && form && phone && notices.some(r => r.appliesTo.includes(form.id)) && <p className="hint">{t("The office also publishes the phone number above. A response is not guaranteed.")}</p>}
      {!compact && socialProfiles}
      <details className="contact-details">
        <summary>{t("Sources and contact details")}</summary>
        {compact && <>
          {website && <p><a href={website.url} target="_blank" rel="noopener noreferrer">{t("Official website ↗")}</a></p>}
          {email && <p><a href={`mailto:${email.address}`}>{t("Direct email: ")}{email.address}{email.status !== 'verified' && t(" (unverified)")}</a></p>}
          {socialProfiles}
        </>}
        <p className="contact-sources">{t("Officeholder: ")}<Sources verification={official.identityVerification}/></p>
        {socialAccounts.map(account => <p key={account.id} className="contact-sources">{t("Official-office social profile @")}{account.handle}: <Sources verification={account}/></p>)}
        {official.contacts.map(contact => <div key={contact.id}>
          <p className="contact-sources">{t(contactLabels[contact.kind])}: <Sources verification={contact}/></p>
          {contact.kind === 'contact-form' && <p className="hint">
            {t("Official URL verification does not confirm form functionality.")}{' '}
            {contact.functionality.status === 'tested'
              ? t("Independently tested ({0})", {0: t(contact.functionality.scope)})
              : contact.functionality.status === 'could-not-test' ? t("Functionality could not be tested") : t("Functionality not independently tested")}
            {' — '}{contact.functionality.checkedAt}. {t(contact.functionality.notes)}
          </p>}
        </div>)}
        {!email && <p className="hint">{t("No direct email address verified for general constituent correspondence.")}</p>}
        <p className="hint">{t("Correspondence restrictions:")}</p>
        {official.contactRestrictions.length === 0 && <p className="hint">{t("Policy not established; absence of a recorded restriction does not mean unrestricted access.")}</p>}
        {official.contactRestrictions.map((r, i) => <p className="hint" key={i}>
          {t(r.description)} {t(" Applies to: ")}{r.appliesTo.map(id => t(contactLabels[official.contacts.find(c => c.id === id)!.kind])).join(', ')}.
          {' '}{r.status === 'verified' ? t("Verified {0}.", {0: r.lastVerified}) : t("Status: {0}; not confirmed.", {0: t(r.status)})}
          {r.sourceUrl && <> <a href={r.sourceUrl} target="_blank" rel="noopener noreferrer">{r.status === 'verified' ? t("Restriction source") : t("Page reviewed")}</a></>}
        </p>)}
      </details>
    </div>
  );
}
