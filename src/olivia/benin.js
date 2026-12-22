// Everything specific to Benin: phone numbers, care settings, review status.
// To adapt Olivia to another country, this is the first file to change.

// Has a qualified clinician approved the questions, red flags and thresholds?
// While `reviewed` is false, Olivia tells every visitor so. Only change it after a real review.
export const CLINICAL_REVIEW = { reviewed: false, reviewer: '', date: '' };

// National short numbers. Source: ARCEP Bénin, "Liste des numéros courts d'accès aux services
// d'urgence ou d'intérêt général", version 1.1, 01/06/2026 (arcep.bj).
export const NUMBERS_SOURCE = {
    label: ['ARCEP Bénin, official short-number list, 1 June 2026', 'ARCEP Bénin, liste officielle des numéros courts, 1er juin 2026'],
    url: 'https://arcep.bj/les-ressources-en-numerotation/',
};

export const NUMBERS = {
    samu: { tel: '112', name: ['SAMU Bénin', 'SAMU Bénin'], use: ['Medical emergency', 'Urgence médicale'] },
    fire: { tel: '118', name: ['Fire service', 'Sapeurs-pompiers'], use: ['Accidents, fire, rescue', 'Accidents, incendies, secours'] },
    police: { tel: '117', name: ['Police', 'Police républicaine'], use: ['Danger, violence, road accidents', 'Danger, violences, accidents de la route'] },
    women: { tel: '114', name: ['National Institute for Women', 'Institut national de la femme'], use: ['Support after violence against women and girls', 'Aide après des violences faites aux femmes et aux filles'] },
    ministry: { tel: '136', name: ['Ministry of Health', 'Ministère de la Santé'], use: ['Health information, not for emergencies', 'Informations santé, pas pour les urgences'] },
    social: { tel: '138', name: ['Social Affairs line', 'Affaires sociales'], use: ['Help for children in difficulty', 'Aide aux enfants en difficulté'] },
};

// Hospital numbers are left out on purpose. The ones found online disagree with each other, and
// many still use the old 8-digit format that Benin replaced in November 2024. Call the hospital to
// check a number before adding it here, with the date: it will then appear in "Useful numbers".
// { name: 'CNHU-HKM, Cotonou', tel: '+229 01 ...', checkedOn: '2026-..-..' }
export const HOSPITALS = [];

export const MAPS_URL = {
    emergency: 'https://www.google.com/maps/search/?api=1&query=h%C3%B4pital+urgences',
    urgent: 'https://www.google.com/maps/search/?api=1&query=h%C3%B4pital',
    today: 'https://www.google.com/maps/search/?api=1&query=centre+de+sant%C3%A9',
    soon: 'https://www.google.com/maps/search/?api=1&query=centre+de+sant%C3%A9',
    home: 'https://www.google.com/maps/search/?api=1&query=pharmacie',
};

// How soon, and where. Order matters: later entries are more serious.
export const TIER_ORDER = ['home', 'soon', 'today', 'urgent', 'emergency'];

export const TIERS = {
    home: {
        icon: 'fa-mug-hot',
        title: ['Rest at home', 'Repos à la maison'],
        when: ['Not better in 2 to 3 days? See someone', "Pas mieux d'ici 2 à 3 jours ? Consultez"],
        place: ['Pharmacy', 'Pharmacie'],
        find: ['Find a pharmacy', 'Trouver une pharmacie'],
    },
    soon: {
        icon: 'fa-calendar-check',
        title: ['See someone this week', 'Consultez cette semaine'],
        when: ['It can wait a few days, not longer', 'Cela peut attendre quelques jours, pas plus'],
        place: ['Health centre', 'Centre de santé'],
        find: ['Find a health centre', 'Trouver un centre de santé'],
    },
    today: {
        icon: 'fa-clock',
        title: ['See someone today', "Consultez aujourd'hui"],
        when: ['Closed? Go to the hôpital de zone', "Fermé ? Allez à l'hôpital de zone"],
        place: ['Health centre', 'Centre de santé'],
        find: ['Find a health centre', 'Trouver un centre de santé'],
    },
    urgent: {
        icon: 'fa-truck-medical',
        title: ['Go to hospital now', "Allez à l'hôpital maintenant"],
        when: ['Do not wait for tomorrow, do not go alone', "N'attendez pas demain, n'y allez pas seul"],
        place: ['Hospital', 'Hôpital'],
        find: ['Find a hospital', 'Trouver un hôpital'],
    },
    emergency: {
        icon: 'fa-phone-volume',
        title: ['Call 112 now', 'Appelez le 112 maintenant'],
        when: ['Right now', 'Immédiatement'],
        place: ['Hospital', 'Hôpital'],
        find: ['Find a hospital', 'Trouver un hôpital'],
    },
};
