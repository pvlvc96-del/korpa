// Kategorije – redosled je otprilike redosled kretanja kroz prodavnicu.
// Slobodno menjaj nazive, redosled i dodaj nove proizvode.
export const CATEGORIES = [
  { id: 'voce',        emoji: '🍎', name: 'Voće' },
  { id: 'povrce',      emoji: '🥦', name: 'Povrće' },
  { id: 'pekara',      emoji: '🍞', name: 'Hleb i pekara' },
  { id: 'mlecni',      emoji: '🥛', name: 'Mlečni proizvodi i jaja' },
  { id: 'piletina',    emoji: '🍗', name: 'Piletina i živina' },
  { id: 'svinjsko',    emoji: '🐖', name: 'Svinjsko meso' },
  { id: 'junece',      emoji: '🐄', name: 'Juneće i teleće meso' },
  { id: 'rostilj',     emoji: '🍖', name: 'Mleveno, roštilj i ostalo meso' },
  { id: 'suhomesnato', emoji: '🥓', name: 'Suhomesnato i delikatesi' },
  { id: 'riba',        emoji: '🐟', name: 'Riba i plodovi mora' },
  { id: 'smrznuto',    emoji: '🧊', name: 'Smrznuto' },
  { id: 'testenine',   emoji: '🍝', name: 'Testenina, pirinač i žitarice' },
  { id: 'brasno',      emoji: '🧁', name: 'Brašno, šećer i za kolače' },
  { id: 'konzerve',    emoji: '🥫', name: 'Konzerve, tegle i zimnica' },
  { id: 'zacini',      emoji: '🧂', name: 'Ulje, začini i dodaci' },
  { id: 'dorucak',     emoji: '🍯', name: 'Doručak i namazi' },
  { id: 'slatkisi',    emoji: '🍫', name: 'Slatkiši i grickalice' },
  { id: 'kafa',        emoji: '☕', name: 'Kafa i čaj' },
  { id: 'pice',        emoji: '🧃', name: 'Voda i sokovi' },
  { id: 'alkohol',     emoji: '🍺', name: 'Pivo, vino i žestoka pića' },
  { id: 'hemija',      emoji: '🧽', name: 'Kućna hemija' },
  { id: 'higijena',    emoji: '🧴', name: 'Lična higijena i kozmetika' },
  { id: 'bebe',        emoji: '👶', name: 'Za bebe' },
  { id: 'ljubimci',    emoji: '🐾', name: 'Kućni ljubimci' },
  { id: 'apoteka',     emoji: '💊', name: 'Apoteka' },
  { id: 'kuca',        emoji: '🏠', name: 'Za kuću' },
  { id: 'ostalo',      emoji: '📦', name: 'Ostalo' },
];

