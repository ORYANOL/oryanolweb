// Olivia's questions, in the order they are asked. Keep them short: one idea, a few words.
//
// Every piece of text is a pair: [English, French].
//   when(a)   -> the question is only asked if this returns true (a = answers so far)
//   type      -> 'single' | 'multi' | 'belly' | 'scale'
//   layout    -> 'tiles' (icon cards) | 'signs' (compact icon cards) | none (rows or pills)
//   safety    -> answering "not sure" here can never end in home care (see engine.js)
//   required  -> cannot be skipped
//   redFlag   -> on an option: choosing it stops the flow and opens that emergency screen
//                (the value is a key of EMERGENCIES in emergencies.js)
//   none      -> on an option: "none of these", it clears the other choices
//   note      -> on an option: the full wording, used in the phone script and summary
//
// "unsure" is a reserved answer, added by the interface to every question that is not required.

const has = (a, id, value) => (Array.isArray(a[id]) ? a[id].includes(value) : a[id] === value);
const concern = (id) => (a) => a.concern === id;
const childbearing = (a) => a.age === 'teen' || a.age === 'adult';

export const isInfant = (a) => a.age === 'u2m';
export const isYoungChild = (a) => a.age === 'u2m' || a.age === 'u5';
export const isMinor = (a) => ['u2m', 'u5', 'child', 'teen'].includes(a.age);
// "Not sure" is handled as "could be pregnant": the safer assumption.
export const maybePregnant = (a) => ['pregnant', 'postpartum', 'unsure'].includes(a.pregnancy);

const NONE = { id: 'none', none: true, label: ['None of these', 'Rien de tout ça'] };

