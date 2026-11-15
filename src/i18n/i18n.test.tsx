import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import {cleanup, fireEvent, render, screen, within, waitFor} from '@testing-library/react';
import ts from 'typescript';
import App from '../App';
import {catalogs, languageKey, translator} from './index';
import {congressionalLeadership as campaign} from '../campaigns/congressional-leadership';
import {officials, oregon} from '../data/states/oregon';
import {renderBody, renderSubject} from '../lib/messages';
import {contactLabels} from '../lib/contacts';
import {signatureSourceLabels} from '../lib/petitions';
import spanishHouseShort from '../campaigns/congressional-leadership/templates/es/house/short';
import spanishHouseDetailed from '../campaigns/congressional-leadership/templates/es/house/detailed';
import spanishSenateShort from '../campaigns/congressional-leadership/templates/es/senate/short';
import spanishSenateDetailed from '../campaigns/congressional-leadership/templates/es/senate/detailed';

beforeEach(() => {localStorage.clear();});
afterEach(() => {cleanup(); vi.restoreAllMocks(); localStorage.clear();});
const changeLanguage = (value: string) => fireEvent.change(screen.getByRole('combobox', {name:/^(Language|Idioma)$/}), {target:{value}});
const editor = (name: string) => screen.getByRole<HTMLTextAreaElement>('textbox', {name:new RegExp(`^(Message for|Mensaje para) ${name}$`)});
const contactCard = (name: string) => within(screen.getByRole('list', {name:/^(Selected offices|Oficinas seleccionadas)$/})).getByRole('group', {name});

it('defaults to English, persists only the chosen language and restores it on a fresh mount', () => {
  vi.spyOn(navigator, 'language', 'get').mockReturnValue('es-MX');
  const write = vi.spyOn(Storage.prototype, 'setItem');
  const {unmount} = render(<App/>);
  expect(document.documentElement.lang).toBe('en');
  expect(write).not.toHaveBeenCalled();
  changeLanguage('es');
  expect(document.documentElement.lang).toBe('es');
  expect(document.title).toBe('Contacto cívico de Oregon');
  expect(screen.getByRole('heading', {name:'Haz oír tu voz.'})).toBeTruthy();
  expect(write.mock.calls).toEqual([[languageKey,'es']]);
  expect(localStorage.length).toBe(1);
  unmount();render(<App/>);
  expect(editor('Suzanne Bonamici').value).toContain('Estimada representante Bonamici:');
  changeLanguage('en');
  expect(document.documentElement.lang).toBe('en');
});

it('handles invalid preferences and blocked storage without preventing language changes', () => {
  localStorage.setItem(languageKey, 'invalid');
  const {unmount} = render(<App/>);
  expect(document.documentElement.lang).toBe('en');unmount();
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {throw new Error('blocked');});
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {throw new Error('blocked');});
  render(<App/>);changeLanguage('es');
  expect(document.documentElement.lang).toBe('es');
});

