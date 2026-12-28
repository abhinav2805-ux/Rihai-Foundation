# Google Play listing (draft, not submitted)

App name (30): Rihai Foundation
Package: com.rihaifoundation.app
Category: Social
Contact: foundationrihai@gmail.com, +91 79069 96070, https://www.rihaifoundation.com
Privacy policy: https://www.rihaifoundation.com/privacy-policy.html (must first be updated from backend/docs/PRIVACY-DRAFT.md)
Account deletion: https://rihai-backend.onrender.com/account-deletion

## Short description (80)

English: Register your court case, share papers safely and follow its progress.
Hindi: अपना कोर्ट केस दर्ज करें, कागज़ सुरक्षित भेजें और उसकी प्रगति देखें।

## Full description, English

Rihai Foundation helps families who are dealing with a court case. Register the matter in the app, add your papers and see each step in one place.

What you can do
- Register a matter for yourself or a family member
- Add photos or PDFs of FIRs, notices and court papers
- Ask for a home visit by a Seva Sathi and see them on the map while they come to you
- Check the visitor with a 6-digit code at your door
- See updates and hearing dates in the app
- Use the app in Hindi or English

People can also register as an advocate, a Seva Sathi (volunteer) or a law student intern. The team checks each ID before approval.

Please note: Rihai Foundation is not a law firm or a government body and does not promise any result. It can arrange a discussion with an advocate. Decisions are always the court's.

## Full description, Hindi

रिहाई फाउंडेशन उन परिवारों की मदद करता है जिनका कोर्ट में केस चल रहा है। ऐप में मामला दर्ज करें, कागज़ जोड़ें और हर कदम एक ही जगह देखें।

ऐप में क्या कर सकते हैं
- अपने या परिवार के किसी सदस्य का मामला दर्ज करें
- FIR, नोटिस और कोर्ट के कागज़ की फ़ोटो या PDF जोड़ें
- सेवा साथी को घर बुलाएँ और आते समय नक्शे पर देखें
- दरवाज़े पर 6 अंकों के कोड से पहचान पक्की करें
- मामले की सूचना और तारीख़ ऐप में देखें
- ऐप हिन्दी या अंग्रेज़ी में चलाएँ

अधिवक्ता, सेवा साथी और कानून के विद्यार्थी भी जुड़ सकते हैं। टीम पहचान पत्र देखकर ही स्वीकृति देती है।

ध्यान दें: रिहाई फाउंडेशन कोई लॉ फर्म या सरकारी संस्था नहीं है और किसी नतीजे का वादा नहीं करता। संस्था अधिवक्ता से चर्चा करा सकती है। फ़ैसला हमेशा अदालत का होता है।

## Data safety answers (check once more before submitting)

- Collected, linked to the person, for app functionality and account management: name, phone number, address of a home visit, precise location (only while the app is open), photos and files the user takes or adds, ID documents, case details the user writes.
- Camera: only while the person takes a photo in the app. Microphone: only while the person fills a box by speaking; the phone's own speech service turns it into text. The app does not save the sound or send it to our server.
- Case details can include legal and other sensitive information. Declare them under "Other personal info" and "Other user-generated content".
- Shared: case papers and details go to the advocate, Seva Sathi or intern given that matter. No sale, no advertising, no analytics SDK in the app.
- Encrypted in transit: yes. Deletion can be requested: yes, in the app and on the web page.

## App access for Google's reviewer

Most of the app is behind sign-in, so the form needs a working mobile number and PIN for a family, an advocate, a Seva Sathi and an intern test account. Enter them only in Play Console, never in this file.

## Still needed

- [ ] D-U-N-S number, then the organisation account
- [ ] Final terms and privacy policy
- [ ] 2 to 8 phone screenshots from a test account (no real person's data)
- [ ] Production build: `npx eas-cli build --profile production --platform android`
