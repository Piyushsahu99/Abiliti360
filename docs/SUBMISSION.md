# Abiliti360 · Submission guide

**Social good · #social-good**  
[Guided demo](https://abiliti360.amplify.app/ai?demo=1) · [Homepage](https://abiliti360.amplify.app/) · [Source](https://github.com/Piyushsahu99/Abiliti360) · [Architecture](../README.md#aws-architecture-and-deployment)

## What a judge can try

Start without signing in. Use the sample question, follow the wheelchair match, pick a start date and duration, then simulate acceptance, pickup and return. Follow the ADIP link and check the official source. Use Tab and Enter or try the text and contrast settings. The example also opens [directly](https://abiliti360.amplify.app/equipment?item=K1&demo=1).

| What you see | What happens |
| --- | --- |
| Avi guided question | The same local search used by Avi finds a fictional Kanpur wheelchair. No hosted AI request is necessary for this demonstration. |
| Practice loan | Fictional owner, price and availability. Guided tickets stay in memory and disappear on leaving. Ordinary practice records can persist in this browser. No real order, contact, pickup or payment. |
| Scheme guide | A reference pointing to a real source. Intake and eligibility need confirmation by the agency. |
| Dashboard and Opportunity Hub | The same public index supplies programme dates. A failed programme refresh leaves a labelled bundled reference. Check dates on each card. |
| Member rentals and shop | Separate experiences. Member requests require sign-in and owner action. Shop links lead to sellers who manage stock and checkout. |

## Two-minute Hindi walkthrough

**0:00–0:20 · Home**  
सोचिए, कल आपको कानपुर में एक कॉलेज देखने जाना है। बस तीन दिन के लिए व्हीलचेयर चाहिए। आप कहाँ ढूँढेंगे? क्या वह उन तारीखों पर मिलेगी? और क्या किसी योजना से मदद मिल सकती है? मैं पीयूष साहू हूँ। इसी सफ़र को आसान बनाने के लिए मैंने Abiliti360 बनाया है।

**0:20–0:42 · Ask Avi**  
मैं बिना लॉगिन डेमो खोलता हूँ और अवि से पूछता हूँ, “कानपुर में व्हीलचेयर और योजना।” अवि यहाँ ऐप के अंदर खोज करता है। ये देखिए, फोल्डिंग व्हीलचेयर का उदाहरण मिला। इस पर साफ़ लिखा है कि यह काल्पनिक है। हम किसी असली व्यक्ति को अनुरोध नहीं भेज रहे हैं।

**0:42–1:12 · Dates and handover**  
अब मैं तारीख चुनता हूँ और तीन दिन भरता हूँ। अनुरोध सेव करने पर कीबोर्ड का फ़ोकस सीधे नतीजे पर आ जाता है। अब मैं मालिक की मंज़ूरी, उपकरण लेना और उसे वापस करना, तीनों चरण दिखाता हूँ। हर बार अगला काम सामने है। असली उपकरण लेने के लिए अलग सदस्य बाज़ार में मालिक की पुष्टि ज़रूरी है।

**1:12–1:40 · Support**  
वापसी के बाद यहाँ ADIP योजना का रास्ता मिलता है। पात्रता और आवेदन की तारीख सरकारी स्रोत पर जाँचें। और अगर मुझे किसी छात्रवृत्ति की जानकारी चाहिए, तो अवसरों की सूची में देख सकता हूँ कि जानकारी कब मिली थी। पुरानी जानकारी को आज की खुली सीट नहीं मानना चाहिए।

**1:40–2:10 · Accessibility and build**  
मैं टेक्स्ट बड़ा करता हूँ और हाई कॉन्ट्रास्ट चुनता हूँ। एक छोटी सी बात हमने सीखी। अगर बटन दबाने के बाद फ़ोकस खो जाए तो स्क्रीन रीडर इस्तेमाल करने वाले व्यक्ति को फिर रास्ता ढूँढना पड़ता है। इसलिए हमने फ़ोकस की भी जाँच जोड़ी। यह वेब ऐप AWS Amplify पर चलता है। इसे आज़माने के लिए आपको अपना कोई दस्तावेज़ साझा नहीं करना पड़ता।

## Evidence and limits

The GitHub release suite builds with TypeScript and Vite, runs Chromium checks and exercises simulated account flows. See [PR #83](https://github.com/Piyushsahu99/Abiliti360/pull/83) for the exact run. [Amplify setup evidence](AMPLIFY_SKILL_EVIDENCE.md) and [cost notes](COST_TRACKING.md) describe earlier observations.

No claim of WCAG conformance, official identity verification, current scheme eligibility, real rental volume or automated courier booking. Production OAuth, inbox delivery and assistive technology on physical devices require separate evidence.