it('preserves exact drafts, personalization ownership, recipients, completion and Undo across languages', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', {configurable:true, value:{writeText}});
  render(<App/>);
  fireEvent.change(screen.getByLabelText('Your name (optional)'), {target:{value:'María'}});
  fireEvent.change(screen.getByLabelText('City (optional)'), {target:{value:'Salem'}});
  const prior = editor('Suzanne Bonamici').value.replace('Sincerely,', 'My own closing,') + '\nMy exact edits 🦋';
  fireEvent.change(editor('Suzanne Bonamici'), {target:{value:prior}});
  fireEvent.click(screen.getByLabelText('Completed by me: Ron Wyden'));
  fireEvent.click(screen.getByText('Choose additional offices or deselect recipients'));
  fireEvent.click(screen.getByLabelText('Cliff Bentz — House OR-2'));
  const social = screen.getByLabelText<HTMLTextAreaElement>('Your social draft');
  fireEvent.change(social, {target:{value:'Social text {0} 🦋'}});
  changeLanguage('es');
  expect(editor('Suzanne Bonamici').value).toBe(prior);
  expect(social.value).toBe('Social text {0} 🦋');
  expect(screen.getByLabelText<HTMLInputElement>('Completado por mí: Ron Wyden').checked).toBe(true);
  expect(within(screen.getByRole('list', {name:'Oficinas seleccionadas'})).getAllByRole('listitem')).toHaveLength(4);
  const card = within(contactCard('Contactar a Suzanne Bonamici'));
  fireEvent.click(card.getByRole('button', {name:'Copiar mensaje'}));
  await waitFor(() => expect(writeText).toHaveBeenCalledWith(prior));
  fireEvent.click(card.getByRole('button', {name:'Restablecer la plantilla seleccionada'}));
  expect(editor('Suzanne Bonamici').value).toContain('Atentamente,\nMaría\nSalem, Oregon');
  expect(editor('Suzanne Bonamici').lang).toBe('es');
  changeLanguage('en');
  fireEvent.click(within(contactCard('Contact Suzanne Bonamici')).getByRole('button', {name:'Undo letter draft replacement'}));
  expect(editor('Suzanne Bonamici').value).toBe(prior);
  expect(editor('Suzanne Bonamici').lang).toBe('en');
  expect(document.activeElement).toBe(editor('Suzanne Bonamici'));
  fireEvent.change(screen.getByLabelText('Your name (optional)'), {target:{value:'Ana'}});
  expect(editor('Suzanne Bonamici').value).toBe(prior); // Manually owned closing stays owned after Undo.
});

it('preserves social drafts and platform selection; explicit import uses Spanish and Undo restores exact text', () => {
  render(<App/>);
  const social=screen.getByLabelText<HTMLTextAreaElement>('Your social draft');
  fireEvent.change(social, {target:{value:'My edited post'}});
  fireEvent.change(screen.getByLabelText('Social platform'), {target:{value:'x'}});
  changeLanguage('es');
  expect(screen.getByLabelText<HTMLSelectElement>('Plataforma social').value).toBe('x');
  expect(social.value).toBe('My edited post');
  fireEvent.click(screen.getByText('Usar la plantilla breve existente'));
  expect(social.value).toBe(renderBody(campaign, officials.find(o=>o.id==='bonamici')!, oregon, 'short','es'));
  fireEvent.click(screen.getByRole('button',{name:'Deshacer el reemplazo del borrador social'}));
  expect(social.value).toBe('My edited post');
  expect(document.activeElement).toBe(social);
  fireEvent.click(screen.getByText('Restablecer borrador social'));expect(social.value).toBe('');
});

