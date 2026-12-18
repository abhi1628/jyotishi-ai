// Classical reference data for Parashari (Vedic) astrology.

export const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
export const RASHI = ['Mesha', 'Vrishabha', 'Mithuna', 'Karka', 'Simha', 'Kanya', 'Tula', 'Vrishchika', 'Dhanu', 'Makara', 'Kumbha', 'Meena'];
export const SIGN_SHORT = ['Ar', 'Ta', 'Ge', 'Cn', 'Le', 'Vi', 'Li', 'Sc', 'Sg', 'Cp', 'Aq', 'Pi'];
export const SIGN_LORD = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];
export const SIGN_ELEMENT = ['Fire', 'Earth', 'Air', 'Water'];
export const SIGN_MODALITY = ['Movable (Chara)', 'Fixed (Sthira)', 'Dual (Dwiswabhava)'];

export const PLANET_ABBR = { Sun: 'Su', Moon: 'Mo', Mars: 'Ma', Mercury: 'Me', Jupiter: 'Ju', Venus: 'Ve', Saturn: 'Sa', Rahu: 'Ra', Ketu: 'Ke', Lagna: 'Asc' };
export const PLANET_HINDI = { Sun: 'Surya', Moon: 'Chandra', Mars: 'Mangal', Mercury: 'Budh', Jupiter: 'Guru', Venus: 'Shukra', Saturn: 'Shani', Rahu: 'Rahu', Ketu: 'Ketu' };
export const NATURAL_BENEFICS = ['Jupiter', 'Venus', 'Mercury', 'Moon'];
export const NATURAL_MALEFICS = ['Sun', 'Mars', 'Saturn', 'Rahu', 'Ketu'];

export const NAKSHATRAS = [
  ['Ashwini', 'Ketu', 'Ashwini Kumaras'], ['Bharani', 'Venus', 'Yama'], ['Krittika', 'Sun', 'Agni'],
  ['Rohini', 'Moon', 'Brahma'], ['Mrigashira', 'Mars', 'Soma'], ['Ardra', 'Rahu', 'Rudra'],
  ['Punarvasu', 'Jupiter', 'Aditi'], ['Pushya', 'Saturn', 'Brihaspati'], ['Ashlesha', 'Mercury', 'Nagas'],
  ['Magha', 'Ketu', 'Pitris'], ['Purva Phalguni', 'Venus', 'Bhaga'], ['Uttara Phalguni', 'Sun', 'Aryaman'],
  ['Hasta', 'Moon', 'Savitar'], ['Chitra', 'Mars', 'Vishvakarma'], ['Swati', 'Rahu', 'Vayu'],
  ['Vishakha', 'Jupiter', 'Indra-Agni'], ['Anuradha', 'Saturn', 'Mitra'], ['Jyeshtha', 'Mercury', 'Indra'],
  ['Mula', 'Ketu', 'Nirriti'], ['Purva Ashadha', 'Venus', 'Apas'], ['Uttara Ashadha', 'Sun', 'Vishvedevas'],
  ['Shravana', 'Moon', 'Vishnu'], ['Dhanishtha', 'Mars', 'Ashta Vasus'], ['Shatabhisha', 'Rahu', 'Varuna'],
  ['Purva Bhadrapada', 'Jupiter', 'Aja Ekapada'], ['Uttara Bhadrapada', 'Saturn', 'Ahirbudhnya'], ['Revati', 'Mercury', 'Pushan'],
].map(([name, lord, deity]) => ({ name, lord, deity }));

// Gana / yoni etc. kept short: gana per nakshatra (Deva, Manushya, Rakshasa).
export const NAK_GANA = ['Deva', 'Manushya', 'Rakshasa', 'Manushya', 'Deva', 'Manushya', 'Deva', 'Deva', 'Rakshasa', 'Rakshasa', 'Manushya', 'Manushya', 'Deva', 'Rakshasa', 'Deva', 'Rakshasa', 'Deva', 'Rakshasa', 'Rakshasa', 'Manushya', 'Manushya', 'Deva', 'Rakshasa', 'Rakshasa', 'Manushya', 'Manushya', 'Deva'];
export const NAK_NADI = ['Adi', 'Madhya', 'Antya', 'Antya', 'Madhya', 'Adi', 'Adi', 'Madhya', 'Antya', 'Antya', 'Madhya', 'Adi', 'Adi', 'Madhya', 'Antya', 'Antya', 'Madhya', 'Adi', 'Adi', 'Madhya', 'Antya', 'Antya', 'Madhya', 'Adi', 'Adi', 'Madhya', 'Antya'];
// Gandmool nakshatras (junctions of water and fire signs).
export const GANDMOOL = ['Ashwini', 'Ashlesha', 'Magha', 'Jyeshtha', 'Mula', 'Revati'];

