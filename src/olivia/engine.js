// Olivia's decision engine. Plain functions with no interface code, so that the rules can be read,
// reviewed and tested on their own (npm test). No AI and no network: same answers, same result.
//
// Order of authority:
//   1. an emergency sign always wins, whatever else was answered
//   2. TIER_RULES set how soon and where; the most serious matching rule wins
//   3. CONDITIONS only suggest explanations, and cannot lower the tier

import { QUESTIONS, QUESTION_BY_ID, isInfant, isYoungChild, isMinor, maybePregnant } from './questions.js';
import { CONDITIONS } from './conditions.js';
import { TIER_ORDER } from './benin.js';

const list = (value) => (Array.isArray(value) ? value : value === undefined ? [] : [value]);
const has = (a, id, value) => list(a[id]).includes(value);
const answered = (value) => (Array.isArray(value) ? value.length > 0 : value !== undefined);

export const visibleOptions = (question, answers) => (question.options || []).filter((o) => !o.when || o.when(answers));

// Walks the questions in order and keeps only answers that still apply. If someone goes back and
// changes "belly" to "skin", what they said about their belly no longer counts.
export function resolve(raw) {
    const answers = {};
    const steps = [];
    for (const question of QUESTIONS) {
        if (question.when && !question.when(answers)) continue;
        steps.push(question);
        let value = raw[question.id];
        if (question.options && answered(value) && value !== 'unsure') {
            const allowed = visibleOptions(question, answers).map((o) => o.id);
            value = Array.isArray(value) ? value.filter((v) => allowed.includes(v)) : allowed.includes(value) ? value : undefined;
        }
        if (answered(value)) answers[question.id] = value;
    }
    return { answers, steps, next: steps.find((q) => !(q.id in answers)) || null };
}

const isFeverish = (a) => a.concern === 'fever' || a.fever === 'yes';

// Dangerous only in combination. Single dangerous answers carry `redFlag` in questions.js.
export const COMBINATIONS = [
    { flag: 'infant', source: 'fever', when: (a) => isInfant(a) && isFeverish(a) },
    { flag: 'cholera', source: 'gutwarn', when: (a) => a.stool === 'rice' && (has(a, 'gutwarn', 'dry') || has(a, 'gutwarn', 'nofluid')) },
    { flag: 'childdanger', source: 'gutwarn', when: (a) => isYoungChild(a) && has(a, 'gutwarn', 'nofluid') },
    { flag: 'ectopic', source: 'urinemain', when: (a) => maybePregnant(a) && a.pregnancy !== 'postpartum' && has(a, 'urinemain', 'pelvic') },
    { flag: 'ectopic', source: 'region', when: (a) => maybePregnant(a) && a.pregnancy !== 'postpartum' && ['lr', 'lm', 'll'].includes(a.region) },
    { flag: 'pregdanger', source: 'headmain', when: (a) => ['pregnant', 'postpartum'].includes(a.pregnancy) && has(a, 'headmain', 'ache') && has(a, 'headmain', 'vision') },
];

// Returns { flag, source } for the first emergency sign, or null.
export function findEmergency(answers) {
    for (const question of QUESTIONS) {
        const hit = (question.options || []).find((o) => o.redFlag && has(answers, question.id, o.id));
        if (hit) return { flag: hit.redFlag, source: question.id };
    }
    const combo = COMBINATIONS.find((c) => c.when(answers));
    if (!combo) return null;
    return { flag: combo.flag, source: combo.source in answers ? combo.source : 'concern' };
}

const R = (tier, why, when) => ({ tier, why, when });

