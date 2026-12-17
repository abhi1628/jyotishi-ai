// Plain-language explanations ("what is it / why does it matter") in English and Hindi,
// written for someone who has never studied astrology.
import { L, pn, ord, house } from './i18n.js';

const E = (en, hi) => ({ en, hi });
const pick = (x) => (x ? L(x.en, x.hi) : '');

// ---------------------------------------------------------------- Sections
export const SECTION = {
  overview: E('This is a one-page summary of your birth chart: your rising sign, Moon sign, birth star and the most important findings from the detailed sections below.',
    'यह आपकी जन्म कुंडली का एक पन्ने का सार है: आपका लग्न, चंद्र राशि, जन्म नक्षत्र और नीचे के विस्तृत भागों की सबसे ज़रूरी बातें।'),
  charts: E('A kundli is a map of the sky at the moment you were born. The sky is divided into 12 parts called <b>houses</b> (bhava); each house rules one area of life, such as money, marriage or career. The chart shows which planet was in which house. Read each chart below with the line under it.',
    'कुंडली आपके जन्म के क्षण के आकाश का नक्शा है। आकाश को 12 भागों में बाँटा जाता है जिन्हें <b>भाव</b> कहते हैं; हर भाव जीवन के एक क्षेत्र का स्वामी है, जैसे धन, विवाह या करियर। कुंडली दिखाती है कि कौन-सा ग्रह किस भाव में था। नीचे हर कुंडली के साथ उसकी व्याख्या पढ़ें।'),
  king: E('In Jyotish your <b>Lagna lord</b> (the planet that rules your rising sign) is treated as the King of your chart. It stands for you: your body, confidence and ability to steer life. If the King is strong, it can protect you even when other planets are weak.',
    'ज्योतिष में आपका <b>लग्नेश</b> (आपके लग्न राशि का स्वामी ग्रह) कुंडली का राजा माना जाता है। यह आपका प्रतिनिधि है: आपका शरीर, आत्मविश्वास और जीवन को दिशा देने की क्षमता। राजा बलवान हो तो दूसरे ग्रह कमज़ोर होने पर भी वह आपकी रक्षा कर सकता है।'),
  life: E('Each life area is judged from its own houses and the planets that signify it. The score (0 to 100) shows how much support the chart gives that area. "Supporting factors" help, "Challenging factors" create difficulty, and each one says in plain words what it means for you. "Delays" explain why something may come late, and "Favourable periods" are the dasha periods when results are most likely.',
    'हर जीवन-क्षेत्र को उसके अपने भावों और उससे जुड़े ग्रहों से देखा जाता है। अंक (0 से 100) दिखाता है कि कुंडली उस क्षेत्र को कितना सहारा देती है। "सहायक कारक" मदद करते हैं, "चुनौतीपूर्ण कारक" कठिनाई लाते हैं, और हर कारक के साथ सरल भाषा में बताया गया है कि आपके लिए इसका क्या अर्थ है। "देरी" बताती है कि कोई चीज़ देर से क्यों आ सकती है, और "अनुकूल समय" वे दशाएँ हैं जिनमें फल मिलने की संभावना सबसे अधिक है।'),
  planets: E('This table lists where each planet was at your birth: its sign, degree, house and nakshatra (birth star segment). <b>Dignity</b> tells whether the planet is comfortable in that sign (exalted or own sign is best, debilitated is weakest). <b>Nature</b> tells whether the planet is a friend (benefic) or troublemaker (malefic) for your particular rising sign. <b>Strength</b> is a 0 to 100 score: above 65 is strong, below 45 is weak.',
    'यह तालिका बताती है कि आपके जन्म के समय हर ग्रह कहाँ था: उसकी राशि, अंश, भाव और नक्षत्र। <b>स्थिति</b> बताती है कि ग्रह उस राशि में कितना सहज है (उच्च या स्वराशि सबसे अच्छी, नीच सबसे कमज़ोर)। <b>स्वभाव</b> बताता है कि आपके लग्न के लिए ग्रह मित्र (शुभ) है या परेशानी देने वाला (अशुभ)। <b>बल</b> 0 से 100 का अंक है: 65 से ऊपर बलवान, 45 से नीचे निर्बल।'),
  effects: E('Every planet gives results according to the house it sits in. Each card shows both sides: the good results and the challenging ones. Which side you feel more depends on the planet\'s strength, marked by "leans good" or "leans challenging".',
    'हर ग्रह जिस भाव में बैठा है, उसके अनुसार फल देता है। हर कार्ड दोनों पक्ष दिखाता है: अच्छे फल और चुनौतीपूर्ण फल। आप कौन-सा पक्ष अधिक अनुभव करेंगे, यह ग्रह के बल पर निर्भर है, जिसे "शुभ झुकाव" या "चुनौतीपूर्ण झुकाव" से दिखाया गया है।'),
  relations: E('Planets influence each other in two ways. A <b>conjunction</b> (yuti) is when two planets sit in the same sign: their energies mix. An <b>aspect</b> (drishti) is when a planet "looks at" another from a distance: every planet looks at the 7th sign from itself, and Mars, Jupiter, Saturn, Rahu and Ketu have extra special looks. A look from Jupiter protects; a look from Saturn, Mars or Rahu puts pressure.',
    'ग्रह एक-दूसरे को दो तरह से प्रभावित करते हैं। <b>युति</b> तब होती है जब दो ग्रह एक ही राशि में हों: उनकी ऊर्जाएँ मिल जाती हैं। <b>दृष्टि</b> तब होती है जब कोई ग्रह दूर से दूसरे को "देखता" है: हर ग्रह अपने से 7वीं राशि को देखता है, और मंगल, गुरु, शनि, राहु, केतु की विशेष दृष्टियाँ भी होती हैं। गुरु की दृष्टि रक्षा करती है; शनि, मंगल या राहु की दृष्टि दबाव डालती है।'),
  houses: E('Your life is divided into 12 houses. For each house you see its sign, its <b>lord</b> (the planet that owns that sign and "manages" that area of life), the planets sitting in it and the planets looking at it. A well-placed, strong lord and benefic influences make that area of life go smoothly.',
    'आपका जीवन 12 भावों में बँटा है। हर भाव के लिए उसकी राशि, उसका <b>स्वामी</b> (वह ग्रह जो उस राशि का मालिक है और जीवन के उस क्षेत्र को "संभालता" है), उसमें बैठे ग्रह और उसे देखने वाले ग्रह दिखाए गए हैं। अच्छी जगह बैठा बलवान स्वामी और शुभ ग्रहों का प्रभाव उस क्षेत्र को सहज बनाते हैं।'),
  doshas: E('A <b>dosha</b> is a planetary combination that traditional astrology considers a weak spot or a source of trouble in one area of life. It is not a curse or a final verdict: most doshas are partial, many get cancelled by other factors, and all have remedies. Each dosha below explains what it is, why it forms and what it can do.',
    '<b>दोष</b> ग्रहों का ऐसा योग है जिसे पारंपरिक ज्योतिष जीवन के किसी क्षेत्र में कमज़ोरी या परेशानी का स्रोत मानता है। यह कोई अंतिम फ़ैसला नहीं है: अधिकतर दोष आंशिक होते हैं, कई दूसरे कारणों से भंग हो जाते हैं, और सबके उपाय हैं। नीचे हर दोष के साथ बताया गया है कि वह क्या है, क्यों बनता है और क्या कर सकता है।'),
  shaap: E('<b>Shaap</b> (curse) combinations come from the classical text Brihat Parashara Hora Shastra. They show karmic debts towards a particular family member or being (father, mother, brothers, teachers, serpents), usually affecting children or family harmony until the debt is honoured through the remedy.',
    '<b>शाप</b> योग शास्त्रीय ग्रंथ बृहत् पाराशर होरा शास्त्र से हैं। ये परिवार के किसी सदस्य या प्राणी (पिता, माता, भाई, गुरु, नाग) के प्रति कर्म-ऋण दिखाते हैं, जो प्रायः संतान या पारिवारिक सौहार्द को प्रभावित करते हैं, जब तक उपाय से वह ऋण चुकाया न जाए।'),
  yogas: E('A <b>yoga</b> is a special combination of planets that produces a specific result, such as wealth (Dhana yoga), power and status (Raja yoga) or wisdom (Gaja Kesari). Good yogas give their best results during the dasha of the planets that form them.',
    '<b>योग</b> ग्रहों का विशेष मेल है जो कोई निश्चित फल देता है, जैसे धन (धन योग), पद और सत्ता (राजयोग) या ज्ञान (गजकेसरी)। शुभ योग अपने बनाने वाले ग्रहों की दशा में सबसे अच्छे फल देते हैं।'),
  karma: E('Jyotish holds that the birth chart reflects karma carried from past lives. Rahu shows what your soul is hungry for in this life; Ketu shows skills and habits you bring from before. The Atmakaraka (soul planet) shows your soul\'s main lesson, the 5th house your stored merit and the 12th house debts to be released.',
    'ज्योतिष मानता है कि जन्म कुंडली पिछले जन्मों से लाए कर्म को दर्शाती है। राहु दिखाता है कि इस जन्म में आपकी आत्मा किस चीज़ की भूखी है; केतु दिखाता है कि आप पहले से कौन-से कौशल और आदतें लाए हैं। आत्मकारक आपकी आत्मा का मुख्य सबक, 5वाँ भाव संचित पुण्य और 12वाँ भाव चुकाने वाले ऋण दिखाता है।'),
  remedies: E('A planet that is weak cannot deliver its good results fully. <b>Remedies</b> (upay) are traditional ways to strengthen it: chanting its mantra, donating its items on its day, fasting, lifestyle changes and, only for planets that are friendly to your rising sign, wearing its gemstone. Mantra, charity and conduct are safe for everyone; gemstones should only be worn after consulting an astrologer.',
    'कमज़ोर ग्रह अपने अच्छे फल पूरी तरह नहीं दे पाता। <b>उपाय</b> उसे मज़बूत करने के पारंपरिक तरीके हैं: उसका मंत्र जपना, उसके दिन उसकी वस्तुएँ दान करना, व्रत, जीवनशैली में बदलाव और केवल उन ग्रहों का रत्न पहनना जो आपके लग्न के मित्र हैं। मंत्र, दान और आचरण सबके लिए सुरक्षित हैं; रत्न ज्योतिषी की सलाह के बाद ही पहनें।'),
  dasha: E('<b>Dasha</b> is the planetary timeline of your life (the Vimshottari system, 120 years in total). Life is divided into big chapters called <b>Mahadasha</b>, each ruled by one planet for a fixed number of years (Ketu 7, Venus 20, Sun 6, Moon 10, Mars 7, Rahu 18, Jupiter 16, Saturn 19, Mercury 17). During a planet\'s Mahadasha, the houses it owns and occupies, and its own nature, dominate your life. Each Mahadasha is divided into nine sub-chapters called <b>Antardasha</b> (bhukti), one for each planet in the same order. The Mahadasha sets the overall theme; the Antardasha decides which part of that theme becomes active for those months. For example, in Saturn Mahadasha / Venus Antardasha, Saturn sets the theme of hard work and responsibility, while Venus brings relationships, comforts or marriage into focus within it. Your starting point is fixed by the Moon\'s nakshatra at birth.',
    '<b>दशा</b> आपके जीवन की ग्रह-समयरेखा है (विंशोत्तरी पद्धति, कुल 120 वर्ष)। जीवन को बड़े अध्यायों में बाँटा गया है जिन्हें <b>महादशा</b> कहते हैं, हर महादशा एक ग्रह की होती है और उसकी अवधि तय है (केतु 7, शुक्र 20, सूर्य 6, चंद्र 10, मंगल 7, राहु 18, गुरु 16, शनि 19, बुध 17 वर्ष)। किसी ग्रह की महादशा में, वह जिन भावों का स्वामी है और जहाँ बैठा है, वे विषय और उसका स्वभाव आपके जीवन पर हावी रहते हैं। हर महादशा नौ छोटे अध्यायों में बँटी होती है जिन्हें <b>अंतर्दशा</b> (भुक्ति) कहते हैं, उसी क्रम में हर ग्रह की एक। महादशा पूरा विषय तय करती है; अंतर्दशा तय करती है कि उन महीनों में उस विषय का कौन-सा भाग सक्रिय होगा। उदाहरण: शनि महादशा / शुक्र अंतर्दशा में शनि मेहनत और ज़िम्मेदारी का विषय तय करते हैं, और उसके भीतर शुक्र संबंध, सुख या विवाह को आगे लाते हैं। आपकी दशा का आरंभ जन्म के समय चंद्रमा के नक्षत्र से तय होता है।'),
  vargas: E('<b>Divisional charts</b> (varga) zoom into one area of life by dividing each sign into smaller parts. The main chart (D1) shows life as a whole; D9 shows marriage and inner strength; D10 shows career, and so on. A planet that is strong in both the main chart and the relevant divisional chart gives reliable results in that area.',
    '<b>वर्ग कुंडलियाँ</b> हर राशि को छोटे भागों में बाँटकर जीवन के एक क्षेत्र को बारीकी से दिखाती हैं। मुख्य कुंडली (D1) पूरा जीवन दिखाती है; D9 विवाह और भीतरी बल; D10 करियर, आदि। जो ग्रह मुख्य कुंडली और संबंधित वर्ग कुंडली दोनों में बलवान हो, वह उस क्षेत्र में भरोसेमंद फल देता है।'),
  saturn: E('<b>Sade Sati</b> is the 7½-year period when Saturn, moving slowly through the sky, passes over the sign before your Moon sign, your Moon sign and the sign after it (2½ years each). Since the Moon is the mind, Saturn\'s weight on it brings pressure, responsibility and lessons. <b>Dhaiya</b> is a shorter 2½-year Saturn pressure when it passes the 4th or 8th sign from your Moon. These come to everyone 2 to 3 times in life and are not always bad: they reward honest, hard work.',
    '<b>साढ़े साती</b> साढ़े सात वर्ष का वह समय है जब धीमी चाल वाले शनि आपकी चंद्र राशि से पहले वाली राशि, आपकी चंद्र राशि और उसके बाद वाली राशि से गुज़रते हैं (हर एक में ढाई वर्ष)। चंद्रमा मन है, इसलिए उस पर शनि का भार दबाव, ज़िम्मेदारी और सबक लाता है। <b>ढैय्या</b> ढाई वर्ष का छोटा शनि-दबाव है, जब शनि चंद्र राशि से 4थी या 8वीं राशि में हों। ये हर व्यक्ति के जीवन में 2 से 3 बार आते हैं और हमेशा बुरे नहीं होते: ये ईमानदार मेहनत का फल देते हैं।'),
};
export const section = (key) => pick(SECTION[key]);

