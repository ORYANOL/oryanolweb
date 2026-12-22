import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import OliviaStage from '../components/OliviaStage';
import OliviaQuestion from '../components/OliviaQuestion';
import OliviaResults from '../components/OliviaResults';
import OliviaEmergency from '../components/OliviaEmergency';
import { findEmergency, resolve, triage, visibleOptions } from '../olivia/engine';
import { isMinor } from '../olivia/questions';
import { CLINICAL_REVIEW, TIERS } from '../olivia/benin';
import { EMERGENCIES } from '../olivia/emergencies';
import { careTips } from '../olivia/guidance';
import { LANGS, translator } from '../olivia/strings';
import '../styles/Olivia.css';

const LANG_KEY = 'olivia-lang';
const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

const firstLang = () => {
    let saved = null;
    try { saved = localStorage.getItem(LANG_KEY); } catch { /* storage blocked: use the browser language */ }
    const code = saved || (navigator.language || 'fr').slice(0, 2);
    return code === 'en' ? 0 : code === 'fr' ? 1 : 0;
};

// Which screen is shown lives in the browser history, so that the phone's own back button goes to the
// previous question. The answers live only in memory: they are never stored, and never put in the URL.
const Olivia = () => {
    const navigate = useNavigate();
    const goingBack = useNavigationType() === 'POP';
    const location = useLocation();

    const [lang, setLang] = useState(firstLang);
    const [raw, setRaw] = useState({});
    const [place, setPlace] = useState('');
    const [speaking, setSpeaking] = useState(false);
    const headingRef = useRef(null);
    const lastMove = useRef({ target: '', at: 0 });
    const t = translator(lang);

    const { answers, steps, next } = resolve(raw);
    const wanted = location.state?.view || 'welcome';
    const started = Object.keys(raw).length > 0;

    // After a reload the answers are gone, so an old history entry must not open a half-empty screen.
    let view = wanted;
    let question = null;
    let emergency = null;
    if (wanted === 'question') {
        question = steps.find((q) => q.id === location.state.id) || (started ? next : steps[0]);
        if (!question) view = 'result';
        else if (!started && location.state.id !== steps[0].id) view = 'welcome';
    }
    if (view === 'result' && (!started || next)) view = started ? 'question' : 'welcome';
    if (view === 'question' && !question) question = next;
    if (view === 'emergency' || view === 'result') {
        emergency = findEmergency(answers);
        if (emergency) view = 'emergency';
        else if (view === 'emergency') view = started ? 'question' : 'welcome';
        if (view === 'question') question = next || steps[steps.length - 1];
    }
    if (view === 'sos') emergency = { flag: 'general' };

    const screenKey = view === 'question' ? question.id : view;

    useEffect(() => {
        if (canSpeak) window.speechSynthesis.cancel();
        setSpeaking(false);
        if (screenKey !== 'welcome') {
            window.scrollTo({ top: 0 });
            headingRef.current?.focus({ preventScroll: true });
        }
    }, [screenKey, lang]);

    useEffect(() => () => { if (canSpeak) window.speechSynthesis.cancel(); }, []);

    const go = (state) => {
        // A double tap must not open the same screen twice.
        const target = `${state.view}:${state.id || ''}`;
        const now = Date.now();
        if (lastMove.current.target === target && now - lastMove.current.at < 500) return;
        lastMove.current = { target, at: now };
        navigate('/olivia', { state });
    };

    const changeLang = (index) => {
        setLang(index);
        try { localStorage.setItem(LANG_KEY, LANGS[index].code); } catch { /* not remembered, still applied */ }
    };

    const handleAnswer = (value) => {
        const updated = { ...raw, [question.id]: value };
        const state = resolve(updated);
        setRaw(updated);
        if (findEmergency(state.answers)) go({ view: 'emergency' });
        else if (state.next) go({ view: 'question', id: state.next.id });
        else go({ view: 'result' });
    };

    const handleMistake = () => {
        if (view === 'sos') return navigate(-1);
        const source = emergency.source;
        setRaw((current) => {
            const rest = { ...current };
            delete rest[source];
            return rest;
        });
        return navigate('/olivia', { replace: true, state: { view: 'question', id: source } });
    };

    const restart = () => {
        setRaw({});
        setPlace('');
        navigate('/olivia', { replace: true, state: { view: 'welcome' } });
    };

    const readAloud = () => {
        if (speaking) {
            window.speechSynthesis.cancel();
            setSpeaking(false);
            return;
        }
        let parts = [t('hello'), t('intro')];
        if (view === 'question') {
            parts = [question.title[lang], ...(question.options ? visibleOptions(question, answers).map((o) => o.label[lang]) : [])];
        } else if (emergency) {
            const info = EMERGENCIES[emergency.flag];
            parts = [info.title[lang], `${t('call')} 112`, ...info.steps.map((s) => s[lang])];
        } else if (view === 'result') {
            const result = triage(raw);
            const tier = TIERS[result.tier];
            parts = [tier.title[lang], tier.place[lang], ...result.reasons.map((r) => r[lang]), ...careTips(result, lang)];
        }
        const speech = new SpeechSynthesisUtterance(parts.filter(Boolean).join('. '));
        speech.lang = LANGS[lang].speech;
        speech.rate = 0.95;
        speech.onend = () => setSpeaking(false);
        speech.onerror = () => setSpeaking(false);
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(speech);
        setSpeaking(true);
    };

    // Before the main problem is known, the number of questions is an estimate.
    const total = Math.max(steps.length, answers.concern ? 0 : 9);
    const done = view === 'question' ? steps.findIndex((q) => q.id === question.id) + 1 : total;
    const notice = t(CLINICAL_REVIEW.reviewed ? 'notice' : 'noticePrototype');
    const caring = emergency && EMERGENCIES[emergency.flag].caring;

    return (
        <div className={`ol-page is-${view} ${emergency ? (caring ? 'is-caring' : 'is-red') : ''}`} lang={LANGS[lang].code}>
            <div className="ol-top">
                <button type="button" className="ol-icon" onClick={() => (view === 'welcome' ? navigate('/') : navigate(-1))} aria-label={t('back')} title={t('back')}>
                    <i className="fa-solid fa-arrow-left" aria-hidden="true"></i>
                </button>

                <div className="ol-mid">
                    {view === 'question' && (
                        <div className="ol-bar" role="progressbar" aria-label={t('progress')} aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
                            <span style={{ width: `${(done / total) * 100}%` }}></span>
                        </div>
                    )}
                </div>

                {view !== 'question' && (
                    <button type="button" className="ol-icon ol-lang" onClick={() => changeLang(1 - lang)} aria-label={`${t('language')}: ${LANGS[1 - lang].name}`} title={LANGS[1 - lang].name}>
                        {LANGS[1 - lang].label}
                    </button>
                )}
                {canSpeak && (
                    <button type="button" className="ol-icon" onClick={readAloud} aria-label={speaking ? t('stop') : t('listen')} title={speaking ? t('stop') : t('listen')}>
                        <i className={`fa-solid ${speaking ? 'fa-stop' : 'fa-volume-low'}`} aria-hidden="true"></i>
                    </button>
                )}
                {!emergency && (
                    <button type="button" className="ol-icon ol-sos" onClick={() => go({ view: 'sos' })} aria-label={`${t('emergency')} 112`} title={t('emergency')}>
                        112
                    </button>
                )}
            </div>

            <OliviaStage id={screenKey} back={goingBack}>
                {view === 'welcome' && (
                    <div className="ol-body ol-welcome">
                        <span className="ol-orb" aria-hidden="true"><i className="fa-solid fa-stethoscope"></i></span>
                        <h1>{t('hello')}</h1>
                        <p>{t('intro')}</p>
                        <button type="button" className="ol-btn ol-btn-main" onClick={() => go({ view: 'question', id: steps[0].id })}>{t('start')}</button>
                        <p className="ol-notice">{notice}</p>
                    </div>
                )}

                {view === 'question' && (
                    <OliviaQuestion question={question} answers={answers} value={answers[question.id]} lang={lang} t={t} onAnswer={handleAnswer} headingRef={headingRef} />
                )}

                {emergency && (
                    <OliviaEmergency
                        emergency={emergency}
                        answers={answers}
                        minor={isMinor(answers)}
                        lang={lang}
                        t={t}
                        place={place}
                        setPlace={setPlace}
                        onMistake={handleMistake}
                        headingRef={headingRef}
                    />
                )}

                {view === 'result' && !emergency && (
                    <OliviaResults
                        result={triage(raw)}
                        lang={lang}
                        t={t}
                        notice={notice}
                        place={place}
                        setPlace={setPlace}
                        onRestart={restart}
                        headingRef={headingRef}
                    />
                )}
            </OliviaStage>
        </div>
    );
};

export default Olivia;
