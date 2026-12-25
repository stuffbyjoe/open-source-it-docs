import { useMemo } from 'react';
import { assemble } from '../content/policySet';
import { defaultAnswers } from '../model/questions';
import { ui, withLang } from '../i18n/core';

/** The start page's example: the documents a typical business gets, listed as in the download. */
export function SetList() {
  const docs = useMemo(() => withLang('en', () => assemble(defaultAnswers()).docs), []);
  return (
    <section className="ledger" aria-labelledby="ledger-title">
      <div className="ledger__head">
        <h2 id="ledger-title">{ui('Your policy set')}</h2>
        <p>{ui`${docs.length} documents`}</p>
      </div>
      <table>
        <thead>
          <tr>
            <th scope="col" className="ledger__v">{ui('Code')}</th>
            <th scope="col">{ui('Document')}</th>
          </tr>
        </thead>
        <tbody>
          {docs.map((d) => (
            <tr key={d.id}>
              <td className="ledger__v">{d.code}</td>
              <td lang="en">{d.title}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