// ---------------------------------------------------------------- Charts
export const CHART = {
  D1: E('<b>Lagna chart (D1, Rashi):</b> the main birth chart. The first house is your rising sign (Lagna), the sign that was rising on the eastern horizon at birth. It shows your body, personality and the whole of life; every other reading starts from here.',
    '<b>लग्न कुंडली (D1, राशि):</b> मुख्य जन्म कुंडली। पहला भाव आपका लग्न है, यानी जन्म के समय पूर्वी क्षितिज पर उदित हो रही राशि। यह आपका शरीर, व्यक्तित्व और पूरा जीवन दिखाती है; बाकी सब इसी से शुरू होता है।'),
  Moon: E('<b>Chandra chart (Moon chart):</b> the same planets, but counted with your Moon sign as the first house. The Moon is the mind, so this chart shows how you feel and experience life. Indian astrologers use it for Sade Sati, transits and daily horoscopes.',
    '<b>चंद्र कुंडली:</b> वही ग्रह, पर आपकी चंद्र राशि को पहला भाव मानकर। चंद्रमा मन है, इसलिए यह कुंडली दिखाती है कि आप जीवन को कैसे महसूस करते हैं। भारतीय ज्योतिषी साढ़े साती, गोचर और दैनिक राशिफल के लिए इसी का उपयोग करते हैं।'),
  D9: E('<b>Navamsa chart (D9):</b> each sign split into nine parts. It is the most important chart after D1: it shows marriage and the spouse, your inner strength and dharma, and the "fruit" of the planets in the second half of life. A planet strong in D1 but weak in D9 starts well but fades; the reverse improves with age.',
    '<b>नवांश कुंडली (D9):</b> हर राशि को नौ भागों में बाँटा गया है। D1 के बाद यह सबसे ज़रूरी कुंडली है: यह विवाह और जीवनसाथी, आपका भीतरी बल और धर्म, और जीवन के उत्तरार्ध में ग्रहों का "फल" दिखाती है। जो ग्रह D1 में बलवान पर D9 में कमज़ोर हो, वह अच्छी शुरुआत देकर फीका पड़ता है; उल्टा हो तो उम्र के साथ सुधार आता है।'),
};
export const chartText = (key) => pick(CHART[key]);

