/* ClueScape – Case 1: Halász Antik. All people, the shop and the café are fictional.
   Outdoor points are snapped at runtime to the nearest real street-level photo.
   Positions are metres in a local frame: x = east, y = north, from CASE.center. */
window.CASE = {
  id: 'halasz-antik',
  title: { hu: 'Halász Antik', en: 'Halász Antiques' },
  tagline: { hu: 'Egy antikvárius holtan a saját irodájában. Valaki hazudik.', en: 'An antique dealer dead in his own office. Someone is lying.' },
  center: { lat: 47.4972, lng: 19.0630 },
  street: { hu: 'Budapest, VII. kerület, Kazinczy utca környéke', en: 'Budapest, District VII, around Kazinczy utca' },
  briefing: {
    hu: 'December 4., reggel 7:30. Varga Réka, a Halász Antik eladója holtan találta főnökét, Halász Viktort (64) a bolt hátsó irodájában. Az igazságügyi orvos szerint a halál előző este 22:15 és 23:00 között állt be, tompa tárgy okozta fejsérülés miatt. A bejárati ajtó belülről zárva volt. Három embernek volt oka és lehetősége. Derítse ki, ki ölte meg, miért, mivel és mikor.',
    en: 'December 4, 7:30 a.m. Réka Varga, assistant at Halász Antiques, found her employer Viktor Halász (64) dead in the back office. The coroner puts the time of death the previous evening between 22:15 and 23:00, from a blunt-force head wound. The front door was locked from the inside. Three people had reason and opportunity. Find out who killed him, why, with what and when.'
  },

  /* ---------- Walkable points ---------- */
  nodes: [
    { id: 'corner', kind: 'street', pos: [-18, -105], name: { hu: 'Dohány utcai sarok', en: 'Dohány utca corner' }, desc: { hu: 'Innen indul. A sarkon szemetes, a körút felé villamos jár.', en: 'You start here. A litter bin on the corner; trams run on the boulevard beyond.' } },
    { id: 'kiosk', kind: 'street', pos: [-12, -70], name: { hu: 'Sarki trafik', en: 'Corner kiosk' }, desc: { hu: 'Újságok, cigaretta, szivar. A trafikos korán nyit.', en: 'Newspapers, cigarettes, cigars. The owner opens early.' } },
    { id: 'cafe', kind: 'street', pos: [-6, -30], name: { hu: 'A Mókus kávézó terasza', en: 'Mókus Café terrace' }, desc: { hu: 'Kis kávézó a bolttal szemben. Az ablakból jól látszik az utca.', en: 'A small café opposite the shop, with a clear view of the street.' } },
    { id: 'shopfront', kind: 'street', pos: [0, 0], name: { hu: 'A Halász Antik előtt', en: 'Outside Halász Antiques' }, desc: { hu: 'Rendőrségi szalag a bejárat előtt. Az ablakban régi órák, porcelán.', en: 'Police tape across the door. Old clocks and porcelain in the window.' }, tape: true },
    { id: 'gate', kind: 'street', pos: [4, 18], name: { hu: 'Udvari kapu', en: 'Courtyard gate' }, desc: { hu: 'Kódzáras kapu a ház udvarára, ahonnan a bolt hátsó ajtaja nyílik.', en: 'A keypad gate to the courtyard, where the shop\'s back door opens.' } },
    { id: 'cars', kind: 'street', pos: [8, 42], name: { hu: 'Parkoló autók', en: 'Parked cars' }, desc: { hu: 'Az utca mentén parkoló autók sora.', en: 'A row of cars parked along the street.' } },
    { id: 'bench', kind: 'street', pos: [12, 75], name: { hu: 'Pad a fák alatt', en: 'Bench under the trees' }, desc: { hu: 'Csendes pont, innen a kapu és a kávézó is látszik.', en: 'A quiet spot with a view of both the gate and the café.' } },
    { id: 'farend', kind: 'street', pos: [18, 110], name: { hu: 'Az utca túlsó vége', en: 'Far end of the street' }, desc: { hu: 'Innen a Király utca felé lehet továbbmenni.', en: 'From here the street leads on towards Király utca.' } },
    { id: 'showroom', kind: 'room', parent: 'shopfront', name: { hu: 'Üzlettér', en: 'Showroom' }, desc: { hu: 'Vitrinek, órák ketyegése, por és politúr szaga. Réka a pult mögött ül.', en: 'Display cases, ticking clocks, the smell of dust and polish. Réka sits behind the counter.' }, room: 'shop' },
    { id: 'office', kind: 'room', parent: 'showroom', name: { hu: 'Hátsó iroda', en: 'Back office' }, desc: { hu: 'Itt találták meg Halász Viktort. Krétával rajzolt körvonal a padlón.', en: 'Where Viktor Halász was found. A chalk outline on the floor.' }, room: 'office' },
    { id: 'cafein', kind: 'room', parent: 'cafe', name: { hu: 'Kávézó, belül', en: 'Inside the café' }, desc: { hu: 'Meleg fény, kávégép sziszegése. Szabó Gergő, a pincér poharat töröl.', en: 'Warm light, the hiss of the espresso machine. Gergő Szabó, the waiter, is polishing glasses.' }, room: 'cafe' }
  ],
  links: [['corner','kiosk'],['kiosk','cafe'],['cafe','shopfront'],['shopfront','gate'],['gate','cars'],['cars','bench'],['bench','farend'],['shopfront','showroom'],['showroom','office'],['cafe','cafein']],

  /* ---------- Evidence ----------
     at: node id; off: [x,y] metres from the node's photo position (outdoor), or [bearing, tilt] in rooms.
     h: height above ground in metres (outdoor). doc: how the close-up is drawn. detail: hidden text found by zooming in. */
  evidence: [
    { id: 'e1', at: 'office', off: [40, -12], key: true, kind: 'object', icon: 'statue',
      name: { hu: 'Bronz lovasszobor', en: 'Bronze horse statuette' },
      text: { hu: 'Nehéz, kb. 3 kg-os bronz ló a szőnyeg szélén. Az alapzat sarkán beszáradt vér és egy ősz hajszál.', en: 'A heavy bronze horse, about 3 kg, at the edge of the rug. Dried blood and a grey hair on a corner of the base.' },
      detail: { hu: 'Az alapzat alján: „Kósa-hagyaték, 2019, eredetiség igazolva: dr. K. E.”', en: 'Under the base: "Kósa estate, 2019, authenticity certified by Dr K. E."' } },
    { id: 'e2', at: 'office', off: [-20, -18], kind: 'doc', icon: 'book',
      name: { hu: 'Főkönyv kitépett lappal', en: 'Ledger with a torn-out page' },
      text: { hu: 'A bizományi főkönyvből a 47. oldal hiányzik. A 46. oldal utolsó sora: „Beszállító: K. E. – 3 db festmény, 2 db bronz”.', en: 'Page 47 is missing from the consignment ledger. Last line of page 46: "Consigner: K. E. – 3 paintings, 2 bronzes".' },
      detail: { hu: 'A tépés széle friss, a papír nem sárgult meg.', en: 'The tear is fresh; the paper edge has not yellowed.' } },
    { id: 'e3', at: 'office', off: [110, -25], key: true, kind: 'doc', icon: 'paper',
      name: { hu: 'Égett levéltöredék', en: 'Burnt note fragment' },
      text: { hu: 'A kályhában, félig elégve: „…nem hallgatok tovább. Ma 22:30, vagy holnap megyek a rendőrségre. V.”', en: 'In the stove, half burnt: "…I won\'t keep quiet any longer. Tonight 22:30, or tomorrow I go to the police. V."' },
      detail: { hu: 'A megszólítás maradéka: „Kedves E.”', en: 'What remains of the greeting: "Dear E."' } },
    { id: 'e4', at: 'office', off: [215, -15], kind: 'doc', icon: 'phone',
      name: { hu: 'Halász mobiltelefonja', en: 'Halász\'s mobile phone' },
      text: { hu: 'Híváslista: 21:58 kimenő hívás – „Kósa E.” (1 perc). Üzenet 21:30-kor Tamástól: „Bocs, hogy kiabáltam. Már a villamoson ülök, hazamegyek.”', en: 'Call log: 21:58 outgoing call – "Kósa E." (1 min). Text at 21:30 from Tamás: "Sorry I shouted. I\'m on the tram, going home."' } },
    { id: 'e5', at: 'gate', off: [1.2, 1.8], h: 0, key: true, kind: 'object', icon: 'cigar',
      name: { hu: 'Szivarcsikk', en: 'Cigar stub' },
      text: { hu: 'Félig elszívott szivar a kapu mellett, a csatornarács szélén. Drága márka.', en: 'A half-smoked cigar by the gate, at the edge of the drain grate. An expensive brand.' },
      detail: { hu: 'A gyűrűn: „COHIBA – Siglo VI”. A trafikos szerint a környéken csak egy vevője veszi.', en: 'The band reads "COHIBA – Siglo VI". The kiosk owner says only one customer round here buys them.' } },
    { id: 'e6', at: 'cafe', off: [-1.5, 2.5], h: 0.8, key: true, kind: 'doc', icon: 'receipt',
      name: { hu: 'Kávézói blokk', en: 'Café receipt' },
      text: { hu: 'A terasz egyik asztalán felejtett, gyűrött blokk: 1 espresso, 1 konyak. 4-es asztal. Fizetve: 22:12, bankkártya.', en: 'A crumpled receipt left on a terrace table: 1 espresso, 1 cognac. Table 4. Paid 22:12, by card.' },
      detail: { hu: 'Apró betűvel a kártyabirtokos: „E. KÓSA”.', en: 'In small print, the cardholder: "E. KÓSA".' } },
    { id: 'e7', at: 'cars', off: [2.0, 1.0], h: 1.0, key: true, kind: 'doc', icon: 'ticket',
      name: { hu: 'Parkolójegy', en: 'Parking ticket' },
      text: { hu: 'Egy sötétkék Volvo szélvédője mögött: parkolójegy, december 3., érvényes 22:05-től 23:00-ig.', en: 'Behind the windscreen of a dark blue Volvo: a parking ticket, 3 December, valid 22:05 to 23:00.' },
      detail: { hu: 'Rendszám a jegyen: KSA-358. A műszerfalon heverő forgalmi engedélyben a tulajdonos: dr. Kósa Ervin.', en: 'Plate on the ticket: KSA-358. The registration papers on the dashboard name the owner: Dr Ervin Kósa.' } },
    { id: 'e8', at: 'corner', off: [1.5, -1.5], h: 0.9, key: true, kind: 'doc', icon: 'paper',
      name: { hu: 'Kitépett főkönyvlap', en: 'Torn ledger page' },
      text: { hu: 'A sarki szemetesben, összegyűrve: a főkönyv 47. oldala. Kósa E. tételei mellett Halász kézírásával: „HAMIS?” és „szakértő: NEM eredeti”.', en: 'Crumpled in the corner bin: page 47 of the ledger. Next to K. E.\'s items, in Halász\'s handwriting: "FAKE?" and "expert: NOT original".' } },
    { id: 'e9', at: 'gate', off: [-0.8, 1.2], h: 1.3, key: true, kind: 'doc', icon: 'keypad',
      name: { hu: 'Kapunapló', en: 'Gate access log' },
      text: { hu: 'A kódzár kijelzője visszalapozható. December 3.: 19:28 kód 2 (ki), 22:31 kód 3 (be), 22:52 kód 3 (ki).', en: 'The keypad display can be scrolled back. 3 December: 19:28 code 2 (out), 22:31 code 3 (in), 22:52 code 3 (out).' },
      detail: { hu: 'A kapu belső oldalán a lakóközösség listája: 1 – Halász V., 2 – Varga R., 3 – K. E. (beszállító).', en: 'On the inside of the gate, the residents\' list: 1 – Halász V., 2 – Varga R., 3 – K. E. (supplier).' } },
    { id: 'e10', at: 'shopfront', off: [-2.0, 1.0], h: 0.6, kind: 'doc', icon: 'paper',
      name: { hu: 'Aukciós nyomtatvány', en: 'Auction printout' },
      text: { hu: 'A szelektív kukában: kinyomtatott online aukciós oldal. Három ezüst kanál és egy porcelán figura – a bolt leltári számaival.', en: 'In the recycling bin: a printed online auction page. Three silver spoons and a porcelain figurine – with the shop\'s inventory numbers.' },
      detail: { hu: 'Az eladó felhasználóneve: „reka_vintage_91”.', en: 'Seller username: "reka_vintage_91".' } },
    { id: 'e11', at: 'showroom', off: [250, -5], kind: 'doc', icon: 'ticket',
      name: { hu: 'Mozijegy', en: 'Cinema ticket' },
      text: { hu: 'Réka kabátzsebéből kilógó jegy: Uránia mozi, december 3., 21:45-ös előadás, vége 23:40.', en: 'Sticking out of Réka\'s coat pocket: Uránia cinema, 3 December, 21:45 screening, ends 23:40.' },
      detail: { hu: 'A jegyen a jegyszedő bélyegzője: 21:41.', en: 'The usher\'s stamp on the ticket: 21:41.' } },
    { id: 'e12', at: 'showroom', off: [150, 2], kind: 'object', icon: 'door',
      name: { hu: 'Zárt bejárat, nyitott hátsó ajtó', en: 'Locked front door, open back door' },
      text: { hu: 'A bejárati ajtó kulcsa belül, a zárban volt. A hátsó ajtó az udvarra nyílik, nem volt bezárva. Feszegetés nyoma nincs.', en: 'The front door key was inside, in the lock. The back door opens onto the courtyard and was unlocked. No sign of forced entry.' } }
  ],

  /* ---------- Timeline facts ---------- */
  facts: [
    { id: 'f_found', t: '07:30', d: 4, start: true, hu: 'Réka megtalálja Halász Viktor holttestét.', en: 'Réka finds Viktor Halász\'s body.' },
    { id: 'f_tod', t: '22:15', d: 3, start: true, hu: 'A halál beálltának legkorábbi ideje (22:15–23:00).', en: 'Earliest time of death (22:15–23:00).' },
    { id: 'f_reka_claim', t: '18:00', d: 3, hu: 'Réka állítása: ekkor ment haza.', en: 'Réka\'s claim: she went home at this time.', claim: true },
    { id: 'f_reka_out', t: '19:28', d: 3, hu: 'Réka kódjával kilépnek az udvari kapun.', en: 'Réka\'s code is used to leave through the courtyard gate.' },
    { id: 'f_cinema', t: '21:41', d: 3, hu: 'Réka belép az Uránia moziba (vége 23:40).', en: 'Réka enters the Uránia cinema (ends 23:40).' },
    { id: 'f_tamas_in', t: '21:00', d: 3, hu: 'Tamás bemegy a nagybátyjához pénzt kérni.', en: 'Tamás visits his uncle to ask for money.' },
    { id: 'f_tamas_out', t: '21:20', d: 3, hu: 'Tamás kiabálva távozik, a körút felé indul.', en: 'Tamás leaves shouting, heading for the boulevard.' },
    { id: 'f_sms', t: '21:30', d: 3, hu: 'Tamás SMS-t ír a villamosról.', en: 'Tamás texts from the tram.' },
    { id: 'f_call', t: '21:58', d: 3, hu: 'Halász felhívja Kósa Ervint.', en: 'Halász calls Ervin Kósa.' },
    { id: 'f_park', t: '22:05', d: 3, hu: 'Kósa autója parkolójegyet kap 23:00-ig.', en: 'Kósa\'s car is ticketed until 23:00.' },
    { id: 'f_paid', t: '22:12', d: 3, hu: 'Kósa fizet a kávézóban.', en: 'Kósa pays at the café.' },
    { id: 'f_gate_in', t: '22:31', d: 3, hu: 'A 3-as kóddal (Kósa) belépnek az udvarra.', en: 'Code 3 (Kósa) is used to enter the courtyard.' },
    { id: 'f_gate_out', t: '22:52', d: 3, hu: 'A 3-as kóddal kilépnek; egy férfi sietve az autójához megy.', en: 'Code 3 is used to leave; a man hurries to his car.' },
    { id: 'f_kosa_claim', t: '20:00', d: 3, hu: 'Kósa állítása: egész este otthon volt.', en: 'Kósa\'s claim: he was home all evening.', claim: true },
    { id: 'f_tamas_claim', t: '19:00', d: 3, hu: 'Tamás állítása: egész este otthon volt.', en: 'Tamás\'s claim: he was home all evening.', claim: true }
  ],
  evidenceFacts: { e4: ['f_call', 'f_sms'], e6: ['f_paid'], e7: ['f_park'], e9: ['f_gate_in', 'f_gate_out', 'f_reka_out'], e11: ['f_cinema'] },

  /* ---------- People ---------- */
  people: [
    { id: 'reka', suspect: true, at: 'showroom', name: 'Varga Réka', age: 29,
      role: { hu: 'Eladó, ő találta meg a holttestet', en: 'Shop assistant, found the body' },
      bio: { hu: 'Négy éve dolgozik a boltban. Kevés a fizetése, sok a lakbére.', en: 'Has worked at the shop for four years. Low pay, high rent.' } },
    { id: 'tamas', suspect: true, at: 'kiosk', name: 'Halász Tamás', age: 34,
      role: { hu: 'Az áldozat unokaöccse és örököse', en: 'The victim\'s nephew and heir' },
      bio: { hu: 'Sikertelen vállalkozó, komoly adósságokkal. A trafik előtt cigarettázik.', en: 'A failed entrepreneur with serious debts. Smoking outside the kiosk.' } },
    { id: 'kosa', suspect: true, at: 'bench', name: 'Dr. Kósa Ervin', age: 58,
      role: { hu: 'Műgyűjtő, a bolt beszállítója', en: 'Art collector, consigner to the shop' },
      bio: { hu: 'Elegáns, ősz férfi, nyugalmazott művészettörténész. A padon ül, újságot olvas.', en: 'An elegant grey-haired man, retired art historian. Reading a newspaper on the bench.' } },
    { id: 'gergo', suspect: false, at: 'cafein', name: 'Szabó Gergő', age: 23,
      role: { hu: 'Pincér, szemtanú', en: 'Waiter, witness' },
      bio: { hu: 'Esti műszakban dolgozott december 3-án.', en: 'Worked the evening shift on 3 December.' } }
  ],

  solution: {
    culprit: 'kosa', motive: 'forgery', weapon: 'e1', time: '22:30',
    keyEvidence: ['e3', 'e6', 'e7', 'e8', 'e9', 'e5', 'e1'],
    explain: {
      hu: 'Halász Viktor rájött, hogy dr. Kósa Ervin hamisítványokat adott el a boltján keresztül. 21:58-kor felhívta, és levélben is megírta: ma 22:30, vagy rendőrség. Kósa 22:05-kor leparkolt, 22:12-kor fizetett a kávézóban, 22:31-kor a saját beszállítói kódjával belépett az udvarra. A hátsó irodában a bronz lovasszoborral fejbe ütötte Halászt, kitépte a főkönyvből a terhelő oldalt, a levelet a kályhába dobta, majd 22:52-kor távozott. A főkönyvlapot a sarki szemetesbe dobta, a kapu előtt elhajította a szivarját. Réka lopott, és hazudott arról, mikor ment el; Tamás hazudott a látogatásáról – de egyikük sem gyilkos.',
      en: 'Viktor Halász discovered that Dr Ervin Kósa had been selling forgeries through his shop. At 21:58 he called him, and he had also written it down: tonight 22:30, or the police. Kósa parked at 22:05, paid at the café at 22:12 and entered the courtyard at 22:31 with his own supplier code. In the back office he struck Halász with the bronze horse statuette, tore the incriminating page out of the ledger, threw the note into the stove and left at 22:52. He dumped the ledger page in the corner bin and dropped his cigar by the gate. Réka had been stealing and lied about when she left; Tamás lied about his visit – but neither is the killer.'
    }
  },
  motives: [
    { id: 'forgery', hu: 'Halász le akarta leplezni a hamisítást', en: 'Halász was going to expose a forgery' },
    { id: 'inheritance', hu: 'Örökség, adósság miatti pénzszerzés', en: 'Inheritance, money for debts' },
    { id: 'theft', hu: 'Halász rajtakapta a tolvajt', en: 'Halász caught a thief' },
    { id: 'robbery', hu: 'Rablás, ismeretlen betörő', en: 'Robbery by an unknown burglar' }
  ],
  times: ['21:00', '21:20', '21:45', '22:00', '22:30', '23:00', '23:30'],

  hints: [
    { hu: 'Nézzen körül a kávézó teraszán, és nagyítson rá, amit talál.', en: 'Look around the café terrace and zoom in on what you find.' },
    { hu: 'Az udvari kapu kódzára emlékszik, ki mikor jött és ment.', en: 'The courtyard gate keypad remembers who came and went.' },
    { hu: 'Mutasson bizonyítékot a gyanúsítottaknak – egy hazugság csak bizonyítékkal törik meg.', en: 'Show evidence to suspects – a lie only breaks against proof.' },
    { hu: 'A főkönyvből kitépett lap valahol a környéken lehet. Nézze meg a szemeteseket.', en: 'The page torn from the ledger may be somewhere nearby. Check the bins.' }
  ]
};
