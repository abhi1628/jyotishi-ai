// The report in plain, everyday words: what a chart factor means in life, not how it is calculated.
// Every line here is chosen by the same rules as the detailed reading (strength, nature for the Lagna,
// supporting and challenging factors), so the plain text and the technical details always agree.
import { L, pn, sn, house, ord, list, fmtDate, PLANET_HI } from './i18n.js';
import { SIGN_LORD } from './data.js';
import { periodHouses, antarRelation } from './dasha-read.js';

const pick = (x) => (x ? L(x[0], x[1]) : '');
const HARSH = ['Sun', 'Mars', 'Saturn', 'Rahu', 'Ketu'];
const end = (s) => s.trim().replace(/[.।;,\s]+$/, '');
const stop = (s) => `${end(s)}${L('.', '।')}`;

// ---------------------------------------------------------------- Who you are: Lagna and Moon sign
const LAGNA = [
  ['You are direct, quick and brave, and you like to take the lead.', 'आप सीधे, तेज़ और साहसी हैं, और आगे बढ़कर काम करना पसंद करते हैं।'],
  ['You are calm, steady and practical, and you value comfort and security.', 'आप शांत, टिकाऊ और व्यावहारिक स्वभाव के हैं; सुख और सुरक्षा आपके लिए ज़रूरी हैं।'],
  ['You are curious, talkative and quick to learn, with many interests.', 'आप जिज्ञासु, बातचीत में तेज़ और जल्दी सीखने वाले हैं; रुचियाँ कई हैं।'],
  ['You are caring and sensitive, and home and family come first.', 'आप भावुक और ध्यान रखने वाले हैं; घर-परिवार आपके लिए सबसे पहले है।'],
  ['You are confident and generous, and you like respect and responsibility.', 'आप आत्मविश्वासी और बड़े दिल के हैं; सम्मान और ज़िम्मेदारी पसंद करते हैं।'],
  ['You are careful, hard-working and good with details.', 'आप सावधान, मेहनती और बारीकियाँ पकड़ने वाले हैं।'],
  ['You are polite and fair, and you like balance and good company.', 'आप मिलनसार और न्यायप्रिय हैं; संतुलन और अच्छा साथ पसंद करते हैं।'],
  ['You are intense and determined, and you do not show everything you feel.', 'आप गहरे और दृढ़ स्वभाव के हैं, और मन की हर बात बाहर नहीं दिखाते।'],
  ['You are hopeful and principled, and you like to learn and travel.', 'आप आशावादी और सिद्धांतों वाले हैं; सीखना और घूमना पसंद करते हैं।'],
  ['You are disciplined and patient, and you build things slowly but firmly.', 'आप अनुशासित और धैर्यवान हैं; धीरे पर पक्का काम करते हैं।'],
  ['You think for yourself, care about people and like new ideas.', 'आप अपनी सोच वाले हैं, लोगों की परवाह करते हैं और नए विचार पसंद करते हैं।'],
  ['You are kind, imaginative and trusting.', 'आप दयालु, कल्पनाशील और जल्दी भरोसा करने वाले हैं।'],
];
const MOON = [
  ['Your mind wants quick action and loses patience easily.', 'मन तुरंत काम चाहता है और जल्दी अधीर हो जाता है।'],
  ['Your mind stays steady and likes peace.', 'मन स्थिर रहता है और शांति चाहता है।'],
  ['Your mind is always busy and needs talk and variety.', 'मन हमेशा कुछ सोचता रहता है; बातचीत और नयापन चाहिए।'],
  ['Your mind is soft and feels things deeply.', 'मन कोमल है और बातों को गहराई से महसूस करता है।'],
  ['Your mind needs respect and warmth.', 'मन को सम्मान और अपनापन चाहिए।'],
  ['Your mind looks for order and worries over small things.', 'मन हर चीज़ व्यवस्थित चाहता है और छोटी बातों की चिंता करता है।'],
  ['Your mind looks for harmony and dislikes quarrels.', 'मन मेल-जोल चाहता है और झगड़े से बचता है।'],
  ['Your mind holds feelings inside and does not forget easily.', 'मन बातें भीतर रखता है और जल्दी भूलता नहीं।'],
  ['Your mind stays hopeful and wants freedom.', 'मन आशावान रहता है और आज़ादी चाहता है।'],
  ['Your mind is serious and feels its duties strongly.', 'मन गंभीर है और ज़िम्मेदारी गहराई से महसूस करता है।'],
  ['Your mind is thoughtful and likes some distance.', 'मन विचारशील है और थोड़ी दूरी पसंद करता है।'],
  ['Your mind is gentle and picks up the moods of others.', 'मन कोमल है और दूसरों का दुख-सुख जल्दी महसूस करता है।'],
];
export const lagnaTrait = (s) => pick(LAGNA[s]);
export const moonTrait = (s) => pick(MOON[s]);