export const VARGA = {
  D1: E('Body and life as a whole: the main chart.', 'शरीर और संपूर्ण जीवन: मुख्य कुंडली।'),
  D2: E('Hora: wealth. Planets in the Sun\'s hora (Leo) earn through effort and authority; in the Moon\'s hora (Cancer) through people and saving.', 'होरा: धन। सूर्य की होरा (सिंह) में ग्रह परिश्रम और अधिकार से, चंद्र की होरा (कर्क) में लोगों और बचत से धन देते हैं।'),
  D3: E('Drekkana: siblings, courage and initiative.', 'द्रेष्काण: भाई-बहन, साहस और पहल।'),
  D4: E('Chaturthamsa: home, land, property and fixed assets.', 'चतुर्थांश: घर, भूमि, संपत्ति और अचल धन।'),
  D7: E('Saptamsa: children and grandchildren.', 'सप्तांश: संतान और पोते-पोतियाँ।'),
  D9: E('Navamsa: marriage, spouse, dharma and inner strength of each planet.', 'नवांश: विवाह, जीवनसाथी, धर्म और हर ग्रह का भीतरी बल।'),
  D10: E('Dasamsa: career, profession, status and achievements.', 'दशमांश: करियर, पेशा, पद और उपलब्धियाँ।'),
  D12: E('Dwadasamsa: parents and inheritance from them.', 'द्वादशांश: माता-पिता और उनसे मिली विरासत।'),
  D16: E('Shodasamsa: vehicles, comforts and happiness.', 'षोडशांश: वाहन, सुख-सुविधा और प्रसन्नता।'),
  D20: E('Vimsamsa: spiritual progress, worship and devotion.', 'विंशांश: आध्यात्मिक प्रगति, पूजा और भक्ति।'),
  D24: E('Chaturvimsamsa: education, learning and knowledge.', 'चतुर्विंशांश: शिक्षा, विद्या और ज्ञान।'),
  D30: E('Trimsamsa: misfortunes, illnesses and hidden weaknesses.', 'त्रिंशांश: दुर्भाग्य, रोग और छिपी कमज़ोरियाँ।'),
  D60: E('Shashtiamsa: past-life karma. Very sensitive to the exact birth time.', 'षष्ट्यंश: पूर्वजन्म का कर्म। सटीक जन्म समय पर बहुत निर्भर।'),
};
export const vargaText = (key) => pick(VARGA[key]);