export const QUESTIONS = [
    {
        id: 'age',
        type: 'single',
        required: true,
        layout: 'tiles',
        title: ['Who is it for?', "C'est pour qui ?"],
        options: [
            { id: 'u2m', icon: 'fa-baby', label: ['Baby', 'Bébé'], sub: ['0 to 2 months', '0 à 2 mois'], note: ['a baby under 2 months old', 'un bébé de moins de 2 mois'] },
            { id: 'u5', icon: 'fa-child-reaching', label: ['Small child', 'Petit enfant'], sub: ['Up to 4', "Jusqu'à 4 ans"], note: ['a child aged 2 months to 4 years', 'un enfant de 2 mois à 4 ans'] },
            { id: 'child', icon: 'fa-child', label: ['Child', 'Enfant'], sub: ['5 to 11', '5 à 11 ans'], note: ['a child aged 5 to 11', 'un enfant de 5 à 11 ans'] },
            { id: 'teen', icon: 'fa-person-walking', label: ['Teenager', 'Ado'], sub: ['12 to 17', '12 à 17 ans'], note: ['a teenager aged 12 to 17', 'un jeune de 12 à 17 ans'] },
            { id: 'adult', icon: 'fa-user', label: ['Adult', 'Adulte'], sub: ['18 to 64', '18 à 64 ans'], note: ['an adult', 'un adulte'] },
            { id: 'senior', icon: 'fa-person-cane', label: ['Older adult', 'Senior'], sub: ['65 or over', '65 ans et plus'], note: ['a person aged 65 or over', 'une personne de 65 ans ou plus'] },
        ],
    },
    {
        id: 'redflags',
        type: 'single',
        safety: true,
        layout: 'signs',
        title: ['Any of these right now?', 'Un de ces signes, maintenant ?'],
        options: [
            { id: 'breathing', redFlag: 'breathing', icon: 'fa-lungs', label: ['Struggling to breathe', 'Du mal à respirer'], note: ['Severe trouble breathing', 'Grande difficulté à respirer'] },
            { id: 'chest', redFlag: 'chest', icon: 'fa-heart-pulse', label: ['Chest pain', 'Douleur à la poitrine'] },
            { id: 'stroke', redFlag: 'stroke', icon: 'fa-brain', label: ['Weak face, arm or speech', 'Visage, bras ou parole touchés'] },
            { id: 'unconscious', redFlag: 'unconscious', icon: 'fa-bed', label: ['Unconscious or confused', 'Inconscient ou confus'] },
            { id: 'seizure', redFlag: 'seizure', icon: 'fa-bolt', label: ['Convulsions', 'Convulsions'] },
            { id: 'bleeding', redFlag: 'bleeding', icon: 'fa-droplet', label: ['Heavy bleeding', 'Saignement abondant'] },
            { id: 'injury', redFlag: 'injury', icon: 'fa-car-burst', label: ['Bad accident or burn', 'Accident ou brûlure grave'] },
            { id: 'snake', redFlag: 'snake', icon: 'fa-staff-snake', label: ['Snake or scorpion', 'Serpent ou scorpion'], note: ['Snake bite or scorpion sting', 'Morsure de serpent ou piqûre de scorpion'] },
            { id: 'poison', redFlag: 'poison', icon: 'fa-skull-crossbones', label: ['Poison or overdose', 'Poison ou surdose'] },
            { id: 'allergy', redFlag: 'allergy', icon: 'fa-face-dizzy', label: ['Face or throat swelling', 'Visage ou gorge qui gonfle'] },
            { id: 'childdanger', redFlag: 'childdanger', icon: 'fa-baby', when: isYoungChild, label: ['Limp, or cannot drink', 'Tout mou, ou ne boit plus'], note: ['Child limp, cannot drink, or vomits everything', 'Enfant tout mou, qui ne boit plus ou vomit tout'] },
            { id: 'pregdanger', redFlag: 'pregdanger', icon: 'fa-person-pregnant', when: childbearing, label: ['Pregnant: bleeding or pain', 'Enceinte : sang ou douleur'], note: ['Bleeding or strong pain in pregnancy or after birth', "Saignement ou forte douleur pendant la grossesse ou après l'accouchement"] },
            { id: 'suicide', redFlag: 'suicide', icon: 'fa-hand-holding-heart', label: ['Suicidal thoughts', 'Pensées suicidaires'] },
            // Last on purpose: every sign is seen before it can be ruled out.
            { id: 'none', none: true, icon: 'fa-check', label: ['None of these', 'Rien de tout ça'] },
        ],
    },
    {
        id: 'concern',
        type: 'single',
        required: true,
        layout: 'tiles',
        title: ["What's wrong?", "Qu'est-ce qui ne va pas ?"],
        options: [
            { id: 'fever', icon: 'fa-temperature-high', label: ['Fever', 'Fièvre'] },
            { id: 'chest', icon: 'fa-lungs', label: ['Cough or cold', 'Toux ou rhume'] },
            { id: 'gut', icon: 'fa-utensils', label: ['Belly', 'Ventre'] },
            { id: 'head', icon: 'fa-head-side-virus', label: ['Head', 'Tête'] },
            { id: 'skin', icon: 'fa-hand-dots', label: ['Skin or wound', 'Peau ou plaie'] },
            { id: 'body', icon: 'fa-bone', label: ['Back or joints', 'Dos ou articulations'] },
            { id: 'urine', icon: 'fa-toilet', label: ['Urine or intimate', 'Urines ou intime'] },
            { id: 'tired', icon: 'fa-battery-quarter', label: ['Tiredness', 'Fatigue'] },
            { id: 'mood', icon: 'fa-cloud-rain', label: ['Mood or sleep', 'Moral ou sommeil'] },
        ],
    },
    {
        id: 'duration',
        type: 'single',
        title: ['Since when?', 'Depuis quand ?'],
        options: [
            { id: 'today', label: ['Today', "Aujourd'hui"] },
            { id: 'days', label: ['2 to 3 days', '2 à 3 jours'] },
            { id: 'week', label: ['About a week', 'Environ une semaine'] },
            { id: 'weeks', label: ['2 weeks or more', '2 semaines ou plus'] },
            { id: 'months', label: ['Over 3 months', 'Plus de 3 mois'] },
        ],
    },

    // Asked for every concern, because malaria must never be missed.
    {
        id: 'fever',
        type: 'single',
        when: (a) => a.concern !== 'fever',
        title: ['Any fever or chills?', 'Fièvre ou frissons ?'],
        options: [
            { id: 'yes', label: ['Yes', 'Oui'], note: ['Fever', 'Fièvre'] },
            { id: 'no', label: ['No', 'Non'], note: ['No fever', 'Pas de fièvre'] },
        ],
    },
    {
        id: 'pregnancy',
        type: 'single',
        when: (a) => childbearing(a) && (['gut', 'urine', 'head', 'tired', 'fever'].includes(a.concern) || a.fever === 'yes'),
        title: ['Could there be a pregnancy?', 'Une grossesse est-elle possible ?'],
        options: [
            { id: 'no', label: ['No', 'Non'] },
            { id: 'pregnant', label: ['Yes, or maybe', 'Oui, ou peut-être'], note: ['Pregnant, or possibly pregnant', 'Enceinte, ou peut-être enceinte'] },
            { id: 'postpartum', label: ['Gave birth recently', 'Accouchement récent'], note: ['Gave birth recently', 'Accouchement récent'] },
        ],
    },

    // --- Fever ---
    {
        id: 'feversigns',
        type: 'multi',
        safety: true,
        when: concern('fever'),
        title: ['What else?', "Quoi d'autre ?"],
        options: [
            { id: 'chills', label: ['Chills', 'Frissons'] },
            { id: 'aches', label: ['Headache, aches', 'Mal de tête, courbatures'] },
            { id: 'cough', label: ['Cough', 'Toux'] },
            { id: 'gut', label: ['Diarrhoea, vomiting', 'Diarrhée, vomissements'] },
            { id: 'rash', label: ['Rash', 'Boutons'] },
            { id: 'burning', label: ['Burning urine', 'Brûlures en urinant'] },
            { id: 'pale', label: ['Very pale', 'Très pâle'] },
            { id: 'jaundice', label: ['Yellow eyes, dark urine', 'Yeux jaunes, urines foncées'] },
            { id: 'stiffneck', redFlag: 'meningitis', label: ['Stiff neck', 'Nuque raide'] },
            { id: 'bleed', redFlag: 'haemorrhagic', label: ['Bleeding gums or nose', 'Gencives ou nez qui saignent'] },
            { id: 'lassa', label: ['Contact with haemorrhagic fever', 'Contact avec une fièvre hémorragique'] },
            NONE,
        ],
    },
    {
        id: 'malariatest',
        type: 'single',
        when: concern('fever'),
        title: ['Malaria test done?', 'Test du paludisme fait ?'],
        options: [
            { id: 'nottested', label: ['Not yet', 'Pas encore'], note: ['No malaria test yet', 'Pas encore de test du paludisme'] },
            { id: 'positive', label: ['Positive', 'Positif'], note: ['Malaria test positive', 'Test du paludisme positif'] },
            { id: 'negative', label: ['Negative', 'Négatif'], note: ['Malaria test negative', 'Test du paludisme négatif'] },
        ],
    },

    // --- Cough, cold, throat ---
    {
        id: 'coughkind',
        type: 'multi',
        safety: true,
        when: concern('chest'),
        title: ['What is it like?', 'Comment est-ce ?'],
        options: [
            { id: 'dry', label: ['Dry cough', 'Toux sèche'] },
            { id: 'phlegm', label: ['Wet cough', 'Toux grasse'] },
            { id: 'nose', label: ['Runny nose', 'Nez qui coule'] },
            { id: 'throat', label: ['Sore throat', 'Mal de gorge'] },
            { id: 'wheeze', label: ['Whistling breath', 'Souffle qui siffle'] },
            { id: 'effort', label: ['Breathless when active', "Essoufflé à l'effort"] },
            { id: 'blood', label: ['Coughing blood', 'Sang en toussant'] },
            { id: 'rest', redFlag: 'breathing', label: ['Fast breathing at rest', 'Souffle rapide au repos'] },
        ],
    },
    {
        id: 'chestextra',
        type: 'multi',
        when: (a) => a.concern === 'chest' && ['weeks', 'months'].includes(a.duration),
        title: ['Any of these too?', 'Et aussi ?'],
        options: [
            { id: 'nightsweats', label: ['Night sweats', 'Sueurs la nuit'] },
            { id: 'weight', label: ['Weight loss', 'Perte de poids'] },
            { id: 'tbcontact', label: ['Someone at home has TB', 'Tuberculose à la maison'] },
            NONE,
        ],
    },

    // --- Belly ---
    {
        id: 'gutmain',
        type: 'multi',
        when: concern('gut'),
        title: ['What is happening?', 'Que se passe-t-il ?'],
        options: [
            { id: 'pain', label: ['Pain', 'Douleur'], note: ['Belly pain', 'Mal au ventre'] },
            { id: 'diarrhoea', label: ['Diarrhoea', 'Diarrhée'] },
            { id: 'vomit', label: ['Vomiting', 'Vomissements'] },
            { id: 'burn', label: ['Acid, burning', 'Acidité, brûlures'] },
            { id: 'constip', label: ['Constipation', 'Constipation'] },
        ],
    },
    {
        id: 'region',
        type: 'belly',
        when: (a) => a.concern === 'gut' && has(a, 'gutmain', 'pain'),
        title: ['Where does it hurt?', 'Où est la douleur ?'],
        options: [
            { id: 'ur', label: ['Upper right', 'En haut à droite'], note: ['Pain in the upper right belly', 'Douleur en haut à droite du ventre'] },
            { id: 'um', label: ['Upper middle', 'En haut au milieu'], note: ['Pain in the upper middle belly', 'Douleur en haut du ventre, au milieu'] },
            { id: 'ul', label: ['Upper left', 'En haut à gauche'], note: ['Pain in the upper left belly', 'Douleur en haut à gauche du ventre'] },
            { id: 'navel', label: ['Around the navel', 'Autour du nombril'], note: ['Pain around the navel', 'Douleur autour du nombril'] },
            { id: 'lr', label: ['Lower right', 'En bas à droite'], note: ['Pain in the lower right belly', 'Douleur en bas à droite du ventre'] },
            { id: 'lm', label: ['Lower middle', 'En bas au milieu'], note: ['Pain in the lower middle belly', 'Douleur en bas du ventre, au milieu'] },
            { id: 'll', label: ['Lower left', 'En bas à gauche'], note: ['Pain in the lower left belly', 'Douleur en bas à gauche du ventre'] },
            { id: 'all', label: ['Everywhere', 'Partout'], note: ['Pain all over the belly', 'Douleur dans tout le ventre'] },
        ],
    },
    {
        id: 'stool',
        type: 'single',
        safety: true,
        when: (a) => a.concern === 'gut' && has(a, 'gutmain', 'diarrhoea'),
        title: ['What are the stools like?', 'Comment sont les selles ?'],
        options: [
            { id: 'loose', label: ['Loose', 'Molles'], note: ['Loose stools', 'Selles molles'] },
            { id: 'rice', label: ['Like water, non-stop', "Comme de l'eau, sans arrêt"], note: ['Very watery, frequent stools like rice water', "Selles très liquides et fréquentes, comme de l'eau de riz"] },
            { id: 'bloody', label: ['With blood or mucus', 'Avec du sang ou des glaires'], note: ['Blood or mucus in stools', 'Sang ou glaires dans les selles'] },
        ],
    },
    {
        id: 'gutwarn',
        type: 'multi',
        safety: true,
        when: concern('gut'),
        title: ['Any of these?', 'Un de ces signes ?'],
        options: [
            { id: 'dry', label: ['Very thirsty, little urine', "Grande soif, peu d'urine"] },
            { id: 'nofluid', label: ['Cannot keep water down', "Vomit même l'eau"] },
            { id: 'hard', redFlag: 'abdomen', label: ['Belly hard as wood', 'Ventre dur comme du bois'] },
            { id: 'black', redFlag: 'bleeding', label: ['Black stools', 'Selles noires'] },
            { id: 'jaundice', label: ['Yellow eyes', 'Yeux jaunes'] },
            NONE,
        ],
    },

    // --- Head ---
    {
        id: 'headmain',
        type: 'multi',
        when: concern('head'),
        title: ['What is happening?', 'Que se passe-t-il ?'],
        options: [
            { id: 'ache', label: ['Headache', 'Mal de tête'] },
            { id: 'dizzy', label: ['Dizziness', 'Vertiges'] },
            { id: 'faint', label: ['Fainting', 'Évanouissement'] },
            { id: 'tingle', label: ['Tingling, numbness', 'Fourmillements'] },
            { id: 'vision', label: ['Blurred vision', 'Vue trouble'] },
        ],
    },
    {
        id: 'headextra',
        type: 'multi',
        safety: true,
        when: concern('head'),
        title: ['Any of these?', 'Un de ces signes ?'],
        options: [
            { id: 'thunder', redFlag: 'suddenhead', label: ['Sudden, worst pain ever', "D'un coup, la pire douleur"] },
            { id: 'weak', redFlag: 'stroke', label: ['Weak on one side', "Faiblesse d'un côté"] },
            { id: 'stiffneck', redFlag: 'meningitis', label: ['Stiff neck', 'Nuque raide'] },
            { id: 'knock', label: ['After a knock', 'Après un choc'], note: ['After a knock to the head', 'Après un choc à la tête'] },
            { id: 'throb', label: ['Throbs on one side', "Ça bat d'un côté"] },
            { id: 'light', label: ['Light hurts', 'La lumière gêne'] },
            { id: 'spin', label: ['The room spins', 'Tout tourne'] },
            { id: 'stress', label: ['Stress, little sleep', 'Stress, peu de sommeil'] },
            NONE,
        ],
    },

    // --- Skin ---
    {
        id: 'skinkind',
        type: 'single',
        when: concern('skin'),
        title: ['What do you see?', 'Que voyez-vous ?'],
        options: [
            { id: 'rash', label: ['Rash or itching', 'Boutons ou démangeaisons'] },
            { id: 'boil', label: ['Hot swelling, boil', 'Gonflement chaud, furoncle'] },
            { id: 'cut', label: ['Cut or wound', 'Coupure ou plaie'] },
            { id: 'burn', label: ['Small burn', 'Petite brûlure'] },
            { id: 'bite', label: ['Animal bite or scratch', "Morsure ou griffure d'animal"] },
            { id: 'ulcer', label: ['Sore that will not heal', 'Plaie qui ne guérit pas'] },
            { id: 'patch', label: ['Pale, numb patch', 'Tache claire, insensible'] },
        ],
    },
    {
        id: 'skinextra',
        type: 'multi',
        safety: true,
        when: concern('skin'),
        title: ['Any of these?', 'Un de ces signes ?'],
        options: [
            { id: 'spreading', label: ['Spreading fast', "S'étend vite"] },
            { id: 'purple', redFlag: 'meningitis', label: ['Purple spots', 'Taches violettes'] },
            { id: 'pus', label: ['Pus, bad smell', 'Pus, mauvaise odeur'] },
            { id: 'dirty', label: ['Dirty or deep', 'Sale ou profonde'] },
            { id: 'night', label: ['Itches at night', 'Gratte la nuit'] },
            { id: 'blisters', label: ['Blisters', 'Cloques'] },
            { id: 'ring', label: ['Ring shape', "Forme d'anneau"] },
            { id: 'painless', label: ['Painless', 'Sans douleur'] },
            NONE,
        ],
    },

    // --- Back, joints ---
    {
        id: 'bodywhere',
        type: 'single',
        when: concern('body'),
        title: ['Where does it hurt?', 'Où est la douleur ?'],
        options: [
            { id: 'back', label: ['Back or neck', 'Dos ou cou'], note: ['Back or neck pain', 'Douleur au dos ou au cou'] },
            { id: 'joint', label: ['One joint', 'Une articulation'], note: ['Pain in one joint', 'Douleur dans une articulation'] },
            { id: 'joints', label: ['Several joints', 'Plusieurs articulations'], note: ['Pain in several joints', 'Douleur dans plusieurs articulations'] },
            { id: 'limb', label: ['Arm or leg', 'Bras ou jambe'], note: ['Pain in an arm or leg', 'Douleur dans un bras ou une jambe'] },
            { id: 'muscles', label: ['All over', 'Un peu partout'], note: ['Muscle pain all over', 'Douleurs musculaires diffuses'] },
        ],
    },
    {
        id: 'bodyextra',
        type: 'multi',
        safety: true,
        when: concern('body'),
        title: ['Any of these?', 'Un de ces signes ?'],
        options: [
            { id: 'strain', label: ['After effort or a fall', 'Après un effort ou une chute'] },
            { id: 'legdown', label: ['Runs down the leg', 'Descend dans la jambe'] },
            { id: 'stiff', label: ['Stiff every morning', 'Raide chaque matin'] },
            { id: 'hot', label: ['Hot, swollen joint', 'Articulation chaude, gonflée'] },
            { id: 'calf', label: ['One swollen calf', 'Un mollet gonflé'] },
            { id: 'deformed', label: ['Deformed, or cannot stand on it', "Déformé, ou impossible d'appuyer"] },
            { id: 'cauda', redFlag: 'spine', label: ['Numb groin, or leaking urine', 'Entrejambe insensible, ou fuites urinaires'] },
            NONE,
        ],
    },

    // --- Urine and intimate ---
    {
        id: 'urinemain',
        type: 'multi',
        safety: true,
        when: concern('urine'),
        title: ['What is happening?', 'Que se passe-t-il ?'],
        options: [
            { id: 'burning', label: ['Burning', 'Brûlures'], note: ['Burning when urinating', 'Brûlures en urinant'] },
            { id: 'often', label: ['Going very often', 'Envies fréquentes'], note: ['Urinating very often', "Envies fréquentes d'uriner"] },
            { id: 'blood', label: ['Blood in urine', 'Sang dans les urines'] },
            { id: 'flank', label: ['Side or low back pain', 'Mal au côté ou aux reins'] },
            { id: 'pelvic', label: ['Low belly pain', 'Mal au bas du ventre'] },
            { id: 'discharge', label: ['Discharge, itching', 'Pertes, démangeaisons'] },
            { id: 'sore', label: ['Sore or lump', 'Plaie ou bouton'] },
            { id: 'blocked', label: ['Cannot urinate', "Impossible d'uriner"] },
            { id: 'testicle', redFlag: 'testicle', label: ['Sudden testicle pain', 'Douleur soudaine au testicule'] },
        ],
    },
    {
        id: 'urineextra',
        type: 'multi',
        when: concern('urine'),
        title: ['Any of these?', 'Un de ces cas ?'],
        options: [
            { id: 'sex72', label: ['Unprotected or forced sex, last 3 days', 'Rapport non protégé ou forcé, 3 derniers jours'] },
            { id: 'newpartner', label: ['New partner', 'Nouveau partenaire'] },
            { id: 'lake', label: ['Bathed in a lake or river', 'Baignade en lac ou rivière'] },
            { id: 'thirst', label: ['Always thirsty', 'Toujours soif'] },
            NONE,
        ],
    },

    // --- Tiredness ---
    {
        id: 'tiredsigns',
        type: 'multi',
        when: concern('tired'),
        title: ['What else?', "Quoi d'autre ?"],
        options: [
            { id: 'poor', label: ['Poor sleep, stress', 'Mauvais sommeil, stress'] },
            { id: 'pale', label: ['Pale, quickly breathless', 'Pâle, vite essoufflé'] },
            { id: 'thirst', label: ['Very thirsty', 'Très soif'] },
            { id: 'weight', label: ['Weight loss', 'Perte de poids'] },
            { id: 'nightsweats', label: ['Night sweats', 'Sueurs la nuit'] },
            { id: 'swelling', label: ['Swollen legs or face', 'Jambes ou visage gonflés'] },
            { id: 'periods', label: ['Heavy periods', 'Règles abondantes'], when: (a) => ['child', 'teen', 'adult'].includes(a.age) },
            { id: 'jaundice', label: ['Yellow eyes', 'Yeux jaunes'] },
            NONE,
        ],
    },

    // --- Mood ---
    {
        id: 'moodsafe',
        type: 'single',
        safety: true,
        when: concern('mood'),
        title: ['Any thoughts of self-harm?', 'Envie de se faire du mal ?'],
        options: [
            { id: 'no', label: ['No', 'Non'], note: ['No thoughts of self-harm', "Pas d'envie de se faire du mal"] },
            { id: 'yes', redFlag: 'suicide', label: ['Yes', 'Oui'], note: ['Thoughts of death or self-harm', 'Pensées de mort ou envie de se faire du mal'] },
        ],
    },
    {
        id: 'moodsigns',
        type: 'multi',
        when: concern('mood'),
        title: ['What does it feel like?', 'Que ressentez-vous ?'],
        options: [
            { id: 'sad', label: ['Sad or empty', 'Tristesse ou vide'] },
            { id: 'worry', label: ['Constant worry', 'Inquiétude permanente'] },
            { id: 'panic', label: ['Sudden fear', 'Peur soudaine'], note: ['Panic attacks', 'Crises de panique'] },
            { id: 'sleep', label: ['Cannot sleep', 'Impossible de dormir'] },
            { id: 'event', label: ['After a loss or shock', 'Après un deuil ou un choc'] },
            { id: 'substance', label: ['Drinking more to cope', "Plus d'alcool pour tenir"] },
            { id: 'voices', label: ['Hearing or seeing things', 'Voix ou visions'] },
        ],
    },

    // --- Everyone ---
    {
        id: 'severity',
        type: 'scale',
        required: true,
        title: ['How bad is it?', 'À quel point ?'],
        min: 0,
        max: 10,
        start: 4,
        scaleLabels: [
            [0, ['Barely there', 'À peine']],
            [3, ['Annoying', 'Gênant']],
            [6, ['Hard to manage', 'Difficile à vivre']],
            [8, ['Unbearable', 'Insupportable']],
        ],
    },
    {
        id: 'history',
        type: 'multi',
        title: ['Any known condition?', 'Une maladie connue ?'],
        options: [
            { id: 'sickle', label: ['Sickle cell', 'Drépanocytose'] },
            { id: 'bp', label: ['High blood pressure', 'Hypertension'] },
            { id: 'diabetes', label: ['Diabetes', 'Diabète'] },
            { id: 'asthma', label: ['Asthma', 'Asthme'] },
            { id: 'heart', label: ['Heart or kidneys', 'Cœur ou reins'], note: ['Heart or kidney disease', 'Maladie du cœur ou des reins'] },
            { id: 'immune', label: ['HIV, weak immunity', 'VIH, immunité faible'] },
            { id: 'none', none: true, label: ['None', 'Aucune'] },
        ],
    },
];

export const QUESTION_BY_ID = Object.fromEntries(QUESTIONS.map((q) => [q.id, q]));