export const TITHIS = ['Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi'];
export const YOGAS_PANCHANG = ['Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda', 'Sukarma', 'Dhriti', 'Shula', 'Ganda', 'Vriddhi', 'Dhruva', 'Vyaghata', 'Harshana', 'Vajra', 'Siddhi', 'Vyatipata', 'Variyan', 'Parigha', 'Shiva', 'Siddha', 'Sadhya', 'Shubha', 'Shukla', 'Brahma', 'Indra', 'Vaidhriti'];
export const KARANAS_MOVABLE = ['Bava', 'Balava', 'Kaulava', 'Taitila', 'Garaja', 'Vanija', 'Vishti'];
export const VARA = ['Ravivar (Sunday)', 'Somvar (Monday)', 'Mangalvar (Tuesday)', 'Budhvar (Wednesday)', 'Guruvar (Thursday)', 'Shukravar (Friday)', 'Shanivar (Saturday)'];
export const VARA_LORD = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];

export const DASHA_ORDER = ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury'];
export const DASHA_YEARS = { Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7, Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17 };

export const EXALT = { Sun: [0, 10], Moon: [1, 3], Mars: [9, 28], Mercury: [5, 15], Jupiter: [3, 5], Venus: [11, 27], Saturn: [6, 20], Rahu: [1, 20], Ketu: [7, 20] };
export const OWN = { Sun: [4], Moon: [3], Mars: [0, 7], Mercury: [2, 5], Jupiter: [8, 11], Venus: [1, 6], Saturn: [9, 10], Rahu: [10], Ketu: [7] };
export const MOOLA = { Sun: [4, 0, 20], Moon: [1, 4, 30], Mars: [0, 0, 12], Mercury: [5, 16, 20], Jupiter: [8, 0, 10], Venus: [6, 0, 15], Saturn: [10, 0, 20] };

export const FRIENDS = {
  Sun: { f: ['Moon', 'Mars', 'Jupiter'], n: ['Mercury'], e: ['Venus', 'Saturn'] },
  Moon: { f: ['Sun', 'Mercury'], n: ['Mars', 'Jupiter', 'Venus', 'Saturn'], e: [] },
  Mars: { f: ['Sun', 'Moon', 'Jupiter'], n: ['Venus', 'Saturn'], e: ['Mercury'] },
  Mercury: { f: ['Sun', 'Venus'], n: ['Mars', 'Jupiter', 'Saturn'], e: ['Moon'] },
  Jupiter: { f: ['Sun', 'Moon', 'Mars'], n: ['Saturn'], e: ['Mercury', 'Venus'] },
  Venus: { f: ['Mercury', 'Saturn'], n: ['Mars', 'Jupiter'], e: ['Sun', 'Moon'] },
  Saturn: { f: ['Mercury', 'Venus'], n: ['Jupiter'], e: ['Sun', 'Moon', 'Mars'] },
  Rahu: { f: ['Mercury', 'Venus', 'Saturn'], n: ['Jupiter'], e: ['Sun', 'Moon', 'Mars'] },
  Ketu: { f: ['Mars', 'Venus', 'Saturn'], n: ['Mercury', 'Jupiter'], e: ['Sun', 'Moon'] },
};

// The Moon is not treated as combust: its closeness to the Sun is already scored as a waning/dark Moon (paksha bala).
export const COMBUST_ORB = { Mars: 17, Mercury: 14, Jupiter: 11, Venus: 10, Saturn: 15 };
export const COMBUST_ORB_RETRO = { Mercury: 12, Venus: 8 };
// Special graha drishti (counted inclusively, 7th is common to all).
export const ASPECTS = { Sun: [7], Moon: [7], Mercury: [7], Venus: [7], Mars: [4, 7, 8], Jupiter: [5, 7, 9], Saturn: [3, 7, 10], Rahu: [5, 7, 9], Ketu: [5, 7, 9] };
// House where each planet gets directional strength (dig bala).
export const DIG_BALA = { Sun: 10, Mars: 10, Jupiter: 1, Mercury: 1, Moon: 4, Venus: 4, Saturn: 7 };

export const HOUSE_NAMES = ['Tanu', 'Dhana', 'Sahaja', 'Sukha', 'Putra', 'Ari / Roga', 'Kalatra', 'Ayu / Randhra', 'Dharma / Bhagya', 'Karma', 'Labha', 'Vyaya'];
export const HOUSE_TOPICS = [
  'self, body, health, personality, overall direction of life',
  'wealth, family, speech, food, early education, savings',
  'courage, siblings, communication, short travel, skills, self-effort',
  'mother, home, property, vehicles, inner peace, schooling',
  'children, intelligence, creativity, past-life merit (purva punya), mantra',
  'enemies, disease, debts, litigation, service, daily work',
  'marriage, spouse, partnerships, business dealings, public',
  'longevity, sudden events, inheritance, secrets, occult, transformation',
  'father, guru, dharma, fortune, higher learning, pilgrimage',
  'career, status, authority, actions (karma) in the world',
  'gains, income, elder siblings, friends, fulfilment of desires',
  'losses, expenses, foreign lands, sleep, isolation, moksha',
];

