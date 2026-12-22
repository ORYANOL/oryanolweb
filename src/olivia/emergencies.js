// Emergency screens. A question option with `redFlag: '<key>'` opens the matching entry.
//   title -> a few words, readable at a glance
//   say   -> the sentence for the phone script
//   steps -> what to do while waiting: three or four short orders, most important first
//   fire  -> also show the fire service (118)
//   caring -> calm colours instead of red

export const EMERGENCIES = {
    breathing: {
        title: ['Trouble breathing', 'Difficulté à respirer'],
        say: ['Severe difficulty breathing', 'Grande difficulté à respirer'],
        steps: [
            ['Sit them upright, leaning forward', 'Asseyez la personne, penchée en avant'],
            ['Loosen clothes, open the windows', 'Desserrez les vêtements, aérez'],
            ['Asthma? Use their own inhaler', 'Asthme ? Utilisez son inhalateur'],
        ],
    },
    chest: {
        title: ['Chest pain', 'Douleur à la poitrine'],
        say: ['Chest pain', 'Douleur à la poitrine'],
        steps: [
            ['Stop everything and sit down', "Arrêtez tout et asseyez-vous"],
            ['Do not drive or ride yourself', 'Ne conduisez pas, ni voiture ni moto'],
            ['Collapsed and not breathing? Push hard and fast mid-chest', 'Effondré sans respirer ? Appuyez fort et vite au milieu de la poitrine'],
        ],
    },
    stroke: {
        title: ['Possible stroke', 'AVC possible'],
        say: ['Possible stroke: face, arm, leg or speech affected', 'AVC possible : visage, bras, jambe ou parole touchés'],
        steps: [
            ['Note the time it started', "Notez l'heure de début"],
            ['Nothing to eat, drink or swallow', 'Rien à manger, à boire ni à avaler'],
            ['Sleepy? Turn them on their side', 'Somnolent ? Tournez sur le côté'],
            ['Go even if it passes', 'Allez-y même si cela passe'],
        ],
    },
    unconscious: {
        title: ['Unconscious or confused', 'Inconscient ou confus'],
        say: ['Person unconscious or suddenly confused', 'Personne inconsciente ou soudainement confuse'],
        steps: [
            ['Breathing? Turn them on their side', 'Respire ? Tournez sur le côté'],
            ['Not breathing? Push hard and fast mid-chest', 'Ne respire pas ? Appuyez fort et vite au milieu de la poitrine'],
            ['Put nothing in the mouth', 'Ne mettez rien dans la bouche'],
        ],
    },
    seizure: {
        title: ['Convulsions', 'Convulsions'],
        say: ['Convulsions', 'Convulsions'],
        steps: [
            ['Clear the space, cushion the head', 'Dégagez autour, protégez la tête'],
            ['Do not hold them. Nothing in the mouth', 'Ne bloquez pas. Rien dans la bouche'],
            ['When it stops, turn them on their side', "Quand cela s'arrête, tournez sur le côté"],
            ['Fever too? Say so on the phone', 'De la fièvre ? Dites-le au téléphone'],
        ],
    },
    bleeding: {
        title: ['Heavy bleeding', 'Saignement grave'],
        say: ['Heavy bleeding, or blood in vomit or stools', 'Saignement abondant, ou sang dans les vomissements ou les selles'],
        steps: [
            ['Press hard on the wound, do not let go', 'Appuyez fort sur la plaie, sans relâcher'],
            ['Lie them down, keep them warm', 'Allongez la personne, au chaud'],
            ['Vomiting blood or black stools? Nothing to eat or drink', 'Sang vomi ou selles noires ? Rien à manger ni à boire'],
        ],
    },
    injury: {
        fire: true,
        title: ['Serious injury', 'Blessure grave'],
        say: ['Serious accident, head injury or large burn', 'Accident grave, choc à la tête ou brûlure étendue'],
        steps: [
            ['Stay clear of traffic and fire', 'Éloignez-vous de la route et du feu'],
            ['Neck or back hurt? Do not move them', 'Cou ou dos touché ? Ne déplacez pas'],
            ['Bleeding? Press hard', 'Saignement ? Appuyez fort'],
            ['Burn? 20 minutes of cool clean water, nothing else', "Brûlure ? 20 minutes d'eau fraîche et propre, rien d'autre"],
        ],
    },
    snake: {
        title: ['Snake bite or scorpion sting', 'Morsure de serpent ou piqûre de scorpion'],
        say: ['Snake bite or scorpion sting', 'Morsure de serpent ou piqûre de scorpion'],
        steps: [
            ['Stay still. Keep the limb from moving', 'Restez immobile. Bloquez le membre'],
            ['Take off rings and tight shoes', 'Retirez bagues et chaussures serrées'],
            ['Do not cut, suck or tie. No black stone', 'Ni coupure, ni succion, ni garrot, ni pierre noire'],
            ['Ask which hospital has antivenom', 'Demandez quel hôpital a du sérum'],
        ],
    },
    poison: {
        title: ['Poisoning', 'Intoxication'],
        say: ['Poison, pesticide or medicine overdose', 'Ingestion de poison, de pesticide ou surdose de médicament'],
        steps: [
            ['Do not make them vomit', 'Ne faites pas vomir'],
            ['No milk, no palm oil', "Ni lait, ni huile de palme"],
            ['Bring the bottle or packet', "Emportez la bouteille ou l'emballage"],
            ['On skin or eyes? Rinse with plenty of water', "Sur la peau ou les yeux ? Rincez à grande eau"],
        ],
    },
    allergy: {
        title: ['Severe allergy', 'Allergie grave'],
        say: ['Severe allergic reaction, swelling of the face or throat', 'Réaction allergique grave, gonflement du visage ou de la gorge'],
        steps: [
            ['Adrenaline pen? Use it now', "Stylo d'adrénaline ? Utilisez-le maintenant"],
            ['Hard to breathe? Sit up', 'Respire mal ? Position assise'],
            ['Faint? Lie down, legs raised', 'Malaise ? Allongé, jambes relevées'],
        ],
    },
    childdanger: {
        title: ['Danger signs in a child', "Signes de danger chez l'enfant"],
        say: ['Small child with danger signs: cannot drink, vomits everything or is limp', 'Petit enfant avec signes de danger : ne boit plus, vomit tout ou est tout mou'],
        steps: [
            ['Leave now, do not wait', "Partez maintenant, n'attendez pas"],
            ['Awake? Offer the breast or small sips', 'Éveillé ? Donnez le sein ou de petites gorgées'],
            ['Keep the child warm against you', "Gardez l'enfant au chaud contre vous"],
        ],
    },
    infant: {
        title: ['Fever in a young baby', 'Fièvre chez un tout-petit'],
        say: ['Baby under 2 months with fever', 'Bébé de moins de 2 mois avec de la fièvre'],
        steps: [
            ['Go to hospital now, even if calm', "Allez à l'hôpital maintenant, même s'il est calme"],
            ['Keep breastfeeding', "Continuez l'allaitement"],
            ['No medicine, no herbal tea', 'Ni médicament, ni tisane'],
        ],
    },
    pregdanger: {
        title: ['Pregnancy danger sign', 'Signe de danger, grossesse'],
        say: ['Danger sign in pregnancy or after birth', "Signe de danger pendant la grossesse ou après l'accouchement"],
        steps: [
            ['Go to a maternity hospital, not alone', 'Allez dans une maternité, accompagnée'],
            ['Waiting? Lie on your left side', 'En attendant, allongée sur le côté gauche'],
            ['Bring your pregnancy booklet', 'Prenez le carnet de grossesse'],
        ],
    },
    meningitis: {
        title: ['Possible meningitis', 'Méningite possible'],
        say: ['Possible meningitis: stiff neck or purple spots', 'Méningite possible : nuque raide ou taches violettes'],
        steps: [
            ['Go to hospital now, hours matter', "Allez à l'hôpital maintenant, chaque heure compte"],
            ['Do not try malaria medicine first', "N'essayez pas d'abord un antipaludique"],
            ['Tell people in close contact', 'Prévenez les proches en contact'],
        ],
    },
    haemorrhagic: {
        title: ['Fever with bleeding', 'Fièvre avec saignement'],
        say: ['Fever with bleeding', 'Fièvre avec saignement'],
        steps: [
            ['Call before going, so staff can prepare', "Appelez avant d'y aller, pour prévenir l'équipe"],
            ['Do not touch blood or vomit', 'Ne touchez ni sang ni vomissements'],
            ['One carer only, away from others', 'Un seul accompagnant, à l’écart'],
            ['No aspirin, no ibuprofen', 'Ni aspirine, ni ibuprofène'],
        ],
    },
    cholera: {
        title: ['Severe dehydration', 'Déshydratation grave'],
        say: ['Very watery diarrhoea with signs of dehydration', 'Diarrhée très liquide avec signes de déshydratation'],
        steps: [
            ['Sip rehydration solution (SRO) all the way', "Buvez du SRO par gorgées, jusqu'à l'hôpital"],
            ['No SRO? 1 litre clean water, 6 level teaspoons sugar, ½ teaspoon salt', "Pas de SRO ? 1 litre d'eau propre, 6 cuillères à café rases de sucre, ½ de sel"],
            ['Too sleepy to swallow? Give nothing', 'Trop somnolent pour avaler ? Ne donnez rien'],
        ],
    },
    abdomen: {
        title: ['Severe belly pain', 'Douleur grave au ventre'],
        say: ['Very strong belly pain, belly hard', 'Très forte douleur, ventre dur'],
        steps: [
            ['Nothing to eat or drink', 'Rien à manger ni à boire'],
            ['No laxative, no purge', 'Ni laxatif, ni purge'],
            ['Ask for a hospital with a surgeon', 'Demandez un hôpital avec chirurgien'],
        ],
    },
    suddenhead: {
        title: ['Sudden extreme headache', 'Mal de tête soudain et extrême'],
        say: ['Sudden headache, the worst ever', 'Mal de tête soudain, le pire de la vie'],
        steps: [
            ['Lie down somewhere quiet', 'Allongez-vous au calme'],
            ['Note the time it started', "Notez l'heure de début"],
            ['No aspirin, no ibuprofen', 'Ni aspirine, ni ibuprofène'],
        ],
    },
    spine: {
        title: ['Trapped nerves in the back', 'Nerfs du dos comprimés'],
        say: ['Back pain with numb groin or loss of bladder or bowel control', "Mal de dos avec entrejambe insensible ou perte de contrôle des urines ou des selles"],
        steps: [
            ['Go to hospital now', "Allez à l'hôpital maintenant"],
            ['No lifting, no massage', 'Ne portez rien, pas de massage'],
            ['Note when the numbness began', "Notez le début de l'engourdissement"],
        ],
    },
    testicle: {
        title: ['Sudden testicle pain', 'Douleur soudaine au testicule'],
        say: ['Sudden, strong testicle pain', 'Douleur soudaine et forte à un testicule'],
        steps: [
            ['Go to hospital now: about 6 hours to save it', "Allez à l'hôpital maintenant : environ 6 heures pour le sauver"],
            ['Nothing to eat or drink', 'Rien à manger ni à boire'],
            ['No shame: doctors see this often', 'Pas de gêne : les médecins connaissent'],
        ],
    },
    ectopic: {
        title: ['Belly pain in pregnancy', 'Mal au ventre et grossesse'],
        say: ['Pregnant or possibly pregnant, with pain low in the belly', 'Enceinte ou peut-être enceinte, avec douleur au bas du ventre'],
        steps: [
            ['Go to a maternity hospital, not alone', 'Allez dans une maternité, accompagnée'],
            ['Say "pregnancy" straight away', 'Dites « grossesse » tout de suite'],
            ['Nothing to eat or drink', 'Rien à manger ni à boire'],
        ],
    },
    suicide: {
        caring: true,
        title: ['You are not alone', "Vous n'êtes pas seul"],
        say: ['Person with thoughts of suicide or self-harm, who needs help now', "Personne avec des pensées suicidaires ou une envie de se faire du mal, qui a besoin d'aide maintenant"],
        steps: [
            ['Be with someone you trust, now', 'Restez avec une personne de confiance'],
            ['Put anything dangerous out of reach', 'Éloignez tout objet ou produit dangereux'],
            ['Say: "I need help, I am not safe"', "Dites : « J'ai besoin d'aide, je suis en danger »"],
            ['This can pass, and care helps', 'Cela peut passer, et les soins aident'],
        ],
    },
    // Used by the 112 button, when no sign was chosen.
    general: {
        fire: true,
        title: ['Get help now', "À l'aide, maintenant"],
        say: ['Medical emergency', 'Urgence médicale'],
        steps: [
            ['Not breathing? Push hard and fast mid-chest', 'Ne respire pas ? Appuyez fort et vite au milieu de la poitrine'],
            ['Breathing but not responding? Turn them on their side', 'Respire sans répondre ? Tournez sur le côté'],
            ['Send someone to guide the ambulance', "Envoyez quelqu'un guider l'ambulance"],
        ],
    },
};