// ---------------------------------------------------------------- Doshas: what it is and why it matters
export const DOSHA = {
  mangal: E('<b>What it is:</b> Mangal (Mars) Dosha forms when Mars, the planet of energy, anger and fire, sits in the 1st, 2nd, 4th, 7th, 8th or 12th house. These houses touch self, family, home, marriage, the partner\'s longevity and the bed. <b>Why it matters:</b> Mars\'s heat in these places can bring arguments, dominance, delay or friction in married life. That is why families check it before marriage and prefer a partner who also has Mars in a similar place, so the energies match.',
    '<b>यह क्या है:</b> मंगल दोष तब बनता है जब ऊर्जा, क्रोध और अग्नि का ग्रह मंगल 1, 2, 4, 7, 8 या 12वें भाव में हो। ये भाव स्वयं, परिवार, घर, विवाह, जीवनसाथी की आयु और शय्या-सुख से जुड़े हैं। <b>यह क्यों मायने रखता है:</b> इन जगहों पर मंगल की गर्मी दांपत्य जीवन में बहस, वर्चस्व, देरी या टकराव ला सकती है। इसीलिए परिवार विवाह से पहले इसे देखते हैं और ऐसा साथी चुनते हैं जिसकी कुंडली में भी मंगल इसी तरह हो, ताकि ऊर्जाएँ मेल खाएँ।'),
  kaalsarp: E('<b>What it is:</b> Rahu and Ketu are always exactly opposite each other, like the head and tail of a snake. Kaal Sarp Dosha forms when all seven other planets fall on one side of this snake. <b>Why it matters:</b> the planets are "hemmed in" by the two shadow planets, so life can feel like it moves in sudden jumps and stops: hard work may not pay at first, then big results come suddenly. It usually eases after the mid-30s.',
    '<b>यह क्या है:</b> राहु और केतु हमेशा एक-दूसरे के ठीक सामने होते हैं, जैसे साँप का सिर और पूँछ। काल सर्प दोष तब बनता है जब बाकी सातों ग्रह इस साँप के एक ही ओर हों। <b>यह क्यों मायने रखता है:</b> ग्रह दोनों छाया ग्रहों के बीच "घिर" जाते हैं, इसलिए जीवन अचानक उछाल और रुकावटों में चलता लगता है: पहले मेहनत का फल नहीं मिलता, फिर अचानक बड़े परिणाम आते हैं। प्रायः 35 वर्ष के बाद इसका असर कम होता है।'),
  pitra: E('<b>What it is:</b> Pitra means ancestors. This dosha forms when the Sun (father, ancestors) or the 9th house (lineage, blessings, fortune) is troubled by Rahu, Ketu or Saturn. <b>Why it matters:</b> it is read as unfinished duties or unhappiness in the family line (for example rites not performed). It shows up as blessings that arrive late: delays in children, career or family peace even when you do everything right. Serving ancestors through Shraddh and charity is the traditional cure.',
    '<b>यह क्या है:</b> पितृ का अर्थ है पूर्वज। यह दोष तब बनता है जब सूर्य (पिता, पूर्वज) या 9वाँ भाव (वंश, आशीर्वाद, भाग्य) राहु, केतु या शनि से पीड़ित हो। <b>यह क्यों मायने रखता है:</b> इसे वंश में अधूरे कर्तव्य या पूर्वजों की अप्रसन्नता माना जाता है (जैसे श्राद्ध न होना)। यह देर से मिलने वाले आशीर्वाद के रूप में दिखता है: सब ठीक करने पर भी संतान, करियर या पारिवारिक शांति में देरी। श्राद्ध और दान से पूर्वजों की सेवा इसका पारंपरिक उपाय है।'),
  grahan: E('<b>What it is:</b> Grahan means eclipse. It forms when the Sun or Moon sits with Rahu or Ketu, the two points that cause eclipses in the sky. <b>Why it matters:</b> just as an eclipse darkens the light, the Sun (confidence, father, health) or the Moon (mind, mother, peace) gets clouded. With the Sun it can reduce self-belief or recognition; with the Moon it can cause anxiety, fears and mood swings.',
    '<b>यह क्या है:</b> ग्रहण दोष तब बनता है जब सूर्य या चंद्र राहु या केतु के साथ हों, वही दो बिंदु जो आकाश में ग्रहण लगाते हैं। <b>यह क्यों मायने रखता है:</b> जैसे ग्रहण प्रकाश को ढक देता है, वैसे ही सूर्य (आत्मविश्वास, पिता, स्वास्थ्य) या चंद्र (मन, माता, शांति) पर बादल छा जाते हैं। सूर्य के साथ यह आत्मविश्वास या पहचान कम कर सकता है; चंद्र के साथ चिंता, भय और मूड में बदलाव ला सकता है।'),
  guruchandal: E('<b>What it is:</b> Jupiter (Guru) is the planet of wisdom, ethics and teachers. When Rahu or Ketu sits with it, the "chandal" (outcaste) energy mixes with the guru. <b>Why it matters:</b> judgement and values get tested: you may question traditions, get wrong advice, or face issues with teachers or elders. When Jupiter is strong it can instead give bold, original thinking.',
    '<b>यह क्या है:</b> गुरु ज्ञान, नैतिकता और शिक्षकों का ग्रह है। जब राहु या केतु उसके साथ हो, तो "चांडाल" ऊर्जा गुरु के साथ मिल जाती है। <b>यह क्यों मायने रखता है:</b> निर्णय और मूल्यों की परीक्षा होती है: आप परंपराओं पर सवाल उठा सकते हैं, गलत सलाह मिल सकती है, या गुरुओं और बड़ों से समस्या हो सकती है। गुरु बलवान हो तो इसके बजाय साहसी, मौलिक सोच मिलती है।'),
  shrapit: E('<b>What it is:</b> Shrapit means "cursed". It forms when Saturn (karma, delay) sits with Rahu (illusion, unfinished desire). <b>Why it matters:</b> tradition reads it as a karmic debt from a past life. It brings repeated delays and obstacles in the areas of the house where it sits, which ease when you serve others patiently and live honestly.',
    '<b>यह क्या है:</b> श्रापित का अर्थ है "शापित"। यह तब बनता है जब शनि (कर्म, देरी) राहु (भ्रम, अधूरी इच्छा) के साथ हो। <b>यह क्यों मायने रखता है:</b> परंपरा इसे पिछले जन्म का कर्म-ऋण मानती है। जिस भाव में यह हो, उसके विषयों में बार-बार देरी और बाधाएँ आती हैं, जो धैर्य से सेवा और ईमानदार जीवन से कम होती हैं।'),
  angarak: E('<b>What it is:</b> Angarak means "burning coal". It forms when Mars (fire, anger) sits with Rahu or Ketu, which magnify whatever they touch. <b>Why it matters:</b> Mars\'s energy becomes explosive: quick anger, impulsive decisions, accidents, injuries or disputes over land and with siblings. Channelled well (sport, engineering, bold ventures) it becomes great courage.',
    '<b>यह क्या है:</b> अंगारक का अर्थ है "जलता कोयला"। यह तब बनता है जब मंगल (अग्नि, क्रोध) राहु या केतु के साथ हो, जो छूने वाली हर चीज़ को बढ़ा देते हैं। <b>यह क्यों मायने रखता है:</b> मंगल की ऊर्जा विस्फोटक हो जाती है: जल्दी गुस्सा, आवेगी निर्णय, दुर्घटना, चोट या भूमि और भाई-बहनों से विवाद। सही दिशा मिले (खेल, इंजीनियरिंग, साहसी कार्य) तो यह बड़ा साहस बन जाता है।'),
  vish: E('<b>What it is:</b> Vish means poison. It forms when the Moon (mind, emotions) sits with Saturn (heaviness, sorrow, restriction). <b>Why it matters:</b> the mind carries extra weight: worry, low moods, feeling of being burdened early in life, or emotional distance. It also gives patience and maturity, and it is a common reason for postponements around marriage.',
    '<b>यह क्या है:</b> विष का अर्थ है ज़हर। यह तब बनता है जब चंद्रमा (मन, भावनाएँ) शनि (भारीपन, दुःख, रोक) के साथ हो। <b>यह क्यों मायने रखता है:</b> मन पर अतिरिक्त भार रहता है: चिंता, उदासी, कम उम्र में बोझ का एहसास या भावनात्मक दूरी। यह धैर्य और परिपक्वता भी देता है, और विवाह में टालमटोल का एक आम कारण है।'),
  kemadruma: E('<b>What it is:</b> Kemadruma Dosha forms when the Moon is alone: no planet (other than the Sun, Rahu or Ketu) is in the same sign as the Moon or in the signs just before and after it. <b>Why it matters:</b> the Moon is the mind; planets around it are like friends and support around a person. Without them the mind can feel lonely or unsupported, and income can go up and down. It is cancelled when planets are in kendra houses (1, 4, 7, 10), which is common, so in most charts it is mild.',
    '<b>यह क्या है:</b> केमद्रुम दोष तब बनता है जब चंद्रमा अकेला हो: चंद्रमा की राशि में या उसके ठीक पहले और बाद की राशियों में कोई ग्रह (सूर्य, राहु, केतु के अलावा) न हो। <b>यह क्यों मायने रखता है:</b> चंद्रमा मन है; उसके आस-पास के ग्रह किसी व्यक्ति के आस-पास के मित्रों और सहारे जैसे हैं। इनके बिना मन अकेला या असहाय महसूस कर सकता है, और आय में उतार-चढ़ाव हो सकता है। केंद्र भावों (1, 4, 7, 10) में ग्रह होने पर यह भंग हो जाता है, जो आम है, इसलिए अधिकतर कुंडलियों में यह हल्का होता है।'),
  gandmool: E('<b>What it is:</b> six nakshatras (Ashwini, Ashlesha, Magha, Jyeshtha, Mula, Revati) sit exactly where a water sign meets a fire sign. Being born with the Moon in one of these "junction" stars is called Gandmool. <b>Why it matters:</b> junctions are considered unsettled, so tradition says the child may bring early challenges for the parents or for itself. A simple shanti puja after birth is the customary remedy; it is not a lifelong problem.',
    '<b>यह क्या है:</b> छह नक्षत्र (अश्विनी, आश्लेषा, मघा, ज्येष्ठा, मूल, रेवती) ठीक वहाँ हैं जहाँ जल राशि अग्नि राशि से मिलती है। इन "संधि" नक्षत्रों में चंद्रमा के रहते जन्म को गंडमूल कहते हैं। <b>यह क्यों मायने रखता है:</b> संधि को अस्थिर माना जाता है, इसलिए परंपरा कहती है कि शिशु माता-पिता या स्वयं के लिए शुरुआती चुनौतियाँ ला सकता है। जन्म के बाद एक सरल शांति पूजा इसका प्रचलित उपाय है; यह जीवनभर की समस्या नहीं है।'),
  sadesati: SECTION.saturn,
  dhaiya: SECTION.saturn,
};
export const doshaText = (key) => pick(DOSHA[key]);