export const TIER_RULES = [
    // Hospital, within hours
    R('urgent', ['Fever during pregnancy or after birth', "Fièvre pendant la grossesse ou après l'accouchement"], (a) => isFeverish(a) && ['pregnant', 'postpartum'].includes(a.pregnancy)),
    R('urgent', ['Fever with sickle cell disease', 'Fièvre avec drépanocytose'], (a) => isFeverish(a) && has(a, 'history', 'sickle')),
    R('urgent', ['Fever with weak immunity', 'Fièvre avec immunité faible'], (a) => isFeverish(a) && has(a, 'history', 'immune')),
    R('urgent', ['Fever with yellow eyes or dark urine', 'Fièvre avec yeux jaunes ou urines foncées'], (a) => has(a, 'feversigns', 'jaundice') || (isFeverish(a) && (has(a, 'gutwarn', 'jaundice') || has(a, 'tiredsigns', 'jaundice')))),
    R('urgent', ['Fever with very pale skin', 'Fièvre avec forte pâleur'], (a) => has(a, 'feversigns', 'pale') || (isFeverish(a) && has(a, 'tiredsigns', 'pale'))),
    R('urgent', ['Possible contact with a haemorrhagic fever', 'Contact possible avec une fièvre hémorragique'], (a) => has(a, 'feversigns', 'lassa')),
    R('urgent', ['Fever with shortness of breath', 'Fièvre avec essoufflement'], (a) => isFeverish(a) && has(a, 'coughkind', 'effort')),
    R('urgent', ['Blood when coughing', 'Sang dans les crachats'], (a) => has(a, 'coughkind', 'blood')),
    R('urgent', ['Very watery, frequent diarrhoea', 'Diarrhée très liquide et fréquente'], (a) => a.stool === 'rice'),
    R('urgent', ['Drinks do not stay down', 'Les boissons ne restent pas'], (a) => has(a, 'gutwarn', 'nofluid')),
    R('urgent', ['Signs of dehydration', 'Signes de déshydratation'], (a) => has(a, 'gutwarn', 'dry')),
    R('urgent', ['Pain in the lower right belly', 'Douleur en bas à droite du ventre'], (a) => a.region === 'lr'),
    R('urgent', ['Fever with strong pain in the belly', 'Fièvre avec forte douleur au ventre'], (a) => isFeverish(a) && has(a, 'gutmain', 'pain') && a.severity >= 6),
    R('urgent', ['Belly pain during pregnancy or after birth', "Mal au ventre pendant la grossesse ou après l'accouchement"], (a) => ['pregnant', 'postpartum'].includes(a.pregnancy) && (has(a, 'gutmain', 'pain') || has(a, 'urinemain', 'pelvic'))),
    R('urgent', ['Belly pain with vomiting and no stools: the bowel may be blocked', "Mal au ventre avec vomissements et sans selles : l'intestin est peut-être bloqué"], (a) => ['pain', 'vomit', 'constip'].every((s) => has(a, 'gutmain', s))),
    R('urgent', ['Knock to the head', 'Choc à la tête'], (a) => has(a, 'headextra', 'knock')),
    R('urgent', ['Headache during pregnancy or after birth', "Mal de tête pendant la grossesse ou après l'accouchement"], (a) => ['pregnant', 'postpartum'].includes(a.pregnancy) && has(a, 'headmain', 'ache')),
    R('urgent', ['Swelling during pregnancy or after birth', "Gonflement pendant la grossesse ou après l'accouchement"], (a) => ['pregnant', 'postpartum'].includes(a.pregnancy) && has(a, 'tiredsigns', 'swelling')),
    R('urgent', ['Animal bite: rabies vaccine needed quickly', 'Morsure animale : vaccin contre la rage à faire vite'], (a) => a.skinkind === 'bite'),
    R('urgent', ['Skin problem spreading fast', 'Problème de peau qui s’étend vite'], (a) => has(a, 'skinextra', 'spreading')),
    R('urgent', ['Possible broken bone', 'Fracture possible'], (a) => has(a, 'bodyextra', 'deformed')),
    R('urgent', ['Hot, swollen joint', 'Articulation chaude et gonflée'], (a) => has(a, 'bodyextra', 'hot')),
    R('urgent', ['Possible blood clot in the leg', 'Caillot possible dans la jambe'], (a) => has(a, 'bodyextra', 'calf')),
    R('urgent', ['Cannot urinate', "Impossible d'uriner"], (a) => has(a, 'urinemain', 'blocked')),
    R('urgent', ['Fever with a urine problem', 'Fièvre avec un problème urinaire'], (a) => isFeverish(a) && a.concern === 'urine'),
    R('urgent', ['HIV prevention works only if started within 72 hours, the sooner the better', "La prévention du VIH n'agit que si elle commence dans les 72 heures, le plus tôt possible"], (a) => has(a, 'urineextra', 'sex72')),
    R('urgent', ['Hearing or seeing things others do not', 'Voix ou visions que les autres ne perçoivent pas'], (a) => has(a, 'moodsigns', 'voices')),
    R('urgent', ['Emergency signs could not be ruled out', "Les signes d'urgence n'ont pas pu être écartés"], (a) => a.redflags === 'unsure'),
    R('urgent', ['The problem feels unbearable', 'Le problème est jugé insupportable'], (a) => a.severity >= 8),

    // Health centre, within 24 hours
    R('today', ['Any fever in Benin needs a malaria test within 24 hours', 'Au Bénin, toute fièvre demande un test du paludisme dans les 24 heures'], isFeverish),
    R('today', ['Baby under 2 months', 'Bébé de moins de 2 mois'], isInfant),
    R('today', ['Diarrhoea or vomiting in a small child', 'Diarrhée ou vomissements chez un petit enfant'], (a) => isYoungChild(a) && (has(a, 'gutmain', 'diarrhoea') || has(a, 'gutmain', 'vomit'))),
    R('today', ['Blood or mucus in stools', 'Sang ou glaires dans les selles'], (a) => a.stool === 'bloody'),
    R('today', ['Yellow eyes', 'Yeux jaunes'], (a) => has(a, 'gutwarn', 'jaundice') || has(a, 'tiredsigns', 'jaundice')),
    R('today', ['Shortness of breath', 'Essoufflement'], (a) => has(a, 'coughkind', 'effort')),
    R('today', ['Whistling breath', 'Respiration sifflante'], (a) => has(a, 'coughkind', 'wheeze')),
    R('today', ['Fainting', 'Évanouissement'], (a) => has(a, 'headmain', 'faint')),
    R('today', ['Blurred vision', 'Vue trouble'], (a) => has(a, 'headmain', 'vision')),
    R('today', ['Wound that may need care or a tetanus vaccine', "Plaie qui peut demander des soins ou un vaccin tétanos"], (a) => has(a, 'skinextra', 'dirty') || has(a, 'skinextra', 'pus')),
    R('today', ['Sickle cell pain needs early relief', 'La douleur de la drépanocytose se calme tôt'], (a) => has(a, 'history', 'sickle') && a.severity >= 4),
    R('today', ['Blood in urine', 'Sang dans les urines'], (a) => has(a, 'urinemain', 'blood')),
    R('today', ['Side pain with a urine problem', 'Douleur sur le côté avec un problème urinaire'], (a) => has(a, 'urinemain', 'flank')),
    R('today', ['Urine problem in pregnancy', 'Problème urinaire pendant la grossesse'], (a) => a.concern === 'urine' && a.pregnancy === 'pregnant'),
    R('today', ['Possible high blood sugar', 'Taux de sucre peut-être élevé'], (a) => has(a, 'tiredsigns', 'thirst')),
    R('today', ['Very pale, or breathless with little effort', "Forte pâleur, ou essoufflement au moindre effort"], (a) => has(a, 'tiredsigns', 'pale')),
    R('today', ['Swelling of the legs or face', 'Gonflement des jambes ou du visage'], (a) => has(a, 'tiredsigns', 'swelling')),
    R('today', ['Daily life is hard to manage', 'Le quotidien devient difficile'], (a) => a.severity >= 6),
    R('today', ['An important warning sign was answered "not sure"', "Réponse « je ne sais pas » à un signe d'alerte important"], (a) => QUESTIONS.some((q) => q.safety && a[q.id] === 'unsure')),

    // Health centre, this week
    R('soon', ['Lasting 2 weeks or more', 'Dure depuis 2 semaines ou plus'], (a) => ['weeks', 'months'].includes(a.duration)),
    R('soon', ['Not better after several days', "Pas d'amélioration après plusieurs jours"], (a) => a.duration === 'week'),
    R('soon', ['It was not clear whether there is fever', "La présence de fièvre n'est pas certaine"], (a) => a.fever === 'unsure'),
    R('soon', ['Small child', 'Petit enfant'], isYoungChild),
    R('soon', ['Age 65 or older', '65 ans ou plus'], (a) => a.age === 'senior'),
    R('soon', ['Pregnancy or recent birth', 'Grossesse ou accouchement récent'], (a) => ['pregnant', 'postpartum'].includes(a.pregnancy)),
    R('soon', ['A known condition may change the picture', 'Une maladie connue peut changer la situation'], (a) => list(a.history).some((h) => h !== 'none' && h !== 'unsure')),
    R('soon', ['Skin problem to be seen', 'Problème de peau à montrer'], (a) => ['ulcer', 'patch', 'boil', 'burn'].includes(a.skinkind) || has(a, 'skinextra', 'blisters') || has(a, 'skinextra', 'night')),
    R('soon', ['Tuberculosis should be ruled out', 'La tuberculose doit être écartée'], (a) => has(a, 'chestextra', 'tbcontact') || has(a, 'chestextra', 'weight') || has(a, 'chestextra', 'nightsweats')),
    R('soon', ['Unplanned weight loss or night sweats', 'Perte de poids involontaire ou sueurs la nuit'], (a) => has(a, 'tiredsigns', 'weight') || has(a, 'tiredsigns', 'nightsweats') || has(a, 'tiredsigns', 'periods')),
    R('soon', ['A urine or intimate problem needs a test', 'Un problème urinaire ou intime demande un test'], (a) => a.concern === 'urine'),
    R('soon', ['Tingling or numbness', 'Fourmillements ou engourdissement'], (a) => has(a, 'headmain', 'tingle')),
    R('soon', ['Talking to someone early helps', "En parler tôt à quelqu'un aide"], (a) => a.concern === 'mood'),
];

