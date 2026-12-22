// Turns a triage result into short practical advice and the phone script. Text pairs are [English, French].
// Lists are ordered by importance, because only the first few lines are shown.

import { EMERGENCIES } from './emergencies.js';
import { describe, reportedSigns } from './engine.js';

const pick = (rows, lang, max) => rows.filter(([show]) => show).map(([, text]) => text[lang]).slice(0, max);

export function careTips(result, lang) {
    const { flags: f, answers: a } = result;
    return pick([
        [a.skinkind === 'bite', ['Wash the bite with soap and water for 15 minutes', "Lavez la morsure 15 minutes à l'eau et au savon"]],
        [a.skinkind === 'burn', ['Cool it 20 minutes under clean water', "Refroidissez 20 minutes à l'eau propre"]],
        [a.skinkind === 'cut', ['Wash with clean water and soap, then cover', "Lavez à l'eau propre et au savon, puis couvrez"]],
        [f.dehydration, ['Sip rehydration solution (SRO) often', 'Buvez du SRO, souvent, par petites gorgées']],
        [f.needsMalariaTest, ['Get a malaria test before any malaria medicine', 'Test du paludisme avant tout antipaludique']],
        [f.freeMalariaCare, ['Ask for free malaria care: under 5s and pregnant women', 'Demandez la gratuité paludisme : moins de 5 ans et femmes enceintes']],
        [a.malariatest === 'positive', ['Finish the whole malaria treatment', 'Prenez tout le traitement du paludisme']],
        [f.avoidNsaid, ['No ibuprofen or aspirin for now', "Pas d'ibuprofène ni d'aspirine pour l'instant"]],
        [f.mood, ['Tell one person you trust today', "Parlez-en aujourd'hui à une personne de confiance"]],
        [f.mood, ['Breathe in for 4, out for 6', 'Inspirez sur 4, expirez sur 6']],
        [a.concern === 'body', ['Keep moving gently, no heavy loads', 'Bougez doucement, sans porter lourd']],
        [a.concern === 'chest', ['Avoid smoke and dust', 'Évitez fumée et poussière']],
        [a.concern === 'head', ['Get your blood pressure checked', 'Faites mesurer votre tension']],
        [f.feverish, ['Drink often, dress lightly', 'Buvez souvent, habillez-vous léger']],
        [true, ['Buy medicine only from a pharmacy', 'Achetez vos médicaments en pharmacie seulement']],
        [true, ['Drink water and rest', 'Buvez de l’eau et reposez-vous']],
    ], lang, 3);
}

export function warningSigns(result, lang) {
    const { flags: f, answers: a } = result;
    return pick([
        [true, ['Trouble breathing or chest pain', 'Mal à respirer ou à la poitrine']],
        [true, ['Confusion, convulsions, hard to wake', 'Confusion, convulsions, réveil difficile']],
        [f.youngChild, ['The child stops drinking', "L'enfant ne boit plus"]],
        [a.pregnancy === 'pregnant' || a.pregnancy === 'postpartum', ['Bleeding, or headache with blurred vision', 'Saignement, ou mal de tête avec vue trouble']],
        [f.feverish && !f.jaundice, ['Stiff neck, yellow eyes or bleeding', 'Nuque raide, yeux jaunes ou saignement']],
        [f.feverish && f.jaundice, ['Stiff neck or bleeding', 'Nuque raide ou saignement']],
        [f.dehydration, ['No urine for 8 hours', "Pas d'urine depuis 8 heures"]],
        [f.mood, ['Thoughts of self-harm', 'Envie de se faire du mal']],
        [a.concern === 'body', ['Numb groin or leaking urine', 'Entrejambe insensible ou fuites urinaires']],
        [a.concern === 'skin', ['It spreads fast, or fever starts', "Cela s'étend vite, ou fièvre"]],
        [a.concern === 'head', ['Weak side, trouble speaking', "Faiblesse d'un côté, mal à parler"]],
        [true, ['Clearly getting worse', 'Aggravation nette']],
    ], lang, 5);
}

// What to say on the phone. `place` is what the person typed about their location.
export function phoneScript({ answers: a = {}, emergency, lang, place }) {
    const L = lang === 1;
    const text = (id) => describe(id, a[id], lang);
    const lines = [];

    lines.push(`${L ? "Bonjour, j'appelle pour" : 'Hello, I am calling about'} ${text('age') || (L ? 'une urgence' : 'an emergency')}.`);
    const where = place?.trim();
    if (where) lines.push(`${L ? 'Nous sommes à' : 'We are at'} ${where}.`);

    if (emergency) lines.push(`${EMERGENCIES[emergency.flag].say[lang]}.`);
    else if (a.concern) lines.push(`${L ? 'Problème : ' : 'Problem: '}${text('concern').toLowerCase()}${a.duration && a.duration !== 'unsure' ? `, ${text('duration').toLowerCase()}` : ''}.`);

    const signs = reportedSigns(a, lang).filter((s) => !emergency || s !== describe('redflags', a.redflags, lang));
    if (signs.length) lines.push(`${L ? 'Signes : ' : 'Signs: '}${signs.map((s) => s.toLowerCase()).join(', ')}.`);
    if (a.pregnancy === 'pregnant' || a.pregnancy === 'postpartum') lines.push(`${text('pregnancy')}.`);
    const history = (Array.isArray(a.history) ? a.history : []).filter((h) => h !== 'none').map((h) => describe('history', h, lang));
    if (history.length) lines.push(`${L ? 'Maladies connues : ' : 'Known conditions: '}${history.join(', ').toLowerCase().replace(/\b(hiv|vih)\b/g, (m) => m.toUpperCase())}.`);

    lines.push(emergency
        ? (L ? 'Que dois-je faire en attendant ?' : 'What should I do while I wait?')
        : (L ? 'Où pouvez-vous nous recevoir ?' : 'Where can you see us?'));
    return lines;
}