// ---------------------------------------------------------------- Yogas (generic)
export const YOGA = {
  'Gaja Kesari Yoga': E('Gaja = elephant, Kesari = lion: Jupiter in a strong angle from the Moon gives the strength of both.', 'गज = हाथी, केसरी = सिंह: चंद्रमा से केंद्र में गुरु दोनों का बल देते हैं।'),
  'Raja Yoga': E('A "royal" combination: the lord of a pillar house (1, 4, 7, 10: action) joins the lord of a fortune house (1, 5, 9: luck). Effort meets luck, giving status.', '"राजसी" योग: केंद्र भाव (1, 4, 7, 10: कर्म) का स्वामी त्रिकोण भाव (1, 5, 9: भाग्य) के स्वामी से जुड़ता है। मेहनत और भाग्य मिलकर पद देते हैं।'),
  'Dhana Yoga': E('A wealth combination: the lords of money houses (2, 11) join the lords of fortune houses.', 'धन का योग: धन भावों (2, 11) के स्वामी भाग्य भावों के स्वामियों से जुड़ते हैं।'),
  'Vipareeta Raja Yoga': E('"Reverse" Raja yoga: the lords of difficult houses sit in other difficult houses, so trouble cancels trouble and you rise after a crisis.', '"उल्टा" राजयोग: कठिन भावों के स्वामी दूसरे कठिन भावों में बैठते हैं, इसलिए परेशानी परेशानी को काटती है और संकट के बाद उन्नति होती है।'),
  'Neecha Bhanga Raja Yoga': E('A weak (debilitated) planet gets rescued by another factor: early struggle in its area, then a strong comeback.', 'कमज़ोर (नीच) ग्रह को कोई दूसरा कारक बचा लेता है: उसके क्षेत्र में शुरुआती संघर्ष, फिर मज़बूत वापसी।'),
  'Lagna lord in dusthana': E('The King of the chart sits in a house of struggle (6, 8 or 12), so you have to work harder for health and direction.', 'कुंडली का राजा संघर्ष के भाव (6, 8 या 12) में है, इसलिए स्वास्थ्य और दिशा के लिए अधिक मेहनत करनी पड़ती है।'),
  'Pancha Mahapurusha': E('One of the five "great person" yogas: Mars, Mercury, Jupiter, Venus or Saturn is very strong in an angular house.', 'पाँच "महापुरुष" योगों में से एक: मंगल, बुध, गुरु, शुक्र या शनि केंद्र भाव में अत्यंत बलवान।'),
};
export const yogaText = (key) => pick(YOGA[key] || (/Mahapurusha/.test(key) ? YOGA['Pancha Mahapurusha'] : null));