export const PLANET_KARAKA = {
  Sun: 'soul, father, authority, government, vitality, self-confidence',
  Moon: 'mind, mother, emotions, peace, nourishment, public',
  Mars: 'energy, courage, siblings, land, surgery, discipline, conflict',
  Mercury: 'intellect, speech, business, learning, skin, nervous system',
  Jupiter: 'wisdom, guru, children, wealth, dharma, husband (for women), grace',
  Venus: 'love, spouse/wife, comforts, arts, vehicles, luxury, reproductive health',
  Saturn: 'karma, discipline, longevity, labour, delays, servants, endurance',
  Rahu: 'obsession, foreign, technology, ambition, illusion, unconventional paths',
  Ketu: 'detachment, spirituality, past-life skills, loss, moksha, intuition',
};

// Effects of each planet in each house (whole-sign, from Lagna).
// [favourable, challenging]
export const PLANET_IN_HOUSE = {
  Sun: [
    ['Strong personality, leadership, good vitality, self-respect and government favour.', 'Ego and dominance; heat-related issues, headaches; may be harsh with others.'],
    ['Earnings through authority or government; dignified speech; family pride.', 'Harsh speech, eye trouble, disputes in family over money.'],
    ['Courage, initiative, success through own effort; good for media and writing.', 'Friction or distance with siblings; overconfidence.'],
    ['Pride in home, possible government property or vehicles; patriotic.', 'Lack of domestic peace, strained relationship with mother, heart/chest care needed.'],
    ['Sharp intellect, leadership in education, politics or speculation; dignified children.', 'Few or delayed children, stomach heat, speculative losses due to pride.'],
    ['Victory over enemies and competition; excellent for service, law, medicine.', 'Health issues from excess heat; conflict with colleagues.'],
    ['Partner of high status; success in public dealings.', 'Ego clashes in marriage, delayed marriage, dominating spouse.'],
    ['Interest in research and occult; inheritance possible.', 'Health fluctuations, eye or bone issues, conflict with father or authority, hidden enemies.'],
    ['Fortunate, dharmic, respected father figure; success through guru and government.', 'Rigid beliefs; differences with father or teachers.'],
    ['Excellent for career: authority, fame, government or leadership roles (dig bala).', 'Workaholism; pressure from seniors if afflicted.'],
    ['Large gains, influential friends, fulfilment of ambitions.', 'Arrogance with elder siblings or friends.'],
    ['Success abroad, spiritual inclination, charity.', 'Low vitality, expenditure, weak eyes, strained relations with father, government penalties.'],
  ],
  Moon: [
    ['Attractive, emotional, popular, caring; good imagination.', 'Mood swings, sensitivity to environment, water-related ailments.'],
    ['Sweet speech, wealth through public or liquids, good family bonds.', 'Fluctuating finances; emotional eating.'],
    ['Creative communication, travel, close bond with siblings.', 'Restless mind, changeable courage.'],
    ['Domestic happiness, devoted mother, property and vehicles (dig bala).', 'Over-attachment to home and mother.'],
    ['Intelligent, artistic, affectionate children, good intuition.', 'Emotional anxiety about children or romance.'],
    ['Service-minded, caring for the sick.', 'Mental stress, digestion and fluid imbalance, emotional enemies, health of mother.'],
    ['Attractive, caring spouse; success in public work and trade.', 'Emotional dependence on partner, changeable relationships.'],
    ['Intuitive, interest in mysticism, inheritance through mother.', 'Emotional upheavals, fears, chronic health care needed; mother\'s health.'],
    ['Religious, lucky, pilgrimages, good relationship with mother and father.', 'Changing beliefs.'],
    ['Public-facing career, fame, success in hospitality, care, trade.', 'Career changes, emotional fatigue from work.'],
    ['Gains through women and public, many friends, wishes fulfilled.', 'Fluctuating income.'],
    ['Spiritual imagination, foreign residence, compassion.', 'Sleep disturbance, emotional isolation, expenses, weak mind if afflicted.'],
  ],
  Mars: [
    ['Courageous, energetic, athletic, decisive leader.', 'Anger, accidents, injuries to head; Mangal dosha for marriage.'],
    ['Earnings through land, engineering, defence; firm speech.', 'Harsh speech, family quarrels, Mangal dosha (south Indian view).'],
    ['Very courageous, wins through effort, supportive or strong siblings; good for sports.', 'Rivalry with siblings, rash actions.'],
    ['Landed property, vehicles, technical education.', 'Domestic disputes, mother\'s health, unrest at home; Mangal dosha.'],
    ['Sharp, competitive mind; technical intelligence.', 'Complications around children or pregnancy, speculative losses, impulsive romance.'],
    ['Excellent for defeating enemies, litigation, competitive exams, surgery, police, sports.', 'Inflammation, blood pressure, accidents if afflicted.'],
    ['Energetic, passionate partner; success in business with drive.', 'Arguments and dominance in marriage; Mangal dosha.'],
    ['Research, surgery, occult, insurance and defence work.', 'Accidents, surgeries, sudden events, conflict over inheritance; strong Mangal dosha.'],
    ['Fights for dharma, active in pilgrimage and sports.', 'Disputes with father or guru, rigid views.'],
    ['Powerful career: engineering, defence, police, surgery, real estate, management (dig bala).', 'Conflicts with authority, overwork.'],
    ['Gains through property, engineering, competitive pursuits; ambitious friends.', 'Quarrels with elder siblings.'],
    ['Foreign work, energy for spiritual discipline.', 'Expenditure, hidden enemies, sleep problems, conflicts in bedroom life; Mangal dosha.'],
  ],
  Mercury: [
    ['Intelligent, witty, youthful, communicative, good in business (dig bala).', 'Nervousness, overthinking.'],
    ['Eloquent speech, wealth through trade, writing, accounts, teaching.', 'Talkative, may speak cleverly rather than truthfully.'],
    ['Excellent communicator, writer, media, sales; good relations with siblings.', 'Scattered effort, restless travel.'],
    ['Educated, good schooling, comfortable home, vehicles through trade.', 'Restless home life if afflicted.'],
    ['Sharp intellect, success in exams, mathematics, advisory work; clever children.', 'Speculative mistakes from overcalculation.'],
    ['Analytical, good at problem-solving, law, accounts, medicine and service.', 'Nervous or skin issues, disputes over documents, debts.'],
    ['Youthful, intelligent partner; good in trade and partnerships.', 'Superficial attachments, partner disputes over communication.'],
    ['Research, astrology, investigation, insurance, accounts.', 'Nervous anxieties, skin issues, documents/legal troubles.'],
    ['Learned, interest in philosophy, publishing, teaching.', 'Too much logic over faith.'],
    ['Career in business, communication, IT, finance, writing, teaching.', 'Frequent job changes.'],
    ['Gains through trade, network, writing; intelligent friends.', 'Gains fluctuate with commerce.'],
    ['Foreign trade, imaginative writing, spiritual study.', 'Expenses through poor decisions, nervous strain, insomnia.'],
  ],
  Jupiter: [
    ['Wise, respected, optimistic, good health and protection (dig bala); one of the best placements.', 'Weight gain, over-optimism.'],
    ['Wealth, good speech, respected family, knowledge.', 'Overindulgence in food.'],
    ['Wise in communication, supportive siblings.', 'Reduced initiative; jupiter is uncomfortable in upachaya 3.'],
    ['Happy home, good mother, property, education, inner contentment.', 'Too much comfort-seeking.'],
    ['Intelligent, good children, devotion, strong purva punya (past-life merit).', 'Some delay in progeny for certain signs (karako bhava nashaya).'],
    ['Victory through ethics, good in law, medicine, service.', 'Liver, weight or diabetes tendency; trouble with debts or enemies.'],
    ['Wise, supportive, dharmic spouse; good business partnerships.', 'Delay in marriage for some charts (karaka in 7th for women).'],
    ['Long life, protection in crises, interest in occult and inheritance.', 'Hidden problems with wealth, family elders, or liver.'],
    ['Highly fortunate: dharma, guru, father, higher learning, pilgrimage.', 'Dogmatism.'],
    ['Respected career: teaching, law, finance, advisory, management.', 'Career may be slow to rise; ethics tested.'],
    ['Abundant gains, good elder siblings and friends, wishes fulfilled.', 'Greed or over-expansion.'],
    ['Spirituality, charity, moksha; good for foreign residence.', 'Expenses, lower material gains, weight issues.'],
  ],
  Venus: [
    ['Attractive, charming, artistic, enjoys comforts.', 'Indulgence, vanity.'],
    ['Sweet voice, wealth, luxury, family harmony, fine food.', 'Overspending on luxury.'],
    ['Artistic communication, love of music and media; good for creative skills.', 'Romantic distractions; weak courage.'],
    ['Beautiful home, vehicles, comfort, loving mother (dig bala).', 'Laziness, love of comfort.'],
    ['Romance, creativity, arts, entertainment, good children.', 'Many romances, speculative indulgence.'],
    ['Good in service of arts, fashion, health.', 'Marital or romantic dissatisfaction, kidney/urinary or reproductive issues; Venus is weak in 6th.'],
    ['Attractive, loving spouse, passion, good business partnerships.', 'Excess desire; karaka in 7th can complicate marriage.'],
    ['Inheritance through spouse, secret pleasures, interest in tantra.', 'Reproductive health issues, scandals, marital troubles.'],
    ['Fortunate, artistic devotion, fortunate marriage.', 'Pleasure over duty.'],
    ['Career in arts, fashion, beauty, hospitality, luxury, finance or diplomacy.', 'Career impacted by relationships.'],
    ['Wealth through arts or women, wealthy friends, desires fulfilled.', 'Indulgence through social life.'],
    ['Excellent bed comforts, foreign pleasures, spiritual devotion (Venus is exalted in 12th spirit).', 'Expenditure on pleasures, secret relationships.'],
  ],
  Saturn: [
    ['Disciplined, serious, patient, long-lived; success after struggle (strong in Libra, Capricorn, Aquarius).', 'Low vitality in childhood, pessimism, delays, joint pain.'],
    ['Wealth through hard work, steady savings later in life.', 'Harsh or slow speech, family burdens, dental issues, delayed wealth.'],
    ['Persistent courage, success through endurance; good placement (upachaya).', 'Distance from siblings; ear issues.'],
    ['Old property, discipline, land.', 'Lack of domestic happiness, mother\'s health, delays in property, emotional heaviness.'],
    ['Serious thinker, practical intelligence.', 'Delay or worry about children, stress in education, low enjoyment.'],
    ['Excellent: defeats enemies through patience, success in service, law, labour, healthcare.', 'Chronic health conditions if afflicted.'],
    ['Loyal, mature partner; durable marriage once settled (dig bala).', 'Delayed marriage, age gap, coldness in relationships.'],
    ['Long life, research, endurance.', 'Chronic disease, hidden fears, delays, legal issues, losses through inheritance.'],
    ['Disciplined approach to dharma; success in later life.', 'Unconventional beliefs, strained relationship with father, ill fortune early.'],
    ['Career rises slowly but very high; administration, law, engineering, mining, politics.', 'Delays and setbacks in career, fall if unethical.'],
    ['Steady and large gains later in life, older friends; excellent placement.', 'Delay in gains, few friends.'],
    ['Spiritual discipline, success in foreign lands, charity.', 'Expenses, isolation, sleep issues, foot problems, hospital visits.'],
  ],
  Rahu: [
    ['Magnetic, ambitious, unconventional, foreign success.', 'Confused identity, anxiety, health misdiagnosis, deceptive image.'],
    ['Earnings from unconventional or foreign sources, technology.', 'Untruthful or harsh speech, family discord, irregular diet.'],
    ['Very courageous, bold communication, media, technology; excellent placement (upachaya).', 'Siblings may face challenges.'],
    ['Foreign residence, unusual property gains.', 'Restless mind, problems with mother or home, property disputes.'],
    ['Unconventional intelligence, speculative success, research.', 'Issues around children or pregnancy, confused romance, poor decisions in speculation.'],
    ['Excellent: defeats enemies, success in competition, technology, medicine, law.', 'Strange diseases if afflicted.'],
    ['Foreign or unconventional spouse; success in business abroad.', 'Deception in partnerships, marital confusion, delays.'],
    ['Research, occult, sudden gains through inheritance or insurance.', 'Sudden events, chronic fears, poison/infection issues, scandal.'],
    ['Unorthodox views, foreign higher education.', 'Conflict with father or guru, may disregard tradition; possible Pitra dosha.'],
    ['Ambitious, rises quickly in career, politics, technology, foreign companies.', 'Unstable career reputation, sudden falls.'],
    ['Big gains, powerful network, fulfilment of material desires; excellent placement.', 'Insatiable desires.'],
    ['Foreign settlement, research, spiritual experiences.', 'Secret enemies, losses, insomnia, addictions, wasteful expenses.'],
  ],
  Ketu: [
    ['Spiritual, intuitive, detached, penetrating insight.', 'Unclear identity, health confusion, introversion.'],
    ['Interest in spiritual speech, mantra, past-life knowledge.', 'Family detachment, speech issues, irregular finances.'],
    ['Courage, technical skills, independent.', 'Distance from siblings, misunderstanding in communication.'],
    ['Spiritual home life, detached from material comforts.', 'Lack of peace at home, problems with mother or property.'],
    ['Intuitive intellect, mantra-siddhi, spiritual knowledge from past lives.', 'Problems with children, education breaks, poor romantic choices.'],
    ['Excellent: overcomes enemies, healing abilities, success in competition.', 'Hidden or unusual ailments.'],
    ['Spiritual partner or disinterest in worldly marriage.', 'Detachment or separation in marriage, partner\'s health.'],
    ['Deep occult and research ability, moksha tendencies.', 'Sudden injuries, hidden diseases, anxiety.'],
    ['Spiritual wisdom from past lives, interest in philosophy.', 'Disconnection from father or guru; possible Pitra dosha.'],
    ['Technical or unusual career, independent work.', 'Career confusion, lack of recognition.'],
    ['Gains through spiritual or technical means.', 'Disappointment with friends and gains.'],
    ['Excellent for moksha, meditation, foreign spiritual journeys.', 'Isolation, losses, sleep disturbance.'],
  ],
};

