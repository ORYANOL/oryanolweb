// Safety regression tests. Run with: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { QUESTIONS, QUESTION_BY_ID } from './questions.js';
import { CONDITIONS } from './conditions.js';
import { EMERGENCIES } from './emergencies.js';
import { NUMBERS, TIERS, TIER_ORDER } from './benin.js';
import { COMBINATIONS, TIER_RULES, findEmergency, resolve, triage, visibleOptions } from './engine.js';
import { careTips, phoneScript, warningSigns } from './guidance.js';

// Repeatable random numbers, so that a failure can be reproduced.
function random(seed) {
    let s = seed;
    return () => {
        s = (s * 1664525 + 1013904223) % 4294967296;
        return s / 4294967296;
    };
}

// Answers every question as it comes up. `choose` may force an answer; `mild` picks harmless ones.
function walk(rand, { force = {}, mild = false, allowRed = true } = {}) {
    const raw = {};
    let steps = 0;
    for (let q = resolve(raw).next; q; q = resolve(raw).next) {
        steps += 1;
        assert.ok(steps < 40, 'the flow never ends');
        if (q.id in force && !(q.id in raw)) {
            raw[q.id] = force[q.id];
            continue;
        }
        if (q.type === 'scale') {
            raw[q.id] = mild ? 0 : Math.floor(rand() * 11);
            continue;
        }
        const options = visibleOptions(q, resolve(raw).answers).filter((o) => allowRed || !o.redFlag);
        const calm = options.find((o) => o.none) || options.find((o) => ['no', 'today'].includes(o.id));
        if (mild && calm) {
            raw[q.id] = q.type === 'multi' ? [calm.id] : calm.id;
        } else if (!q.required && !mild && rand() < 0.1) {
            raw[q.id] = 'unsure';
        } else if (q.type === 'multi') {
            const some = options.filter((o) => !o.none && rand() < 0.3).map((o) => o.id);
            raw[q.id] = some.length ? some : [options[Math.floor(rand() * options.length)].id];
        } else {
            raw[q.id] = options[Math.floor(rand() * options.length)].id;
        }
    }
    return { raw, steps };
}

const base = { age: 'adult', pregnancy: 'no', redflags: 'none', duration: 'today', severity: 0, history: ['none'] };

test('every red flag gives an emergency, even when all other answers are mild', () => {
    const rand = random(1);
    let checked = 0;
    for (const q of QUESTIONS) {
        for (const option of (q.options || []).filter((o) => o.redFlag)) {
            const contexts = [
                { age: 'u5' },
                { age: 'teen', pregnancy: 'no' },
                { age: 'adult', pregnancy: 'pregnant' },
                { age: 'senior' },
            ];
            let reached = 0;
            for (const context of contexts) {
                for (const concern of QUESTION_BY_ID.concern.options.map((o) => o.id)) {
                    const value = q.type === 'multi' ? [option.id] : option.id;
                    const { raw } = walk(rand, { mild: true, allowRed: false, force: { ...context, concern, [q.id]: value } });
                    const result = triage(raw);
                    if (!(q.id in result.answers)) continue;
                    if (![].concat(result.answers[q.id]).includes(option.id)) continue;
                    reached += 1;
                    assert.equal(result.tier, 'emergency', `${q.id}=${option.id}`);
                    assert.ok(EMERGENCIES[result.emergency.flag]);
                }
            }
            assert.ok(reached > 0, `${q.id}=${option.id} was never reached`);
            checked += 1;
        }
    }
    assert.ok(checked >= 20);
});