it.each(['en','es'] as const)('renders both chambers and lengths in %s with separate subjects and literal names', language => {
  for(const chamber of ['house','senate'] as const)for(const length of ['short','detailed'] as const){
    const official=officials.find(o=>o.chamber===chamber)!;
    const body=renderBody(campaign,official,oregon,length,language);
    const subject=renderSubject(campaign,official,oregon,length,language);
    expect(body).toContain(official.salutation.split(' ').slice(1).join(' '));
    expect(body).toContain(chamber==='house'?'Jeffries':'Schumer');
    expect(body).not.toMatch(/\{\{|Subject:|Sincerely,|Atentamente,/);
    expect(body.startsWith(language==='es'?official.localizedSalutations!.es!:'Dear')).toBe(true);
    expect(subject).toContain(language==='es'?'Oposición':'Oppos');
  }
});

it('renders Spanish initial drafts and applies Detailed immediately when untouched', () => {
  localStorage.setItem(languageKey,'es');render(<App/>);
  const initial=editor('Ron Wyden').value;
  fireEvent.change(screen.getByLabelText('Extensión del mensaje'), {target:{value:'detailed'}});
  expect(editor('Ron Wyden').value).not.toBe(initial);
  fireEvent.click(within(contactCard('Contactar a Ron Wyden')).getByText('Restablecer la plantilla seleccionada'));
  expect(editor('Ron Wyden').value).toBe(renderBody(campaign,officials[0],oregon,'detailed','es'));
});

it.each([
  ['house', spanishHouseShort, spanishHouseDetailed],
  ['senate', spanishSenateShort, spanishSenateDetailed],
] as const)('registers distinct, complete Spanish %s lengths with the English paragraph structure', (chamber, short, detailed) => {
  expect(campaign.localizedTemplates!.es![chamber].short).toBe(short);
  expect(campaign.localizedTemplates!.es![chamber].detailed).toBe(detailed);
  expect(short).toMatchObject({chamber,id:'short'});
  expect(detailed).toMatchObject({chamber,id:'detailed'});
  expect(detailed.body).not.toBe(short.body);
  expect(short.body.split('\n\n')).toHaveLength(4); // Greeting plus three paragraphs.
  expect(detailed.body.split('\n\n')).toHaveLength(7); // Greeting plus six paragraphs.
  for(const length of ['short','detailed'] as const){
    expect(campaign.localizedTemplates!.es![chamber][length].body.split('\n\n').length)
      .toBe(campaign.templates[chamber][length].body.split('\n\n').length);
  }
  const paragraphs=detailed.body.split('\n\n');
  expect(paragraphs[1]).toContain(chamber==='house'?'Hakeem Jeffries':'Chuck Schumer');
  expect(paragraphs[2]).toContain('atención médica universal');
  expect(paragraphs[2]).toContain('crisis climática');
  expect(paragraphs[2]).toContain('gasto del Pentágono');
  expect(paragraphs[3]).toContain('donantes corporativos');
  expect(paragraphs[3]).toContain('organizaciones de presión proisraelíes');
  expect(paragraphs[3]).toContain('desmantelar ICE y sustituirlo');
  expect(paragraphs[3]).toContain('en lugar de recurrir a reformas graduales');
  expect(paragraphs[4]).toContain('candidatos progresistas');
  expect(paragraphs[4]).toContain('bajos índices de opinión favorable');
  expect(paragraphs[5]).toContain('por sí solo no resolverá estos problemas');
  expect(paragraphs[6]).toContain(chamber==='house'?'Jeffries como presidente de la Cámara':'Schumer como líder de la mayoría');
});

it.each(['bonamici','wyden'])('protects edited Spanish drafts until Reset and retains Undo across automatic updates for %s', async id => {
  localStorage.setItem(languageKey,'es');render(<App/>);
  const official=officials.find(o=>o.id===id)!;
  const message=()=>editor(official.name);
  const card=()=>within(contactCard(`${document.documentElement.lang==='es'?'Contactar a':'Contact'} ${official.name}`));
  const writeText=vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText}});
  const short=renderBody(campaign,official,oregon,'short','es')+'\nMi petición personal.';
  const detailed=renderBody(campaign,official,oregon,'detailed','es');
  fireEvent.change(message(),{target:{value:short}});
  fireEvent.change(screen.getByLabelText('Extensión del mensaje'),{target:{value:'detailed'}});
  expect(message().value).toBe(short);
  expect(card().getByText('Selección: Detallado. Se conserva el borrador; restablécelo para aplicar la selección.')).toBeTruthy();
  fireEvent.click(card().getByText('Restablecer la plantilla seleccionada'));
  expect(message().value).toBe(detailed);
  fireEvent.click(card().getByText('Copiar mensaje'));
  await waitFor(()=>expect(writeText).toHaveBeenCalledWith(detailed));
  changeLanguage('en');
  expect(message().value).toBe(renderBody(campaign,official,oregon,'detailed','en'));
  fireEvent.click(card().getByRole('button',{name:'Undo letter draft replacement'}));
  expect(message().value).toBe(short);
  expect(message().lang).toBe('es');
  expect(document.activeElement).toBe(message());
  changeLanguage('es');
  fireEvent.click(screen.getByText('Restablecer todos los mensajes seleccionados'));
  for(const o of officials.filter(o=>['bonamici','wyden','merkley'].includes(o.id))){
    expect(editor(o.name).value).toBe(renderBody(campaign,o,oregon,'detailed','es'));
  }
  fireEvent.change(message(),{target:{value:detailed+'\nOtra petición.'}});
  fireEvent.change(screen.getByLabelText('Extensión del mensaje'),{target:{value:'short'}});
  expect(message().value).toBe(detailed+'\nOtra petición.');
  fireEvent.click(card().getByText('Restablecer la plantilla seleccionada'));
  expect(message().value).toBe(renderBody(campaign,official,oregon,'short','es'));
  fireEvent.click(card().getByRole('button',{name:'Deshacer el reemplazo del borrador de carta'}));
  expect(message().value).toBe(detailed+'\nOtra petición.');
});