// Rahu/Ketu axis, indexed by Rahu's house (Ketu is 7 houses away).
export const NODE_AXIS = [
  'Rahu 1 / Ketu 7: In past lives you lived through partnerships and served others; now the soul must build its own identity, self-confidence and independent path.',
  'Rahu 2 / Ketu 8: Past-life involvement in occult, research or other people\'s resources; now you must build your own wealth, values, family and a truthful voice.',
  'Rahu 3 / Ketu 9: You were a teacher, priest or philosopher before; this life asks for courage, practical skills, communication and self-effort instead of relying on beliefs.',
  'Rahu 4 / Ketu 10: Past lives focused on career, status and public duty; now the soul seeks emotional roots, home, mother and inner peace.',
  'Rahu 5 / Ketu 11: Past-life focus on networks and collective gains; now the soul seeks personal creativity, children, romance and intelligence.',
  'Rahu 6 / Ketu 12: You lived as a renunciant or in isolation; now you must engage with the world, serve, compete and solve practical problems.',
  'Rahu 7 / Ketu 1: Past lives were self-focused and independent; now the soul learns through partnership, marriage, and balancing the needs of others.',
  'Rahu 8 / Ketu 2: You accumulated wealth and family security before; now the soul is pulled towards transformation, research, occult and shared resources.',
  'Rahu 9 / Ketu 3: You were a skilled communicator or warrior before; now the soul seeks higher wisdom, a guru, faith and dharma. Pitra-related karmas may be active.',
  'Rahu 10 / Ketu 4: Past lives were spent in domestic and emotional security; now the soul is driven to public achievement, career and status.',
  'Rahu 11 / Ketu 5: Past-life merit in creativity and knowledge; now the soul seeks large gains, social networks and fulfilment of ambitions.',
  'Rahu 12 / Ketu 6: You served, healed and fought battles before; now the soul seeks foreign lands, spirituality, surrender and liberation.',
];