// ---------------------------------------------------------------- Life areas
// Overall meaning by verdict level: [excellent, good, average, needs support].
const LEVEL = {
  wealth: [
    ['Money is one of your best sides: income grows well and savings can build up.', 'धन आपकी सबसे अच्छी बातों में से है: आय अच्छी बढ़ती है और बचत जुड़ सकती है।'],
    ['Money comes well with regular work, and savings grow with a little discipline.', 'नियमित काम से पैसा अच्छा आता है, और थोड़े अनुशासन से बचत बढ़ती है।'],
    ['Money comes through steady effort, not through luck. A budget makes a big difference.', 'पैसा लगातार मेहनत से आता है, किस्मत के भरोसे नहीं। बजट बनाने से बड़ा फ़र्क पड़ता है।'],
    ['Money needs care: earn steadily, avoid loans and risky schemes, and save first.', 'पैसे पर ध्यान चाहिए: स्थिर कमाई रखें, कर्ज़ और जोखिम वाली योजनाओं से बचें, और पहले बचत करें।']],
  career: [
    ['Career is a strong side: good position, respect and responsibility are possible.', 'करियर आपका मज़बूत पक्ष है: अच्छा पद, सम्मान और ज़िम्मेदारी मिल सकती है।'],
    ['Career moves forward well when you stay in one direction.', 'एक दिशा में टिके रहने पर करियर अच्छा आगे बढ़ता है।'],
    ['Career grows step by step. Skill and patience matter more than luck.', 'करियर धीरे-धीरे बढ़ता है। किस्मत से ज़्यादा हुनर और धैर्य काम आते हैं।'],
    ['Career needs extra effort: do not change jobs in anger, and keep improving your skills.', 'करियर में ज़्यादा मेहनत लगेगी: गुस्से में नौकरी न बदलें और अपना हुनर बढ़ाते रहें।']],
  marriage: [
    ['Married life is a strong side: affection, support and a helpful partner.', 'दांपत्य जीवन मज़बूत पक्ष है: प्रेम, सहयोग और साथ देने वाला जीवनसाथी।'],
    ['Married life is good on the whole, and small differences settle by talking.', 'दांपत्य जीवन कुल मिलाकर अच्छा है; छोटे मतभेद बातचीत से सुलझ जाते हैं।'],
    ['Married life is average: it becomes good when both give time and patience.', 'दांपत्य जीवन सामान्य है: दोनों समय और धैर्य दें तो अच्छा बनता है।'],
    ['Married life needs care: decide slowly, speak softly and do not let arguments grow.', 'दांपत्य जीवन पर ध्यान चाहिए: फ़ैसला सोच-समझकर लें, नरमी से बोलें और बहस को बढ़ने न दें।']],
  children: [
    ['Happiness through children is strongly shown.', 'संतान से सुख के अच्छे और साफ़ संकेत हैं।'],
    ['Happiness through children is shown, with normal care.', 'संतान से सुख के संकेत अच्छे हैं; सामान्य देखभाल काफ़ी है।'],
    ['Children bring happiness, though it may take some time or extra attention.', 'संतान से सुख मिलता है, पर थोड़ा समय या अधिक ध्यान लग सकता है।'],
    ['Matters of children need patience. Take medical advice early if needed.', 'संतान के विषय में धैर्य चाहिए। ज़रूरत हो तो समय पर डॉक्टर की सलाह लें।']],
  health: [
    ['The body is strong and recovers fast.', 'शरीर मज़बूत है और बीमारी से जल्दी उबरता है।'],
    ['Health is good on the whole. A regular routine keeps it so.', 'सेहत कुल मिलाकर अच्छी है। नियमित दिनचर्या इसे बनाए रखती है।'],
    ['Health is average: sleep, food and exercise decide how you feel.', 'सेहत सामान्य है: नींद, खान-पान और व्यायाम से ही फ़र्क पड़ता है।'],
    ['Health needs regular care: fixed sleep, light food and timely check-ups.', 'सेहत पर नियमित ध्यान चाहिए: समय पर नींद, हल्का खाना और समय-समय पर जाँच।']],
  education: [
    ['Learning is a strong side: sharp mind, good memory and success in studies.', 'पढ़ाई मज़बूत पक्ष है: तेज़ दिमाग, अच्छी समझ और पढ़ाई में सफलता।'],
    ['The mind is good, and regular study brings good results.', 'दिमाग अच्छा है, और नियमित पढ़ाई से अच्छे नतीजे मिलते हैं।'],
    ['Results in studies depend on routine: a little every day works best.', 'पढ़ाई के नतीजे दिनचर्या पर निर्भर हैं: रोज़ थोड़ा पढ़ना सबसे अच्छा है।'],
    ['Studies need support: a quiet place, a good teacher and more practice help.', 'पढ़ाई में सहारा चाहिए: शांत जगह, अच्छा शिक्षक और ज़्यादा अभ्यास मदद करते हैं।']],
  property: [
    ['Own home, land and vehicle are well supported.', 'अपना घर, ज़मीन और वाहन मिलने के अच्छे योग हैं।'],
    ['An own home is likely with planning, and comfort at home is good.', 'योजना से चलें तो अपना घर बनने की अच्छी संभावना है; घर में सुख भी अच्छा है।'],
    ['Property comes through savings and effort. Check the papers well.', 'संपत्ति बचत और मेहनत से बनती है। काग़ज़ अच्छी तरह जाँचें।'],
    ['Property matters move slowly. Do not hurry, and never buy without checking the papers.', 'घर-ज़मीन के काम धीरे बनते हैं। जल्दबाज़ी न करें और काग़ज़ जाँचे बिना कुछ न ख़रीदें।']],
};
const BY_VERDICT = {
  'Strong foreign yoga': ['There are strong signs of travel, work or living abroad.', 'विदेश यात्रा, विदेश में काम या वहाँ रहने के प्रबल संकेत हैं।'],
  'Foreign travel likely': ['Foreign travel is likely, but settling there needs planning.', 'विदेश यात्रा की संभावना है, पर वहाँ बसने के लिए योजना चाहिए।'],
  'Mostly rooted at home': ['Your growth is mostly in your own country. Travel can happen, but settling abroad is less likely.', 'आपकी उन्नति ज़्यादातर अपने देश में है। यात्रा हो सकती है, पर विदेश में बसने की संभावना कम है।'],
  'Deeply spiritual chart': ['Faith and inner growth are a big part of your life, and prayer truly calms you.', 'आस्था और भीतर की शांति आपके जीवन का बड़ा हिस्सा हैं; पूजा-ध्यान से मन सच में शांत होता है।'],
  'Spiritual inclination': ['You have a natural pull towards prayer and deeper questions, and it grows with time.', 'पूजा-पाठ और जीवन के गहरे सवालों की ओर आपका झुकाव है, जो समय के साथ बढ़ता है।'],
  'Worldly focus, spirituality grows with age': ['Work and family come first for now. Interest in faith grows with age.', 'अभी काम और परिवार पहले हैं। उम्र के साथ आस्था में रुचि बढ़ती है।'],
};
const PARENT = {
  father: [
    ['Your father\'s support and blessing are a strong help.', 'पिता का सहयोग और आशीर्वाद आपकी बड़ी ताकत है।'],
    ['Relations with your father are good, and his advice helps.', 'पिता से संबंध अच्छे हैं और उनकी सलाह काम आती है।'],
    ['With your father there can be both support and differences.', 'पिता से सहयोग भी मिलता है और कभी मतभेद भी होते हैं।'],
    ['Your father\'s health and your relation with him need care.', 'पिता की सेहत और उनसे संबंध पर ध्यान चाहिए।']],
  mother: [
    ['Your mother\'s love and support are a strong help.', 'माता का प्यार और सहयोग आपकी बड़ी ताकत है।'],
    ['Relations with your mother are good, and home feels secure.', 'माता से संबंध अच्छे हैं और घर में सुरक्षा का एहसास है।'],
    ['Your mother supports you, though worries at home come and go.', 'माता का सहयोग है, पर घर की चिंताएँ आती-जाती रहती हैं।'],
    ['Your mother\'s health and peace of mind need care.', 'माता की सेहत और मन की शांति पर ध्यान चाहिए।']],
};
const level = (s) => (s >= 66 ? 0 : s >= 56 ? 1 : s >= 46 ? 2 : 3);
export function areaPlain(ar) {
  if (ar.id === 'parents') {
    return [...(ar.legacy || []), ar.father != null ? pick(PARENT.father[level(ar.father)]) : '', ar.mother != null ? pick(PARENT.mother[level(ar.mother)]) : ''].filter(Boolean).join(' ');
  }
  return LEVEL[ar.id] ? pick(LEVEL[ar.id][level(ar.score)]) : pick(BY_VERDICT[ar.verdict]);
}