it.each(['bonamici','wyden'])('retains manual Spanish %s edits across length/language changes and restores them with Undo', id => {
  localStorage.setItem(languageKey,'es');render(<App/>);
  const official=officials.find(o=>o.id===id)!;
  const manual=editor(official.name).value+'\n\nMi petición personal. 🦋';
  fireEvent.change(editor(official.name),{target:{value:manual}});
  fireEvent.change(screen.getByLabelText('Extensión del mensaje'),{target:{value:'detailed'}});
  expect(editor(official.name).value).toBe(manual);
  changeLanguage('en');expect(editor(official.name).value).toBe(manual);
  const card=within(contactCard(`Contact ${official.name}`));
  fireEvent.click(card.getByText('Reset to selected template'));
  expect(editor(official.name).value).toBe(renderBody(campaign,official,oregon,'detailed','en'));
  fireEvent.click(card.getByRole('button',{name:'Undo letter draft replacement'}));
  expect(editor(official.name).value).toBe(manual);
  changeLanguage('es');expect(editor(official.name).value).toBe(manual);
});

it('switches untouched personalized letters using the selected length and retains exact clipboard text', async () => {
  const writeText=vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText}});
  render(<App/>);
  fireEvent.change(screen.getByLabelText('Your name (optional)'),{target:{value:'María'}});
  fireEvent.change(screen.getByLabelText('City (optional)'),{target:{value:'Salem'}});
  const english=editor('Suzanne Bonamici').value;
  fireEvent.change(screen.getByLabelText('Message length'),{target:{value:'detailed'}});
  changeLanguage('es');
  const spanish=renderBody(campaign,officials.find(o=>o.id==='bonamici')!,oregon,'detailed','es')+'\n\nAtentamente,\nMaría\nSalem, Oregon';
  expect(editor('Suzanne Bonamici').value).toBe(spanish);
  expect(editor('Ron Wyden').value).toContain('Estimado senador Wyden:');
  fireEvent.click(within(contactCard('Contactar a Suzanne Bonamici')).getByText('Copiar mensaje'));
  await waitFor(()=>expect(writeText).toHaveBeenCalledWith(spanish));
  changeLanguage('en');
  fireEvent.change(screen.getByLabelText('Message length'),{target:{value:'short'}});
  expect(editor('Suzanne Bonamici').value).toBe(english);
  expect(screen.queryByRole('button',{name:'Undo letter draft replacement'})).toBeNull();
});

