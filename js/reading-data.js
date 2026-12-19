// Interpretation texts used by the in-depth reading.

// Conjunctions (same sign). Key: two planets in PLANETS order joined by '-'.
export const CONJUNCTIONS = {
  'Sun-Moon': 'Soul and mind sit together (born near Amavasya). Strong will and self-made drive, but the Moon is "burnt", so emotions follow ego and peace of mind must be consciously cultivated.',
  'Sun-Mars': 'Fire meets fire: leadership, courage, administrative or military ability. The flip side is temper, blood-pressure heat and clashes with father or bosses.',
  'Sun-Mercury': 'Budhaditya yoga: intelligence, communication and a mind for administration. If Mercury is too close to the Sun the judgement can be coloured by ego.',
  'Sun-Jupiter': 'The king and the guru together: dignified, ethical authority, respect from elders and government, blessings of the father. Watch for self-righteousness.',
  'Sun-Venus': 'Charm and creativity, but Venus is overpowered by the Sun: duty and desire pull in different directions, giving dissatisfaction in relationships or comforts unless balanced.',
  'Sun-Saturn': 'Father (Sun) and his natural enemy (Saturn) together: friction with father or authority, recognition comes late. Traditionally a sign of ancestral (Pitru) karma; success arrives through discipline after the mid-30s.',
  'Sun-Rahu': 'Grahan (eclipse) on the Sun: hunger for power and recognition, but self-confidence, father and government matters get clouded. A classical Pitra-dosha indication.',
  'Sun-Ketu': 'Ketu eclipses the Sun: detachment from ego and status, spiritual depth, but low self-belief at times and a distant or absent father figure. Ancestral karma is indicated.',
  'Moon-Mars': 'Chandra-Mangal yoga: strong drive to earn and act on feelings; resourceful and enterprising, with a quick emotional temper.',
  'Moon-Mercury': 'Quick, witty and adaptable mind, good with people and trade; tends to overthink and worry. Mercury is the Moon\'s rival, so the head and heart argue.',
  'Moon-Jupiter': 'Gaja Kesari in one house: wisdom, kindness, protection and respect; a blessed mother and a mind that recovers quickly from setbacks.',
  'Moon-Venus': 'Artistic, romantic and comfort-loving mind, attractive manners; must watch indulgence in sweets, luxuries and emotional spending.',
  'Moon-Saturn': 'Vish / Punarphoo yoga: a serious, sometimes heavy mind, early responsibility, a hard-working mother. It matures the person but can delay or complicate marriage and bring low moods.',
  'Moon-Rahu': 'Grahan on the Moon: vivid imagination and big ambitions, but anxiety, fears and obsessive thinking; peace of mind and mother\'s wellbeing need care.',
  'Moon-Ketu': 'Grahan on the Moon by Ketu: intuitive, psychic and spiritual, but with an inner emptiness or emotional detachment that needs grounding.',
  'Mars-Mercury': 'Sharp, argumentative intellect; good at engineering, debate, coding, law. Speech can become harsh, and nervous energy runs high.',
  'Mars-Jupiter': 'Guru-Mangal yoga: righteous courage, leadership, success in law, property and administration; energy guided by wisdom.',
  'Mars-Venus': 'Passion and attraction are strong; creative and charismatic, but relationships can be turbulent and desires hard to control.',
  'Mars-Saturn': 'Accelerator and brake pressed together: frustration, sudden anger, risk of injuries and disputes; but also tremendous capacity for hard technical work once channelled.',
  'Mars-Rahu': 'Angarak yoga: explosive energy, daring and risk-taking; accidents, quarrels and impulsive decisions are the danger, technology and bold ventures the gift.',
  'Mars-Ketu': 'Ketu acts like Mars, so this is Mars doubled: sudden anger, injuries or surgeries, and a fearless edge. Traditional astrologers read it as karmic anger carried in the bloodline, often a curse from the paternal side or between brothers (Bhratru / Pitru shaap), especially when it touches the 5th, 9th or 4th house.',
  'Mercury-Jupiter': 'Logic and wisdom together: an excellent teacher, advisor, writer or consultant; learned and articulate.',
  'Mercury-Venus': 'Lakshmi-Narayana style yoga: eloquence, arts, design, trade and wealth; charming speech and refined taste.',
  'Mercury-Saturn': 'Practical, structured thinker: accounts, research, law, engineering. Learning may be slow at first and the outlook pessimistic.',
  'Mercury-Rahu': 'Very clever and inventive, strong in IT, media and markets; but prone to nervousness, over-cleverness or misleading communication.',
  'Mercury-Ketu': 'Intuitive, mathematical or coding mind and an interest in hidden subjects, with occasional communication gaps and nervous restlessness.',
  'Jupiter-Venus': 'Two gurus in one house (of gods and of demons): knowledge plus comfort, wealth and the arts, but conflicting values between dharma and pleasure.',
  'Jupiter-Saturn': 'Dharma meets karma: disciplined wisdom, administration, slow but very durable growth and respect in later life.',
  'Jupiter-Rahu': 'Guru Chandal yoga: unorthodox thinking, willingness to break traditions and big expansion (often foreign), but ethics and the relationship with teachers are tested.',
  'Jupiter-Ketu': 'Spiritual wisdom, interest in moksha, mantra and occult knowledge (sometimes called Ganesha yoga); less interest in material display.',
  'Venus-Saturn': 'Loyal, enduring love and disciplined artistry; marriage may be delayed or with an older or more serious partner. Excellent for Taurus and Libra ascendants.',
  'Venus-Rahu': 'Intense desires, glamour and magnetism (films, fashion, luxury). Unconventional relationships and scandals are the risk.',
  'Venus-Ketu': 'Detachment or dissatisfaction in love and luxuries; artistic gifts with a spiritual flavour.',
  'Saturn-Rahu': 'Shrapit yoga: heavy karmic load, repeated delays and chronic issues until service and patience burn the karma; when strong, it can give mass influence or political power.',
  'Saturn-Ketu': 'Detachment and renunciation through hardship; strong for research, technical and spiritual discipline; sudden losses teach non-attachment.',
};