// What one factor means for one area, in life words. Helping: a gentle planet by name, `hard` for a
// harsh planet that is well placed, `lord` for a well placed or strong house lord. Challenging: a harsh
// planet by name, `dark` for a waning Moon, `dus` for a lord in the 6th, 8th or 12th, `weak` for a weak lord.
const F = {
  wealth: {
    Jupiter: ['Good judgement with money; savings are protected.', 'पैसे के मामले में अच्छी समझ; बचत सुरक्षित रहती है।'],
    Venus: ['Comforts and income through people, art or beauty work.', 'लोगों, कला या सुंदरता से जुड़े काम से आय और सुख।'],
    Mercury: ['Good at business, accounts and dealing.', 'व्यापार, हिसाब और लेन-देन की अच्छी समझ।'],
    Moon: ['Income through people and family support.', 'लोगों से जुड़कर आय, और परिवार का सहारा।'],
    hard: ['The drive to earn and to beat competition.', 'कमाने की लगन और मुकाबले में जीतने की ताकत।'],
    lord: ['Chances to earn and save open up on their own.', 'कमाने और बचाने के मौके मिलते रहते हैं।'],
    Saturn: ['Savings build slowly, later rather than sooner.', 'बचत धीरे-धीरे बनती है, जल्दी नहीं।'],
    Mars: ['Money goes out in haste, or through quarrels over money.', 'जल्दबाज़ी में ख़र्च, या पैसे को लेकर झगड़ा।'],
    Rahu: ['Income goes up and down; get-rich-quick offers can mislead.', 'आय घटती-बढ़ती है; जल्दी अमीर बनाने वाली बातों से धोखा हो सकता है।'],
    Ketu: ['Sudden breaks in income, or little interest in saving.', 'आय में अचानक रुकावट, या बचत में कम रुचि।'],
    Sun: ['Spending on status, or arguments at home over money.', 'दिखावे पर ख़र्च, या पैसे को लेकर घर में बहस।'],
    dark: ['Spending depends on mood.', 'मूड के हिसाब से ख़र्च हो जाता है।'],
    dus: ['Money gets tied up in loans, illness or sudden expenses.', 'पैसा कर्ज़, बीमारी या अचानक ख़र्च में फँस सकता है।'],
    weak: ['Income is smaller than the effort until it is planned well.', 'मेहनत के मुकाबले आय कम लगती है, जब तक योजना न बने।'] },
  career: {
    Jupiter: ['Respect at work and help from seniors.', 'काम में सम्मान और वरिष्ठों का साथ।'],
    Venus: ['Good relations at work; creative or customer work suits you.', 'काम पर अच्छे संबंध; रचनात्मक या ग्राहकों वाला काम ठीक बैठता है।'],
    Mercury: ['Skill in speaking, writing, accounts or technology.', 'बोलने, लिखने, हिसाब या तकनीक में हुनर।'],
    Moon: ['People like working with you; public work suits you.', 'लोग आपके साथ काम करना पसंद करते हैं; जनता से जुड़ा काम अच्छा रहता है।'],
    hard: ['The strength to take responsibility and lead.', 'ज़िम्मेदारी उठाने और नेतृत्व करने की ताकत।'],
    lord: ['Good openings at work keep coming.', 'काम में अच्छे मौके मिलते रहते हैं।'],
    Saturn: ['Promotion comes late, but what you gain lasts.', 'तरक्की देर से मिलती है, पर जो मिलता है वह टिकता है।'],
    Mars: ['Clashes with seniors or colleagues.', 'वरिष्ठों या साथियों से टकराव।'],
    Rahu: ['Quick rises and sudden falls; protect your name.', 'जल्दी उन्नति और अचानक गिरावट; अपना नाम बचाकर रखें।'],
    Ketu: ['Confusion about direction, or losing interest in work.', 'दिशा को लेकर उलझन, या काम से मन हट जाना।'],
    Sun: ['Ego issues with people in authority.', 'अधिकारियों से अहं का टकराव।'],
    dark: ['Changing jobs or mood at work too often.', 'काम में बार-बार बदलाव या मन न लगना।'],
    dus: ['Obstacles, job changes or hidden politics on the way up.', 'आगे बढ़ने में रुकावट, नौकरी बदलना या भीतर की राजनीति।'],
    weak: ['Your work is noticed late; you must show it yourself.', 'आपका काम देर से दिखता है; उसे खुद सामने रखना पड़ता है।'] },
  marriage: {
    Jupiter: ['Understanding and good values in the marriage.', 'रिश्ते में समझदारी और अच्छे संस्कार।'],
    Venus: ['Love, attraction and shared happiness.', 'प्रेम, आकर्षण और साथ की ख़ुशी।'],
    Mercury: ['Easy talk and friendship with the partner.', 'जीवनसाथी से खुली बातचीत और दोस्ती।'],
    Moon: ['A caring, affectionate partner.', 'ध्यान रखने वाला, स्नेही जीवनसाथी।'],
    hard: ['A strong partner who protects the relationship.', 'मज़बूत जीवनसाथी, जो रिश्ते को संभालता है।'],
    lord: ['The partner brings support and good fortune.', 'जीवनसाथी से सहयोग और भाग्य का साथ।'],
    Saturn: ['Delay, or some coldness that time and patience heal.', 'देरी या थोड़ा रूखापन, जो समय और धैर्य से ठीक होता है।'],
    Mars: ['Quick anger and arguments between the two.', 'आपस में जल्दी गुस्सा और बहस।'],
    Rahu: ['Doubt, misunderstanding or people interfering.', 'शक, ग़लतफ़हमी या बाहर के लोगों का दख़ल।'],
    Ketu: ['Emotional distance; one may feel not understood.', 'भावनात्मक दूरी; एक को लग सकता है कि उसे समझा नहीं जा रहा।'],
    Sun: ['Ego clashes over whose word is final.', 'किसकी बात चलेगी, इस पर अहं का टकराव।'],
    dark: ['Moods affect the relationship.', 'मूड का असर रिश्ते पर पड़ता है।'],
    dus: ['Outside worries, health or expenses put pressure on the marriage.', 'बाहर की चिंता, सेहत या ख़र्च का दबाव रिश्ते पर आता है।'],
    weak: ['The partner needs more support and time from you.', 'जीवनसाथी को आपसे ज़्यादा सहयोग और समय चाहिए।'] },
  children: {
    Jupiter: ['A blessing for children: good values and wisdom.', 'संतान पर कृपा: अच्छे संस्कार और समझ।'],
    Venus: ['Loving and creative children.', 'स्नेही और कलात्मक संतान।'],
    Mercury: ['Clever, talkative children.', 'होशियार और बातूनी संतान।'],
    Moon: ['A close emotional bond with children.', 'संतान से गहरा भावनात्मक जुड़ाव।'],
    hard: ['Brave, strong children.', 'साहसी और मज़बूत संतान।'],
    lord: ['Joy and pride through children.', 'संतान से ख़ुशी और गर्व।'],
    Saturn: ['Children may come late, or bring more responsibility.', 'संतान देर से, या उनकी ज़िम्मेदारी अधिक।'],
    Mars: ['Extra care in pregnancy; children can be hot-tempered.', 'गर्भावस्था में ज़्यादा देखभाल; बच्चे तेज़ स्वभाव के हो सकते हैं।'],
    Rahu: ['Worry about children, or a child who thinks very differently.', 'संतान को लेकर चिंता, या बहुत अलग सोच वाला बच्चा।'],
    Ketu: ['Worry or some distance in matters of children.', 'संतान के विषय में चिंता या कुछ दूरी।'],
    Sun: ['High expectations from children.', 'बच्चों से बहुत ऊँची उम्मीदें।'],
    dark: ['Too much worry about children.', 'बच्चों की ज़रूरत से ज़्यादा चिंता।'],
    dus: ['Delay, or health care needed in matters of children.', 'संतान के विषय में देरी या सेहत की देखभाल।'],
    weak: ['Things go well with patience and timely advice.', 'धैर्य और समय पर सलाह से बात बनती है।'] },
  health: {
    Jupiter: ['Natural protection; you recover well.', 'क़ुदरती सुरक्षा; बीमारी से अच्छी तरह उबरते हैं।'],
    Venus: ['Good looks and a body that enjoys comfort.', 'आकर्षक शरीर और सुख का आनंद।'],
    Mercury: ['An active, youthful body and mind.', 'चुस्त और जवान बना रहने वाला शरीर-मन।'],
    Moon: ['A calm mind that supports the body.', 'शांत मन, जो शरीर को सहारा देता है।'],
    hard: ['Good strength to fight illness.', 'बीमारी से लड़ने की अच्छी ताकत।'],
    lord: ['Basic energy is good.', 'शरीर की बुनियादी ऊर्जा अच्छी है।'],
    Saturn: ['Tiredness, joint pain or stiffness; slow recovery.', 'थकान, जोड़ों का दर्द या जकड़न; ठीक होने में समय।'],
    Mars: ['Heat, injury or blood pressure; drive carefully.', 'शरीर में गर्मी, चोट या रक्तचाप; गाड़ी सावधानी से चलाएँ।'],
    Rahu: ['Worry, poor sleep, or problems that are hard to diagnose.', 'घबराहट, कम नींद, या ऐसी तकलीफ़ जो जल्दी पकड़ में न आए।'],
    Ketu: ['Hidden or unusual complaints; do not ignore small signs.', 'छिपी या अजीब तकलीफ़ें; छोटे लक्षण अनदेखे न करें।'],
    Sun: ['Heat, headache or eye strain.', 'गर्मी, सिरदर्द या आँखों पर ज़ोर।'],
    dark: ['Stress and low mood affect the body.', 'तनाव और उदासी का असर शरीर पर पड़ता है।'],
    dus: ['Energy drops easily; do not overwork the body.', 'ताकत जल्दी घटती है; शरीर पर ज़्यादा बोझ न डालें।'],
    weak: ['Stamina is low, so rest and routine matter more.', 'दमख़म कम है, इसलिए आराम और दिनचर्या ज़्यादा ज़रूरी हैं।'] },
  education: {
    Jupiter: ['Deep understanding and good teachers.', 'गहरी समझ और अच्छे गुरु।'],
    Venus: ['Talent in arts, music or design.', 'कला, संगीत या डिज़ाइन में प्रतिभा।'],
    Mercury: ['Quick learning, good at maths and language.', 'जल्दी सीखना; गणित और भाषा में अच्छे।'],
    Moon: ['Good imagination and memory.', 'अच्छी कल्पना और याददाश्त।'],
    hard: ['A sharp, competitive mind.', 'तेज़ और मुकाबला करने वाला दिमाग।'],
    lord: ['Good chances and support for studies.', 'पढ़ाई के अच्छे मौके और सहारा।'],
    Saturn: ['Studies move slowly but become solid with repetition.', 'पढ़ाई धीरे चलती है, पर दोहराने से पक्की होती है।'],
    Mars: ['Impatience; careless mistakes in exams.', 'अधीरता; परीक्षा में लापरवाही की ग़लतियाँ।'],
    Rahu: ['Attention wanders, often to the screen.', 'ध्यान भटकता है, अक्सर मोबाइल और स्क्रीन की ओर।'],
    Ketu: ['Interest breaks midway; choose subjects you like.', 'बीच में मन हट जाता है; पसंद का विषय चुनें।'],
    Sun: ['Not asking for help because of pride.', 'अहं के कारण मदद न माँगना।'],
    dark: ['Mood affects concentration.', 'मूड का असर एकाग्रता पर पड़ता है।'],
    dus: ['Breaks or a change of school or subject.', 'पढ़ाई में रुकावट, या स्कूल या विषय बदलना।'],
    weak: ['More practice is needed than others need.', 'दूसरों से ज़्यादा अभ्यास चाहिए।'] },
  property: {
    Jupiter: ['A peaceful home and good fortune with property.', 'शांत घर और संपत्ति में भाग्य का साथ।'],
    Venus: ['A beautiful home, vehicle and comforts.', 'सुंदर घर, वाहन और सुख-सुविधा।'],
    Mercury: ['A lively home; gain through sensible deals.', 'चहल-पहल वाला घर; समझदारी के सौदे से लाभ।'],
    Moon: ['Warmth and comfort at home.', 'घर में अपनापन और सुख।'],
    hard: ['Strength to acquire land and guard it.', 'ज़मीन बनाने और उसे बचाने की ताकत।'],
    lord: ['Good chances to get a home or vehicle.', 'घर या वाहन के अच्छे मौके।'],
    Saturn: ['Own home comes late, or an older house.', 'अपना घर देर से, या पुराना मकान।'],
    Mars: ['Arguments at home or disputes over land.', 'घर में बहस या ज़मीन का विवाद।'],
    Rahu: ['Unclear papers or a restless home; check documents twice.', 'काग़ज़ों में गड़बड़ या घर में बेचैनी; दस्तावेज़ दो बार जाँचें।'],
    Ketu: ['Moving house often, or not feeling settled.', 'बार-बार घर बदलना, या मन न लगना।'],
    Sun: ['Tension over who decides at home.', 'घर में किसकी चलेगी, इस पर तनाव।'],
    dark: ['Peace at home rises and falls.', 'घर की शांति घटती-बढ़ती रहती है।'],
    dus: ['Property gets stuck in loans, repairs or disputes.', 'संपत्ति कर्ज़, मरम्मत या विवाद में अटक सकती है।'],
    weak: ['Buying takes longer; plan the money first.', 'ख़रीदने में समय लगता है; पहले पैसे की योजना बनाएँ।'] },
  father: {
    Jupiter: ['Wise, respected father.', 'समझदार और सम्मानित पिता।'], Venus: ['Affection and comfort from the father.', 'पिता से स्नेह और सुख।'],
    Mercury: ['Open talk with the father.', 'पिता से खुलकर बातचीत।'], Moon: ['A caring father.', 'ध्यान रखने वाले पिता।'],
    hard: ['A strong, protective father.', 'मज़बूत और रक्षा करने वाले पिता।'], lord: ['The father\'s support helps your luck.', 'पिता के सहयोग से भाग्य बढ़ता है।'],
    Saturn: ['A strict father, or some distance.', 'सख़्त पिता, या थोड़ी दूरी।'], Mars: ['Arguments with the father.', 'पिता से बहस।'],
    Rahu: ['Different views from the father.', 'पिता से अलग सोच।'], Ketu: ['Emotional distance from the father.', 'पिता से भावनात्मक दूरी।'],
    Sun: ['Two strong wills: yours and the father\'s.', 'आप और पिता, दोनों अपनी बात पर अड़े।'], dark: ['Changing moods between you and the father.', 'पिता के साथ मूड का उतार-चढ़ाव।'],
    dus: ['The father\'s health or work needs attention.', 'पिता की सेहत या काम पर ध्यान।'], weak: ['The father\'s support is limited; you make your own luck.', 'पिता का सहारा सीमित; भाग्य खुद बनाना पड़ता है।'] },
  mother: {
    Jupiter: ['Wise, blessing mother.', 'समझदार, आशीर्वाद देने वाली माता।'], Venus: ['Loving mother and comfort at home.', 'स्नेही माता और घर में सुख।'],
    Mercury: ['Friendship and open talk with the mother.', 'माता से दोस्ती और खुली बातचीत।'], Moon: ['Deep affection from the mother.', 'माता से गहरा स्नेह।'],
    hard: ['A strong mother who protects the home.', 'मज़बूत माता, जो घर को संभालती हैं।'], lord: ['The mother\'s support brings stability.', 'माता के सहयोग से जीवन में स्थिरता।'],
    Saturn: ['The mother carries many burdens; her health needs care.', 'माता पर बोझ अधिक; उनकी सेहत का ध्यान रखें।'], Mars: ['Heated words at home.', 'घर में तीखी बातें।'],
    Rahu: ['The mother worries a lot.', 'माता को चिंता अधिक रहती है।'], Ketu: ['Some distance from the mother.', 'माता से कुछ दूरी।'],
    Sun: ['Differences with the mother over decisions.', 'फ़ैसलों पर माता से मतभेद।'], dark: ['The mother\'s peace of mind needs care.', 'माता के मन की शांति का ध्यान रखें।'],
    dus: ['The mother\'s health needs attention.', 'माता की सेहत पर ध्यान।'], weak: ['The mother needs more of your time.', 'माता को आपके समय की ज़्यादा ज़रूरत है।'] },
};
// Drops bracketed details, nested ones too.
export const noBrackets = (t) => { let x = t, y; do { y = x; x = x.replace(/\s*\([^()]*\)/g, ''); } while (x !== y); return x; };
const groupOf = (ar, n) => (ar.id === 'parents' ? (n.house === 9 ? 'father' : 'mother') : ar.id);
function factorKey(n, helping) {
  if (n.kind === 'lord') return helping ? 'lord' : n.sub === 'dus' ? 'dus' : 'weak';
  if (helping) return HARSH.includes(n.planet) ? 'hard' : n.planet;
  return n.planet === 'Moon' ? 'dark' : n.planet;
}
// Up to `max` helping and challenging points, each said once: { text, why }.
export function areaPoints(ar, max = 3) {
  const conv = (xs, helping) => {
    const seen = new Set(), out = [];
    // Planets sitting in the house matter most, then the house lord, then planets that only look at it.
    const rank = { occ: 0, lord: 1, asp: 2 };
    for (const n of xs.filter((x) => x.kind).slice().sort((x, y) => rank[x.kind] - rank[y.kind])) {
      const g = groupOf(ar, n), key = factorKey(n, helping), text = F[g] && pick(F[g][key]);
      if (!text || seen.has(g + key)) continue;
      seen.add(g + key);
      out.push({ text, why: noBrackets(n.t.replace(/^(Father|Mother|पिता|माता): /, '')), planet: n.planet, key });
    }
    return out.slice(0, max);
  };
  return { helps: conv(ar.plus, true), cares: conv(ar.minus, false) };
}