export const KETU_SIGN_PAST = [
  'Aries: past life as a warrior or pioneer; natural courage that now needs balance with cooperation.',
  'Taurus: past life of comforts and accumulation; inner detachment from material security.',
  'Gemini: past life of learning, trade or writing; quick mind but tired of superficial knowledge.',
  'Cancer: past life focused on family and nurturing; emotional depth with a pull to let go of attachment.',
  'Leo: past life of royalty or authority; natural dignity with lessons on ego.',
  'Virgo: past life of service, healing or analysis; strong skill in details and health.',
  'Libra: past life of diplomacy, art or partnership; refined taste, learning self-reliance now.',
  'Scorpio: past life in occult, tantra or secrecy; deep intuition and fearlessness of crisis.',
  'Sagittarius: past life as priest, teacher or pilgrim; inborn wisdom, now asked to apply it practically.',
  'Capricorn: past life of duty, power or hard labour; strong discipline, now asked to open emotionally.',
  'Aquarius: past life in social causes, science or groups; humanitarian instinct.',
  'Pisces: past life as a mystic, monk or healer; spiritual sensitivity and a strong pull to moksha.',
];

export const ATMAKARAKA_TEXT = {
  Sun: 'Soul lesson: ego and authority. You are learning to lead with humility and to align your will with dharma.',
  Moon: 'Soul lesson: emotions and care. You are learning to nurture without attachment and to keep the mind steady.',
  Mars: 'Soul lesson: anger and power. You are learning to use energy and courage without violence.',
  Mercury: 'Soul lesson: speech and intellect. You are learning truthful communication and discrimination.',
  Jupiter: 'Soul lesson: wisdom and guidance. You are learning to respect gurus and to teach without arrogance.',
  Venus: 'Soul lesson: desire and relationships. You are learning pure love and control over sensual desires.',
  Saturn: 'Soul lesson: suffering and service. You are learning patience, humility and to carry responsibility for others.',
};

