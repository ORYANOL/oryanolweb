// Interface text: [English, French]. Use as t('key'). Keep it to a few words.

export const LANGS = [
    { code: 'en', speech: 'en-GB', label: 'EN', name: 'English' },
    { code: 'fr', speech: 'fr-FR', label: 'FR', name: 'Français' },
];

const STRINGS = {
    hello: ["Hi, I'm Olivia", 'Bonjour, moi c’est Olivia'],
    intro: ["Yannick's medical advisor for Benin. Tell me what's wrong, I'll tell you where to go.", 'La conseillère santé de Yannick pour le Bénin. Dites-moi ce qui ne va pas, je vous dis où aller.'],
    start: ['Start', 'Commencer'],
    // The only disclaimer. Drop "Prototype" once CLINICAL_REVIEW.reviewed is true (benin.js).
    noticePrototype: ['Prototype guide, not a doctor', 'Guide prototype, pas un médecin'],
    notice: ['A guide, not a doctor', 'Un guide, pas un médecin'],
    back: ['Back', 'Retour'],
    next: ['Continue', 'Continuer'],
    unsure: ['Not sure', 'Je ne sais pas'],
    progress: ['Progress', 'Progression'],
    listen: ['Read aloud', 'Lire à voix haute'],
    stop: ['Stop reading', 'Arrêter la lecture'],
    language: ['Language', 'Langue'],
    emergency: ['Emergency', 'Urgence'],
    call: ['Call', 'Appeler'],
    noAnswer: ['No answer? Go to the nearest hospital', "Pas de réponse ? Allez à l'hôpital le plus proche"],
    mistake: ['Tapped by mistake', 'Appui par erreur'],
    script: ['What to say', 'Quoi dire'],
    place: ['Your area or a landmark', 'Votre quartier ou un repère'],
    translation: ['In English', 'En anglais'],
    copy: ['Copy', 'Copier'],
    copyAll: ['Copy all', 'Tout copier'],
    copied: ['Copied', 'Copié'],
    copyFailed: ['Could not copy', 'Copie impossible'],
    tabDo: ['To do', 'À faire'],
    tabWhy: ['Causes', 'Causes'],
    tabSay: ['To say', 'À dire'],
    tabs: ['Details', 'Détails'],
    watch: ['Go to hospital if', "Allez à l'hôpital si"],
    watchUrgent: ['Call 112 if', 'Appelez le 112 si'],
    ideasNote: ['Possible, not certain', 'Possible, pas certain'],
    noIdeas: ['Nothing clear. A health worker can look further.', 'Rien de clair. Un soignant pourra chercher.'],
    fit: ['Match', 'Correspondance'],
    toConfirm: ['Test', 'Examen'],
    specialist: ['See', 'Voir'],
    print: ['Print', 'Imprimer'],
    share: ['Share', 'Partager'],
    restart: ['Start again', 'Recommencer'],
    support: ['Find someone to talk to', "Trouver quelqu'un à qui parler"],
    summaryTitle: ['Summary from Olivia (guide, not a diagnosis)', "Résumé d'Olivia (guide, pas un diagnostic)"],
};

export const translator = (lang) => (key) => STRINGS[key][lang];