// ---------------------------------------------------------------- Planet in house: short effect for a table
const DROP_BAD = { fatherPassed: /father|पिता/, motherPassed: /mother|माता/ };
function clean(text, status, forced) {
  let t = text.replace(/\s*\([^)]*\)/g, '').replace(/^(Excellent|उत्तम): /, '');
  t = t.split(/;\s*/).filter((s) => !(/if afflicted|पीड़ित हो तो/.test(s) && !forced)).join('; ').replace(/ if afflicted/g, '').replace(/पीड़ित हो तो /g, '');
  for (const [key, re] of Object.entries(DROP_BAD)) if (status[key] && status[key].has) t = t.split(/;\s*/).map((s) => s.split(/,\s*/).filter((c) => !re.test(c)).join(', ')).filter(Boolean).join('; ');
  t = end(t);
  return t ? t[0].toUpperCase() + t.slice(1) : '';
}
// The side that shows more (by strength and nature for the Lagna) comes first.
export function effectLines(e, status = {}, short = false) {
  const good = clean(e.good, status, true), bad = clean(e.bad, status, e.leaning === 'bad');
  const first = (s) => (short ? s.split(/[;,]\s*/).slice(0, 2).join(', ') : s.split(/;\s*/)[0]);
  const full = (s) => (short ? s.split(/[;,]\s*/).slice(0, 3).join(', ') : s);
  const g = good && { good: true, text: stop(e.leaning === 'bad' ? first(good) : full(good)) };
  const b = bad && { good: false, text: stop(e.leaning === 'good' ? first(bad) : full(bad)) };
  return (e.leaning === 'bad' ? [b, g] : [g, b]).filter(Boolean);
}
// For children under 12: temperament only, no marriage, money or illness predictions. [strong, not strong]
const CHILD = {
  Sun: [['Confident; likes to lead.', 'आत्मविश्वासी; आगे रहना पसंद।'], ['Needs praise and encouragement.', 'शाबाशी और हौसले की ज़रूरत।']],
  Moon: [['Cheerful and affectionate.', 'ख़ुशमिज़ाज और स्नेही।'], ['Sensitive; needs closeness and good sleep.', 'संवेदनशील; अपनापन और अच्छी नींद ज़रूरी।']],
  Mars: [['Full of energy and brave; sport is good.', 'ऊर्जा से भरा और निडर; खेल अच्छा रहेगा।'], ['Gets upset quickly; active play helps.', 'जल्दी चिढ़ सकता है मन; दौड़-भाग वाला खेल मदद करता है।']],
  Mercury: [['Learns and talks quickly.', 'जल्दी सीखना और बोलना।'], ['Learns better slowly, with stories and games.', 'कहानी और खेल से, धीरे-धीरे बेहतर सीखना।']],
  Jupiter: [['Sensible and kind; good with teachers.', 'समझदार और दयालु; शिक्षकों का प्रिय।'], ['Good habits and stories of values help.', 'अच्छी आदतें और संस्कार की कहानियाँ मदद करती हैं।']],
  Venus: [['Loves music, colours and people.', 'संगीत, रंग और लोगों से लगाव।'], ['Art and music help the child open up.', 'कला और संगीत से मन खुलता है।']],
  Saturn: [['Patient and responsible.', 'धैर्यवान और ज़िम्मेदार।'], ['Takes time to open up; a fixed routine helps.', 'खुलने में समय; नियमित दिनचर्या मदद करती है।']],
  Rahu: [['Curious about new things and machines.', 'नई चीज़ों और मशीनों में जिज्ञासा।'], ['Gets drawn to screens; set gentle limits.', 'स्क्रीन की ओर जल्दी खिंचाव; प्यार से सीमा रखें।']],
  Ketu: [['Quiet and deep; notices much.', 'शांत और गहरा मन; बहुत कुछ समझ लेना।'], ['Likes to be alone at times; talk gently.', 'कभी अकेले रहना पसंद; प्यार से बात करें।']],
};
export const childTrait = (p, strong) => pick(CHILD[p][strong ? 0 : 1]);

