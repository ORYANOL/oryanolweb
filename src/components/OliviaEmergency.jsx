import React from 'react';
import { EMERGENCIES } from '../olivia/emergencies';
import { MAPS_URL, NUMBERS } from '../olivia/benin';
import { PhoneScript } from './OliviaShared';

const OliviaEmergency = ({ emergency, answers, minor, lang, t, place, setPlace, onMistake, headingRef }) => {
    const info = EMERGENCIES[emergency.flag];
    const others = [info.fire && NUMBERS.fire, info.caring && minor && NUMBERS.social].filter(Boolean);
    return (
        <div className="ol-body ol-emergency">
            <h2 ref={headingRef} tabIndex={-1}>{info.title[lang]}</h2>

            <a className="ol-call" href={`tel:${NUMBERS.samu.tel}`} aria-label={`${t('call')} ${NUMBERS.samu.tel}, ${NUMBERS.samu.name[lang]}`}>
                <i className="fa-solid fa-phone" aria-hidden="true"></i>
                <strong>112</strong>
            </a>

            <ol>
                {info.steps.map((step) => <li key={step[0]}>{step[lang]}</li>)}
            </ol>

            <div className="ol-chips">
                {others.map((n) => (
                    <a key={n.tel} className="ol-btn ol-btn-soft" href={`tel:${n.tel}`}>
                        <i className="fa-solid fa-phone" aria-hidden="true"></i> {n.tel} {n.name[lang]}
                    </a>
                ))}
                {info.caring && (
                    <a className="ol-btn ol-btn-soft" href="https://findahelpline.com/countries/bj" target="_blank" rel="noopener noreferrer">
                        <i className="fa-solid fa-comments" aria-hidden="true"></i> {t('support')}
                    </a>
                )}
                <a className="ol-btn ol-btn-soft" href={MAPS_URL.emergency} target="_blank" rel="noopener noreferrer">
                    <i className="fa-solid fa-location-dot" aria-hidden="true"></i> {t('noAnswer')}
                </a>
            </div>

            <details className="ol-say">
                <summary>{t('script')}</summary>
                <PhoneScript answers={answers} emergency={emergency} lang={lang} t={t} place={place} setPlace={setPlace} />
            </details>

            <button type="button" className="ol-btn ol-btn-quiet" onClick={onMistake}>{t('mistake')}</button>
        </div>
    );
};

export default OliviaEmergency;