it('preserves personalized manual ownership and pending Undo across automatic length and language changes', () => {
  render(<App/>);
  fireEvent.change(screen.getByLabelText('Your name (optional)'),{target:{value:'Alex'}});
  fireEvent.change(screen.getByLabelText('City (optional)'),{target:{value:'Salem'}});
  const manual=editor('Suzanne Bonamici').value.replace('Sincerely,\nAlex','With respect,\nAlex');
  fireEvent.change(editor('Suzanne Bonamici'),{target:{value:manual}});
  fireEvent.change(screen.getByLabelText('Message length'),{target:{value:'detailed'}});
  expect(editor('Suzanne Bonamici').value).toBe(manual);
  fireEvent.click(within(contactCard('Contact Suzanne Bonamici')).getByText('Reset to selected template'));
  fireEvent.change(screen.getByLabelText('Message length'),{target:{value:'short'}});
  changeLanguage('es');
  expect(editor('Suzanne Bonamici').value).toBe(renderBody(campaign,officials.find(o=>o.id==='bonamici')!,oregon,'short','es')+'\n\nAtentamente,\nAlex\nSalem, Oregon');
  fireEvent.click(within(contactCard('Contactar a Suzanne Bonamici')).getByRole('button',{name:'Deshacer el reemplazo del borrador de carta'}));
  expect(editor('Suzanne Bonamici').value).toBe(manual);
  expect(editor('Suzanne Bonamici').lang).toBe('en');
  fireEvent.change(screen.getByLabelText('Extensión del mensaje'),{target:{value:'detailed'}});
  expect(editor('Suzanne Bonamici').value).toBe(manual);
  fireEvent.change(screen.getByLabelText('Tu nombre (opcional)'),{target:{value:'Sam'}});
  fireEvent.change(screen.getByLabelText('Ciudad (opcional)'),{target:{value:'Portland'}});
  expect(editor('Suzanne Bonamici').value).toBe(manual.replace('Salem, Oregon','Portland, Oregon'));
});

it('updates hidden untouched recipients on length changes without changing selected offices or completion', () => {
  render(<App/>);
  fireEvent.click(screen.getByLabelText('Completed by me: Suzanne Bonamici'));
  fireEvent.click(screen.getByLabelText('Completed by me: Ron Wyden'));
  fireEvent.change(screen.getByLabelText('Congressional office'),{target:{value:'bentz'}});
  fireEvent.change(editor('Cliff Bentz'),{target:{value:'My edited text'}});
  const selected=within(screen.getByRole('list',{name:'Selected offices'})).getAllByRole('heading').map(h=>h.textContent);
  fireEvent.change(screen.getByLabelText('Message length'),{target:{value:'detailed'}});
  expect(within(screen.getByRole('list',{name:'Selected offices'})).getAllByRole('heading').map(h=>h.textContent)).toEqual(selected);
  expect(editor('Cliff Bentz').value).toBe('My edited text');
  expect(screen.getByLabelText<HTMLInputElement>('Completed by me: Ron Wyden').checked).toBe(true);
  fireEvent.change(screen.getByLabelText('Congressional office'),{target:{value:'bonamici'}});
  expect(editor('Suzanne Bonamici').value).toBe(renderBody(campaign,officials.find(o=>o.id==='bonamici')!,oregon,'detailed'));
  expect(screen.getByLabelText<HTMLInputElement>('Completed by me: Suzanne Bonamici').checked).toBe(true);
  fireEvent.change(screen.getByLabelText('Message length'),{target:{value:'short'}});
  expect(editor('Suzanne Bonamici').value).toBe(renderBody(campaign,officials.find(o=>o.id==='bonamici')!,oregon,'short'));
});

it('keeps social imports short and protects edited social drafts from letter length and language changes', () => {
  render(<App/>);
  const social=screen.getByLabelText<HTMLTextAreaElement>('Your social draft');
  const official=officials.find(o=>o.id==='bonamici')!;
  fireEvent.change(screen.getByLabelText('Message length'),{target:{value:'detailed'}});
  expect(social.value).toBe('');
  fireEvent.click(screen.getByText('Use existing short template'));
  expect(social.value).toBe(renderBody(campaign,official,oregon,'short'));
  fireEvent.change(screen.getByLabelText('Message length'),{target:{value:'short'}});
  changeLanguage('es');
  expect(social.value).toBe(renderBody(campaign,official,oregon,'short','es'));
  fireEvent.change(social,{target:{value:'Mi mensaje personal 🦋'}});
  fireEvent.change(screen.getByLabelText('Extensión del mensaje'),{target:{value:'detailed'}});
  changeLanguage('en');expect(social.value).toBe('Mi mensaje personal 🦋');
  fireEvent.click(screen.getByText('Use existing short template'));
  expect(social.value).toBe(renderBody(campaign,official,oregon,'short'));
  fireEvent.change(screen.getByLabelText('Message length'),{target:{value:'short'}});
  fireEvent.click(screen.getByRole('button',{name:'Undo social draft replacement'}));
  expect(social.value).toBe('Mi mensaje personal 🦋');
});