// One sentence on what a planet does for this person, from its nature and strength.
export function planetPlain(e) {
  const kindOf = ['Benefic', 'Yogakaraka'].includes(e.nature) ? 'good' : ['Malefic', 'Mixed'].includes(e.nature) ? 'hard' : 'mid';
  const P = e.planet, H = pn(P), s = e.strength.label;
  return {
    good: { Strong: [`${P} is on your side and strong: its good results come fully.`, `${H} आपके पक्ष में और बलवान हैं: अच्छे फल पूरे मिलते हैं।`],
      Moderate: [`${P} is on your side: good results come, a little slowly.`, `${H} आपके पक्ष में हैं: अच्छे फल मिलते हैं, थोड़े धीरे।`],
      Weak: [`${P} is on your side but weak: it needs support before it can give its best.`, `${H} आपके पक्ष में हैं पर कमज़ोर: पूरा फल देने के लिए इन्हें सहारा चाहिए।`] },
    hard: { Strong: [`${P} is powerful but not easy for you: it gives results along with pressure.`, `${H} ताकतवर हैं पर आपके लिए आसान नहीं: फल देते हैं, पर दबाव के साथ।`],
      Moderate: [`${P} gives you mixed results: some gain, some trouble.`, `${H} आपको मिला-जुला फल देते हैं: कुछ लाभ, कुछ परेशानी।`],
      Weak: [`${P} is not easy for you and is weak: it helps little, so stay careful in its matters.`, `${H} आपके लिए आसान नहीं और कमज़ोर भी हैं: मदद कम मिलती है, इसलिए इनके विषयों में सावधान रहें।`] },
    mid: { Strong: [`${P} is neutral for you and strong: the good side shows more.`, `${H} आपके लिए न अच्छे न बुरे, पर बलवान हैं: अच्छा पक्ष ज़्यादा दिखता है।`],
      Moderate: [`${P} is neutral for you: both sides show at different times.`, `${H} आपके लिए न अच्छे न बुरे: दोनों पक्ष अलग-अलग समय पर दिखते हैं।`],
      Weak: [`${P} is neutral for you but weak: the difficult side shows more.`, `${H} आपके लिए न अच्छे न बुरे, पर कमज़ोर हैं: कठिन पक्ष ज़्यादा दिखता है।`] },
  }[kindOf][s][L(0, 1)];
}