test('20,000 random journeys: a red flag is never downgraded, and every journey ends with advice', () => {
    const rand = random(2026);
    const lengths = [];
    const redOptions = QUESTIONS.flatMap((q) => (q.options || []).filter((o) => o.redFlag).map((o) => [q.id, o.id]));
    for (let i = 0; i < 20000; i += 1) {
        const { raw, steps } = walk(rand, { allowRed: i % 2 === 0 });
        const result = triage(raw);
        if (!result.emergency) lengths.push(steps);
        const red = redOptions.some(([q, o]) => [].concat(result.answers[q] ?? []).includes(o));
        if (red) assert.equal(result.tier, 'emergency', JSON.stringify(raw));
        assert.ok(TIER_ORDER.includes(result.tier));
        assert.ok(steps <= 12, `${steps} questions is too long: ${JSON.stringify(raw)}`);
        if (result.answers.fever === 'yes' || result.answers.concern === 'fever') {
            assert.ok(TIER_ORDER.indexOf(result.tier) >= TIER_ORDER.indexOf('today'), 'fever sent home');
        }
        if (QUESTIONS.some((q) => q.safety && result.answers[q.id] === 'unsure')) {
            assert.ok(TIER_ORDER.indexOf(result.tier) >= TIER_ORDER.indexOf('today'), 'unsure about a warning sign, sent home');
        }
        for (const lang of [0, 1]) {
            const text = [...careTips(result, lang), ...warningSigns(result, lang), ...phoneScript({ answers: result.answers, emergency: result.emergency, lang })];
            assert.ok(text.every((line) => line && !/undefined|null|\[object/.test(line)), JSON.stringify(text));
        }
    }
    lengths.sort((x, y) => x - y);
    assert.ok(lengths[Math.floor(lengths.length / 2)] <= 9, 'a typical journey is over 9 questions');
});

test('dangerous combinations are emergencies', () => {
    const cases = [
        ['infant', { age: 'u2m', redflags: 'none', concern: 'skin', fever: 'yes' }],
        ['infant', { age: 'u2m', redflags: 'none', concern: 'fever' }],
        ['cholera', { ...base, concern: 'gut', gutmain: ['diarrhoea'], stool: 'rice', gutwarn: ['dry'] }],
        ['childdanger', { age: 'u5', redflags: 'none', concern: 'gut', gutmain: ['vomit'], gutwarn: ['nofluid'] }],
        ['ectopic', { ...base, pregnancy: 'pregnant', concern: 'urine', urinemain: ['pelvic'] }],
        ['ectopic', { ...base, pregnancy: 'unsure', concern: 'gut', gutmain: ['pain'], region: 'll' }],
        ['pregdanger', { ...base, pregnancy: 'postpartum', concern: 'head', headmain: ['ache', 'vision'] }],
    ];
    for (const [flag, raw] of cases) assert.equal(triage(raw).emergency?.flag, flag, JSON.stringify(raw));
    assert.deepEqual([...new Set(COMBINATIONS.map((c) => c.flag))].filter((f) => !cases.some(([x]) => x === f)), []);
});

test('expected care level for typical situations', () => {
    const cases = [
        ['home', { ...base, concern: 'chest', coughkind: ['nose'], fever: 'no', severity: 2 }],
        ['home', { ...base, concern: 'body', bodywhere: 'back', bodyextra: ['strain'], fever: 'no', severity: 4 }],
        ['today', { ...base, concern: 'fever', feversigns: ['chills'], malariatest: 'nottested', severity: 3 }],
        ['today', { ...base, concern: 'fever', feversigns: ['none'], malariatest: 'negative', severity: 0 }],
        ['urgent', { ...base, pregnancy: 'pregnant', concern: 'fever', feversigns: ['chills'] }],
        ['urgent', { ...base, concern: 'fever', feversigns: ['chills'], history: ['sickle'] }],
        ['urgent', { ...base, concern: 'skin', skinkind: 'bite', skinextra: ['none'], fever: 'no' }],
        ['urgent', { ...base, concern: 'urine', urinemain: ['discharge'], urineextra: ['sex72'], fever: 'no' }],
        ['urgent', { ...base, redflags: 'unsure', concern: 'body', fever: 'no' }],
        ['soon', { ...base, concern: 'chest', coughkind: ['dry'], chestextra: ['none'], fever: 'no', duration: 'weeks' }],
        ['urgent', { ...base, pregnancy: 'pregnant', concern: 'gut', gutmain: ['pain'], region: 'um', gutwarn: ['none'], fever: 'no' }],
        ['urgent', { ...base, pregnancy: 'postpartum', concern: 'urine', urinemain: ['pelvic'], fever: 'no' }],
        ['urgent', { ...base, concern: 'gut', gutmain: ['pain', 'vomit', 'constip'], region: 'navel', gutwarn: ['none'], fever: 'no' }],
        ['soon', { ...base, concern: 'gut', gutmain: ['constip'], gutwarn: ['none'], fever: 'no', duration: 'week' }],
        ['soon', { ...base, concern: 'mood', moodsafe: 'no', moodsigns: ['sad'], fever: 'no' }],
    ];
    for (const [tier, raw] of cases) assert.equal(triage(raw).tier, tier, JSON.stringify(raw));
});

test('malaria is always suggested when there is fever, unless a test was negative', () => {
    const rand = random(7);
    for (let i = 0; i < 3000; i += 1) {
        const { raw } = walk(rand, { allowRed: false });
        const r = triage(raw);
        if (r.flags.feverish && r.answers.malariatest !== 'negative') {
            assert.ok(r.conditions.some((c) => c.condition.id === 'malaria'), JSON.stringify(raw));
        }
    }
});

test('changing an earlier answer drops the ones that no longer apply', () => {
    const raw = { ...base, concern: 'gut', gutmain: ['pain'], region: 'lr', gutwarn: ['hard'] };
    assert.equal(triage(raw).tier, 'emergency');
    const changed = triage({ ...raw, concern: 'chest', coughkind: ['dry'], fever: 'no' });
    assert.equal(changed.emergency, null);
    assert.ok(!('gutwarn' in changed.answers) && !('region' in changed.answers));
    assert.equal(findEmergency(resolve({ age: 'senior', redflags: 'pregdanger' }).answers), null);
});

test('all references exist and all text is in both languages', () => {
    const pair = (t, where) => assert.ok(Array.isArray(t) && t.length === 2 && t.every((s) => typeof s === 'string' && s.trim()), `missing text: ${where}`);
    for (const q of QUESTIONS) {
        pair(q.title, q.id);
        if (q.hint) pair(q.hint, q.id);
        for (const o of q.options || []) {
            pair(o.label, `${q.id}.${o.id}`);
            if (o.note) pair(o.note, `${q.id}.${o.id}`);
            if (o.redFlag) assert.ok(EMERGENCIES[o.redFlag], o.redFlag);
        }
    }
    for (const c of CONDITIONS) {
        pair(c.name, c.id); pair(c.about, c.id); pair(c.doctor, c.id);
        c.tests.forEach((t) => pair(t, c.id));
        for (const [q, o] of c.signs) assert.ok(QUESTION_BY_ID[q]?.options.some((x) => x.id === o), `${c.id}: ${q}.${o}`);
    }
    for (const [id, e] of Object.entries(EMERGENCIES)) {
        pair(e.title, id); pair(e.say, id);
        assert.ok(e.steps.length >= 3);
        e.steps.forEach((s) => pair(s, id));
    }
    for (const c of COMBINATIONS) assert.ok(EMERGENCIES[c.flag] && QUESTION_BY_ID[c.source]);
    for (const r of TIER_RULES) { pair(r.why, 'rule'); assert.ok(TIERS[r.tier]); }
});

test('short wording: questions fit on one line or two, answers in a few words', () => {
    for (const q of QUESTIONS) {
        for (const lang of [0, 1]) {
            assert.ok(q.title[lang].length <= 36, q.title[lang]);
            for (const o of q.options || []) assert.ok(o.label[lang].length <= 48, o.label[lang]);
        }
    }
});

test('Benin national numbers match the ARCEP list of 1 June 2026', () => {
    assert.deepEqual(Object.fromEntries(Object.entries(NUMBERS).map(([k, n]) => [k, n.tel])), {
        samu: '112', fire: '118', police: '117', women: '114', ministry: '136', social: '138',
    });
});
