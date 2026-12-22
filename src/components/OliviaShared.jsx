import React, { useEffect, useRef, useState } from 'react';
import { phoneScript } from '../olivia/guidance';

export const CopyButton = ({ getText, t, label = 'copy' }) => {
    const [state, setState] = useState('copy');
    const timer = useRef(null);
    useEffect(() => () => clearTimeout(timer.current), []);

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(getText());
            setState('copied');
        } catch {
            setState('copyFailed');
        }
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setState('copy'), 2000);
    };

    return (
        <button type="button" className="ol-btn ol-btn-soft" onClick={copy}>
            <i className={`fa-solid ${state === 'copied' ? 'fa-check' : 'fa-copy'}`} aria-hidden="true"></i>
            <span aria-live="polite">{t(state === 'copy' ? label : state)}</span>
        </button>
    );
};

// The words are always in French, the language of the operators in Benin.
// English readers can open a translation.
export const PhoneScript = ({ answers, emergency, lang, t, place, setPlace }) => {
    const french = phoneScript({ answers, emergency, lang: 1, place });
    return (
        <div className="ol-script">
            <input
                type="text"
                value={place}
                maxLength={140}
                autoComplete="off"
                aria-label={t('place')}
                placeholder={t('place')}
                onChange={(e) => setPlace(e.target.value)}
            />
            <blockquote lang="fr">{french.join(' ')}</blockquote>
            {lang === 0 && (
                <details>
                    <summary>{t('translation')}</summary>
                    <p>{phoneScript({ answers, emergency, lang: 0, place }).join(' ')}</p>
                </details>
            )}
            <CopyButton t={t} getText={() => french.join('\n')} />
        </div>
    );
};
