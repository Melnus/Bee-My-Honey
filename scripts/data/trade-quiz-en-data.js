// ==========================================
// 職能ライセンスの試験問題(英語) / Trade License Quiz Data (English)
// ------------------------------------------
// trade-quiz-data.js(日本語)と同じ並び・同じ形。各問は [question, correct, wrong1, wrong2, wrong3]。
// 問題の順番と選択肢の数は日本語版と必ず同じにする(dev/check/check_trade_license.mjs が検査する)。
// 内容は、その職業にまつわる現実の雑学。世界中の人が遊ぶので、日本だけの話題(日本の慣習・ことわざ・地名など)は使わない。
// ==========================================
export const TRADE_QUIZ_EN = {
  beekeeper: [
    ["About how much honey does a single worker bee make in her whole life?","About 1/12 of a teaspoon","1 teaspoon","1 tablespoon","A cup"],
    ["How many queen bees does a normal honeybee colony have?","One","Two","Ten","One hundred"],
    ["What do honeybees do to tell nestmates the direction and distance of flowers?","The waggle dance (figure-eight dance)","Compare the loudness of their buzzing","Tap each other's antennae","Line up at the hive entrance"],
    ["What sex are worker honeybees?","Female","Male","Both male and female","Undetermined"],
    ["What is the main job of male honeybees (drones)?","Mating with a queen","Collecting nectar","Guarding the hive","Caring for the larvae"],
    ["What is the main component of honey?","Sugars (glucose and fructose)","Fats","Proteins","Dietary fiber"],
    ["Why does honey almost never spoil?","It is high in sugar and low in water","It contains alcohol","It is very salty","It is completely sealed from air"],
    ["Why should honey not be given to babies under one year old?","Risk of infant botulism","It is so sweet it dissolves teeth","It contains caffeine","It always causes pollen allergy"],
    ["What tool puffs smoke to calm bees when inspecting a hive?","A smoker","A sprayer","A fan","A gas burner"],
    ["What plant process do honeybees help by carrying pollen?","Pollination","Photosynthesis","Germination","Respiration"]
  ],
  dairy: [
    ["Which dairy cattle breed is the most widely raised in the world?","Holstein","Angus","Hereford","Charolais"],
    ["How many stomach compartments does a cow have?","Four","One","Two","Three"],
    ["Which part of milk is gathered to make butter?","The fat (cream)","The protein","The lactose","The minerals"],
    ["Which enzyme is used to curdle milk in cheesemaking?","Rennet","Amylase","Cellulase","Lactase"],
    ["About how long is a pig's pregnancy?","About 114 days","About 40 days","About 200 days","About 300 days"],
    ["Which cut of pork is bacon mainly made from?","Belly","Loin","Tenderloin","Leg"],
    ["Why do pigs wallow in mud?","To cool down and keep off insects and mites","To sharpen their tusks","To keep warm","Because they have no water"],
    ["Which wild bird is the ancestor of the chicken?","The red junglefowl","The ptarmigan","The collared dove","The crane"],
    ["What is the air pocket at the rounded end of an egg called?","The air cell","The chalaza","The yolk","The germinal disc"],
    ["About how long does a hen take to lay one egg?","About 24 to 26 hours","About 1 hour","About 12 hours","About 3 days"]
  ],
  farmer: [
    ["Which cereal grain is produced in the largest quantity worldwide?","Maize (corn)","Rice","Wheat","Barley"],
    ["What is it called when you rotate the crops grown in the same field?","Crop rotation","Continuous cropping","Mixed cropping","Thinning"],
    ["What is it called when growing the same crop in the same field year after year causes disease and poor growth?","Continuous-cropping injury","Rotation injury","Cold damage","Salt damage"],
    ["What are the three main plant nutrients in fertilizer?","Nitrogen, phosphorus, potassium","Nitrogen, iron, calcium","Phosphorus, copper, magnesium","Potassium, zinc, sulfur"],
    ["Which toxin is found in potato sprouts and green skin?","Solanine","Caffeine","Nicotine","Allicin"],
    ["Where did the tomato originate?","The Andes of South America","Northern Europe","East Asia","Australia"],
    ["In rice farming, what is it called when the paddy is drained and dried partway through the growing season?","Mid-season drainage","Puddling","Transplanting","Threshing"],
    ["What do we call vegetables like daikon, carrots and burdock, where the part we eat grows underground?","Root vegetables","Leafy vegetables","Fruit vegetables","Legumes"],
    ["What is \"green manure\"?","A crop grown and then plowed back into the soil as fertilizer","A green-colored chemical fertilizer","Ash from burned dry leaves","Liquid fertilizer from seaweed"],
    ["What is commonly applied when field soil turns acidic in a rainy region?","Lime","Sugar","Table salt","Vinegar"]
  ],
  woodworker: [
    ["What is the technique of joining pieces of wood together with little or no nails?","Joinery","Welding","Riveting","Casting"],
    ["Which tree species grows the tallest in the world?","Coast redwood (sequoia)","Baobab","Oak","Palm"],
    ["What can tree rings tell you?","The tree's age and the conditions it grew in","Only the tree's weight","Only the elevation where it grew","How much sugar the tree contains"],
    ["Which of these is a conifer?","Pine","Maple","Birch","Oak"],
    ["Which wood is often used for the top of violins and guitars?","Spruce","Rubber tree","Palm","Bamboo"],
    ["What is the main reason wood is dried before use?","To prevent warping, cracking and distortion","To darken its color","To make it heavier","To remove its scent"],
    ["What is a hand plane for?","Shaving a thin layer off to make wood surfaces flat","Drilling holes in wood","Cutting wood apart","Driving nails into wood"],
    ["Which type of saw cuts on the pull stroke?","A Japanese-style pull saw","A Western push saw","A chainsaw","A circular saw"],
    ["Which way of cutting wood gives straight, parallel grain lines?","Quarter-sawn","Flat-sawn","Knot-cut","Swirl-cut"],
    ["Which very light wood is often used to make models?","Balsa","Ebony","Ironwood","Rosewood"]
  ],
  armorer: [
    ["What was the Roman legionary's segmented armor (lorica segmentata) mainly made of?","Iron strips","Bronze chain","Leather only","Wood"],
    ["Which piece of medieval European armor protects the neck?","The gorget","The gauntlet","The greave","The pauldron"],
    ["Which piece of medieval European armor is the glove that protects the hand?","The gauntlet","The greave","The visor","The cuirass"],
    ["Which armor is made of many small linked iron rings?","Chainmail","Plate armor","Leather armor","Cloth armor"],
    ["Steel is mainly an alloy of iron and what?","Carbon","Copper","Zinc","Gold"],
    ["What is it called to heat steel and cool it quickly in water or oil to make it hard?","Quenching","Annealing","Polishing","Casting"],
    ["What happens to steel as its carbon content rises?","It gets harder but more brittle","It gets softer","It stops being magnetic","It gets lighter"],
    ["What was the large round shield carried by ancient Greek hoplites?","The aspis (hoplon)","The scutum","The kite shield","The buckler"],
    ["When did full plate armor covering the whole body develop?","Late Middle Ages to Renaissance (14th–16th century)","Ancient Greece","The Jomon period","The 19th century"],
    ["What is the padded garment worn under metal armor to cushion blows?","The gambeson","A cloak","A robe","A blanket"]
  ],
  fisherman: [
    ["Which warm current flows across the North Atlantic and softens Europe's climate?","The Gulf Stream","The Peru Current","The Benguela Current","The Canary Current"],
    ["What is the boundary where a warm and a cold current meet, often a good fishing ground?","A tide line (shiome)","A cape","A tidal flat","A deep pool"],
    ["Which fishing method sets nets along fish routes and traps the fish that swim in?","Set-net fishing","Pole-and-line fishing","Bottom trawling","Free-diving"],
    ["What does a fish finder use to locate schools of fish?","Ultrasound","Infrared","Magnetism","Radiation"],
    ["Many tuna are said to die if they stop swimming. Why?","They breathe by swimming with their mouths open","Their body temperature would drop","Food would stop coming","They would float up when asleep"],
    ["Which fish returns to its birth river to spawn?","Salmon","Tuna","Sea bream","Mackerel"],
    ["Where do European eels travel to spawn?","The Sargasso Sea","The Mediterranean","The North Sea","The Baltic Sea"],
    ["What is the largest fish in the world?","The whale shark","The great white shark","The ocean sunfish","The giant squid"],
    ["Which small bone in a fish's head is used to estimate its age?","The otolith","The backbone","The gills","The teeth"],
    ["A ship's speed of one \"knot\" is how far per hour?","One nautical mile","One kilometer","One statute mile","One league"]
  ],
  fletcher: [
    ["What is the feather part at the back of an arrow called?","Fletching","Nock","Shaft","Point"],
    ["What is the notch at the back of an arrow that fits on the string?","The nock","The fletching","The shaft","The head"],
    ["What is the container for carrying arrows called?","A quiver","A holster","A scabbard","A saddlebag"],
    ["Which materials are common for the shafts of modern target arrows?","Carbon and aluminum","Glass","Stone","Lead"],
    ["What did the legendary archer William Tell shoot from his son's head?","An apple","A pear","An egg","A ball"],
    ["What does Cupid's arrow cause in Roman myth?","Love","Anger","Sleepiness","Hunger"],
    ["What does the proverb \"Time flies like an arrow\" mean?","Time passes very quickly","Effort is always rewarded","Master archers never miss","Arrows always fly straight"],
    ["Which battle of 1415 did English longbowmen help win?","The Battle of Agincourt","The Battle of Hastings","The Battle of Waterloo","The Battle of Trafalgar"],
    ["In Olympic (recurve) archery, how far is the target outdoors?","70 meters","20 meters","30 meters","150 meters"],
    ["What is the skill of shooting a bow from horseback generally called?","Horse archery","Jousting","Horse racing","Polo"]
  ],
  shepherd: [
    ["Which sheep breed is known for very fine, soft, high-quality wool?","Merino","Suffolk","Jersey","Angus"],
    ["What is \"lamb\" as a kind of meat?","Meat from a sheep up to about a year old","Meat from a grown sheep","Goat meat","Processed sheep meat"],
    ["In which season is sheep shearing most commonly done?","Spring","Midwinter","Autumn","The end of the rainy season"],
    ["What natural grease is found in sheep's wool?","Lanolin","Glycerin","Petroleum jelly","Ceramide"],
    ["Which dog breed is world-famous as a sheepdog?","Border Collie","Chihuahua","Shiba Inu","Bulldog"],
    ["What shape is a sheep's pupil?","A horizontal rectangle","Round","Vertical slit","Star-shaped"],
    ["Which animal family do sheep belong to?","Bovidae (cattle family)","Cervidae (deer family)","Equidae (horse family)","Canidae (dog family)"],
    ["Which book is the origin of the phrase \"lost sheep\"?","The Bible","The Analects","The Manyoshu","The Kojiki"],
    ["Why do wool sweaters shrink easily in the wash?","The scales on the fibers tangle together","The thread dissolves in water","The dye runs out","Insects eat it"],
    ["What was the name of the sheep born in 1996, the first mammal cloned from an adult cell?","Dolly","Lucy","Diana","Coco"]
  ],
  mason: [
    ["What is the main component of marble?","Calcium carbonate","Silicon dioxide","Iron oxide","Calcium sulfate"],
    ["Which rock is Mount Rushmore's giant carving cut into?","Granite","Marble","Limestone","Sandstone"],
    ["What is diamond's hardness on the Mohs scale?","10","5","8","12"],
    ["What is the main stone of the Great Pyramid of Giza?","Limestone","Marble","Basalt","Sandstone only"],
    ["What is the method of building stone walls without mortar, just stacked stones?","Dry stone walling","Mortared masonry","Spraying","Casting"],
    ["Ruby and sapphire belong to which mineral?","Corundum","Beryl","Topaz","Diamond"],
    ["What do you get by heating limestone (calcium carbonate) to a high temperature?","Quicklime (calcium oxide)","Table salt","Glass","Iron"],
    ["What do we call the framework that keeps a mine tunnel's roof and walls from collapsing?","Mine timbering (roof supports)","Scaffolding","A watchtower","A raft"],
    ["Which bird did miners once take underground to warn them of poisonous gas?","A canary","A pigeon","A chicken","An eagle"],
    ["Panning for gold separates gold from sand by what difference?","Density (weight)","Color","Taste","Temperature"]
  ],
  cartographer: [
    ["The word \"atlas\" for a book of maps comes from which Greek myth figure who holds up the sky?","Atlas","Heracles","Zeus","Prometheus"],
    ["What is the advantage of the Mercator projection?","Directions are correct, so it suits navigation","All areas are correct","All distances are correct","Both shapes and areas are all correct"],
    ["What is a contour line on a map?","A line joining points of equal height","A line joining points of equal temperature","A line joining points of equal population","A line joining seas of equal depth"],
    ["On a 1:25,000 map, how long is 1 cm on the map in real life?","250 meters","25 meters","2.5 kilometers","25 kilometers"],
    ["On most maps, what is usually drawn in blue?","Water such as rivers and seas","Roads","Forests","Cities"],
    ["Which London district, home of an observatory, is on the prime meridian (0° longitude)?","Greenwich","Cambridge","Oxford","Windsor"],
    ["How many satellites does GPS need to fix a 3D position and the time?","Four or more","One","Two","More than 100"],
    ["Which north does a compass needle point to?","Magnetic north","True north","Grid north","The direction of the sun"],
    ["Which ancient Greek scholar is said to have measured the Earth's size quite accurately?","Eratosthenes","Pythagoras","Archimedes","Hippocrates"],
    ["About how many degrees is the Earth's axis tilted from the perpendicular to its orbital plane?","About 23.4 degrees","About 0 degrees","About 45 degrees","About 90 degrees"]
  ],
  librarian: [
    ["Which American librarian devised the widely used decimal classification system?","Melvil Dewey","Charles Darwin","Thomas Edison","Isaac Newton"],
    ["How many digits does the current ISBN have?","13","8","10","16"],
    ["What is the system that requires publishers to deposit copies with a national library by law?","Legal deposit","A lending system","A donation system","A recall system"],
    ["In which country was the famous ancient Library of Alexandria?","Egypt","Italy","Turkey","India"],
    ["Which library is considered one of the world's largest by holdings?","The Library of Congress (USA)","The British Library","The National Library of France","The Shanghai Library"],
    ["What is a library's \"reference service\"?","Helping users with their research using materials","Delivering books to homes","Selling books cheaply","Repairing books"],
    ["When a book is marked \"not for loan\" (kintaishutsu), what can't you do?","Take it out of the library","Read it in the library","Copy it","Look for it"],
    ["Who put movable-type printing into practical use in Europe?","Gutenberg","Columbus","Da Vinci","Galileo"],
    ["Which Han-dynasty Chinese figure is traditionally credited with improving and spreading paper?","Cai Lun","Confucius","The First Emperor","Sun Tzu"],
    ["What is the code on a book's spine label that shows where it belongs on the shelf?","A call number","A PIN","A postal code","A phone number"]
  ],
  cleric: [
    ["Which is the first book of the Old Testament?","Genesis","Exodus","Psalms","The Gospel of John"],
    ["Who is regarded as the founder of Buddhism?","Gautama Siddhartha (the Buddha)","Confucius","Laozi","Muhammad"],
    ["What is the holy book of Islam?","The Quran","The Vedas","The New Testament","The Tao Te Ching"],
    ["Which Christian holiday celebrates the resurrection of Jesus?","Easter","Christmas","Hanukkah","Ramadan"],
    ["Which is the world's smallest independent state, home of the Pope?","Vatican City","Monaco","San Marino","Liechtenstein"],
    ["How many times a day do Muslims perform the prayer (salat)?","Five","Three","Seven","Ten"],
    ["What is the great pilgrimage to Mecca in Islam called?","Hajj","Ramadan","Diwali","Yom Kippur"],
    ["Which river is sacred in Hinduism?","The Ganges","The Nile","The Yellow River","The Rhine"],
    ["What is the seven-branched candelabrum used in Judaism?","The menorah","The rosary","The censer","Prayer beads"],
    ["Which day of the week is the Jewish Sabbath (Shabbat) basically on?","Saturday","Sunday","Monday","Wednesday"]
  ],
  leatherworker: [
    ["What does it mean to \"tan\" an animal hide?","To treat it so it won't rot and becomes durable, supple leather","To dye the leather","To polish the leather","To sew leather together"],
    ["What is used in vegetable tanning?","Tannins from plants such as bark","Chrome salts","Borax","Iron rust"],
    ["Which layer on the surface of leather is fine-grained and strong?","The grain side","The flesh side","The fat layer","The hair roots"],
    ["What is leather from a very young calf called?","Calf","Lamb","Kip","Nubuck"],
    ["The high-end leather \"cordovan\" comes from which animal?","Horse","Cow","Pig","Crocodile"],
    ["Suede is leather with which side brushed to a nap?","The back (flesh) side","The front (grain) side","The edge","The seam"],
    ["In hand-sewn leatherwork, what is the strong stitch using one thread with a needle on each end?","Saddle stitch","Lock stitch","Chain stitch","Blind stitch"],
    ["What is the finishing step of smoothing and polishing a leather's cut edge?","Edge burnishing","Skiving","Stitching","Embossing"],
    ["What is shaving leather thin to an even thickness called?","Skiving","Pounding","Dyeing","Burning"],
    ["In which country was one of the oldest known leather shoes, about 5,500 years old, found?","Armenia","Egypt","Japan","Brazil"]
  ],
  weaponsmith: [
    ["What was the short, broad sword used by Roman legionaries?","The gladius","The rapier","The scimitar","The cutlass"],
    ["What is the crosspiece between a knight's sword blade and hilt called?","The crossguard","The pommel","The fuller","The tang"],
    ["What is the groove along the center of a sword blade that lightens it called?","The fuller","The crossguard","The pommel","The sheath"],
    ["What is the weighted knob at the end of a sword's hilt called?","The pommel","The fuller","The crossguard","The ricasso"],
    ["Why combine a hard edge and a soft core in a blade?","So it resists breaking and cuts well","To make it lighter","To keep it from rusting","To make it shine gold"],
    ["What is the famous feature of medieval \"Damascus steel\" blades?","Water-like patterns on the surface","A golden shine","They float on water","They don't stick to magnets"],
    ["In Norse myth, what weapon does the thunder god Thor wield?","Mjolnir (a hammer)","Gungnir","Durendal","Gram"],
    ["Which holy sword appears in the legends of King Arthur?","Excalibur","Durendal","Gram","Gungnir"],
    ["Which medieval European weapon has an axe-like blade and a spike on a long shaft?","The halberd","The short sword","The mace","The dagger"],
    ["What do you use to grind a blade back to sharpness?","A whetstone","An anvil","Bellows","A hammer"]
  ],
  toolsmith: [
    ["What is a blacksmith's bellows for?","Blowing air into the forge to strengthen the fire","Cooling iron","Cutting iron","Polishing iron"],
    ["What is the iron block on which hot iron is hammered called?","An anvil","A forge","A quenching trough","A whetstone"],
    ["What is the heat treatment of reheating hardened steel to a lower temperature to reduce brittleness?","Tempering","Baking-on","Welding","Casting"],
    ["Who is the Greek god of the forge?","Hephaestus","Ares","Poseidon","Apollo"],
    ["About what temperature does iron melt at?","About 1,500 °C","About 100 °C","About 500 °C","About 5,000 °C"],
    ["Which German city is world-famous as a town of knives and blades?","Solingen","Munich","Berlin","Hamburg"],
    ["Which name is on the standard of screwdrivers for cross-slot screws?","Phillips","Hex","Torx","Slotted"],
    ["Bronze is an alloy of copper and what?","Tin","Zinc","Lead","Iron"],
    ["What is added to iron to make stainless steel resist rust?","Chromium","Lead","Sulfur","Gold"],
    ["What does the proverb \"Strike while the iron is hot\" (tetsu wa atsui uchi ni ute) mean?","Act or teach while there is motivation or opportunity","Iron melts when heated","Haste always makes waste","Take care of your tools"]
  ]
};
