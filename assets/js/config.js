/* Köbik — settings to fill in. Paste your own links between the quotes.
   An empty value hides that block and shows a short "not connected yet" note instead. */
window.KOBIK_CONFIG = {

  /* Booking page — Google Form.
     In the form: Send → the <> tab → copy the address from src="…"
     (it ends in /viewform?embedded=true). */
  bookingFormUrl: '',

  /* Optional: pre-select the service in the form when the visitor comes from the catalog.
     In the form: ⋮ → Get pre-filled link → pick any service → Get link → Copy.
     In that link find "entry.123456789=" and paste only entry.123456789 here. */
  bookingServiceEntry: '',

  /* Smart choice page — optional Google Form version of the quiz
     (form with sections and "Go to section based on answer"). Same <> link as above. */
  quizFormUrl: '',

  /* AI assistant — Botpress.
     Option 1 (simplest): Webchat → Share → copy the shareable link and paste it here.
     It is shown in a frame on the assistant page. */
  botpressUrl: '',
  /* Option 2: Webchat → Embed → the two <script src="…"> addresses.
     Then the chat bubble appears in the corner of every page. */
  botpressScripts: [],

  /* AI scanner — Teachable Machine model.
     The trained model lies in assets/model/. To use your own one:
     Export Model → Tensorflow.js → Upload my model → copy the shareable link,
     e.g. https://teachablemachine.withgoogle.com/models/AbCdEfGh/ */
  scannerModelUrl: 'assets/model/',
  /* Screenshot of the Teachable Machine training page with your classes and preview,
     put the file into assets/img/ and write its path here. */
  scannerScreenshot: '',
  /* Accuracy on new photos. Measured for assets/model/: change it together with the model. */
  scannerAccuracy: '87% (122 из 140)',

  /* Contacts — shown in the footer and on the About page.
     If you change the address or hours, add the English text to en.js. */
  contacts: {
    phone: '+7 700 000 00 00',
    email: 'hello@kobik.example',
    address: 'Алматы, проспект Аль-Фараби, Бостандыкский район',
    hours: 'Ежедневно 08:00–23:00',
    instagram: ''
  },

  /* Team members shown on the About page, e.g. ['Айгерим С.', 'Данияр К.']. */
  team: [],

  /* About page: the "Google Карты" button under the route map opens this link. */
  mapUrl: 'https://www.google.com/maps/search/?api=1&query=%D0%BF%D1%80%D0%BE%D1%81%D0%BF%D0%B5%D0%BA%D1%82+%D0%90%D0%BB%D1%8C-%D0%A4%D0%B0%D1%80%D0%B0%D0%B1%D0%B8%2C+%D0%90%D0%BB%D0%BC%D0%B0%D1%82%D1%8B'
};
