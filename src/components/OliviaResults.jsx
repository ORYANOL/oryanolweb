import React, { useRef, useState } from 'react';
import { HOSPITALS, MAPS_URL, NUMBERS, TIERS } from '../olivia/benin';
import { PAEDIATRICIAN } from '../olivia/conditions';
import { careTips, phoneScript, warningSigns } from '../olivia/guidance';
import { CopyButton, PhoneScript } from './OliviaShared';

const TABS = ['tabDo', 'tabWhy', 'tabSay'];
const DOTS = { strong: 3, good: 2, some: 1 };

const OliviaResults = ({ result, lang, t, notice, place, setPlace, onRestart, headingRef }) => {
    const { answers, tier, reasons, conditions, flags } = result;
    const [tab, setTab] = useState(0);
    const tabRefs = useRef([]);
    const info = TIERS[tier];
    const tips = careTips(result, lang);
    const signs = warningSigns(result, lang);
    const watch = t(tier === 'urgent' ? 'watchUrgent' : 'watch');
    const isChild = ['u2m', 'u5', 'child'].includes(answers.age);

    const numbers = [NUMBERS.samu];
    if ([].concat(answers.urineextra || []).includes('sex72')) numbers.push(NUMBERS.women, NUMBERS.police);
    if (flags.mood && flags.minor) numbers.push(NUMBERS.social);
    numbers.push(NUMBERS.ministry);

    const summary = [
        t('summaryTitle'),
        '',
        `${info.title[lang]}. ${info.place[lang]}.`,
        ...reasons.map((r) => `- ${r[lang]}`),
        '',
        ...phoneScript({ answers, lang, place }),
        '',
        ...conditions.map((c) => `? ${c.condition.name[lang]} (${t('toConfirm')}: ${c.condition.tests.map((x) => x[lang]).join('; ')})`),
        '',
        ...tips.map((x) => `- ${x}`),
        '',
        `${watch}:`,
        ...signs.map((s) => `- ${s}`),
        '',
        'SAMU: 112',
    ].join('\n');

    const onTabKey = (e) => {
        const move = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!move) return;
        const nextTab = (tab + move + TABS.length) % TABS.length;
        setTab(nextTab);
        tabRefs.current[nextTab]?.focus();
    };

    return (
        <div className={`ol-body ol-results ol-tier-${tier}`}>
            <div className="ol-verdict">
                <span className="ol-badge" aria-hidden="true"><i className={`fa-solid ${info.icon}`}></i></span>
                <h2 ref={headingRef} tabIndex={-1}>{info.title[lang]}</h2>
                <p>{reasons.length ? reasons[0][lang] : info.when[lang]}</p>
                <a className="ol-btn ol-btn-tier" href={MAPS_URL[tier]} target="_blank" rel="noopener noreferrer">
                    <i className="fa-solid fa-location-dot" aria-hidden="true"></i> {info.find[lang]}
                </a>
                {reasons.length > 0 && <small>{info.when[lang]}</small>}
            </div>

            <div className="ol-tabs" role="tablist" aria-label={t('tabs')} style={{ '--tab': tab }}>
                {TABS.map((key, i) => (
                    <button
                        key={key}
                        ref={(el) => { tabRefs.current[i] = el; }}
                        type="button"
                        role="tab"
                        id={`ol-tab-${i}`}
                        aria-selected={tab === i}
                        aria-controls="ol-panel"
                        tabIndex={tab === i ? 0 : -1}
                        onClick={() => setTab(i)}
                        onKeyDown={onTabKey}
                    >
                        {t(key)}
                    </button>
                ))}
            </div>

            <div className="ol-panel" key={tab} id="ol-panel" role="tabpanel" aria-labelledby={`ol-tab-${tab}`}>
                {tab === 0 && (
                    <>
                        <ul className="ol-ticks">{tips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
                        <h3>{watch}</h3>
                        <ul className="ol-alerts">{signs.map((s) => <li key={s}>{s}</li>)}</ul>
                    </>
                )}

                {tab === 1 && (
                    <>
                        <p className="ol-quiet">{conditions.length ? t('ideasNote') : t('noIdeas')}</p>
                        {conditions.map(({ condition, fit }) => (
                            <details key={condition.id} name="ol-ideas">
                                <summary>
                                    <span>{condition.name[lang]}</span>
                                    <span className="ol-dots" role="img" aria-label={`${t('fit')} ${DOTS[fit]}/3`}>
                                        {[1, 2, 3].map((n) => <i key={n} className={n <= DOTS[fit] ? 'is-on' : ''}></i>)}
                                    </span>
                                </summary>
                                <p>{condition.about[lang]}</p>
                                <p><b>{t('toConfirm')}</b> {condition.tests.map((x) => x[lang]).join('. ')}</p>
                                <p><b>{t('specialist')}</b> {isChild ? PAEDIATRICIAN[lang] : condition.doctor[lang]}</p>
                            </details>
                        ))}
                    </>
                )}

                {tab === 2 && (
                    <>
                        <PhoneScript answers={answers} lang={lang} t={t} place={place} setPlace={setPlace} />
                        <div className="ol-numbers">
                            {numbers.map((n) => (
                                <a key={n.tel} href={`tel:${n.tel}`}><strong>{n.tel}</strong><span>{n.name[lang]}</span></a>
                            ))}
                            {HOSPITALS.map((h) => (
                                <a key={h.tel} href={`tel:${h.tel.replaceAll(' ', '')}`}><strong>{h.tel}</strong><span>{h.name}</span></a>
                            ))}
                        </div>
                        {flags.mood && (
                            <a className="ol-btn ol-btn-soft" href="https://findahelpline.com/countries/bj" target="_blank" rel="noopener noreferrer">
                                <i className="fa-solid fa-comments" aria-hidden="true"></i> {t('support')}
                            </a>
                        )}
                    </>
                )}
            </div>

            <div className="ol-chips">
                <button type="button" className="ol-btn ol-btn-soft" onClick={onRestart}>
                    <i className="fa-solid fa-rotate-left" aria-hidden="true"></i> {t('restart')}
                </button>
                {typeof navigator.share === 'function'
                    ? (
                        <button type="button" className="ol-btn ol-btn-soft" onClick={() => navigator.share({ text: summary }).catch(() => {})}>
                            <i className="fa-solid fa-share-nodes" aria-hidden="true"></i> {t('share')}
                        </button>
                    )
                    : <CopyButton t={t} label="copyAll" getText={() => summary} />}
                <button type="button" className="ol-btn ol-btn-soft" onClick={() => window.print()}>
                    <i className="fa-solid fa-print" aria-hidden="true"></i> {t('print')}
                </button>
            </div>
            <p className="ol-notice">{notice}</p>
            <pre className="ol-print" aria-hidden="true">{summary}</pre>
        </div>
    );
};

export default OliviaResults;