export const SHASHTIAMSA = ['Ghora', 'Rakshasa', 'Deva', 'Kubera', 'Yaksha', 'Kinnara', 'Bhrashta', 'Kulaghna', 'Garala', 'Vahni', 'Maya', 'Purishaka', 'Apampathi', 'Marutwan', 'Kaala', 'Sarpa', 'Amrita', 'Indu', 'Mridu', 'Komala', 'Heramba', 'Brahma', 'Vishnu', 'Maheshwara', 'Deva', 'Ardra', 'Kalinasa', 'Kshitishwara', 'Kamalakara', 'Gulika', 'Mrityu', 'Kaala', 'Davagni', 'Ghora', 'Yama', 'Kantaka', 'Sudha', 'Amrita', 'Poornachandra', 'Vishadagdha', 'Kulanasa', 'Vamshakshaya', 'Utpata', 'Kaala', 'Saumya', 'Komala', 'Sheetala', 'Karaladamshtra', 'Chandramukhi', 'Praveena', 'Kaalpavaka', 'Dandayudha', 'Nirmala', 'Saumya', 'Kroora', 'Atisheetala', 'Amrita', 'Payodhi', 'Bhramana', 'Chandrarekha'];
export const SHASHTIAMSA_MALEFIC = new Set(['Ghora', 'Rakshasa', 'Bhrashta', 'Kulaghna', 'Garala', 'Vahni', 'Maya', 'Purishaka', 'Kaala', 'Sarpa', 'Gulika', 'Mrityu', 'Davagni', 'Yama', 'Kantaka', 'Vishadagdha', 'Kulanasa', 'Vamshakshaya', 'Utpata', 'Karaladamshtra', 'Kaalpavaka', 'Dandayudha', 'Kroora', 'Bhramana']);

