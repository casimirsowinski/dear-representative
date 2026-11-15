import {LanguageProvider, useI18n, type Language} from './i18n';
import SourcesContext from './components/SourcesContext';
import blueskyIcon from './assets/social/dear-representative-social-icons/bluesky.svg?raw';
import twitterIcon from './assets/social/dear-representative-social-icons/twitter.svg?raw';
import MessageComposer from './components/MessageComposer';
import {useState} from 'react';
import SocialComposer from './components/SocialComposer';
import DelegationDirectory from './components/DelegationDirectory';
import PetitionDirectory from './components/PetitionDirectory';
import {campaigns} from './campaigns';
import {states, legislators} from './data/states';

export default function App() {
  return <LanguageProvider><AppContent/></LanguageProvider>;
}
function AppContent() {
  const {t, language, setLanguage} = useI18n();
  const state = states[0];
  const campaign = campaigns[0];
  const officials = legislators.filter(official => official.state === state.code);
  const [officialId, setOfficialId] = useState('bonamici');
  const official = officials.find(o => o.id === officialId)!;

  return (
    <div className="site">
      <header className="hero">
        <div className="wrap">
          <label className="language-selector">{t('Language')}
            <select value={language} onChange={e => setLanguage(e.target.value as Language)}>
              <option value="en" lang="en">English</option>
              <option value="es" lang="es">Español</option>
            </select>
          </label>
          <div className="eyebrow">{state.name.toUpperCase()} · {t('CIVIC CONTACT')}</div>
          <h1>{t("Make your voice heard.")}</h1>
          <p>{t("Find official congressional contact channels, write your own message, and explore public petitions. Your message stays in your browser. Nothing is submitted automatically.")}</p>
          <nav className="section-nav" aria-label={t("Page sections")}>
            <a href="#contact">{t('01 / Email, Form & Phone')}</a>
            <a href="#social">{t("02 / Social")}</a>
            <a href="#petitions">{t("03 / Petitions")}</a>
            <a href="#directory">{t("04 / Directory")}</a>
            {campaign.research && <a href="#sources">{t('05 / Sources & Context')}</a>}
          </nav>
        </div>
      </header>
      <main className="wrap">
        <MessageComposer campaign={campaign} officials={officials} state={state} officialId={officialId} onOfficialChange={setOfficialId}/>
        <section id="social" className="panel" aria-labelledby="social-title">
          <div className="eyebrow">{t("02 / SOCIAL")}</div>
          <h2 id="social-title" className="social-heading-content">{t("Social")}{/* Trusted local artwork only; preserve currentColor and original paths. */}
            <span className="social-heading-icons" aria-hidden="true">
              <span dangerouslySetInnerHTML={{__html: blueskyIcon}}/>
              <span dangerouslySetInnerHTML={{__html: twitterIcon}}/>
            </span>
          </h2>
          <SocialComposer campaign={campaign} official={official} officials={officials} state={state}/>
        </section>
        <PetitionDirectory petitions={campaign.petitions}/>
        <DelegationDirectory officials={officials} state={state}/>
        {campaign.research && <SourcesContext research={campaign.research}/>}
      </main>
      <footer className="wrap">
        <section className="privacy-disclosure" aria-labelledby="privacy-title">
          <h2 id="privacy-title">{t("Your privacy")}</h2>
          <p>{t('Only your language preference is saved on this device. Drafts and personal information are not saved.')}</p>
          <p>{t("Messages are composed locally in your browser. The application does not intentionally collect, transmit, or save the names, locations, or message contents you enter; they remain in browser memory while you use the composer. Copying places text on your device clipboard.")}</p>
          <p>{t("External congressional and petition websites have their own privacy practices. GitHub Pages, which hosts this site, may process ordinary technical request information and access logs. See ")}<a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener noreferrer">{t("GitHub’s privacy statement")}</a>.</p>
        </section>
        <p>{t("Independent civic information tool · No affiliation with Congress or petition platforms · No automatic submissions")}</p>
      </footer>
    </div>
  );
}
