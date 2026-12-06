/* Offline interrogation: free-text questions are matched to intents by keywords (HU + EN, accents ignored).
   Each answer can depend on flags; showing evidence sets flags ("breaks" a lie) and reveals timeline facts. */
(function () {
  const INTENTS = {
    greet: ['szia', 'jo napot', 'jo estet', 'udv', 'hello', 'hi ', 'good morning', 'good evening', 'bemutatkoz', 'introduce'],
    alibi: ['hol volt', 'hol voltal', 'tegnap este', 'este', 'alibi', 'where were you', 'last night', 'evening', 'mit csinalt', 'what did you do', 'hazament', 'went home', 'otthon', 'at home'],
    victim: ['viktor', 'halasz ur', 'fonok', 'nagybacsi', 'bacsi', 'victim', 'boss', 'uncle', 'milyen ember', 'kapcsolat', 'relationship', 'ismerte', 'know him'],
    lastseen: ['utoljara', 'mikor latta', 'mikor talalkoz', 'last time', 'last saw', 'last see'],
    enemies: ['ellenseg', 'ki akarhatta', 'ki tehette', 'gyanus', 'harag', 'enemy', 'enemies', 'who would', 'who could', 'suspect', 'indite', 'motive', 'gyilkos', 'killer', 'murder'],
    money: ['penz', 'adossag', 'tartozas', 'kolcson', 'orokseg', 'vegrendelet', 'money', 'debt', 'loan', 'inherit', 'will ', 'fizetes', 'salary'],
    forgery: ['hamis', 'eredeti', 'forg', 'fake', 'authentic', 'tanusitvany', 'certificate', 'szakerto', 'expert', 'festmeny', 'painting'],
    cigar: ['szivar', 'dohany', 'cigaret', 'cigar', 'smoke', 'cohiba', 'dohanyz'],
    gate: ['kapu', 'udvar', 'kod', 'hatso ajto', 'gate', 'code', 'courtyard', 'back door', 'keypad'],
    car: ['auto', 'kocsi', 'volvo', 'parkol', 'car ', 'car?', 'parking', 'drive'],
    cafe: ['kavezo', 'kave', 'pincer', 'mokus', 'cafe', 'coffee', 'waiter', 'gergo', 'konyak', 'cognac'],
    cinema: ['mozi', 'film', 'cinema', 'movie', 'urania'],
    ledger: ['fokonyv', 'konyveles', 'nyilvantartas', 'ledger', 'books', 'records', 'oldal', 'page'],
    weapon: ['szobor', 'lovas', 'bronz', 'fegyver', 'statue', 'weapon', 'bronze', 'horse'],
    phone: ['telefon', 'hivas', 'hivta', 'sms', 'uzenet', 'phone', 'call', 'text', 'message'],
    theft: ['lop', 'hiany', 'eltunt', 'aukcio', 'online', 'elad', 'steal', 'stole', 'theft', 'missing', 'auction', 'sell'],
    about_reka: ['reka', 'varga', 'elado', 'assistant'],
    about_tamas: ['tamas', 'unokaoccs', 'nephew'],
    about_kosa: ['kosa', 'ervin', 'gyujto', 'collector', 'doktor', 'dr '],
    time: ['hanykor', 'mikor', 'idopont', 'what time', 'when'],
    bye: ['viszlat', 'koszonom', 'thanks', 'thank you', 'bye', 'goodbye']
  };
  const norm = s => (' ' + s + ' ').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ?]/g, ' ').replace(/\s+/g, ' ');
  function match(text) {
    const t = norm(text); const scores = {};
    for (const [k, words] of Object.entries(INTENTS)) for (const w of words) if (t.includes(w)) scores[k] = (scores[k] || 0) + w.length;
    // topic intents beat generic "time" / "greet"
    const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]).map(e => e[0]);
    const specific = ranked.filter(k => k !== 'time' && k !== 'greet');
    return specific.length ? specific : ranked;
  }
  const R = (cond, hu, en, fx) => ({ cond, hu, en, fx: fx || {} });

  const PEOPLE = {
    reka: {
      intro: R(null, 'Már mindent elmondtam a rendőröknek… De kérdezzen.', 'I already told the police everything… But go on, ask.'),
      fallback: [R(null, 'Ezt nem értem. Mire gondol?', 'I don\'t follow. What do you mean?'), R(null, 'Nem tudom. Tényleg nem tudom.', 'I don\'t know. I really don\'t.')],
      a: {
        greet: [R(null, 'Jó napot. Bocsánat, még remeg a kezem.', 'Hello. Sorry, my hands are still shaking.')],
        alibi: [R(null, 'Hatkor zártam a kasszát és hazamentem. Egész este otthon voltam.', 'I closed the till at six and went home. I was home all evening.', { facts: ['f_reka_claim'] }),
          R('reka_theft', 'Jó, igen… fél nyolcig bent maradtam, hogy összeszedjem a… holmikat. Utána moziba mentem, a 21:45-ösre.', 'All right, yes… I stayed until half seven to pick up the… things. Then I went to the cinema, the 21:45 showing.', { facts: ['f_cinema'] }),
          R('reka_alibi', 'Az Urániában voltam, tizenegy negyven körül lett vége a filmnek. A jegyszedő is láthatott.', 'I was at the Uránia; the film ended around eleven forty. The usher must have seen me.')],
        victim: [R(null, 'Szigorú volt, de tisztességes. Négy éve dolgozom neki. Mostanában ideges volt, sokat telefonált.', 'Strict but fair. I\'ve worked for him four years. Lately he was nervous, always on the phone.')],
        lastseen: [R(null, 'Hatkor, amikor elköszöntem. Az irodában ült a főkönyv fölött.', 'At six, when I said goodbye. He was in the office, over the ledger.'),
          R('reka_theft', 'Fél nyolc körül. Akkor is a főkönyvet bújta, és azt motyogta, hogy „ezt nem hagyom”.', 'Around half seven. He was still poring over the ledger, muttering "I won\'t let this go".')],
        enemies: [R(null, 'Ellenség? Talán Kósa doktor. Múlt héten nagyon összevesztek valami festmény miatt.', 'Enemies? Maybe Dr Kósa. They had a terrible row last week about some painting.')],
        money: [R(null, 'A fizetésem? Kevés. De ez nem tartozik ide.', 'My salary? It\'s low. But that\'s not relevant.'), R('reka_theft', 'Igen, kellett a pénz. A lakbér… Szégyellem.', 'Yes, I needed the money. The rent… I\'m ashamed.')],
        forgery: [R(null, 'Halász úr azt mondta, a Kósa-féle tételekkel „valami nem stimmel”. Szakértőt hívott.', 'Mr Halász said something "didn\'t add up" with the Kósa items. He brought in an expert.')],
        gate: [R(null, 'Nekem is van kódom a kapuhoz, a kettes. Halász úré az egyes, Kósa doktoré a hármas, ő hozza be az árut hátulról.', 'I have a gate code too, number two. Mr Halász has one, Dr Kósa has three – he brings stock in through the back.')],
        theft: [R(null, 'Lopás? Nem tudom, miről beszél.', 'Theft? I don\'t know what you\'re talking about.'), R('reka_theft', 'Már bevallottam. Visszaadom, amit tudok. De nem öltem meg!', 'I\'ve admitted it. I\'ll pay back what I can. But I didn\'t kill him!')],
        cinema: [R(null, 'Mozi? Nem, otthon voltam.', 'Cinema? No, I was home.'), R('reka_theft', 'Igen, moziban voltam. A jegy a kabátomban van, nézze meg.', 'Yes, I was at the cinema. The ticket\'s in my coat, have a look.')],
        about_tamas: [R(null, 'Tamás folyton pénzt kért a nagybátyjától. Halász úr már nem adott neki.', 'Tamás kept asking his uncle for money. Mr Halász had stopped giving him any.')],
        about_kosa: [R(null, 'Kósa doktor régi beszállító. Mindig szivarozik, a bolt előtt is. Halász úr mostanában kerülte.', 'Dr Kósa is an old supplier. Always smoking cigars, even outside the shop. Mr Halász had been avoiding him.')],
        weapon: [R(null, 'A bronz ló? Az a Kósa-hagyatékból jött. Az íróasztalon állt.', 'The bronze horse? It came from the Kósa collection. It stood on the desk.')],
        ledger: [R(null, 'A főkönyvet csak Halász úr vezette. Ha hiányzik belőle lap, azt nem én téptem ki.', 'Only Mr Halász kept the ledger. If a page is missing, I didn\'t tear it out.')],
        phone: [R(null, 'Nem tudom, kit hívott. Engem nem.', 'I don\'t know who he called. Not me.')],
        bye: [R(null, 'Kérem, találja meg, aki ezt tette.', 'Please find whoever did this.')]
      },
      show: {
        e10: R(null, '…Ezt honnan szerezte? Jó. Igen, én árultam. Pár apróságot vittem el, a lakbérre kellett. Fél nyolcig bent maradtam, hogy kicsempésszem őket. De esküszöm, amikor eljöttem, Halász úr élt!', '…Where did you get that? All right. Yes, I sold them. I took a few small things, for the rent. I stayed until half seven to sneak them out. But I swear, when I left Mr Halász was alive!', { flags: ['reka_theft'], facts: ['f_reka_out'], contra: 'reka' }),
        e11: R(null, 'Igen, ez az enyém. Moziban voltam, 21:45-től majdnem éjfélig. Nem lehettem itt.', 'Yes, that\'s mine. I was at the cinema from 21:45 until nearly midnight. I couldn\'t have been here.', { flags: ['reka_alibi'], facts: ['f_cinema'] }),
        e9: R(null, 'A kettes az én kódom… Igen, 19:28-kor mentem ki. És a hármas… az Kósa doktoré.', 'Code two is mine… Yes, I left at 19:28. And three… that\'s Dr Kósa\'s.', { flags: ['knows_code3'] }),
        e5: R(null, 'Ilyen szivart csak Kósa doktor szív. Mindig ezt a márkát.', 'Only Dr Kósa smokes cigars like that. Always that brand.', { flags: ['cigar_kosa'] }),
        e1: R(null, 'Istenem… a bronz ló. Kósa doktor hozta pár éve, azt mondta, „múzeumi darab”.', 'Oh God… the bronze horse. Dr Kósa brought it a few years ago, said it was "museum quality".')
      }
    },
    tamas: {
      intro: R(null, 'Mi van? Már megint? Gyászolok, ha nem látja.', 'What? Again? I\'m grieving, in case you hadn\'t noticed.'),
      fallback: [R(null, 'Ez meg milyen kérdés?', 'What kind of question is that?'), R(null, 'Nem tudom. Kérdezzen mást.', 'No idea. Ask me something else.')],
      a: {
        greet: [R(null, 'Igen, jó napot. Siessünk, jó?', 'Yeah, hello. Can we make it quick?')],
        alibi: [R(null, 'Otthon voltam. Egész este. Sorozatot néztem.', 'At home. All evening. Watching a series.', { facts: ['f_tamas_claim'] }),
          R('tamas_visit', 'Jó, beugrottam kilenckor. Pénzt kértem, nem adott, kiabáltunk. 21:20-kor eljöttem, a körúton felszálltam a villamosra. Ennyi.', 'Fine, I dropped by at nine. I asked for money, he said no, we shouted. I left at 21:20 and got on a tram on the boulevard. That\'s it.', { facts: ['f_tamas_in', 'f_tamas_out'] })],
        victim: [R(null, 'A nagybátyám volt. Zsugori, de a családom. Más nem maradt.', 'He was my uncle. Stingy, but family. There\'s no one else left.')],
        lastseen: [R(null, 'Hetekkel ezelőtt.', 'Weeks ago.'), R('tamas_visit', 'Tegnap este, 21:20-kor. Élt, és dühös volt. De nem rám – azt mondta, „vár egy nehezebb beszélgetés”.', 'Last night at 21:20. He was alive, and angry. Not at me – he said "a harder conversation is coming".')],
        enemies: [R(null, 'Kérdezze Kósát. A nagybátyám azt mondta, az az ember „csaló”.', 'Ask Kósa. My uncle called that man "a fraud".'), R('tamas_visit', 'Amikor ott voltam, a nagybátyám levelet írt. „Kedves E.” – csak ennyit láttam. Kósa Ervin, ki más?', 'When I was there, my uncle was writing a letter. "Dear E." – that\'s all I saw. Ervin Kósa, who else?')],
        money: [R(null, 'Igen, tartozom. Kinek nem? Ettől még nem vagyok gyilkos.', 'Yes, I owe money. Who doesn\'t? That doesn\'t make me a killer.'), R('tamas_visit', 'Pénzt kértem tőle, igen. Nemet mondott. Örökölni fogok, tudom, hogy rosszul néz ki.', 'I asked him for money, yes. He said no. I\'ll inherit, I know how it looks.')],
        cigar: [R(null, 'Én cigit szívok, nem szivart. Látja?', 'I smoke cigarettes, not cigars. See?')],
        cafe: [R(null, 'Nem jártam a kávézóban.', 'I wasn\'t at the café.'), R('tamas_visit', 'Lehet, hogy a pincér látott, amikor kirohantam.', 'The waiter might have seen me when I stormed out.')],
        phone: [R(null, 'Nem beszéltem vele.', 'I didn\'t talk to him.'), R('tamas_visit', 'Írtam neki a villamosról, hogy bocs. Az volt az utolsó…', 'I texted him from the tram to say sorry. That was the last…')],
        about_reka: [R(null, 'Réka? Csendes lány. A nagybátyám szerint „valami eltűnik a boltból”.', 'Réka? Quiet girl. My uncle said "things keep disappearing from the shop".')],
        about_kosa: [R(null, 'Kósa? Nagyképű vén szivarozó. A nagybátyám tartott tőle.', 'Kósa? A pompous old cigar smoker. My uncle was wary of him.')],
        forgery: [R(null, 'Valami hamis festményekről beszélt a nagybátyám. Én nem értek hozzá.', 'My uncle talked about some fake paintings. I don\'t know anything about that.')],
        gate: [R(null, 'Nincs kódom. Mindig a főbejáraton mentem be.', 'I don\'t have a code. I always used the front door.')],
        bye: [R(null, 'Végre.', 'Finally.')]
      },
      show: {
        e4: R(null, '…A telefonja. Jó. Ott voltam kilenckor. Pénzt kértem, összevesztünk, 21:20-kor eljöttem, villamosra szálltam. Ezért hazudtam – tudtam, hogy rám fognak gyanakodni.', '…His phone. Fine. I was there at nine. I asked for money, we fought, I left at 21:20 and took the tram. That\'s why I lied – I knew you\'d suspect me.', { flags: ['tamas_visit'], facts: ['f_tamas_in', 'f_tamas_out', 'f_sms'], contra: 'tamas' }),
        e3: R(null, 'Ezt a levelet írta, amikor ott voltam! „Kedves E.” Ez Kósának szólt.', 'He was writing that letter when I was there! "Dear E." That was for Kósa.', { flags: ['letter_e'] }),
        e5: R(null, 'Nem az enyém. Én ilyet meg nem fizetnék.', 'Not mine. I couldn\'t afford one of those.')
      }
    },
    kosa: {
      intro: R(null, 'Jó napot. Szörnyű tragédia. Kérdezzen nyugodtan, bár nem hiszem, hogy segíthetek.', 'Good day. A terrible tragedy. Ask away, though I doubt I can help.'),
      fallback: [R(null, 'Ez a kérdés nem igazán értelmezhető.', 'That question doesn\'t really make sense.'), R(null, 'Erre nem tudok mit mondani.', 'I have nothing to say to that.')],
      a: {
        greet: [R(null, 'Dr. Kósa Ervin. Művészettörténész, nyugalmazott.', 'Dr Ervin Kósa. Art historian, retired.')],
        alibi: [R(null, 'Otthon voltam, Budán. Olvastam. Egész este.', 'At home in Buda. Reading. All evening.', { facts: ['f_kosa_claim'] }),
          R('kosa_cafe', 'Ahogy mondtam, arra jártam, megittam egy konyakot, aztán… sétáltam.', 'As I said, I was passing, had a cognac, then… took a walk.'),
          R('kosa_visit', 'Beszéltem Viktorral, igen. De élt, amikor eljöttem! Ennyit mondok.', 'I spoke to Viktor, yes. But he was alive when I left! That\'s all I\'ll say.'),
          R('kosa_broken', 'Az ügyvédem jelenlétében folytatjuk.', 'We will continue in the presence of my lawyer.')],
        victim: [R(null, 'Viktor régi barátom volt. Harminc éve ismerem.', 'Viktor was an old friend. I\'d known him thirty years.')],
        lastseen: [R(null, 'Hetekkel ezelőtt, egy átadásnál.', 'Weeks ago, at a handover.'), R('kosa_visit', 'Tegnap este… röviden. Fél tizenegy körül.', 'Last night… briefly. Around half ten.')],
        enemies: [R(null, 'Talán az unokaöccse. Adósságai vannak, és ő örököl. Vagy az a lány – nekem gyanús volt.', 'Perhaps the nephew. He has debts, and he inherits. Or that girl – I always found her suspicious.')],
        forgery: [R(null, 'Hamisítvány? Az én tételeim kifogástalanok. Minden darabhoz tanúsítványt adok.', 'Forgeries? My items are impeccable. I provide a certificate for every piece.'),
          R('kosa_visit', 'Viktor tévedett. Egy kontár szakértőre hallgatott. Ezt akartam megbeszélni vele.', 'Viktor was mistaken. He listened to some amateur expert. That\'s what I wanted to discuss.')],
        cigar: [R(null, 'Igen, szivarozom. Cohibát. Ez bűn?', 'Yes, I smoke cigars. Cohiba. Is that a crime?')],
        gate: [R(null, 'Van kódom, persze, hátulról hozom az árut. De tegnap nem használtam.', 'I have a code, of course – I bring stock in at the back. But I didn\'t use it yesterday.')],
        car: [R(null, 'Egy Volvóm van. Otthon állt, a garázsban.', 'I drive a Volvo. It was at home, in the garage.'), R('kosa_visit', 'Jó, itt parkoltam. És?', 'All right, I parked here. So?')],
        cafe: [R(null, 'Abba a kávézóba? Évek óta nem jártam ott.', 'That café? I haven\'t been there in years.'), R('kosa_cafe', 'Ittam egy konyakot. Ez nem tilos.', 'I had a cognac. That\'s not illegal.')],
        phone: [R(null, 'Nem hívott. Már nem beszéltünk.', 'He didn\'t call. We weren\'t speaking any more.'), R('kosa_visit', 'Felhívott, igen, hogy jöjjek be. Ezért jöttem.', 'He called, yes, asking me to come by. That\'s why I came.')],
        ledger: [R(null, 'Viktor könyvelése nem az én dolgom.', 'Viktor\'s bookkeeping is no business of mine.')],
        weapon: [R(null, 'A bronz ló? Gyönyörű darab, én adtam el neki. Miért kérdezi?', 'The bronze horse? A beautiful piece, I sold it to him. Why do you ask?')],
        money: [R(null, 'Nekem nincs pénzgondom, ha erre céloz.', 'I have no money troubles, if that\'s what you\'re implying.')],
        about_reka: [R(null, 'Az eladólány? Hallottam, hogy hiányoznak dolgok a boltból…', 'The shop girl? I heard things had gone missing from the shop…')],
        about_tamas: [R(null, 'Tamás? Mindig pénzt akart. Kérdezze őt.', 'Tamás? Always wanting money. Ask him.')],
        bye: [R(null, 'Viszontlátásra.', 'Good day.')]
      },
      show: {
        e6: R(null, '…Rendben. Arra jártam, megittam egy konyakot. Elfelejtettem. Az ember korában ez előfordul.', '…Very well. I was passing and had a cognac. I forgot. At my age these things happen.', { flags: ['kosa_cafe'], facts: ['f_paid'], contra: 'kosa' }),
        e7: R('kosa_cafe', 'Jó, itt parkoltam. Viktor felhívott, hogy jöjjek be. Bementem hátul, beszéltünk, és ÉLT, amikor eljöttem.', 'All right, I parked here. Viktor called me to come by. I went in through the back, we talked, and he was ALIVE when I left.', { flags: ['kosa_visit'], facts: ['f_park'] }),
        e9: R('kosa_cafe', 'A hármas kód… igen, az enyém. Bementem hozzá. Beszéltünk. Élt, amikor eljöttem!', 'Code three… yes, it\'s mine. I went in. We talked. He was alive when I left!', { flags: ['kosa_visit'], facts: ['f_gate_in', 'f_gate_out'] }),
        e3: R('kosa_visit', '…„Kedves E.”… Nem mondok többet. Ügyvédet kérek.', '…"Dear E."… I won\'t say anything more. I want a lawyer.', { flags: ['kosa_broken'] }),
        e8: R('kosa_visit', '(Hosszan nézi a lapot. Elsápad.) Ez… ez semmit nem bizonyít. Ügyvédet kérek.', '(He stares at the page for a long time. He goes pale.) This… this proves nothing. I want a lawyer.', { flags: ['kosa_broken'] }),
        e5: R(null, 'Cohiba. Sokan szívják. Ez semmit nem bizonyít.', 'Cohiba. Plenty of people smoke them. That proves nothing.'),
        e1: R(null, 'Az én egykori darabom. Szomorú, hogy így végezte.', 'One of my former pieces. Sad that it ended up like this.')
      },
      locked: { e7: R(null, 'Egy parkolójegy? Nem az én dolgom, kinek a kocsija ez.', 'A parking ticket? Whose car that is has nothing to do with me.'),
        e9: R(null, 'Bárki ismerheti a kódot. Én otthon voltam.', 'Anyone could know the code. I was at home.'),
        e3: R(null, 'Égett papír. Mit vár, mit mondjak?', 'Burnt paper. What do you expect me to say?'),
        e8: R(null, 'Egy gyűrött papír a szemétből. Komolyan?', 'A crumpled paper from the bin. Seriously?') }
    },
    gergo: {
      intro: R(null, 'Jó napot! Hallottam, mi történt. Én tegnap este műszakban voltam.', 'Hello! I heard what happened. I was on shift last night.'),
      fallback: [R(null, 'Hát, erről nem tudok semmit.', 'Well, I don\'t know anything about that.'), R(null, 'Kérdezzen inkább arról, mit láttam este.', 'Ask me what I saw last night instead.')],
      a: {
        greet: [R(null, 'Szia! Gergő vagyok. Kér egy kávét?', 'Hi! I\'m Gergő. Want a coffee?')],
        alibi: [R(null, 'Délután négytől éjfélig dolgoztam, végig itt.', 'I worked from four until midnight, here the whole time.')],
        lastseen: [R(null, 'Halász urat? Kilenc körül láttam a bolt ablakában, valakivel kiabált.', 'Mr Halász? Around nine I saw him in the shop window, shouting at someone.')],
        about_tamas: [R(null, 'Egy fiatalabb srác kilenckor bement a boltba, negyed tízkor kiviharzott, és a körút felé rohant.', 'A younger guy went into the shop at nine, stormed out at quarter past and ran towards the boulevard.', { facts: ['f_tamas_in', 'f_tamas_out'], flags: ['saw_tamas'] })],
        about_kosa: [R(null, 'Egy ősz, elegáns úr tíz körül leült a négyes asztalhoz. Szivarozott, espressót és konyakot ivott, negyed tizenegy előtt fizetett.', 'A grey-haired, elegant man sat at table four around ten. Smoked a cigar, had an espresso and a cognac, paid just before quarter past ten.', { flags: ['saw_cigarman'] })],
        cigar: [R(null, 'Egy ősz úr szivarozott a teraszon, tíz körül. Nem a kávézó felé, hanem az udvari kapu felé ment el.', 'A grey-haired man smoked a cigar on the terrace around ten. He didn\'t leave down the street – he went towards the courtyard gate.', { flags: ['saw_cigarman'] })],
        car: [R(null, 'Tizenegy előtt pár perccel ugyanaz a szivaros úr sietve beszállt egy sötét Volvóba, és elhajtott.', 'A few minutes before eleven the same cigar man hurried into a dark Volvo and drove off.', { facts: ['f_gate_out'] })],
        gate: [R(null, 'Fél tizenegy körül láttam, hogy a szivaros úr beüt egy kódot a kapunál és bemegy.', 'Around half ten I saw the cigar man punch in a code at the gate and go in.')],
        about_reka: [R(null, 'Réka? Néha itt kávézik. Tegnap este nem láttam.', 'Réka? She sometimes has coffee here. I didn\'t see her last night.')],
        enemies: [R(null, 'Nem tudom. De az a szivaros úr nagyon idegesnek tűnt, folyton az óráját nézte.', 'No idea. But that cigar man looked very nervous, kept checking his watch.')],
        cafe: [R(null, 'Csendes este volt. Kevés vendég: pár turista, és az a szivaros úr a négyes asztalnál.', 'Quiet night. Few guests: some tourists, and that cigar man at table four.')],
        victim: [R(null, 'Halász úr minden reggel itt itta a kávéját. Rendes ember volt.', 'Mr Halász had his coffee here every morning. A decent man.')],
        bye: [R(null, 'Ha eszembe jut még valami, szólok!', 'If I remember anything else, I\'ll let you know!')]
      },
      show: {
        e6: R(null, 'Igen, ez a négyes asztal blokkja. Most, hogy mondja… ez Kósa úr volt, régen törzsvendég volt.', 'Yes, that\'s the table four receipt. Now you mention it… that was Mr Kósa, he used to be a regular.', { flags: ['gergo_id_kosa'] }),
        e5: R(null, 'Ugyanilyen szivart szívott a négyes asztalnál ülő úr.', 'The man at table four smoked exactly that kind of cigar.')
      }
    }
  };

  function pick(list, flags) { let r = null; for (const v of list) if (!v.cond || flags[v.cond]) r = v; return r || list[0]; }
  window.DIALOGUE = {
    norm, match,
    intro(pid) { return PEOPLE[pid].intro; },
    ask(pid, text, flags, turn) {
      const P = PEOPLE[pid];
      for (const k of match(text)) if (P.a[k]) return pick(P.a[k], flags);
      return P.fallback[turn % P.fallback.length];
    },
    show(pid, eid, flags) {
      const P = PEOPLE[pid];
      const s = P.show[eid];
      if (s && (!s.cond || flags[s.cond])) return s;
      if (P.locked && P.locked[eid]) return P.locked[eid];
      return R(null, 'Ezt miért mutatja nekem? Nem tudok róla semmit.', 'Why are you showing me this? I know nothing about it.');
    },
    suggestions: {
      hu: ['Hol volt tegnap este?', 'Mikor látta utoljára Halász urat?', 'Ki akarhatta a halálát?', 'Mit tud Kósa doktorról?', 'Van kódja az udvari kapuhoz?', 'Dohányzik?'],
      en: ['Where were you last night?', 'When did you last see Mr Halász?', 'Who would want him dead?', 'What do you know about Dr Kósa?', 'Do you have a gate code?', 'Do you smoke?']
    }
  };
})();