it('protects a manually restored baseline until explicit Reset and preserves its ownership through Undo', () => {
  render(<App/>);
  const original=editor('Suzanne Bonamici').value;
  fireEvent.change(editor('Suzanne Bonamici'),{target:{value:original+' edit'}});
  fireEvent.change(editor('Suzanne Bonamici'),{target:{value:original}});
  changeLanguage('es');expect(editor('Suzanne Bonamici').value).toBe(original);
  changeLanguage('en');
  fireEvent.click(within(contactCard('Contact Suzanne Bonamici')).getByText('Reset to selected template'));
  changeLanguage('es');expect(editor('Suzanne Bonamici').value).toContain('Estimada representante');
  fireEvent.click(within(contactCard('Contactar a Suzanne Bonamici')).getByRole('button',{name:'Deshacer el reemplazo del borrador de carta'}));
  expect(editor('Suzanne Bonamici').value).toBe(original);
  changeLanguage('en');changeLanguage('es');expect(editor('Suzanne Bonamici').value).toBe(original);
});

it('updates hidden untouched recipients but retains their edits and completion flags', () => {
  render(<App/>);
  fireEvent.click(screen.getByLabelText('Completed by me: Suzanne Bonamici'));
  fireEvent.change(screen.getByLabelText('Congressional office'),{target:{value:'bentz'}});
  fireEvent.change(editor('Cliff Bentz'),{target:{value:'Manual Bentz draft'}});
  changeLanguage('es');
  expect(editor('Cliff Bentz').value).toBe('Manual Bentz draft');
  fireEvent.change(screen.getByLabelText('Oficina del Congreso'),{target:{value:'bonamici'}});
  expect(editor('Suzanne Bonamici').value).toContain('Estimada representante Bonamici:');
  expect(screen.getByLabelText<HTMLInputElement>('Completado por mí: Suzanne Bonamici').checked).toBe(true);
  fireEvent.change(screen.getByLabelText('Oficina del Congreso'),{target:{value:'bentz'}});
  fireEvent.click(within(contactCard('Contactar a Cliff Bentz')).getByText('Restablecer la plantilla seleccionada'));
  expect(editor('Cliff Bentz').value).toContain('Estimado representante Bentz:');
});

it('translates untouched social imports for the original recipient while preserving pending Undo', () => {
  render(<App/>);
  const social=screen.getByLabelText<HTMLTextAreaElement>('Your social draft');
  changeLanguage('es');expect(social.value).toBe('');changeLanguage('en');
  fireEvent.change(social,{target:{value:'Prior personal post'}});
  fireEvent.click(screen.getByText('Use existing short template'));
  fireEvent.change(screen.getByLabelText('Congressional office'),{target:{value:'wyden'}});
  fireEvent.change(screen.getByLabelText('Social platform'),{target:{value:'x'}});
  changeLanguage('es');
  expect(social.value).toBe(renderBody(campaign,officials.find(o=>o.id==='bonamici')!,oregon,'short','es'));
  expect(screen.getByLabelText<HTMLSelectElement>('Plataforma social').value).toBe('x');
  fireEvent.click(screen.getByRole('button',{name:'Deshacer el reemplazo del borrador social'}));
  expect(social.value).toBe('Prior personal post');
  changeLanguage('en');changeLanguage('es');expect(social.value).toBe('Prior personal post');
});

it('uses the new Spanish short phrasing and recipient-specific greetings for all lengths', () => {
  for(const official of officials)for(const length of ['short','detailed'] as const){
    const body=renderBody(campaign,official,oregon,length,'es');
    expect(body.split('\n')[0]).toBe(`${official.localizedSalutations!.es}:`);
    if(length==='short'){
      expect(body).toContain('medidas urgentes contra el cambio climático');
      expect(body).toContain('no ha estado a la altura de estas prioridades');
      expect(body).toContain('Le insto a que apoye');
      expect(body).toContain('y exprese claramente');
    }
  }
});