export const REMEDIES = {
  Sun: {
    deity: 'Surya Narayana / Lord Rama', day: 'Sunday',
    beej: 'Om Hraam Hreem Hraum Sah Suryaya Namah', count: 7000,
    vedic: 'Aditya Hridaya Stotra; Gayatri Mantra',
    gem: 'Ruby (Manik)', upratna: 'Red garnet or sunstone', metal: 'Gold or copper', finger: 'Ring finger', wear: 'Sunday morning during Surya hora',
    daan: 'Wheat, jaggery, copper, red or saffron cloth on Sunday morning',
    fast: 'Sunday (one meal, without salt)',
    lifestyle: 'Offer water (Arghya) to the rising Sun, respect your father and elders, wake before sunrise, keep your word.',
  },
  Moon: {
    deity: 'Lord Shiva / Goddess Parvati', day: 'Monday',
    beej: 'Om Shraam Shreem Shraum Sah Chandraya Namah', count: 11000,
    vedic: 'Om Namah Shivaya; Chandra Kavacham',
    gem: 'Pearl (Moti)', upratna: 'Moonstone', metal: 'Silver', finger: 'Little finger', wear: 'Monday evening, Shukla paksha',
    daan: 'Rice, milk, curd, white cloth, silver on Monday',
    fast: 'Monday (Somvar vrat)',
    lifestyle: 'Serve and respect your mother, drink water from a silver glass, meditate, avoid late nights, spend time near water.',
  },
  Mars: {
    deity: 'Lord Hanuman / Kartikeya', day: 'Tuesday',
    beej: 'Om Kraam Kreem Kraum Sah Bhaumaya Namah', count: 10000,
    vedic: 'Hanuman Chalisa daily; Mangal Kavacham',
    gem: 'Red coral (Moonga)', upratna: 'Carnelian', metal: 'Gold or copper', finger: 'Ring finger', wear: 'Tuesday morning',
    daan: 'Masoor dal, red cloth, jaggery, copper on Tuesday',
    fast: 'Tuesday',
    lifestyle: 'Regular physical exercise, control anger, help siblings, donate blood, avoid rash driving.',
  },
  Mercury: {
    deity: 'Lord Vishnu / Ganesha', day: 'Wednesday',
    beej: 'Om Braam Breem Braum Sah Budhaya Namah', count: 9000,
    vedic: 'Vishnu Sahasranama',
    gem: 'Emerald (Panna)', upratna: 'Peridot or green tourmaline', metal: 'Gold or silver', finger: 'Little finger', wear: 'Wednesday morning',
    daan: 'Green moong, green cloth, books or stationery on Wednesday; feed green grass to cows',
    fast: 'Wednesday',
    lifestyle: 'Speak truthfully and gently, keep accounts clean, study regularly, respect sisters, aunts and young girls.',
  },
  Jupiter: {
    deity: 'Lord Vishnu / Dakshinamurthy / Guru', day: 'Thursday',
    beej: 'Om Graam Greem Graum Sah Gurave Namah', count: 19000,
    vedic: 'Guru Stotra; Vishnu Sahasranama',
    gem: 'Yellow sapphire (Pukhraj)', upratna: 'Yellow topaz or citrine', metal: 'Gold', finger: 'Index finger', wear: 'Thursday morning',
    daan: 'Chana dal, turmeric, bananas, yellow cloth, books on Thursday',
    fast: 'Thursday (Guruvar vrat)',
    lifestyle: 'Respect teachers and elders, read scriptures, apply a turmeric/saffron tilak, keep ethics in money matters.',
  },
  Venus: {
    deity: 'Goddess Lakshmi', day: 'Friday',
    beej: 'Om Draam Dreem Draum Sah Shukraya Namah', count: 16000,
    vedic: 'Shri Suktam; Lakshmi Ashtakam',
    gem: 'Diamond (Heera)', upratna: 'White sapphire, white zircon or opal', metal: 'Platinum or silver', finger: 'Middle or ring finger', wear: 'Friday morning',
    daan: 'Rice, sugar, ghee, white clothes, perfume, curd on Friday',
    fast: 'Friday',
    lifestyle: 'Respect women and your spouse, keep yourself and your home clean and beautiful, practise moderation in pleasures.',
  },
  Saturn: {
    deity: 'Lord Shani / Hanuman / Shiva', day: 'Saturday',
    beej: 'Om Praam Preem Praum Sah Shanaischaraya Namah', count: 23000,
    vedic: 'Shani Stotra (Dasharatha krita); Hanuman Chalisa',
    gem: 'Blue sapphire (Neelam): only after a trial period and expert advice', upratna: 'Amethyst', metal: 'Silver or panchdhatu', finger: 'Middle finger', wear: 'Saturday evening',
    daan: 'Mustard oil, black sesame, black urad, iron, black blanket on Saturday',
    fast: 'Saturday',
    lifestyle: 'Serve the poor, elderly and labourers, be punctual and honest, light a mustard-oil lamp under a Peepal tree on Saturday.',
  },
  Rahu: {
    deity: 'Goddess Durga / Bhairava', day: 'Saturday',
    beej: 'Om Bhraam Bhreem Bhraum Sah Rahave Namah', count: 18000,
    vedic: 'Durga Saptashati / Durga Chalisa',
    gem: 'Hessonite (Gomed)', upratna: 'Orange zircon', metal: 'Silver or panchdhatu', finger: 'Middle finger', wear: 'Saturday evening',
    daan: 'Black or blue cloth, coconut, mustard, blanket; feed stray dogs',
    fast: 'Saturday',
    lifestyle: 'Avoid intoxicants, gambling and shortcuts; keep commitments; respect in-laws; keep the home clutter-free.',
  },
  Ketu: {
    deity: 'Lord Ganesha', day: 'Tuesday',
    beej: 'Om Sraam Sreem Sraum Sah Ketave Namah', count: 17000,
    vedic: 'Ganesha Atharvashirsha; Ganapati mantra',
    gem: "Cat's eye (Lehsunia)", upratna: 'Tiger\'s eye', metal: 'Silver or panchdhatu', finger: 'Middle or little finger', wear: 'Tuesday or Thursday',
    daan: 'Grey/multicoloured blanket, sesame, food for dogs',
    fast: 'Tuesday',
    lifestyle: 'Meditation and spiritual practice, serve saints and the needy, avoid impulsive decisions, feed dogs.',
  },
};

export const MAHADASHA_TEXT = {
  Sun: 'Focus on authority, self-identity, government, father and health.',
  Moon: 'Emotions, home, mother, public dealings and travel come to the forefront.',
  Mars: 'Energy, property, siblings, competition and courageous action.',
  Rahu: 'Ambition, sudden changes, foreign links, technology and unconventional rises; also confusion if afflicted.',
  Jupiter: 'Growth, wisdom, children, wealth, teachers and dharma.',
  Saturn: 'Hard work, discipline, karma, career built slowly, responsibilities and delays that later mature.',
  Mercury: 'Learning, business, communication, writing, trade and intellectual growth.',
  Ketu: 'Detachment, spirituality, sudden endings and research; a period of inner turning.',
  Venus: 'Relationships, marriage, comfort, arts, vehicles and luxury.',
};

export const KAAL_SARP_NAMES = ['Anant', 'Kulik', 'Vasuki', 'Shankhpal', 'Padma', 'Mahapadma', 'Takshak', 'Karkotak', 'Shankhchur', 'Ghatak', 'Vishdhar', 'Sheshnag'];