export const CATALOG = {
  voce: ['Jabuke', 'Kruške', 'Banane', 'Pomorandže', 'Mandarine', 'Limun', 'Grejpfrut', 'Kivi', 'Grožđe',
    'Jagode', 'Maline', 'Borovnice', 'Kupine', 'Višnje', 'Trešnje', 'Šljive', 'Kajsije', 'Breskve', 'Nektarine',
    'Lubenica', 'Dinja', 'Ananas', 'Mango', 'Avokado', 'Nar', 'Smokve', 'Dunje', 'Limeta', 'Urme', 'Kokos'],

  povrce: ['Krompir', 'Mladi krompir', 'Crni luk', 'Beli luk', 'Mladi luk', 'Praziluk', 'Šargarepa', 'Paradajz',
    'Čeri paradajz', 'Krastavac', 'Kornišoni', 'Paprika', 'Babura', 'Ljuta paprika', 'Kupus', 'Kelj', 'Karfiol',
    'Brokoli', 'Tikvice', 'Plavi patlidžan', 'Spanać', 'Blitva', 'Zelena salata', 'Rukola', 'Zelena salata Ajsberg',
    'Rotkvice', 'Cvekla', 'Celer', 'Peršun', 'Mirođija', 'Bosiljak', 'Pečurke', 'Šampinjoni', 'Bukovače',
    'Kukuruz šećerac', 'Boranija', 'Grašak', 'Pasulj', 'Prokelj', 'Đumbir', 'Bundeva', 'Batat', 'Paštrnak',
    'Keleraba', 'Crveni kupus', 'Ren'],

  pekara: ['Hleb', 'Beli hleb', 'Polubeli hleb', 'Integralni hleb', 'Raženi hleb', 'Tost hleb', 'Kifle',
    'Pecivo', 'Kajzerice', 'Pogačice', 'Lepinje', 'Burek', 'Đevrek', 'Perece', 'Kroasan', 'Projara',
    'Kore za pitu', 'Tortilje', 'Prezle', 'Dvopek', 'Hamburger zemičke', 'Hot-dog zemičke', 'Baget'],

  mlecni: ['Mleko', 'Dugotrajno mleko', 'Sveže mleko', 'Jogurt', 'Kiselo mleko', 'Kefir', 'Pavlaka',
    'Kisela pavlaka', 'Slatka pavlaka', 'Pavlaka za kuvanje', 'Kajmak', 'Sir', 'Mladi sir', 'Beli sir', 'Feta sir',
    'Krem sir', 'Sitni sir', 'Gauda', 'Trapist', 'Edamer', 'Kačkavalj', 'Parmezan', 'Mocarela', 'Sir za tost',
    'Topljeni sir', 'Ementaler', 'Puter', 'Margarin', 'Jaja', 'Čokoladno mleko', 'Voćni jogurt', 'Puding',
    'Grčki jogurt', 'Surutka', 'Biljno mleko', 'Ovseno mleko', 'Sojino mleko', 'Mleko bez laktoze'],

  piletina: ['Pileće belo meso', 'Pileći file', 'Pileći bataci', 'Pileći karabataci', 'Pileća krilca',
    'Celo pile', 'Pileća džigerica', 'Pileća srca', 'Pileći ražnjići', 'Pileće mleveno meso', 'Ćureće meso',
    'Ćureći file', 'Pačije meso', 'Pohovani pileći štapići', 'Pileći batak i karabatak'],

  svinjsko: ['Svinjski vrat', 'Svinjski but', 'Svinjska plećka', 'Svinjski kare', 'Svinjski file',
    'Svinjska rebra', 'Svinjske krmenadle', 'Svinjski kotleti', 'Svinjska šnicla', 'Svinjski ražnjići',
    'Svinjska džigerica', 'Slanina sveža', 'Svinjsko mleveno meso', 'Svinjske kobasice', 'Svinjska kolenica',
    'Svinjski buncek', 'Mast'],

  junece: ['Junetina', 'Juneći but', 'Juneća plećka', 'Juneći biftek', 'Juneći ramstek', 'Juneća rebra',
    'Juneće meso za supu', 'Juneći gulaš', 'Juneće mleveno meso', 'Junetina sa kostima', 'Teletina',
    'Teleće šnicle', 'Teleći kotleti', 'Teleća rebra', 'Juneći jezik'],

  rostilj: ['Mleveno meso', 'Mešano mleveno meso', 'Ćevapi', 'Pljeskavice', 'Vešalica', 'Kobasice za roštilj',
    'Roštiljske kobasice', 'Jagnjetina', 'Jaretina', 'Gurmanska pljeskavica', 'Punjena pljeskavica',
    'Mešano meso', 'Dimljena rebra', 'Kotlet za roštilj', 'Uštipci'],

  suhomesnato: ['Pršuta', 'Kulen', 'Sudžuk', 'Čajna kobasica', 'Pečenica', 'Šunka', 'Šunka u omotaču',
    'Pileća prsa (narezak)', 'Ćureća prsa (narezak)', 'Pileća šunka', 'Salama', 'Pariska salama',
    'Zimska salama', 'Kranjska kobasica', 'Viršle', 'Pileće viršle', 'Slanina', 'Suva slanina', 'Dimljena slanina',
    'Čvarci', 'Pašteta', 'Mortadela', 'Suvi vrat', 'Dimljeni vrat', 'Kobasice', 'Suvo meso',
    'Pečenica narezak'],

  riba: ['Riba', 'Oslić', 'Skuša', 'Pastrmka', 'Šaran', 'Som', 'Losos', 'Tuna', 'Sardine', 'Brancin',
    'Orada', 'Lignje', 'Škampi', 'Kozice', 'Dagnje', 'Riblji štapići', 'Bakalar', 'Inćuni', 'Dimljeni losos',
    'Smuđ', 'Hobotnica'],

  smrznuto: ['Smrznuti grašak', 'Smrznuto povrće', 'Mešano povrće', 'Pomfrit', 'Smrznuta pica', 'Sladoled',
    'Smrznuto voće', 'Smrznute maline', 'Smrznuti spanać', 'Smrznuta boranija', 'Lisnato testo',
    'Smrznuti burek', 'Smrznuti pohovani kačkavalj', 'Smrznuti krompir kroketi', 'Led', 'Smrznute palačinke',
    'Smrznuti njoke'],

  testenine: ['Špagete', 'Makarone', 'Penne', 'Fusilli', 'Farfale', 'Tagliatelle', 'Lazanje kore', 'Rezanci',
    'Fide', 'Testenina za supu', 'Pirinač', 'Integralni pirinač', 'Basmati pirinač', 'Rižoto pirinač',
    'Kus-kus', 'Bulgur', 'Ovsene pahuljice', 'Kukuruzni griz', 'Palenta', 'Griz', 'Heljda', 'Proso',
    'Kinoa', 'Sočivo', 'Leblebija', 'Pasulj tetovac', 'Beli pasulj', 'Crveni pasulj', 'Njoke', 'Tortelini',
    'Kroketi', 'Pire u kesici'],

  brasno: ['Brašno', 'Brašno T-400', 'Brašno T-500', 'Integralno brašno', 'Kukuruzno brašno', 'Heljdino brašno',
    'Šećer', 'Šećer u prahu', 'Smeđi šećer', 'Vanilin šećer', 'Prašak za pecivo', 'Sveži kvasac',
    'Suvi kvasac', 'Soda bikarbona', 'Kakao', 'Čokolada za kuvanje', 'Mlevena plazma', 'Mleveni orasi',
    'Orasi', 'Lešnici', 'Bademi', 'Suvo grožđe', 'Kokosovo brašno', 'Mak', 'Cimet', 'Gustin', 'Želatin',
    'Šlag u prahu', 'Šlag pena', 'Preliv za tortu', 'Mrvice za kolače', 'Čokoladne mrvice', 'Petit beurre keks',
    'Mlevene plazma keks', 'Puding u prahu', 'Kandirano voće', 'Aroma rum', 'Limuntus'],

  konzerve: ['Paradajz pire', 'Pelat', 'Sok od paradajza', 'Kečap', 'Ajvar', 'Ljutenica', 'Kiseli krastavci',
    'Kisela paprika', 'Turšija', 'Kiseli kupus', 'Masline', 'Zeleni grašak (konzerva)', 'Kukuruz (konzerva)',
    'Pasulj (konzerva)', 'Tunjevina', 'Sardina (konzerva)', 'Mesni narezak', 'Pašteta u konzervi', 'Gotova jela',
    'Džem', 'Slatko', 'Kompot', 'Pekmez', 'Leča u konzervi', 'Pečurke (tegla)', 'Kapar'],

  zacini: ['Ulje', 'Suncokretovo ulje', 'Maslinovo ulje', 'Sirće', 'Jabukovo sirće', 'Aceto balsamico', 'So',
    'Morska so', 'Biber', 'Biber u zrnu', 'Aleva paprika', 'Ljuta aleva paprika', 'Vegeta', 'Začin C',
    'Supa u kocki', 'Lovorov list', 'Origano', 'Bosiljak (začin)', 'Majoran', 'Timijan', 'Ruzmarin',
    'Kim', 'Muskatni oraščić', 'Karanfilić', 'Curry', 'Kurkuma', 'Čili', 'Beli luk u prahu', 'Senf', 'Majonez',
    'Tartar sos', 'Sos za roštilj', 'Soja sos', 'Kečap ljuti', 'Pesto', 'Sos za testeninu', 'Supa iz kesice',
    'Čorba iz kesice', 'Kokosovo mleko', 'Krem za salatu'],

  dorucak: ['Med', 'Eurokrem', 'Nutela', 'Kikiriki puter', 'Džem od kajsije', 'Džem od šljive', 'Pekmez od šljiva',
    'Musli', 'Kornfleks', 'Žitarice za doručak', 'Granola', 'Kakao napitak', 'Namaz', 'Topljeni sir namaz',
    'Urnebes', 'Humus', 'Tahini', 'Halva', 'Ovsena kaša'],

  slatkisi: ['Čokolada', 'Mlečna čokolada', 'Crna čokolada', 'Bombonjera', 'Keks', 'Plazma keks', 'Napolitanke',
    'Kremanski kolač', 'Bombone', 'Žvake', 'Lizalice', 'Gumene bombone', 'Smoki', 'Čips', 'Flips', 'Kokice',
    'Štapići', 'Perece slane', 'Kreker', 'Grisini', 'Kikiriki', 'Pistaći', 'Semenke', 'Bundevine semenke',
    'Mešano koštunjavo voće', 'Čokoladice', 'Proteinske pločice', 'Žitne pločice', 'Rolat', 'Kroasan pakovani',
    'Domaćica keks', 'Jaffa keks', 'Medenjaci', 'Rafaelo', 'Ratluk', 'Sladoled kornet'],

  kafa: ['Kafa', 'Turska kafa', 'Mlevena kafa', 'Kafa u zrnu', 'Espreso kapsule', 'Instant kafa', 'Nes kafa',
    'Kapućino', '3u1 kafa', 'Čaj', 'Kamilica', 'Nana', 'Zeleni čaj', 'Crni čaj', 'Voćni čaj', 'Hibiskus čaj',
    'Šipak čaj', 'Ledeni čaj', 'Kafa bez kofeina', 'Mleko za kafu', 'Šećer u kockama'],

  pice: ['Voda', 'Negazirana voda', 'Kisela voda', 'Mineralna voda', 'Sok', 'Sok od pomorandže', 'Sok od jabuke',
    'Multivitamin sok', 'Gusti sok', 'Ceđeni sok', 'Koka-kola', 'Pepsi', 'Fanta', 'Sprajt', 'Gazirani sok',
    'Tonik', 'Energetsko piće', 'Ledeni čaj (flaša)', 'Limunada', 'Sirup', 'Sirup od zove', 'Izotonik',
    'Bezalkoholno pivo'],

  alkohol: ['Pivo', 'Pivo u limenci', 'Pivo u flaši', 'Lager pivo', 'Tamno pivo', 'Radler', 'Vino', 'Belo vino',
    'Crno vino', 'Roze vino', 'Penušavo vino', 'Šampanjac', 'Rakija', 'Šljivovica', 'Lozovača', 'Viljamovka',
    'Dunjevača', 'Vinjak', 'Viski', 'Votka', 'Džin', 'Rum', 'Liker', 'Pelinkovac', 'Gorki list', 'Jegermajster',
    'Travarica', 'Medovača', 'Kuvano vino'],

  hemija: ['Deterdžent za veš', 'Prašak za veš', 'Tečni deterdžent', 'Kapsule za veš', 'Omekšivač',
    'Deterdžent za sudove', 'Tablete za mašinu za sudove', 'So za mašinu za sudove', 'Sjaj za mašinu za sudove',
    'Sredstvo za čišćenje', 'Sredstvo za kupatilo', 'Sredstvo za WC', 'WC osveživač', 'Izbeljivač', 'Varikina',
    'Sredstvo za staklo', 'Sredstvo za pod', 'Odmašćivač', 'Antikamenac', 'Sunđeri', 'Žica za sudove',
    'Krpe', 'Mikrofiber krpe', 'Rukavice', 'Kese za smeće', 'Kese za zamrzivač', 'Alu folija', 'Prijanjajuća folija',
    'Papir za pečenje', 'Papirni ubrusi', 'Toalet papir', 'Salvete', 'Maramice', 'Vlažne maramice',
    'Osveživač prostora', 'Sprej protiv insekata', 'Odstranjivač fleka', 'Sredstvo za nameštaj', 'Šibice',
    'Upaljač', 'Sijalica', 'Baterije'],

  higijena: ['Šampon', 'Regenerator', 'Sapun', 'Tečni sapun', 'Gel za tuširanje', 'Pasta za zube',
    'Četkica za zube', 'Konac za zube', 'Tečnost za ispiranje usta', 'Dezodorans', 'Pena za brijanje',
    'Gel za brijanje', 'Brijači', 'Žileti', 'After shave', 'Krema za lice', 'Krema za ruke', 'Losion za telo',
    'Krema za sunčanje', 'Vata', 'Štapići za uši', 'Higijenski ulošci', 'Dnevni ulošci', 'Tamponi',
    'Odstranjivač laka', 'Lak za kosu', 'Gel za kosu', 'Farba za kosu', 'Balzam za usne', 'Micelarna voda',
    'Maramice za skidanje šminke', 'Parfem', 'Kupka'],

  bebe: ['Pelene', 'Vlažne maramice za bebe', 'Adaptirano mleko', 'Kašica', 'Dečiji keks', 'Bebi šampon',
    'Bebi krema', 'Bebi ulje', 'Puder za bebe', 'Bočica', 'Cucla', 'Pelene gaćice', 'Voćni pire za bebe',
    'Instant kaša za bebe', 'Čaj za bebe'],

  ljubimci: ['Hrana za pse', 'Granule za pse', 'Konzerva za pse', 'Poslastice za pse', 'Hrana za mačke',
    'Granule za mačke', 'Konzerva za mačke', 'Pesak za mačke', 'Hrana za ptice', 'Hrana za ribice',
    'Kesice za izmet'],

  apoteka: ['Brufen', 'Paracetamol', 'Kafetin', 'Aspirin', 'Flasteri', 'Zavoj', 'Alkohol (medicinski)',
    'Hidrogen', 'Toplomer', 'Vitamin C', 'Vitamin D', 'Magnezijum', 'Multivitamini', 'Sprej za nos',
    'Pastile za grlo', 'Probiotik', 'Kapi za oči', 'Sirup za kašalj', 'Test za trudnoću', 'Krema protiv komaraca'],

  kuca: ['Sveće', 'Čačkalice', 'Slamčice', 'Plastične čaše', 'Papirni tanjiri', 'Ugalj za roštilj',
    'Podpaljivač', 'Lepak', 'Selotejp', 'Kese za kupovinu', 'Kese za sendviče', 'Muštikle', 'Cveće', 'Zemlja za cveće'],

  ostalo: [],
};