// ---------------------------------------------------------------- Dasha periods
// What each house brings up when its period runs: [going well, needing care].
const PERIOD = [
  [['health and confidence improve', 'सेहत और आत्मविश्वास बढ़ते हैं'], ['take care of health and do not doubt yourself', 'सेहत का ध्यान रखें और खुद पर शक न करें']],
  [['savings and family harmony grow', 'बचत और परिवार में मेल बढ़ता है'], ['watch spending and harsh words in the family', 'ख़र्च और घर में कड़वी बातों पर ध्यान रखें']],
  [['your own effort and courage pay off', 'अपनी मेहनत और हिम्मत का फल मिलता है'], ['much effort and running around, small results at first', 'भाग-दौड़ ज़्यादा, शुरू में फल कम']],
  [['home, property and peace of mind do well', 'घर, संपत्ति और मन की शांति में सुधार होता है'], ['tension at home or in property matters is possible', 'घर या संपत्ति को लेकर तनाव संभव है']],
  [['learning, children and new ideas do well', 'पढ़ाई, संतान और नए विचारों में अच्छा समय रहता है'], ['worry about children or studies, so avoid speculation', 'संतान या पढ़ाई की चिंता संभव है, और सट्टे से बचें']],
  [['you win over competition, and debts or disputes settle', 'मुकाबले में जीत मिलती है, और कर्ज़ या विवाद सुलझते हैं'], ['illness, debt or quarrels need attention', 'बीमारी, कर्ज़ या झगड़ों पर ध्यान चाहिए']],
  [['marriage and partnerships do well', 'विवाह और साझेदारी में अच्छा समय रहता है'], ['keep patience with your spouse or business partner', 'जीवनसाथी या साझेदार के साथ धैर्य रखें']],
  [['gain through research, inheritance or sudden openings', 'शोध, विरासत या अचानक मौके से लाभ होता है'], ['sudden changes are possible, so take care of health and avoid risk', 'अचानक बदलाव संभव हैं, इसलिए सेहत का ध्यान रखें और जोखिम से बचें']],
  [['luck, travel and good guidance support you', 'भाग्य, यात्रा और अच्छे मार्गदर्शन का साथ मिलता है'], ['luck feels slow, so depend on effort', 'भाग्य धीमा लगता है, इसलिए मेहनत पर भरोसा रखें']],
  [['work, position and respect grow', 'काम, पद और सम्मान बढ़ते हैं'], ['pressure at work, so do not clash with seniors', 'काम का दबाव रहता है, वरिष्ठों से टकराव न करें']],
  [['income and useful contacts grow', 'आय और काम के संपर्क बढ़ते हैं'], ['gains come late, and friends may disappoint', 'लाभ देर से मिलता है, और दोस्तों से निराशा हो सकती है']],
  [['foreign links, travel or prayer bring good', 'विदेश, यात्रा या पूजा-ध्यान से अच्छा होता है'], ['expenses rise and sleep suffers, so plan money and rest', 'ख़र्च बढ़ता है और नींद कम होती है, इसलिए पैसे और आराम की योजना रखें']],
];
const kind = (a, p) => (['Benefic', 'Yogakaraka'].includes(a.fn[p].nature) ? 'good' : a.fn[p].nature === 'Malefic' ? 'bad' : 'neutral');
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const phrase = (h, good) => pick(PERIOD[h - 1][good ? 0 : 1]);
const DUS = [6, 8, 12];
// A troublemaker that has some strength and is not in a difficult house still gives the gains of its
// ordinary houses, under pressure; a weak or badly placed one mostly shows the difficult side.
const delivers = (k, a, p) => kind(a, p) !== 'bad' || (a.strength[p].label !== 'Weak' && !DUS.includes(k.planets[p].house));
function houseSays(k, a, p, max) {
  return periodHouses(k, a, p).slice(0, max).map((h) => phrase(h, kind(a, p) === 'good' || (!DUS.includes(h) && delivers(k, a, p))));
}
const sentence = (xs) => stop(cap(xs.join('; ')));
export function mahaPlain(k, a, p, max = 3) {
  const s = a.strength[p].label;
  const close = {
    good: { Strong: ['A good time to push forward.', 'आगे बढ़ने का अच्छा समय।'], Moderate: ['Steady effort brings steady progress.', 'लगातार मेहनत से लगातार सुधार।'], Weak: ['Results do come, but slowly.', 'फल मिलते हैं, पर धीरे।'] },
    bad: { Strong: ['Work gets done, but with more pressure and effort.', 'काम पूरे होते हैं, पर दबाव और मेहनत ज़्यादा रहती है।'], Moderate: ['Results come with delay and effort, so do not hurry.', 'फल देरी और मेहनत से मिलते हैं, इसलिए जल्दबाज़ी न करें।'], Weak: ['Do not hurry; patience pays.', 'जल्दबाज़ी न करें; धैर्य काम आता है।'] },
    neutral: { Strong: ['A mixed time, more good than hard.', 'मिला-जुला समय, अच्छा पक्ष ज़्यादा।'], Moderate: ['A mixed time that depends on your effort.', 'मिला-जुला समय, जो मेहनत पर निर्भर है।'], Weak: ['A mixed time; go slowly on big decisions.', 'मिला-जुला समय; बड़े फ़ैसले धीरे लें।'] },
  }[kind(a, p)][s];
  return `${sentence(houseSays(k, a, p, max))} ${pick(close)}`;
}
export function antarPlain(k, a, m, s, max = 3) {
  const rel = antarRelation(k, m, s);
  const close = {
    friction: ['Expect some friction, delay or extra expense, so go slowly on big decisions.', 'बीच-बीच में रुकावट, देरी या अतिरिक्त ख़र्च संभव है, इसलिए बड़े फ़ैसले धीरे लें।'],
    smooth: kind(a, s) === 'bad' ? ['The months move along, but need more effort.', 'समय चलता रहता है, पर मेहनत ज़्यादा लगती है।'] : ['On the whole these months run smoothly.', 'कुल मिलाकर यह समय आसानी से चलता है।'],
    mixed: ['Results depend on your effort.', 'फल आपकी मेहनत पर निर्भर है।'],
    same: [`The themes of ${m} are at their strongest now.`, `इस समय ${pn(m)} के विषय सबसे ज़ोर पर रहते हैं।`],
  }[rel];
  return `${sentence(houseSays(k, a, s, max))} ${pick(close)}`;
}
export const childPeriod = (tone) => pick({
  good: ['A good time for health, learning and play.', 'सेहत, सीखने और खेल के लिए अच्छा समय।'],
  neutral: ['An ordinary time; a fixed routine helps.', 'सामान्य समय; नियमित दिनचर्या मदद करती है।'],
  bad: ['Take a little more care of health and sleep, and do not put pressure.', 'सेहत और नींद का थोड़ा ज़्यादा ध्यान रखें, और दबाव न डालें।'],
}[tone]);

