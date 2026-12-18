/* ---------- Rezeptpaket „Frühstück & Kleine Mahlzeit“ (Dez. 2026) ----------
   Kommt einmalig in eure Rezepte (Merker in config/main → packs.fk1). Löscht ihr später ein Rezept daraus, bleibt es weg.
   Zeile: [Titel, Minuten gesamt, davon Arbeit, Kategorien, Zutaten (mit ; getrennt, „#tk“ = Tiefkühl), Zubereitung, Portionen]
   Regeln: kein Curry, kein Feta, Lachs nur geräuchert. Frühstück höchstens 10 Min. – mit Airfryer bis 15 Min. bei 2–3 Min. Arbeit.
   Kleine Mahlzeit höchstens 10 Min. Arbeit, Ofen oder Airfryer dürfen länger laufen. */
const RPACK = 'fk1';
const RP_FR = [
  ["Toast mit Aufschnitt", 5, 5, "Herzhaft", "4 Scheiben Toast; 1 EL Butter; 4 Scheiben Kochschinken; 4 Scheiben Gouda; 1 Tomate", "Toast goldbraun toasten und dünn mit Butter bestreichen.\nMit Schinken, Käse und Tomatenscheiben belegen."],
  ["Spiegelei auf Toast", 8, 8, "Herzhaft", "4 Eier; 4 Scheiben Toast; 1 TL Butter; Salz; Pfeffer; Schnittlauch", "Butter in einer beschichteten Pfanne bei mittlerer Hitze schmelzen. Eier hineinschlagen und 4–5 Minuten braten, bis das Eiweiß fest ist.\nInzwischen den Toast toasten. Eier salzen, pfeffern, auf den Toast legen und mit Schnittlauch bestreuen."],
  ["Rührei mit Schnittlauch", 7, 7, "Herzhaft,Vegetarisch", "5 Eier; 3 EL Milch; 1 TL Butter; Salz; Pfeffer; Schnittlauch; 2 Scheiben Brot", "Eier mit Milch, Salz und Pfeffer verquirlen.\nButter in einer Pfanne bei mittlerer Hitze schmelzen, die Eier hineingeben und unter langsamem Rühren 3–4 Minuten cremig stocken lassen.\nMit Schnittlauch bestreuen, dazu Brot."],
  ["Rührei mit Speck", 9, 9, "Herzhaft", "5 Eier; 75 g Frühstücksspeck; 2 EL Milch; Pfeffer; 2 Scheiben Brot", "Speck in einer Pfanne ohne Fett 3–4 Minuten knusprig braten.\nEier mit Milch und Pfeffer verquirlen, zum Speck geben und unter Rühren etwa 3 Minuten stocken lassen. Dazu Brot."],
  ["Omelett mit Käse", 8, 8, "Herzhaft,Vegetarisch", "4 Eier; 2 EL Milch; 50 g geriebener Käse; 1 TL Butter; Salz; Pfeffer", "Eier mit Milch, Salz und Pfeffer verquirlen.\nButter in einer Pfanne schmelzen, die Eimasse hineingeben und bei mittlerer Hitze 3 Minuten stocken lassen. Käse auf eine Hälfte streuen, zusammenklappen, noch 1 Minute ziehen lassen und halbieren."],
  ["Käsebrot mit Gurke", 3, 3, "Herzhaft,Vegetarisch", "4 Scheiben Vollkornbrot; 1 EL Butter; 4 Scheiben Gouda; ½ Salatgurke", "Brot mit Butter bestreichen, mit Käse belegen und mit Gurkenscheiben toppen."],
  ["Brötchen mit Frischkäse und Räucherlachs", 4, 4, "Herzhaft,Fisch", "2 Brötchen; 50 g Frischkäse; 100 g Räucherlachs; ¼ Salatgurke; Dill", "Brötchen aufschneiden, mit Frischkäse bestreichen und mit Räucherlachs, Gurkenscheiben und etwas Dill belegen."],
  ["Avocado-Toast mit Spiegelei", 10, 10, "Herzhaft,Vegetarisch", "4 Scheiben Toast; 1 Avocado; 2 Eier; 1 TL Zitronensaft; Salz; Pfeffer; Chiliflocken", "Toast toasten. Avocado mit Zitronensaft, Salz und Pfeffer zerdrücken und auf den Toast streichen.\nEier in einer Pfanne etwa 4 Minuten braten und auf den Avocado-Toast legen. Nach Belieben mit Chiliflocken würzen."],
  ["Quarkbrot mit Radieschen", 5, 5, "Herzhaft,Vegetarisch", "4 Scheiben Vollkornbrot; 200 g Kräuterquark; 6 Radieschen; Schnittlauch; Salz; Pfeffer", "Brot dick mit Kräuterquark bestreichen, mit Radieschenscheiben belegen, salzen, pfeffern und mit Schnittlauch bestreuen."],
  ["Hüttenkäse-Brot mit Tomate", 4, 4, "Herzhaft,Fitness", "4 Scheiben Vollkornbrot; 200 g Hüttenkäse; 2 Tomaten; Salz; Pfeffer; Basilikum", "Brot mit Hüttenkäse bestreichen, mit Tomatenscheiben belegen, salzen, pfeffern und mit Basilikum garnieren."],
  ["Bagel mit Frischkäse und Schinken", 5, 5, "Herzhaft", "2 Bagels; 60 g Frischkäse; 4 Scheiben Kochschinken; 1 Handvoll Rucola", "Bagels aufschneiden und kurz toasten. Mit Frischkäse bestreichen und mit Schinken und Rucola belegen."],
  ["Brötchen mit Wiener Würstchen", 6, 6, "Herzhaft", "4 Wiener Würstchen; 2 Brötchen; Senf", "Würstchen in heißem, nicht mehr kochendem Wasser 4–5 Minuten ziehen lassen. Mit Brötchen und Senf servieren."],
  ["Spiegeleier aus dem Airfryer", 10, 2, "Herzhaft,Airfryer", "4 Eier; 1 TL Butter; Salz; Pfeffer; 2 Scheiben Brot", "Zwei ofenfeste Förmchen mit Butter ausstreichen und je 2 Eier hineinschlagen.\nIm Airfryer bei 180 °C 6–8 Minuten garen, bis das Eiweiß fest ist. Salzen, pfeffern, dazu Brot."],
  ["Eier-Muffins aus dem Airfryer", 15, 3, "Herzhaft,Airfryer", "4 Eier; 50 g Kochschinken; 50 g geriebener Käse; 1 Frühlingszwiebel; Salz; Pfeffer", "Eier verquirlen. Schinken klein schneiden, Frühlingszwiebel in Ringe schneiden und alles mit Käse, Salz und Pfeffer unter die Eier mischen.\nIn 6 Silikon-Muffinförmchen füllen und im Airfryer bei 160 °C 10–12 Minuten stocken lassen."],
  ["Aufbackbrötchen aus dem Airfryer", 10, 3, "Herzhaft,Airfryer", "4 Aufbackbrötchen; 1 EL Butter; 4 Scheiben Gouda; 4 Scheiben Salami", "Aufbackbrötchen im Airfryer bei 180 °C 4–6 Minuten aufbacken.\nAufschneiden und mit Butter, Käse und Salami belegen – oder mit dem, was ihr da habt."],
  ["Laugenbrezeln aus dem Airfryer", 10, 1, "Herzhaft,Airfryer", "2 TK-Laugenbrezeln #tk; 2 EL Butter", "Gefrorene Brezeln nach Packung mit etwas Wasser bestreichen und mit dem beiliegenden Salz bestreuen.\nIm Airfryer bei 180 °C 7–8 Minuten backen. Mit Butter servieren."],
  ["Tomate-Mozzarella-Toast aus dem Airfryer", 10, 3, "Herzhaft,Vegetarisch,Airfryer", "4 Scheiben Toast; 1 Kugel Mozzarella; 2 Tomaten; 1 EL Pesto; Basilikum; Salz; Pfeffer", "Toast mit Pesto bestreichen, mit Tomaten- und Mozzarellascheiben belegen, salzen und pfeffern.\nIm Airfryer bei 180 °C 5–6 Minuten backen und mit Basilikum belegen."],
  ["Joghurt mit Obst und Granola", 5, 5, "Süß,Vegetarisch", "300 g Naturjoghurt; 1 Banane; 100 g Heidelbeeren; 4 EL Granola; 1 TL Honig", "Joghurt auf zwei Schalen verteilen. Banane in Scheiben schneiden und mit Heidelbeeren und Granola darauf geben. Mit Honig beträufeln."],
  ["Skyr mit Beeren", 4, 4, "Süß,Fitness", "300 g Skyr; 150 g Beeren; 1 EL Honig; 1 EL Haferflocken", "Skyr mit Honig glatt rühren, auf zwei Schalen verteilen und mit Beeren und Haferflocken toppen.\nTiefkühlbeeren am Abend vorher in den Kühlschrank stellen."],
  ["Quark mit Banane und Zimt", 4, 4, "Süß,Fitness", "250 g Magerquark; 3 EL Milch; 1 Banane; 1 TL Honig; Zimt", "Quark mit Milch und Honig cremig rühren. Banane in Scheiben schneiden, darauf verteilen und mit Zimt bestäuben."],
  ["French Toast aus dem Airfryer", 12, 3, "Süß,Airfryer", "4 Scheiben Toast; 2 Eier; 100 ml Milch; 1 EL Zucker; Zimt; 2 EL Ahornsirup", "Eier mit Milch, Zucker und Zimt verquirlen und die Toastscheiben kurz darin wenden.\nIm Airfryer bei 180 °C 7–8 Minuten backen, nach der Hälfte wenden. Mit Ahornsirup servieren."],
  ["Nutella-Bananen-Toast", 4, 4, "Süß", "4 Scheiben Toast; 2 EL Nuss-Nougat-Creme; 1 Banane", "Toast toasten, mit Nuss-Nougat-Creme bestreichen und mit Bananenscheiben belegen."],
  ["Erdnussbutter-Bananen-Brot", 4, 4, "Süß,Fitness", "4 Scheiben Vollkornbrot; 2 EL Erdnussbutter; 1 Banane; 1 TL Honig", "Brot mit Erdnussbutter bestreichen, mit Bananenscheiben belegen und mit etwas Honig beträufeln."],
  ["Croissants aus dem Airfryer", 8, 2, "Süß,Airfryer", "4 Aufback-Croissants; 1 EL Butter; 2 EL Marmelade", "Croissants im Airfryer bei 170 °C 3–4 Minuten aufbacken.\nMit Butter und Marmelade servieren."],
  ["Pancakes aus dem Toaster", 5, 5, "Süß", "8 Fertig-Pancakes; 100 g Heidelbeeren; 2 EL Ahornsirup", "Fertig-Pancakes im Toaster oder kurz in der Pfanne erwärmen. Mit Heidelbeeren und Ahornsirup servieren."],
  ["Overnight Oats", 5, 5, "Süß,Vegetarisch", "100 g zarte Haferflocken; 200 ml Milch; 150 g Naturjoghurt; 1 TL Honig; 100 g Beeren", "Am Abend vorher Haferflocken, Milch, Joghurt und Honig in zwei Gläsern verrühren und abgedeckt in den Kühlschrank stellen.\nMorgens mit Beeren toppen – fertig."],
  ["Porridge aus der Mikrowelle", 5, 3, "Süß,Vegetarisch", "80 g zarte Haferflocken; 300 ml Milch; 1 Banane; 1 TL Honig; Zimt", "Haferflocken und Milch in einer großen, mikrowellengeeigneten Schüssel verrühren und bei 800 Watt 2–3 Minuten erhitzen, einmal umrühren.\nMit Bananenscheiben, Honig und Zimt servieren."],
  ["Müsli mit Milch und Obst", 3, 3, "Süß,Vegetarisch", "100 g Müsli; 300 ml Milch; 1 Apfel", "Müsli auf zwei Schalen verteilen, den Apfel klein schneiden und darüber geben. Mit Milch auffüllen."],
];
const RP_SHAKES = [
  ["ESN Flexpresso klassisch", 2, 2, "Shakes", "60 g ESN Flexpresso Proteinpulver; 500 ml Wasser", "Je Portion 30 g Pulver mit 200–250 ml kaltem Wasser in einen Shaker geben und kräftig schütteln.\nMit Milch statt Wasser wird er cremiger."],
  ["ESN Flexpresso Iced Latte", 3, 3, "Shakes", "60 g ESN Flexpresso Proteinpulver; 400 ml Milch; 8 Eiswürfel", "Je Portion 30 g Pulver mit 200 ml kalter Milch im Shaker kräftig schütteln und in ein Glas mit Eiswürfeln gießen."],
  ["ESN Flexpresso mit Banane", 4, 4, "Shakes", "60 g ESN Flexpresso Proteinpulver; 400 ml Haferdrink; 1 Banane", "Alles im Mixer etwa 20 Sekunden cremig mixen und auf zwei Gläser verteilen."],
  ["Bananen-Erdnussbutter-Shake", 4, 4, "Shakes,Fitness", "2 Bananen; 2 EL Erdnussbutter; 400 ml Milch; 60 g Whey-Proteinpulver Vanille; 2 EL Haferflocken", "Alles im Mixer etwa 30 Sekunden cremig mixen."],
  ["Beeren-Quark-Shake", 4, 4, "Shakes,Fitness", "250 g Magerquark; 200 g TK-Beeren #tk; 300 ml Milch; 1 EL Honig", "Alles im Mixer cremig mixen. Die gefrorenen Beeren machen den Shake schön kalt."],
  ["Schoko-Bananen-Proteinshake", 3, 3, "Shakes,Fitness", "60 g Whey-Proteinpulver Schoko; 1 Banane; 500 ml Milch", "Alles im Mixer kurz mixen – oder die Banane zerdrücken und alles im Shaker schütteln."],
  ["Kaffee-Hafer-Shake", 4, 4, "Shakes,Fitness", "200 ml kalter Kaffee; 300 ml Milch; 60 g Whey-Proteinpulver Vanille; 4 EL zarte Haferflocken", "Alles im Mixer etwa 30 Sekunden mixen."],
  ["Mango-Skyr-Shake", 3, 3, "Shakes,Fitness", "300 g Skyr; 200 g TK-Mango #tk; 300 ml Milch", "Alles im Mixer cremig mixen."],
];
/* in beiden Listen: Frühstück und Kleine Mahlzeit */
const RP_BOTH = [
  ["Croque Monsieur aus dem Airfryer", 12, 3, "Herzhaft,Airfryer", "4 Scheiben Toast; 1 EL Butter; 4 Scheiben Kochschinken; 4 Scheiben Gouda; 50 g geriebener Käse", "Toastscheiben dünn mit Butter bestreichen. Zwei Scheiben mit Schinken und Gouda belegen, mit den anderen zudecken und mit geriebenem Käse bestreuen.\nIm Airfryer bei 180 °C 7–8 Minuten goldbraun backen."],
  ["Toast Hawaii aus dem Airfryer", 12, 3, "Herzhaft,Airfryer", "4 Scheiben Toast; 1 EL Butter; 4 Scheiben Kochschinken; 4 Scheiben Ananas (Dose); 4 Scheiben Scheibenkäse", "Toast mit Butter bestreichen und mit Schinken, Ananas und Käse belegen.\nIm Airfryer bei 180 °C 6–8 Minuten backen, bis der Käse geschmolzen ist."],
];
const RP_KM = [
  ["Hähnchen-Wrap mit Salat", 8, 8, "Herzhaft", "2 Tortilla-Wraps; 150 g Hähnchenbrust-Aufschnitt; 1 Handvoll Salat; 1 Tomate; 2 EL Joghurt-Dressing", "Wraps in einer trockenen Pfanne kurz erwärmen.\nMit Dressing bestreichen, mit Salat, Hähnchen und Tomatenscheiben belegen und fest einrollen."],
  ["Quesadillas aus dem Airfryer", 12, 5, "Herzhaft,Airfryer", "2 Tortilla-Wraps; 100 g geriebener Käse; 1 Dose Mais (klein); 4 Scheiben Kochschinken; 4 EL Salsa", "Wraps zur Hälfte mit Käse, abgetropftem Mais und Schinken belegen und zusammenklappen.\nIm Airfryer bei 180 °C 6–7 Minuten knusprig backen, in Stücke schneiden und mit Salsa servieren."],
  ["Thunfisch-Sandwich", 6, 6, "Herzhaft,Fisch", "4 Scheiben Toast; 1 Dose Thunfisch; 2 EL Mayonnaise; ½ rote Zwiebel; 4 Salatblätter", "Thunfisch abtropfen lassen und mit Mayonnaise und fein gewürfelter Zwiebel verrühren.\nToast toasten, mit Salat und Thunfischcreme belegen und zusammenklappen."],
  ["Club-Sandwich", 10, 10, "Herzhaft", "6 Scheiben Toast; 4 Scheiben Frühstücksspeck; 150 g Hähnchenbrust-Aufschnitt; 1 Tomate; 4 Salatblätter; 2 EL Mayonnaise", "Speck in einer Pfanne 3–4 Minuten knusprig braten und den Toast toasten.\nToast mit Mayonnaise bestreichen und in zwei Lagen mit Salat, Hähnchen, Tomate und Speck schichten. Diagonal halbieren."],
  ["Pizzatoast aus dem Airfryer", 10, 4, "Herzhaft,Airfryer", "4 Scheiben Toast; 4 EL Tomatensoße; 8 Scheiben Salami; 80 g geriebener Käse; Oregano", "Toast mit Tomatensoße bestreichen, mit Salami belegen und mit Käse und Oregano bestreuen.\nIm Airfryer bei 180 °C 5–6 Minuten backen."],
  ["Tomate-Mozzarella mit Baguette", 7, 7, "Vegetarisch", "2 Kugel Mozzarella; 4 Tomaten; 2 EL Olivenöl; 1 EL Balsamico; Basilikum; Salz; Pfeffer; ½ Baguette", "Tomaten und Mozzarella in Scheiben schneiden und abwechselnd auf Tellern anrichten.\nMit Olivenöl und Balsamico beträufeln, salzen, pfeffern und mit Basilikum belegen. Dazu Baguette."],
  ["Räucherlachs-Bagel", 6, 6, "Herzhaft,Fisch", "2 Bagels; 80 g Frischkäse; 100 g Räucherlachs; ½ Salatgurke; Dill", "Bagels aufschneiden und toasten. Mit Frischkäse bestreichen und mit Räucherlachs, Gurkenscheiben und Dill belegen."],
  ["Hüttenkäse-Bowl mit Gemüse", 6, 6, "Fitness,Vegetarisch", "400 g Hüttenkäse; 1 Paprika; ½ Salatgurke; 10 Kirschtomaten; Salz; Pfeffer; Schnittlauch", "Gemüse klein schneiden und auf zwei Schalen verteilen. Hüttenkäse darauf geben, salzen, pfeffern und mit Schnittlauch bestreuen."],
  ["Airfryer-Kartoffeln mit Kräuterquark", 25, 5, "Vegetarisch,Airfryer", "600 g kleine Kartoffeln; 1 EL Öl; Salz; 250 g Kräuterquark", "Kartoffeln waschen, halbieren und mit Öl und Salz mischen.\nIm Airfryer bei 200 °C 18–20 Minuten goldbraun garen, zwischendurch einmal schütteln. Mit Kräuterquark servieren."],
  ["Instant-Ramen mit Ei", 8, 5, "Asiatisch", "2 Pck. Instant-Ramen; 2 Eier; 2 Frühlingszwiebeln", "Wasser nach Packung aufkochen, Nudeln und Würzmischung hineingeben.\nEier hineinschlagen und 3–4 Minuten ziehen lassen. Mit Frühlingszwiebelringen bestreuen."],
  ["Tortellini mit Pesto", 8, 4, "Pasta,Vegetarisch", "500 g Tortellini (Kühlregal); 4 EL Pesto; 2 EL geriebener Parmesan", "Tortellini in kochendem Salzwasser nach Packung 2–4 Minuten garen.\nAbgießen, mit Pesto mischen und mit Parmesan bestreuen."],
  ["Gnocchi aus der Pfanne mit Tomaten", 10, 6, "Vegetarisch", "500 g Gnocchi (Kühlregal); 250 g Kirschtomaten; 1 EL Olivenöl; Basilikum; 2 EL geriebener Parmesan; Salz; Pfeffer", "Öl in einer Pfanne erhitzen und die Gnocchi darin 5–6 Minuten goldbraun braten.\nHalbierte Kirschtomaten 1–2 Minuten mitbraten, salzen, pfeffern und mit Basilikum und Parmesan servieren."],
  ["Hot Dogs aus dem Airfryer", 10, 4, "Herzhaft,Airfryer", "4 Hot-Dog-Brötchen; 4 Wiener Würstchen; 2 EL Röstzwiebeln; 1 Gewürzgurke; Ketchup; Senf", "Würstchen in die Brötchen legen und im Airfryer bei 180 °C 4–5 Minuten erwärmen.\nMit Ketchup, Senf, Gurkenscheiben und Röstzwiebeln belegen."],
  ["Chicken Nuggets aus dem Airfryer", 12, 2, "Airfryer", "300 g TK-Chicken-Nuggets #tk; 4 EL Dip nach Wahl", "Nuggets im Airfryer bei 200 °C 10–12 Minuten knusprig backen, nach der Hälfte schütteln. Mit Dip servieren."],
  ["Frikadellen-Brötchen", 5, 5, "Herzhaft", "4 Frikadellen (fertig); 4 Brötchen; 4 TL Senf; 1 Gewürzgurke", "Brötchen aufschneiden, mit Senf bestreichen und mit Frikadelle und Gurkenscheiben belegen.\nWer mag, wärmt die Frikadellen vorher kurz in der Pfanne oder im Airfryer auf."],
  ["Wiener Würstchen mit Kartoffelsalat", 8, 4, "Herzhaft", "4 Wiener Würstchen; 400 g Kartoffelsalat (Kühlregal); Senf", "Würstchen in heißem, nicht mehr kochendem Wasser 5–6 Minuten ziehen lassen. Mit Kartoffelsalat und Senf servieren."],
  ["Rührei-Wrap", 10, 10, "Herzhaft,Vegetarisch", "2 Tortilla-Wraps; 4 Eier; 2 EL Milch; 50 g geriebener Käse; 1 Tomate; Salz; Pfeffer", "Eier mit Milch, Salz und Pfeffer verquirlen und in einer Pfanne in etwa 3 Minuten zu Rührei stocken lassen.\nWraps kurz erwärmen, mit Rührei, Käse und Tomatenwürfeln füllen und einrollen."],
  ["Bruschetta aus dem Airfryer", 10, 6, "Vegetarisch,Airfryer", "½ Baguette; 4 Tomaten; 1 Zehe Knoblauch; 2 EL Olivenöl; Basilikum; Salz; Pfeffer", "Baguette in Scheiben schneiden und im Airfryer bei 180 °C 3–4 Minuten rösten.\nTomaten fein würfeln, mit gehacktem Knoblauch, Öl, Basilikum, Salz und Pfeffer mischen und auf die Brote geben."],
  ["Nachos mit Käse aus dem Airfryer", 8, 3, "Vegetarisch,Airfryer", "150 g Tortilla-Chips; 100 g geriebener Cheddar; 2 EL Jalapeños; 4 EL Salsa", "Chips in einer ofenfesten Form oder auf Backpapier in den Airfryer geben und mit Käse und Jalapeños bestreuen.\nBei 180 °C 3–4 Minuten backen, bis der Käse geschmolzen ist. Mit Salsa servieren."],
  ["Camembert aus dem Airfryer mit Baguette", 12, 2, "Vegetarisch,Airfryer", "1 Camembert; ½ Baguette; 2 EL Preiselbeeren", "Camembert oben kreuzweise einschneiden und in einer kleinen ofenfesten Form im Airfryer bei 180 °C 8–10 Minuten backen.\nMit Baguette und Preiselbeeren servieren."],
  ["Couscous-Salat", 10, 8, "Vegetarisch,Salate", "150 g Couscous; 200 ml Gemüsebrühe; 1 Paprika; ½ Salatgurke; 2 Frühlingszwiebeln; 2 EL Olivenöl; 1 EL Zitronensaft; Salz; Pfeffer", "Couscous mit heißer Brühe übergießen und 5 Minuten quellen lassen.\nInzwischen das Gemüse klein schneiden. Alles mit Öl, Zitronensaft, Salz und Pfeffer mischen."],
  ["Würstchen im Schlafrock aus dem Airfryer", 15, 5, "Herzhaft,Airfryer", "1 Pck. Blätterteig; 6 Wiener Würstchen; 1 Ei", "Blätterteig in 6 Streifen schneiden, je ein Würstchen darin einwickeln und mit verquirltem Ei bestreichen.\nIm Airfryer bei 180 °C 9–10 Minuten goldbraun backen."],
  ["Halloumi-Wrap", 10, 10, "Vegetarisch", "2 Tortilla-Wraps; 200 g Halloumi; 1 Handvoll Salat; 1 Tomate; 2 EL Joghurt-Dressing", "Halloumi in Scheiben schneiden und in einer Pfanne ohne Fett 2 Minuten pro Seite goldbraun braten.\nWraps erwärmen, mit Dressing, Salat, Tomate und Halloumi füllen und einrollen."],
  ["Mais-Thunfisch-Salat", 5, 5, "Fisch,Salate", "1 Dose Thunfisch; 1 Dose Mais; ½ rote Zwiebel; 2 EL Joghurt; 1 EL Mayonnaise; Salz; Pfeffer", "Thunfisch und Mais abtropfen lassen, die Zwiebel fein würfeln. Alles mit Joghurt und Mayonnaise verrühren, salzen und pfeffern. Dazu passt Brot."],
  ["Omelett mit Schinken und Paprika", 10, 10, "Herzhaft", "4 Eier; 2 EL Milch; 4 Scheiben Kochschinken; ½ Paprika; 1 TL Butter; Salz; Pfeffer", "Paprika und Schinken klein schneiden. Eier mit Milch, Salz und Pfeffer verquirlen.\nButter in einer Pfanne schmelzen, Paprika 1 Minute anbraten, Eier und Schinken dazugeben und bei mittlerer Hitze 4 Minuten stocken lassen. Zusammenklappen und halbieren."],
  ["Schinken-Käse-Croissant aus dem Airfryer", 10, 3, "Herzhaft,Airfryer", "4 Aufback-Croissants; 4 Scheiben Kochschinken; 4 Scheiben Gouda", "Croissants aufschneiden und mit Schinken und Käse füllen.\nIm Airfryer bei 170 °C 4–5 Minuten backen, bis der Käse schmilzt."],
  ["Avocado-Ei-Sandwich", 12, 5, "Vegetarisch", "4 Scheiben Vollkorntoast; 1 Avocado; 2 Eier; 1 TL Zitronensaft; Salz; Pfeffer", "Eier 8 Minuten hart kochen, abschrecken und pellen. Inzwischen den Toast toasten und die Avocado mit Zitronensaft, Salz und Pfeffer zerdrücken.\nToast mit Avocado bestreichen, mit Eierscheiben belegen und zusammenklappen."],
];
/* Fertiggerichte: alle Frosta-Gerichte aus dem REWE-Onlinesortiment (Dez. 2026, ohne Curry und gegarten Lachs) und weitere schnelle */
const RP_PAN = "Tiefgefroren in eine beschichtete Pfanne geben – je nach Packung mit etwas Öl, Wasser oder Milch – und bei mittlerer bis hoher Hitze etwa 8–12 Minuten garen. Ab und zu umrühren.\nGenaue Angaben stehen auf der Packung.";
const RP_VEG = "Tiefgefroren mit 1–2 EL Öl in eine Pfanne geben und bei hoher Hitze etwa 8–10 Minuten garen, ab und zu umrühren.\nGenaue Angaben stehen auf der Packung.";
const rpFrosta = (name, tags, serv) => [`Frosta ${name}`, 12, 2, 'Fertiggerichte' + (tags ? ',' + tags : ''), `1 Pck. Frosta ${name} #tk`, RP_PAN, serv || 2];
const rpFrostaVeg = name => [`Frosta ${name}`, 10, 2, 'Fertiggerichte,Vegetarisch,Gesund', `1 Pck. Frosta ${name} #tk; 1 EL Öl`, RP_VEG, 2];
const RP_FG = [
  rpFrosta('Hühnerfrikassee'), rpFrosta('Tortellini Käse-Sahne', 'Pasta,Vegetarisch'), rpFrosta('Tortellini Tomaten-Sahne', 'Pasta,Vegetarisch'),
  rpFrosta('Bratkartoffel-Hähnchenpfanne'), rpFrosta('Pappardelle Crème Spinaci', 'Pasta,Vegetarisch'), rpFrosta('Bami Goreng', 'Asiatisch'),
  rpFrosta('Nasi Goreng', 'Asiatisch'), rpFrosta('Penne Gorgonzola', 'Pasta,Vegetarisch'), rpFrosta('Hackbällchen Pfanne', 'Pasta'),
  rpFrosta('Hähnchen-Paella'), rpFrosta('Paella', 'Fisch'), rpFrosta('Hähnchen-Geschnetzeltes'),
  rpFrosta('High Protein Hähnchen mit Reis & Brokkoli', 'Fitness'), rpFrosta('High Protein Hähnchen Asia Style', 'Fitness,Asiatisch'),
  rpFrosta('High Protein Hähnchen & Blumenkohlreis', 'Fitness'), rpFrosta('High Protein Hähnchen Mediterraner Art', 'Fitness'),
  rpFrosta('Hähnchen und Blumenkohlreis', 'Fitness', 1), rpFrosta('Rahm-Geschnetzeltes mit Spätzle', '', 1),
  rpFrosta('Kleine Mahlzeit Paprika Sahne Hähnchen', '', 1), rpFrosta('Hähnchen alla Caprese'), rpFrosta('Spätzle-Pfanne'),
  rpFrosta('Zwiebel Sahne Hähnchen mit Spätzle'), rpFrosta('Thai Style Hähnchen mit Bandnudeln', 'Asiatisch', 1), rpFrosta('Caesar Chicken'),
  rpFrosta('Nom Nom Noodles Wok Style vegan', 'Asiatisch,Vegetarisch'), rpFrosta('Wok Pfanne Hähnchen', 'Asiatisch', 1),
  rpFrosta('Linguine mit Garnelen', 'Pasta,Fisch'), rpFrosta('Pasta al Limone', 'Pasta,Vegetarisch'), rpFrosta('Mexican Style Chicken'),
  rpFrosta('Gemüse Bowl Gegrillte Zucchini vegan', 'Vegetarisch,Gesund'), rpFrosta('Veggie Bratkartoffel Hähnchen Pfanne vegan', 'Vegetarisch'),
  rpFrosta('Veggie Hühner Frikassee vegan', 'Vegetarisch'), rpFrosta('Gulasch Pfanne mit Nudeln vegan', 'Vegetarisch'),
  rpFrostaVeg('Gemüsepfanne Sommergarten'), rpFrostaVeg('Gemüse Pfanne alla Toscana'), rpFrostaVeg('Gemüse Pfanne alla Mediterranea'),
  rpFrostaVeg('Gemüse Pfanne à la Provence'), rpFrostaVeg("Gemüse Pfanne All' Italiana"), rpFrostaVeg('Gemüse Pfanne Wok Mix'),
  rpFrostaVeg('Bio Gemüse Pfanne a la Ratatouille'), rpFrostaVeg('Bio Gemüse Pfanne Orientalisch'), rpFrostaVeg('Bio Gemüse Pfanne Alla Siciliana'),
  rpFrostaVeg('Bio Gemüsepfanne Gartengemüse'),
  ["Iglo Tagliatelle Pilz-Pfanne", 12, 2, "Fertiggerichte,Pasta,Vegetarisch", "1 Pck. Iglo Tagliatelle Pilz-Pfanne #tk", RP_PAN, 2],
  ["Iglo Kartoffel-Hähnchen Pfanne", 12, 2, "Fertiggerichte", "1 Pck. Iglo Kartoffel-Hähnchen Pfanne #tk", RP_PAN, 2],
  ["Block House Steak Pfanne Kräuter", 12, 2, "Fertiggerichte", "1 Pck. Block House Steak Pfanne Kräuter #tk", RP_PAN, 2],
  ["Block House Steak Pfanne Teriyaki", 12, 2, "Fertiggerichte,Asiatisch", "1 Pck. Block House Steak Pfanne Teriyaki #tk", RP_PAN, 2],
  ["Costa Pacific Prawns Spaghetti mediterrane Kräuter", 12, 2, "Fertiggerichte,Pasta,Fisch", "1 Pck. Costa Pacific Prawns Spaghetti mediterrane Kräuter #tk", RP_PAN, 1],
  ["Itsu Gyoza Veggie", 10, 3, "Fertiggerichte,Asiatisch,Vegetarisch", "1 Pck. Itsu Gyoza Veggie #tk; 1 EL Öl; 2 EL Sojasoße", "Gyoza nach Packung in einer Pfanne mit etwas Öl anbraten, dann mit etwas Wasser und Deckel fertig dämpfen – zusammen etwa 8 Minuten.\nMit Sojasoße zum Dippen servieren.", 1],
  ["Monolith Teigtaschen mit Kartoffeln", 10, 2, "Fertiggerichte,Vegetarisch", "1 Pck. Monolith Teigtaschen mit Kartoffeln #tk; 2 EL Saure Sahne", "Teigtaschen in kochendes Salzwasser geben und nach Packung garen, bis sie oben schwimmen (etwa 5–7 Minuten).\nMit saurer Sahne servieren.", 2],
  ["REWE Bio Linseneintopf vegan", 6, 2, "Fertiggerichte,Suppen,Vegetarisch", "1 REWE Bio Linseneintopf vegan", "Eintopf in einem Topf unter Rühren erhitzen, nicht kochen lassen. Wer mag, gibt ein paar Würstchen dazu.", 2],
  ["Ofen-Baguettes aus dem Airfryer", 15, 1, "Fertiggerichte,Airfryer", "2 TK-Ofenbaguettes #tk", "Gefrorene Baguettes im Airfryer bei 180 °C nach Packung etwa 10–12 Minuten backen.", 2],
];

