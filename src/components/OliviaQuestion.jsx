import React, { useEffect, useRef, useState } from 'react';
import { visibleOptions } from '../olivia/engine';

// Position of each belly spot on the drawing, in percent. The figure faces the reader,
// so the person's right side is on the left of the screen.
const SPOTS = { ur: [30, 25], um: [50, 21], ul: [70, 25], navel: [50, 49], lr: [31, 72], lm: [50, 79], ll: [69, 72] };

// A face that follows the slider: the mouth drops, the brows tighten.
const Face = ({ level }) => {
    const mood = 1 - level / 5; // 1 = fine, -1 = unbearable
    const brow = Math.max(0, -mood) * 7;
    return (
        <svg className="ol-face" viewBox="0 0 120 120" aria-hidden="true" style={{ '--heat': `${level * 10}%` }}>
            <circle cx="60" cy="60" r="54" />
            <path d={`M34 ${40 - brow * 0.3} L50 ${40 + brow}`} />
            <path d={`M86 ${40 - brow * 0.3} L70 ${40 + brow}`} />
            <ellipse cx="43" cy="54" rx="4.5" ry={level >= 8 ? 1.6 : 5.5} />
            <ellipse cx="77" cy="54" rx="4.5" ry={level >= 8 ? 1.6 : 5.5} />
            <path d={`M38 ${80 - mood * 4} Q60 ${80 + mood * 18} 82 ${80 - mood * 4}`} />
        </svg>
    );
};

// One question per screen. Single choices move on by themselves after a short beat.
const OliviaQuestion = ({ question, answers, value, lang, t, onAnswer, headingRef }) => {
    const isMulti = question.type === 'multi';
    const isScale = question.type === 'scale';
    const isBelly = question.type === 'belly';
    const [picked, setPicked] = useState(value);
    const [level, setLevel] = useState(typeof value === 'number' ? value : question.start);
    const timer = useRef(null);
    const options = visibleOptions(question, answers);

    useEffect(() => () => clearTimeout(timer.current), []);

    const submitSoon = (answer) => {
        setPicked(answer);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => onAnswer(answer), isBelly ? 480 : 240);
    };

    const isOn = (id) => (Array.isArray(picked) ? picked.includes(id) : picked === id);

    const choose = (option) => {
        if (!isMulti) return submitSoon(option.id);
        if (option.none) return submitSoon([option.id]);
        const current = Array.isArray(picked) ? picked.filter((id) => !options.find((o) => o.id === id)?.none) : [];
        const nextPicked = current.includes(option.id) ? current.filter((id) => id !== option.id) : [...current, option.id];
        // An emergency sign does not wait for "Continue".
        if (option.redFlag && nextPicked.includes(option.id)) return submitSoon(nextPicked);
        clearTimeout(timer.current);
        return setPicked(nextPicked);
    };

    const layout = question.layout || (isMulti ? 'pills' : 'rows');
    const ready = isScale || (isMulti && Array.isArray(picked) && picked.length > 0);
    const scaleText = isScale ? question.scaleLabels.filter(([from]) => level >= from).at(-1)[1][lang] : '';
    const spot = isBelly && options.find((o) => o.id === picked);

    return (
        <>
            <div className="ol-body">
                <h2 ref={headingRef} tabIndex={-1}>{question.title[lang]}</h2>

                {(question.type === 'single' || isMulti) && (
                    <div className={`ol-options ol-${layout}`}>
                        {options.map((option, index) => (
                            <button
                                key={option.id}
                                type="button"
                                className={`ol-option ${isOn(option.id) ? 'is-on' : ''} ${option.none ? 'is-none' : ''}`}
                                style={{ '--i': index }}
                                aria-pressed={isOn(option.id)}
                                onClick={() => choose(option)}
                            >
                                {option.icon && <i className={`fa-solid ${option.icon}`} aria-hidden="true"></i>}
                                <span>{option.label[lang]}{option.sub && <small>{option.sub[lang]}</small>}</span>
                            </button>
                        ))}
                    </div>
                )}

                {isBelly && (
                    <div className="ol-belly">
                        <div className="ol-torso">
                            <svg viewBox="0 0 260 300" aria-hidden="true">
                                <path d="M44 6 C34 70 56 104 52 150 C48 200 22 226 20 294 L240 294 C238 226 212 200 208 150 C204 104 226 70 216 6 Z" />
                                <circle cx="130" cy="147" r="4" />
                            </svg>
                            {options.filter((o) => SPOTS[o.id]).map((o) => (
                                <button
                                    key={o.id}
                                    type="button"
                                    className={`ol-spot ${isOn(o.id) || picked === 'all' ? 'is-on' : ''}`}
                                    style={{ left: `${SPOTS[o.id][0]}%`, top: `${SPOTS[o.id][1]}%` }}
                                    aria-label={o.label[lang]}
                                    aria-pressed={isOn(o.id)}
                                    onClick={() => choose(o)}
                                ></button>
                            ))}
                            <span className="ol-side is-right" aria-hidden="true">{lang ? 'Droite' : 'Right'}</span>
                            <span className="ol-side is-left" aria-hidden="true">{lang ? 'Gauche' : 'Left'}</span>
                        </div>
                        <button type="button" className={`ol-option ol-everywhere ${isOn('all') ? 'is-on' : ''}`} aria-pressed={isOn('all')} onClick={() => submitSoon('all')}>
                            {(spot || options.find((o) => o.id === 'all')).label[lang]}
                        </button>
                    </div>
                )}

                {isScale && (
                    <div className="ol-scale">
                        <Face level={level} />
                        <p key={scaleText}>{scaleText}</p>
                        <input
                            type="range"
                            min={question.min}
                            max={question.max}
                            value={level}
                            aria-label={question.title[lang]}
                            aria-valuetext={`${level}/10, ${scaleText}`}
                            style={{ '--fill': `${(level / question.max) * 100}%` }}
                            onChange={(e) => setLevel(Number(e.target.value))}
                        />
                    </div>
                )}
            </div>

            {/* One place for the next move: "Not sure" until something is chosen, then "Continue". */}
            <div className="ol-foot">
                {ready ? (
                    <button key="next" type="button" className="ol-btn ol-btn-main" onClick={() => onAnswer(isMulti ? picked : level)}>
                        {t('next')}
                    </button>
                ) : !question.required && (
                    <button key="unsure" type="button" className="ol-btn ol-btn-quiet" aria-pressed={picked === 'unsure'} onClick={() => submitSoon('unsure')}>
                        {t('unsure')}
                    </button>
                )}
            </div>
        </>
    );
};

export default OliviaQuestion;