it.each([['',''],['María',''],['','Salem'],['María','Salem']])('keeps optional closings and locations correct across languages (%s, %s)', (name,city) => {
  render(<App/>);
  fireEvent.change(screen.getByLabelText('Your name (optional)'),{target:{value:name}});
  fireEvent.change(screen.getByLabelText('City (optional)'),{target:{value:city}});
  for(const language of ['es','en','es']){
    changeLanguage(language);
    const text=editor('Suzanne Bonamici').value;
    const closing=language==='es'?'Atentamente,':'Sincerely,';
    expect(text.includes(closing)).toBe(Boolean(name));
    expect(text.includes('Salem, Oregon')).toBe(Boolean(city));
    expect(text.match(/Atentamente,|Sincerely,/g)??[]).toHaveLength(name?1:0);
    expect(text).not.toMatch(/\[Your name\]|\[City\]/);
  }
  fireEvent.change(screen.getByLabelText('Tu nombre (opcional)'),{target:{value:''}});
  fireEvent.change(screen.getByLabelText('Ciudad (opcional)'),{target:{value:''}});
  expect(editor('Suzanne Bonamici').value).not.toMatch(/Atentamente,|Salem, Oregon/);
});

it('covers all current display metadata without translating identities or factual values', () => {
  const texts = [...Object.values(contactLabels), ...Object.values(signatureSourceLabels)];
  for(const official of officials){
    texts.push(...official.contactRestrictions.map(r=>r.description));
    for(const contact of official.contacts)if(contact.kind==='contact-form')texts.push(contact.functionality.notes);
  }
  for(const petition of campaign.petitions)texts.push(petition.title,petition.description);
  for(const topic of campaign.research!.topics){
    texts.push(topic.title,topic.summary,...(topic.limitations?[topic.limitations]:[]));
    for(const entry of topic.entries){
      texts.push(entry.title,entry.summary,...(entry.limitations?[entry.limitations]:[]));
      for(const source of entry.sources)texts.push(source.title,...(source.notes?[source.notes]:[]),...(source.date?[source.date.label]:[]));
    }
  }
  for(const item of campaign.research!.methodology)texts.push(item.title,item.description);
  for(const text of texts)expect(catalogs.es[text], text).toBeTruthy();
  for(const [english,spanish] of Object.entries(catalogs.es)){
    expect(spanish.trim(),english).not.toBe('');
    expect((spanish.match(/\{\w+\}/g)??[]).sort(),english).toEqual((english.match(/\{\w+\}/g)??[]).sort());
  }
  expect(translator('es')('Contact {0}',{0:'Name {1}'})).toBe('Contactar a Name {1}');
});

it('requires translations for static UI strings and leaves only explicit proper-name text outside the catalog', () => {
  const sources={...import.meta.glob('../components/*.tsx',{query:'?raw',import:'default',eager:true}),...import.meta.glob('../App.tsx',{query:'?raw',import:'default',eager:true})};
  const errors: string[]=[];
  for(const [file,source] of Object.entries(sources)){
    if(file.includes('.test.'))continue;
    const ast=ts.createSourceFile(file,source as string,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
    const check=(node:ts.Node)=>{
      if(ts.isCallExpression(node)&&node.expression.getText(ast)==='t'&&node.arguments[0]&&ts.isStringLiteral(node.arguments[0])){
        const key=node.arguments[0].text.trim();if(!catalogs.es[key])errors.push(`${file}: ${key}`);
      }
      if(ts.isJsxText(node)&&/[a-zA-Z]/.test(node.text)&&!['Washington, D.C.','(UTC) ·','English','Español'].includes(node.text.trim()))errors.push(`${file}: raw ${node.text.trim()}`);
      ts.forEachChild(node,check);
    };check(ast);
  }
  expect(errors).toEqual([]);
});