// ---------------------------------------------------------------- Factor explanations
// Short "what this area of life means" phrases for each house.
const HOUSE_SHORT = [
  E('your health, body and confidence', 'आपका स्वास्थ्य, शरीर और आत्मविश्वास'),
  E('money, savings, family and speech', 'धन, बचत, परिवार और वाणी'),
  E('courage, siblings and your own efforts', 'साहस, भाई-बहन और अपने प्रयास'),
  E('home, mother, property and peace of mind', 'घर, माता, संपत्ति और मन की शांति'),
  E('children, intelligence, studies and romance', 'संतान, बुद्धि, पढ़ाई और प्रेम'),
  E('enemies, illness, debts and daily work', 'शत्रु, रोग, ऋण और रोज़ का काम'),
  E('marriage, spouse and partnerships', 'विवाह, जीवनसाथी और साझेदारी'),
  E('longevity, sudden events, secrets and inheritance', 'आयु, अचानक घटनाएँ, रहस्य और विरासत'),
  E('luck, father, teachers and higher learning', 'भाग्य, पिता, गुरु और उच्च शिक्षा'),
  E('career, reputation and status', 'करियर, प्रतिष्ठा और पद'),
  E('income, gains, friends and wishes', 'आय, लाभ, मित्र और इच्छाएँ'),
  E('expenses, foreign lands, sleep and spirituality', 'ख़र्च, विदेश, नींद और आध्यात्म'),
];
export const houseShort = (h) => pick(HOUSE_SHORT[h - 1]);

