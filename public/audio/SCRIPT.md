# Recording script for the key screens

These are optional MP3 recordings. When one exists, the 🔊 button plays it first, because a real woman's voice is clearer and warmer than a synthetic one.
If a file is missing, the app uses the Azure Urdu voice (if configured), then the phone's own Urdu voice. If neither is available, it shows a note asking the learner to get a facilitator's help.

**How to record:**
- Use a calm female voice and speak slowly, in simple spoken Urdu.
- Save each file as a mono MP3, 64 kbps or lower, about 40–80 KB.
- Put each file here as `public/audio/<file>.mp3` and redeploy.
- The text must match the screen. If you change a text in the code, re-record it.

| File | Screen | Text to read |
|---|---|---|
| `welcome.mp3` | Welcome | السلام علیکم! تعلیم برِج میں خوش آمدید۔ یہاں آپ اپنی پڑھائی کا آسان اور سچا راستہ جان سکتی ہیں، اپنے قریب تعلیمی مراکز دیکھ سکتی ہیں، اور ایک سال کا پلان بنا سکتی ہیں۔ یہ بالکل مفت ہے۔ آپ بول کر بھی بتا سکتی ہیں، اور کسی بھی وقت فیسلیٹیٹر سے مدد لے سکتی ہیں۔ |
| `consent-data.mp3` | Consent, card 1 | ہم آپ کی بتائی ہوئی باتیں صرف آپ کا تعلیمی راستہ بنانے اور آپ کو مرکز سے جوڑنے کے لیے استعمال کریں گے۔ مہمان کے طور پر سب کچھ صرف اسی فون میں رہتا ہے۔ آپ کا فون نمبر کبھی کسی کو عوامی طور پر نہیں دکھایا جاتا۔ آپ جب چاہیں اپنا ڈیٹا ختم کر سکتی ہیں۔ |
| `consent-ai.mp3` | Consent, card 2 | کمپیوٹر (AI) آپ کی آواز سمجھنے اور آسان اردو میں وضاحت لکھنے میں مدد کرتا ہے۔ اس کے لیے آپ کی بات، نام اور فون نمبر کے بغیر، ایک بیرونی سروس کو بھیجی جاتی ہے۔ راستہ طے شدہ قواعد سے بنتا ہے، AI سے نہیں۔ فیسلیٹیٹر AI کی لکھی بات دیکھ کر بدل سکتی ہیں۔ اگر آپ "نہیں" کہیں تو بھی ایپ چلے گی، بس آواز والی سہولت بند رہے گی۔ |
| `consent-ref.mp3` | Consent, card 3 | اگر آپ چاہیں تو ہم آپ کو کسی مرکز سے جوڑیں گے، اور صرف آپ کی اجازت سے بعد میں حال پوچھیں گے کہ داخلہ ہوا یا نہیں۔ |
| `start.mp3` | Choose a way to answer | آپ کس طرح بتانا چاہیں گی؟ پہلا طریقہ: ایک ہی بار بول کر اپنے بارے میں بتائیں، باقی ہم خود بھر دیں گے۔ دوسرا طریقہ: ایک ایک سوال کا جواب تصویریں چن کر دیں۔ |
| `speak-guide.mp3` | Tell us in your own words | اپنے بارے میں اپنی زبان میں بتائیں۔ آپ نے کتنا پڑھا؟ آپ کہاں رہتی ہیں؟ آپ کیا سیکھنا چاہتی ہیں؟ ہفتے میں کتنا وقت ہے؟ اور پڑھائی میں کیا مشکلات ہیں؟ جب بات ختم ہو جائے تو بٹن دوبارہ دبا دیں۔ مثال: "میں نے پانچویں جماعت تک پڑھا تھا۔ میں راولپنڈی میں رہتی ہوں۔ میرے دو چھوٹے بچے ہیں۔ میں میٹرک کرنا چاہتی ہوں۔ روز ایک گھنٹہ پڑھ سکتی ہوں، لیکن فیس کی فکر ہے۔" |
| `privacy.mp3` | Privacy | ہم صرف وہی معلومات رکھتے ہیں جو آپ کا تعلیمی راستہ بنانے اور آپ کو مرکز سے جوڑنے کے لیے ضروری ہیں۔ آپ کا فون نمبر کبھی عوامی طور پر نہیں دکھایا جاتا۔ آپ کی معلومات صرف آپ، آپ کی فیسلیٹیٹر اور ہماری منتظم ٹیم دیکھ سکتی ہے۔ آپ جب چاہیں اپنا سارا ڈیٹا ختم کر سکتی ہیں۔ |

**Intake questions:** add a recording for each question by copying its text from `src/lib/intakeSteps.ts`.
Name each file `q-<key>.mp3`, for example `q-last_grade.mp3`. Those buttons already look for files with that name.