const FIT = [
    { min: 6, id: 'strong' },
    { min: 4, id: 'good' },
    { min: 0, id: 'some' },
];

function scoreConditions(answers) {
    const ranked = CONDITIONS.filter((c) => !c.needs || c.needs(answers))
        .map((condition) => {
            const matches = condition.signs.filter(([q, option]) => has(answers, q, option));
            const score = matches.reduce((sum, [, , weight]) => sum + weight, 0);
            const evidence = matches.filter(([, , weight]) => weight > 0).map(([q, option]) => ({ question: q, option }));
            return { condition, score, evidence, fit: FIT.find((f) => score >= f.min)?.id };
        })
        .filter((r) => r.score >= (r.condition.min || 2))
        .sort((x, y) => y.score - x.score);

    // With a fever, malaria is never crowded out by better-scoring ideas.
    const top = ranked.slice(0, 4);
    const malaria = isFeverish(answers) && ranked.find((r) => r.condition.id === 'malaria');
    if (malaria && !top.includes(malaria)) top[top.length - 1] = malaria;
    return top;
}

export function triage(raw) {
    const { answers } = resolve(raw);
    const emergency = findEmergency(answers);
    const matched = TIER_RULES.filter((rule) => rule.when(answers));
    const tier = emergency
        ? 'emergency'
        : matched.reduce((top, rule) => (TIER_ORDER.indexOf(rule.tier) > TIER_ORDER.indexOf(top) ? rule.tier : top), 'home');

    return {
        answers,
        emergency,
        tier,
        reasons: matched.filter((rule) => rule.tier === tier).map((rule) => rule.why),
        conditions: scoreConditions(answers),
        flags: {
            feverish: isFeverish(answers),
            needsMalariaTest: isFeverish(answers) && answers.malariatest !== 'positive',
            pregnant: maybePregnant(answers),
            minor: isMinor(answers),
            youngChild: isYoungChild(answers),
            freeMalariaCare: isFeverish(answers) && (isYoungChild(answers) || answers.pregnancy === 'pregnant'),
            dehydration: has(answers, 'gutmain', 'diarrhoea') || has(answers, 'gutmain', 'vomit') || has(answers, 'feversigns', 'gut'),
            avoidNsaid: isFeverish(answers) || maybePregnant(answers) || has(answers, 'gutmain', 'burn') || has(answers, 'history', 'heart'),
            jaundice: ['feversigns', 'gutwarn', 'tiredsigns'].some((q) => has(answers, q, 'jaundice')),
            mood: answers.concern === 'mood',
        },
    };
}

// The label of one answer, as a sign that can stand alone ("Fever" rather than "Yes").
export function describe(questionId, optionId, lang) {
    const option = (QUESTION_BY_ID[questionId]?.options || []).find((o) => o.id === optionId);
    return option ? (option.note || option.label)[lang] : '';
}

// Everything reported, for the summary and the phone script.
export function reportedSigns(answers, lang) {
    const skip = ['age', 'pregnancy', 'concern', 'duration', 'severity', 'history'];
    return Object.entries(answers)
        .filter(([id]) => !skip.includes(id))
        .flatMap(([id, value]) => list(value).map((v) => (v === 'none' || v === 'unsure' ? '' : describe(id, v, lang))))
        .filter(Boolean);
}