// Aspect commentary: what each aspecting planet does to the planet it looks at.
export const ASPECT_EFFECT = {
  Jupiter: (t) => ({
    Rahu: 'Rahu wants to be mischievous and grab shortcuts, but Jupiter is looking straight at it. Like a guru\'s hand on the shoulder, Jupiter disciplines Rahu, so ambition is channelled through ethics and Rahu\'s results become far more constructive.',
    Ketu: 'Jupiter\'s gaze turns Ketu\'s detachment into genuine spiritual wisdom instead of confusion.',
    Saturn: 'Jupiter softens Saturn\'s harshness: delays still come, but they end in growth, and hard work is rewarded fairly.',
    Mars: 'Jupiter guides Mars\'s aggression into righteous courage and protects from rash mistakes.',
    Sun: 'Jupiter blesses the Sun: dignity, ethics and support from father and seniors.',
    Moon: 'Jupiter protects the mind (Gaja Kesari influence): emotional resilience and good counsel in difficult times.',
  }[t] || `Jupiter's aspect protects and expands ${t}, adding wisdom and grace to its significations.`),
  Saturn: (t) => ({
    Moon: 'Saturn\'s aspect on the Moon makes the mind serious and cautious; low moods or worry can come, but it also gives emotional maturity.',
    Sun: 'Saturn looks at the Sun: friction with authority or father and late recognition, but long-lasting position once earned.',
    Mars: 'Saturn restrains Mars: anger turns inward and frustration builds; disciplined physical work is the outlet.',
    Venus: 'Saturn on Venus can delay marriage or bring a mature, practical partner; love grows slowly but lasts.',
    Jupiter: 'Saturn on Jupiter slows the growth of wealth, children or wisdom, demanding patience; results come later in life.',
    Rahu: 'Saturn and Rahu reinforce each other: karmic pressure is high, so ethical conduct matters even more.',
  }[t] || `Saturn's aspect slows and disciplines ${t}: its results are delayed but become durable.`),
  Mars: (t) => ({
    Saturn: 'Mars aspecting Saturn creates a push-pull: impatience against delays, risk of injuries and disputes at work.',
    Venus: 'Mars on Venus heats up passion and attraction; relationships become intense.',
    Moon: 'Mars on the Moon makes emotions quick and fiery: courage plus irritability.',
    Rahu: 'Mars aspecting Rahu inflames it: impulsive risks and accidents need guarding against.',
  }[t] || `Mars's aspect energises ${t} but can add aggression, conflict or haste to its matters.`),
  Rahu: (t) => `Rahu's aspect (5/7/9) amplifies ${t} with obsession and unconventional desire; results can be big but unstable.`,
  Ketu: (t) => `Ketu's aspect brings detachment and sudden, karmic twists to ${t}'s matters.`,
  Sun: (t) => `The Sun's opposition to ${t} adds authority and ego to its matters, and can "burn" its softer qualities.`,
  Moon: (t) => `The Moon's opposition makes ${t}'s matters emotional and changeable, but also nurturing.`,
  Mercury: (t) => `Mercury's opposition brings intellect, communication and some restlessness to ${t}.`,
  Venus: (t) => `Venus's opposition softens ${t} with harmony, comfort and attraction.`,
};