// ---------------------------------------------------------------- Doshas and yogas
const DOSHA_LIFE = {
  mangal: ['Quick anger or arguments in married life, or some delay in marriage.', 'दांपत्य में जल्दी गुस्सा या बहस, या विवाह में कुछ देरी।'],
  kaalsarp: ['Life moves in stops and jumps: hard work first, results suddenly later.', 'जीवन रुक-रुककर और उछाल में चलता है: पहले मेहनत, फल बाद में अचानक।'],
  pitra: ['Blessings and luck come late, even when you do things right.', 'सब ठीक करने पर भी भाग्य और आशीर्वाद का फल देर से मिलता है।'],
  guruchandal: ['Wrong advice can mislead you; think twice before trusting it.', 'ग़लत सलाह से नुकसान हो सकता है; भरोसा करने से पहले दो बार सोचें।'],
  shrapit: ['The same work gets delayed again and again before it settles.', 'एक ही काम बार-बार अटकता है, फिर जाकर बनता है।'],
  angarak: ['Sudden anger, hasty decisions or injury.', 'अचानक गुस्सा, जल्दबाज़ी के फ़ैसले या चोट।'],
  vish: ['The mind feels heavy: worry, sadness or loneliness at times.', 'मन भारी रहता है: कभी चिंता, उदासी या अकेलापन।'],
  kemadruma: ['Feeling alone or unsupported at times; income can go up and down.', 'कभी-कभी अकेलापन या सहारे की कमी; आय घट-बढ़ सकती है।'],
  gandmool: ['Some unsettled time in early childhood; it is not a lifelong problem.', 'बचपन के शुरू में कुछ अस्थिर समय; यह जीवन भर की समस्या नहीं है।'],
  sadesati: ['More responsibility, pressure and tiredness; hard work done now lasts long.', 'ज़िम्मेदारी, दबाव और थकान ज़्यादा; पर अभी की मेहनत लंबे समय तक काम आती है।'],
  dhaiya: ['More pressure and running around for about two and a half years.', 'लगभग ढाई साल दबाव और भाग-दौड़ ज़्यादा।'],
};
const DOSHA_CHILD = {
  mangal: ['No effect in childhood; look at it only at the time of marriage.', 'बचपन में इसका कोई असर नहीं; इसे केवल विवाह के समय देखें।'],
  vish: ['A serious or quiet child who needs warmth and talk.', 'गंभीर या चुप स्वभाव; अपनापन और बातचीत चाहिए।'],
  kemadruma: ['The child should not be left alone too long; company helps.', 'बच्चे को ज़्यादा देर अकेला न छोड़ें; साथ से मन खिलता है।'],
};
// hit: for an eclipse dosha, which of Sun and Moon are covered.
export function doshaLife(key, { child = false, hit = [] } = {}) {
  if (key === 'grahan') {
    return [hit.includes('Sun') ? L('Self-belief goes up and down, and recognition comes late.', 'आत्मविश्वास घटता-बढ़ता है और पहचान देर से मिलती है।') : '',
      hit.includes('Moon') ? L('Overthinking, worry and mood swings.', 'ज़्यादा सोचना, घबराहट और मूड का बदलना।') : ''].filter(Boolean).join(' ');
  }
  return pick((child && DOSHA_CHILD[key]) || DOSHA_LIFE[key]);
}
const YOGA_LIFE = {
  'Gaja Kesari Yoga': ['Good sense, respect and people who help you in trouble.', 'अच्छी समझ, सम्मान और मुश्किल में साथ देने वाले लोग।'],
  'Budhaditya Yoga': ['A sharp mind and good speech; helpful in studies, office and business.', 'तेज़ दिमाग और अच्छी बातचीत; पढ़ाई, दफ़्तर और व्यापार में मदद।'],
  'Chandra-Mangal Yoga': ['A strong drive to earn and the courage to start things.', 'कमाने की लगन और नया काम शुरू करने की हिम्मत।'],
  'Ruchaka Yoga': ['Courage, energy and the power to lead.', 'साहस, ऊर्जा और नेतृत्व की ताकत।'],
  'Bhadra Yoga': ['Intelligence, good speech and skill in business.', 'बुद्धि, अच्छी वाणी और व्यापार का हुनर।'],
  'Hamsa Yoga': ['Wisdom, good character and the respect of people.', 'ज्ञान, अच्छा चरित्र और लोगों का सम्मान।'],
  'Malavya Yoga': ['Charm, comfort, a good home and a love of beauty.', 'आकर्षण, सुख-सुविधा, अच्छा घर और सुंदरता से लगाव।'],
  'Shasha Yoga': ['Great patience, discipline and a lasting position earned by work.', 'गहरा धैर्य, अनुशासन और मेहनत से मिला टिकाऊ पद।'],
  'Raja Yoga': ['Chances to rise in position and respect, mainly in the periods of these planets.', 'पद और सम्मान में बढ़ने के मौके, ख़ासकर इन ग्रहों की दशा में।'],
  'Dhana Yoga': ['Good chances to earn and save.', 'कमाई और बचत के अच्छे मौके।'],
  'Vipareeta Raja Yoga': ['You rise after a difficult time; a crisis turns into a gain.', 'कठिन समय के बाद उन्नति; संकट से ही लाभ का रास्ता निकलता है।'],
  'Neecha Bhanga Raja Yoga': ['Struggle at first, then a strong recovery.', 'पहले संघर्ष, फिर मज़बूत वापसी।'],
  'Adhi Yoga': ['Leadership, comfort and success over opponents.', 'नेतृत्व, सुख और विरोधियों पर जीत।'],
  'Durudhara Yoga': ['Comforts and money, with a generous heart.', 'सुख-सुविधा और धन, साथ में बड़ा दिल।'],
  'Sunapha Yoga': ['Money and a good name earned by yourself.', 'अपने दम पर कमाया पैसा और अच्छा नाम।'],
  'Anapha Yoga': ['Good health, good character and comfort.', 'अच्छी सेहत, अच्छा चरित्र और सुख।'],
  'Amala Yoga': ['A clean name and honest success at work.', 'साफ़ छवि और काम में ईमानदार सफलता।'],
  'Lakshmi Yoga': ['Prosperity and the support of luck.', 'समृद्धि और भाग्य का साथ।'],
  'Saraswati Yoga': ['Success in learning, arts and speech.', 'पढ़ाई, कला और वाणी में सफलता।'],
  'Parivartana Yoga': ['Two areas of life help each other grow.', 'जीवन के दो क्षेत्र एक-दूसरे को बढ़ाते हैं।'],
  'Lagna lord in dusthana': ['You have to work harder than others for health and direction, and that makes you strong.', 'सेहत और दिशा के लिए दूसरों से ज़्यादा मेहनत करनी पड़ती है, और वही आपको मज़बूत बनाती है।'],
};
export const yogaLife = (key) => pick(YOGA_LIFE[key.replace(/ \(.*\)/, '')]);
// The same yoga formed by several planet pairs is shown once, with every cause listed.
export function groupYogas(ys, strength = null) {
  const m = new Map();
  for (const y of ys) {
    const id = y.key.replace(/ \(.*\)/, '');
    if (!m.has(id)) m.set(id, { key: y.key, id, name: y.name.replace(/ \(.*\)/, ''), good: y.good, partial: false, details: [] });
    const g = m.get(id);
    g.details.push(y.detail);
    if (/Weakened here|कमज़ोर है/.test(y.detail)) g.partial = true;
  }
  // A good yoga whose planets are all weak cannot give its full result.
  if (strength) for (const g of m.values()) {
    const ps = Object.keys(strength).filter((p) => g.details.some((t) => t.includes(p) || t.includes(PLANET_HI[p])));
    if (g.good && ps.length && ps.every((p) => strength[p].label === 'Weak')) g.partial = true;
  }
  return [...m.values()];
}