// What a planet's presence or look does to a house, in plain words.
const DOES = {
  Saturn: E('slows down and delays the results of', 'के फल धीमे करते हैं और देरी लाते हैं'),
  Mars: E('brings heat, haste, arguments or accidents to', 'में गर्मी, जल्दबाज़ी, बहस या दुर्घटना लाते हैं'),
  Rahu: E('brings confusion, obsession or sudden ups and downs to', 'में भ्रम, जुनून या अचानक उतार-चढ़ाव लाते हैं'),
  Ketu: E('brings detachment, sudden breaks or a sense of loss to', 'में विरक्ति, अचानक रुकावट या कमी का एहसास लाते हैं'),
  Sun: E('brings ego clashes and pride, but also authority, to', 'में अहं का टकराव और अभिमान, पर अधिकार भी लाते हैं'),
  Jupiter: E('protects, blesses and expands', 'की रक्षा करते हैं, आशीर्वाद देते हैं और बढ़ाते हैं'),
  Venus: E('brings harmony, comfort and attraction to', 'में सामंजस्य, सुख और आकर्षण लाते हैं'),
  Mercury: E('brings intelligence, good planning and communication to', 'में बुद्धि, अच्छी योजना और संवाद लाते हैं'),
  Moon: E('brings care, emotional warmth and public support to', 'में देखभाल, भावनात्मक गर्मजोशी और जन-सहयोग लाते हैं'),
};
const MEANING = {
  Saturn: E('Expect results here to come later and through hard work; patience pays.', 'यहाँ फल देर से और मेहनत से मिलेंगे; धैर्य का फल मिलता है।'),
  Mars: E('Stay calm in these matters and avoid hasty decisions.', 'इन मामलों में शांत रहें और जल्दबाज़ी के निर्णय से बचें।'),
  Rahu: E('Be careful with shortcuts, risky choices and people who over-promise here.', 'यहाँ शॉर्टकट, जोखिम भरे निर्णय और बढ़-चढ़कर वादे करने वालों से सावधान रहें।'),
  Ketu: E('You may feel less interest or face sudden breaks here; stay involved consciously.', 'यहाँ रुचि कम लग सकती है या अचानक रुकावट आ सकती है; सजग होकर जुड़े रहें।'),
  Sun: E('Keep ego in check and results improve.', 'अहं पर नियंत्रण रखें तो परिणाम सुधरते हैं।'),
};
// "Saturn aspects the 7th house" -> why: "Saturn's look slows down and delays the results of marriage... Expect..."
export function whyInfluence(p, h) {
  const d = DOES[p];
  if (!d) return '';
  const what = houseShort(h);
  const base = L(`${p} ${d.en} ${what}.`, `${pn(p)} ${what} ${d.hi}।`);
  return base + (MEANING[p] ? ' ' + pick(MEANING[p]) : '');
}
// The owner (lord) of a house in a difficult house.
export function whyLordDusthana(h, lh) {
  const where = { 6: E('the 6th (struggle, debts, illness)', '6वें (संघर्ष, ऋण, रोग)'), 8: E('the 8th (sudden changes, obstacles)', '8वें (अचानक बदलाव, बाधाएँ)'), 12: E('the 12th (loss, expenses, distance)', '12वें (हानि, ख़र्च, दूरी)') }[lh];
  return L(`The lord is the planet that "manages" ${houseShort(h)}. When the manager sits in ${where.en}, these matters get mixed with obstacles or losses, so results need extra effort or come after delays.`,
    `स्वामी वह ग्रह है जो ${houseShort(h)} को "संभालता" है। जब यह संभालने वाला ${where.hi} भाव में बैठा हो, तो ये मामले बाधाओं या हानि से जुड़ जाते हैं, इसलिए फल के लिए अधिक प्रयास चाहिए या देरी से मिलते हैं।`);
}
export function whyLordWeak(h) {
  return L(`A weak manager cannot fully deliver what ${ord(h)} house promises (${houseShort(h)}). Results are smaller or slower until the planet is strengthened with remedies.`,
    `कमज़ोर स्वामी ${house(h)} का वादा (${houseShort(h)}) पूरा नहीं दे पाता। जब तक उपायों से ग्रह मज़बूत न हो, फल छोटे या धीमे रहते हैं।`);
}
export function whyLordStrong(h) {
  return L(`A strong manager reliably delivers ${houseShort(h)}.`, `बलवान स्वामी ${houseShort(h)} के फल भरोसे से देता है।`);
}
export function whyLordWell(h) {
  return L(`The manager of ${houseShort(h)} sits in a good house, so these matters get support.`, `${houseShort(h)} का स्वामी अच्छे भाव में है, इसलिए इन मामलों को सहारा मिलता है।`);
}