// Curses (shaap) from Brihat Parashara Hora Shastra's chapter on obstacles to progeny,
// keyed by the planet whose affliction signals it.
export const SHAAP = {
  Sun: { name: 'Pitru Shaap (curse from father\'s line)', remedy: 'Shraddh and Tarpan on Pitru Paksha, Narayan Bali at Gaya, Surya Arghya daily, feeding Brahmins and crows on Amavasya, serving one\'s father.' },
  Moon: { name: 'Matru Shaap (curse from mother\'s line)', remedy: 'Serve and seek blessings of the mother and elderly women, Setu snan / Rameshwaram puja, donate milk and silver, recite Durga or Shiva stotras on Mondays.' },
  Mars: { name: 'Bhratru Shaap (curse from brothers / paternal relatives)', remedy: 'Harivansh Purana katha, Hanuman worship on Tuesdays, reconcile with siblings and cousins, donate red lentils and blood, plant trees.' },
  Mercury: { name: 'Matula Shaap (curse from maternal uncle\'s side)', remedy: 'Vishnu worship, digging a well or donating water, serving maternal relatives, Vishnu Sahasranama, feeding green fodder to cows.' },
  Jupiter: { name: 'Brahma Shaap (curse of a teacher or Brahmin)', remedy: 'Serve teachers and priests, donate books and yellow items on Thursdays, Guru mantra japa, and a fast on 16 Thursdays in a row.' },
  Venus: { name: 'Patni Shaap (curse related to wife / women)', remedy: 'Kanya daan or helping a girl\'s marriage, Lakshmi puja on Fridays, donating clothes, jewellery and cows; respect towards women.' },
  Saturn: { name: 'Preta Shaap (unsettled ancestor spirit)', remedy: 'Rudrabhishek, Narayan Bali / Tripindi Shraddh, Gayatri japa, feeding the poor, black sesame offerings on Saturdays.' },
  Rahu: { name: 'Sarpa Shaap (curse of serpents)', remedy: 'Naga pratishtha or Sarpa samskara (e.g. at Kukke Subramanya), Nag Panchami puja, Kaal Sarp / Rahu shanti, donating a silver snake image.' },
};

// Career fields indicated by planets influencing the 10th house / 10th lord.
export const CAREER_FIELDS = {
  Sun: 'government, administration, politics, medicine, leadership roles',
  Moon: 'hospitality, nursing, food, dairy, public relations, travel, psychology',
  Mars: 'engineering, defence, police, surgery, sports, real estate, manufacturing',
  Mercury: 'business, trade, accounts, IT, writing, media, teaching, consulting',
  Jupiter: 'teaching, law, finance, banking, advisory, religion, management',
  Venus: 'arts, film, fashion, design, beauty, luxury goods, hospitality, diplomacy',
  Saturn: 'law, administration, mining, oil, construction, labour-intensive industry, research, public service',
  Rahu: 'technology, aviation, foreign companies, media, politics, pharmaceuticals, research',
  Ketu: 'research, coding, spirituality, occult, alternative healing, technical specialisation',
};

// Body areas under each sign (Kalapurusha) and each planet.
export const SIGN_BODY = ['head', 'face and throat', 'shoulders, arms and lungs', 'chest and stomach', 'heart and spine', 'digestion and intestines', 'kidneys and lower back', 'reproductive organs', 'hips and thighs', 'knees and bones', 'calves, ankles and circulation', 'feet and lymphatic system'];
export const PLANET_BODY = {
  Sun: 'heart, eyes, bones, vitality', Moon: 'mind, fluids, chest, sleep', Mars: 'blood, muscles, injuries, inflammation',
  Mercury: 'nerves, skin, speech, lungs', Jupiter: 'liver, fat, diabetes, hearing', Venus: 'kidneys, reproductive system, hormones',
  Saturn: 'joints, teeth, chronic illness, nerves', Rahu: 'mysterious ailments, allergies, poison, anxiety', Ketu: 'viral infections, wounds, surgery',
};

// Common health tendencies linked to each planet when it is weak or afflicted.
export const HEALTH_ISSUES = {
  Sun: 'low energy, heart and blood pressure, eyesight, weak bones (vitamin D)', Moon: 'anxiety, poor sleep, colds and coughs, water retention, hormonal swings',
  Mars: 'fevers, inflammation, injuries and cuts, high blood pressure, piles, surgery', Mercury: 'nervous tension, skin allergies, speech or breathing troubles, thyroid',
  Jupiter: 'weight gain, liver, sugar (diabetes), cholesterol', Venus: 'kidney and urinary problems, reproductive or hormonal issues (such as PCOD), sugar',
  Saturn: 'joint and back pain, arthritis, teeth, long-lasting fatigue, low mood', Rahu: 'allergies, hard-to-diagnose problems, food poisoning, anxiety and addictions',
  Ketu: 'viral infections, wounds and skin eruptions, sudden small surgeries',
};

// Spouse traits by the 7th sign.
export const SPOUSE_SIGN = [
  'energetic, independent and quick-tempered', 'stable, sensual and family-oriented', 'communicative, youthful and witty',
  'caring, emotional and home-loving', 'proud, dignified and generous', 'practical, analytical and service-minded',
  'charming, refined and balanced', 'intense, private and loyal', 'principled, optimistic and religious',
  'mature, responsible and ambitious', 'unconventional, friendly and idealistic', 'gentle, imaginative and spiritual',
];