// ---------------------------------------------------------------- One simple remedy per planet: [what for, what to do]
const REMEDY = {
  Sun: [['For confidence and respect', 'आत्मविश्वास और सम्मान के लिए'], ['Offer water to the rising Sun every morning, and take the blessing of elders.', 'रोज़ सुबह उगते सूर्य को जल चढ़ाएँ और बड़ों का आशीर्वाद लें।']],
  Moon: [['For a calm mind and good sleep', 'शांत मन और अच्छी नींद के लिए'], ['On Monday offer milk or water on the Shivling, chant "Om Namah Shivaya", and put the phone away an hour before sleep.', 'सोमवार को शिवलिंग पर दूध या जल चढ़ाएँ, "ॐ नमः शिवाय" जपें, और सोने से एक घंटा पहले फ़ोन रख दें।']],
  Mars: [['For less anger and haste', 'गुस्सा और जल्दबाज़ी कम करने के लिए'], ['Read the Hanuman Chalisa on Tuesday, donate red lentils or jaggery, and exercise every day.', 'मंगलवार को हनुमान चालीसा पढ़ें, मसूर की दाल या गुड़ दान करें, और रोज़ व्यायाम करें।']],
  Mercury: [['For clear thinking, speech and business', 'साफ़ सोच, वाणी और व्यापार के लिए'], ['On Wednesday feed green grass to a cow or donate green moong, and keep important matters in writing.', 'बुधवार को गाय को हरी घास खिलाएँ या हरी मूंग दान करें, और ज़रूरी बातें लिखकर रखें।']],
  Jupiter: [['For wisdom, family happiness and luck', 'समझ, परिवार के सुख और भाग्य के लिए'], ['On Thursday donate chana dal or bananas, and respect teachers and elders.', 'गुरुवार को चने की दाल या केला दान करें, और गुरु व बड़ों का सम्मान करें।']],
  Venus: [['For love and comfort in life', 'प्रेम और सुख के लिए'], ['On Friday offer white flowers to Goddess Lakshmi, donate rice or sugar, and respect the women around you.', 'शुक्रवार को माता लक्ष्मी को सफ़ेद फूल चढ़ाएँ, चावल या चीनी दान करें, और स्त्रियों का सम्मान करें।']],
  Saturn: [['For less delay and pressure', 'देरी और दबाव कम करने के लिए'], ['On Saturday light a mustard-oil lamp and donate black sesame, and help workers and the needy.', 'शनिवार को सरसों के तेल का दीपक जलाएँ, काले तिल दान करें, और मेहनत करने वालों व ज़रूरतमंदों की मदद करें।']],
  Rahu: [['For less confusion and worry', 'भ्रम और घबराहट कम करने के लिए'], ['Read the Durga Chalisa on Saturday, feed dogs or birds, and stay away from speculation and intoxicants.', 'शनिवार को दुर्गा चालीसा पढ़ें, कुत्तों या पक्षियों को खाना दें, और सट्टे व नशे से दूर रहें।']],
  Ketu: [['For less inner restlessness', 'मन की बेचैनी कम करने के लिए'], ['Worship Ganesh ji on Tuesday, feed a dog, and sit quietly for ten minutes a day.', 'मंगलवार को गणेश जी की पूजा करें, कुत्ते को रोटी दें, और रोज़ दस मिनट शांत बैठें।']],
};
export const remedyFor = (p) => pick(REMEDY[p][0]);
export const remedyDo = (p) => pick(REMEDY[p][1]);

// Which houses' period comes next, in one line with dates.
export function nextLine(k, a, periods, child) {
  const n = periods[1];
  if (!n) return '';
  const what = child ? childPeriod(n.tone) : antarPlain(k, a, n.m, n.s, 2);
  return L(`After ${fmtDate(periods[0].end)}, ${n.s} takes over${n.m !== periods[0].m ? ` and the big period of ${n.m} begins` : ''}, until ${fmtDate(n.end)}. ${what}`,
    `${fmtDate(periods[0].end)} के बाद ${n.m !== periods[0].m ? `${pn(n.m)} की महादशा शुरू होगी, और उसमें ` : ''}${pn(n.s)} का समय ${fmtDate(n.end)} तक रहेगा। ${what}`);
}
// Short cause for a period, for readers who want it.
export const periodWhy = (k, a, p) => {
  const owns = a.fn[p].owns || [];
  return owns.length
    ? L(`${p} sits in your ${ord(k.planets[p].house)} house and owns the ${list(owns.map(ord))}.`, `${pn(p)} ${house(k.planets[p].house)} में हैं और ${list(owns.map(ord))} भाव के स्वामी हैं।`)
    : L(`${p} sits in your ${ord(k.planets[p].house)} house in the sign of ${SIGN_LORD[k.planets[p].sign]}.`, `${pn(p)} ${house(k.planets[p].house)} में, ${pn(SIGN_LORD[k.planets[p].sign])} की राशि ${sn(k.planets[p].sign)} में हैं।`);
};
