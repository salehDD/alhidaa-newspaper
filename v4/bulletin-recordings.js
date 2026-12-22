// Editorial voice policy — ALHIDAA V4: Lamia is the official Arabic bulletin voice.
// Use this exact provider, voice ID and model for new editions. A device voice is only a playback fallback;
// never label device speech or an outdated recording as a fresh edition from Lamia.
const bulletinOfficialVoice=Object.freeze({
  provider: "HeyGen Voice",
  voiceId: "033e70e372284077883e538608b65b69",
  voiceName: "لمياء",
  gender: "female",
  language: "ar",
  model: "heygen-voice-1"
});

// A verified, edition-specific recording. Update this manifest and MP3 together on the next audio edition.
const bulletinEditions=Object.freeze([{
  "id": "lamia-20261222",
  ...bulletinOfficialVoice,
  "publishedAt": "2026-12-22T01:25:00Z",
  "expiresAt": "2026-12-22T15:53:09.120Z",
  "duration": 77.71425,
  "src": "./bulletin-20261222-lamia.mp3",
  "items": [
    "طالبة موريتانية تحصد جائزة أفضل ورقة علمية في مؤتمر دولي للذكاء الاصطناعي. بدرة ددي، طالبة بالمعهد العالي للرقمنة، تفوز بجائزة أفضل ورقة علمية في مؤتمر I2COMSAPP 2026 بنواكشوط عن بحث يوظف التعلم الآلي للكشف المبكر عن مخاطر التعثر الدراسي.",
    "الاتصالات تحت الإنذار. منحت سلطة التنظيم موريتل وماتل وشنقيتل مهلة 30 يومًا لتصحيح اختلالات خدمات الصوت والبيانات، بعد رقابة شملت نواكشوط ونواذيبو والطريق الرابط بينهما.",
    "برلمان شرق ليبيا يعيّن صدام حفتر خلفاً لوالده على رأس قوات الشرق. صوّت مجلس النواب الليبي، المنعقد في بنغازي، على تعيين صدام حفتر قائداً للقوات المتمركزة في شرق البلاد، خلفاً لوالده خليفة حفتر.",
    "السعودية تعلن مقتل عامل وإصابة اثنين إثر استهداف رصيف في جازان. أعلنت السلطات السعودية مقتل عامل وإصابة اثنين في رصيف ميناء مدينة جازان الصناعية، وقالت إن عمليات الميناء لم تتأثر."
  ]
}]);