const rpSlug = t => String(t).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70);
const rpNorm = t => rpSlug(t).replace(/-/g, '');
function rpIng(s) {
  const m = String(s).trim().match(/^(.*?)\s*#(\w+)$/);
  const p = parseIng(m ? m[1] : s); if (!p) return null;
  return { a: p.a, u: p.u, n: p.n, c: m && CATNAME[m[2]] ? m[2] : p.c };
}
function rpDocs() {
  const out = []; const at = nowIso();
  const add = (rows, meal, fg) => rows.forEach(([title, time, work, tags, ing, steps, serv]) => out.push({
    id: 'rp-' + rpSlug(title), fg: !!fg,
    doc: { title, serv: serv || 2, time, work: work && work < time ? work : null, tags: String(tags || '').split(',').map(x => x.trim()).filter(Boolean), meal,
      ing: String(ing).split(';').map(rpIng).filter(Boolean), steps, air: null, fav: false, by: 'planer', at, pack: RPACK },
  }));
  add(RP_FR, ['fr']); add(RP_SHAKES, ['fr']); add(RP_BOTH, ['fr', 'km']); add(RP_KM, ['km']); add(RP_FG, ['km'], true);
  return out;
}
/* bisherige Rezepte, die auch in die neuen Listen passen */
/* nur, wenn der Titel damit anfängt – „Bami Goreng mit Spiegelei“ ist kein Frühstück */
const RP_FR_RE = /^(rührei|spiegelei|strammer max|omelett|toast|pancake|porridge|müsli|bircher|french toast|croissant)/i;
let rpBusy = false, rpWait = 0;
async function runRecipePack() {
  if (rpBusy || Date.now() < rpWait || S.readOnly || !S.db || !S.loaded.has('recipes') || !S.loaded.has('cfg') || (cfg().packs || {})[RPACK]) return;
  rpBusy = true;
  try {
    const order = RLISTS.map(x => x[0]);
    const norms = S.recipes.map(r => [rpNorm(r.title), r]);
    /* gleicher Titel – bei Fertiggerichten auch eure Variante „Frosta Bami Goreng mit Spiegelei“ für „Frosta Bami Goreng“ */
    const findEx = (t, fg) => { const n = rpNorm(t); const ex = norms.find(x => x[0] === n); if (ex || !fg || n.length < 10) return ex ? ex[1] : null; const pre = norms.find(x => x[0].length >= 10 && (x[0].startsWith(n) || n.startsWith(x[0]))); return pre ? pre[1] : null; };
    const want = new Map();   /* Rezept-ID → Listen */
    const more = (r, ls) => { const cur = want.get(r.id) || recLists(r); want.set(r.id, order.filter(k => cur.includes(k) || ls.includes(k))); };
    const jobs = [];
    for (const p of rpDocs()) {
      const ex = findEx(p.doc.title, p.fg);
      if (ex) { more(ex, p.doc.meal); continue; }   /* gibt es schon: nur in die Liste aufnehmen */
      if (!S.recipes.some(r => r.id === p.id)) jobs.push(() => put('recipes/' + p.id, p.doc));
    }
    for (const r of S.recipes) {
      if (r.pack === RPACK) continue;
      const t = recTime(r); const ls = [];
      if (recCats(r).includes('Fertiggerichte') || (t && t <= 10)) ls.push('km');
      if (t && t <= 15 && RP_FR_RE.test(String(r.title || ''))) ls.push('fr');
      if (ls.length) more(r, ls);
    }
    for (const [rid, ls] of want) { const r = recipeById(rid); if (r && ls.join() !== recLists(r).join()) jobs.push(() => patch('recipes/' + rid, { meal: ls })); }
    /* alle auf einmal – Firebase schickt sie gesammelt; bricht es ab, macht der nächste Start einfach weiter */
    const ok = await Promise.all(jobs.map(f => f())); if (!ok.every(Boolean)) { rpWait = Date.now() + 120000; return; }
    await saveCfg({ packs: { [RPACK]: nowIso() } });
  } finally { rpBusy = false; }
}