// Glossary of terms used throughout the report.
export const GLOSSARY = [
  [E('Lagna (Ascendant)', 'लग्न'), E('The sign rising in the east at your birth. It becomes your 1st house and decides the order of all houses.', 'जन्म के समय पूर्व में उदित राशि। यही पहला भाव बनती है और सभी भावों का क्रम तय करती है।')],
  [E('Rashi (Moon sign)', 'राशि (चंद्र राशि)'), E('The sign the Moon was in. Indian horoscopes in newspapers use this sign.', 'वह राशि जिसमें चंद्रमा था। अख़बारों के राशिफल इसी राशि से होते हैं।')],
  [E('Bhava (House)', 'भाव'), E('One of 12 parts of the chart; each rules an area of life.', 'कुंडली के 12 भागों में से एक; हर भाव जीवन के एक क्षेत्र का स्वामी है।')],
  [E('Lord (Swami)', 'स्वामी'), E('The planet that owns the sign in a house and manages that house\'s matters.', 'वह ग्रह जो किसी भाव की राशि का मालिक है और उस भाव के विषय संभालता है।')],
  [E('Nakshatra', 'नक्षत्र'), E('27 star segments of the sky. Your birth nakshatra (Moon\'s) sets your dasha timeline and nature.', 'आकाश के 27 तारा-खंड। आपका जन्म नक्षत्र (चंद्रमा का) आपकी दशा और स्वभाव तय करता है।')],
  [E('Exalted / Debilitated', 'उच्च / नीच'), E('The sign where a planet is at its best (exalted) or weakest (debilitated).', 'वह राशि जहाँ ग्रह सबसे अच्छा (उच्च) या सबसे कमज़ोर (नीच) होता है।')],
  [E('Combust (Asta)', 'अस्त'), E('A planet too close to the Sun loses its light and strength, like a star you can\'t see in daylight.', 'सूर्य के बहुत पास का ग्रह अपना प्रकाश और बल खो देता है, जैसे दिन में तारा नहीं दिखता।')],
  [E('Retrograde (Vakri)', 'वक्री'), E('A planet that appears to move backwards. It acts strongly but in a delayed, revisiting way.', 'जो ग्रह उल्टा चलता दिखे। यह बलवान होता है पर देरी से, बार-बार लौटकर फल देता है।')],
  [E('Kendra / Trikona', 'केंद्र / त्रिकोण'), E('Kendras (1, 4, 7, 10) are the pillars of life; trikonas (1, 5, 9) are houses of luck. Planets here work well.', 'केंद्र (1, 4, 7, 10) जीवन के स्तंभ हैं; त्रिकोण (1, 5, 9) भाग्य के भाव। यहाँ ग्रह अच्छा काम करते हैं।')],
  [E('Dusthana', 'दुःस्थान'), E('Houses 6, 8 and 12: struggle, sudden change and loss. Planets here face difficulty.', 'भाव 6, 8 और 12: संघर्ष, अचानक बदलाव और हानि। यहाँ ग्रहों को कठिनाई होती है।')],
  [E('Benefic / Malefic', 'शुभ / अशुभ'), E('Planets that help (benefic) or create difficulty (malefic) for your particular rising sign.', 'वे ग्रह जो आपके लग्न के लिए मदद करते (शुभ) या कठिनाई लाते (अशुभ) हैं।')],
  [E('Yogakaraka', 'योगकारक'), E('The single best planet for your rising sign, owning both a pillar and a luck house.', 'आपके लग्न का सबसे शुभ ग्रह, जो केंद्र और त्रिकोण दोनों का स्वामी है।')],
  [E('Drishti (Aspect)', 'दृष्टि'), E('A planet\'s "look" at another house; it influences that house from a distance.', 'किसी ग्रह का दूसरे भाव पर "देखना"; यह दूर से उस भाव को प्रभावित करता है।')],
  [E('Gochar (Transit)', 'गोचर'), E('Where planets are moving in the sky today, compared with your birth chart.', 'आज आकाश में ग्रह कहाँ चल रहे हैं, आपकी जन्म कुंडली की तुलना में।')],
].map(([a, b]) => [a, b]);
export const glossary = () => GLOSSARY.map(([t, d]) => [pick(t), pick(d)]);
