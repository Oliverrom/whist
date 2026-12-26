// English word list for i18n.js. Keys are the Danish text exactly as the app shows it
// (one piece of text between tags). Sentences with names or numbers are in I18N_RULES below.
(function () {
const GAME = {
  'Alm.': 'Normal', 'Halve': 'Halves', 'Sol': 'Misère', 'Ren sol': 'Pure misère',
  'Bordoplægger': 'Open misère', 'Ren bordoplægger': 'Pure open misère',
};
const game = s => s.replace(/Ren bordoplægger|Bordoplægger|Ren sol|\bSol\b|\bsol\b|Alm\.|Halve/g, m => GAME[m] || GAME[m[0].toUpperCase() + m.slice(1)].toLowerCase());
window.I18N_GAME = game;

window.I18N_EN = {
  // app and navigation
  '4 Mands Whist': 'Four-Hand Whist', 'Whist': 'Whist', 'Indlæser': 'Loading', 'Forbinder…': 'Connecting…',
  'Hjem': 'Home', 'Tilbage': 'Back', 'Luk': 'Close', 'OK': 'OK', 'Ja': 'Yes', 'Nej': 'No', 'Annuller': 'Cancel',
  'Gem': 'Save', 'Del': 'Share', 'Omdøb': 'Rename', 'Til': 'On', 'Fra': 'Off', 'Installér': 'Install',
  'Spring over': 'Skip', 'skift ›': 'change ›', 'Navn': 'Name', 'Kode': 'Code', 'Kode:': 'Code:', 'Del koden': 'Share the code', 'Aftenens højdepunkter': "Tonight's highlights", 'Aftenens arketyper': "Tonight's archetypes", 'Aftenens stilling': "Tonight's standings", 'Genåbn': 'Reopen', 'Slet': 'Delete', 'Vinderstime': 'Winning streak', 'Længste vinderstime': 'Longest winning streak', 'Bedste melder': 'Best caller', 'Højeste melding': 'Highest call', 'Største comeback': 'Biggest comeback', 'Flest vundne runder': 'Most rounds won', 'Vundne runder': 'Rounds won', 'Højeste melding vundet': 'Highest call won', 'Sol vundet': 'Sol won', 'Vundet alene 1 mod 3': 'Won alone 1 v 3', 'Rangliste': 'Leaderboard', 'Aftenens vinder': "Tonight's winner", 'Aftenens vindere': "Tonight's winners", 'Dato': 'Date',

  // login and account
  'Log ind': 'Sign in', 'Log ud': 'Sign out', 'Gem jeres spil, og følg stillingen undervejs.': 'Keep your games, and follow the standings as you play.',
  'Fortsæt med Google': 'Continue with Google', 'Eller med e-mail': 'Or with email', 'E-mail': 'Email',
  'Adgangskode (mindst 6 tegn)': 'Password (at least 6 characters)', 'Opret en konto': 'Create an account',
  'Glemt adgangskode?': 'Forgot password?', 'Skriv din e-mail først.': 'Enter your email first.',
  'Vi har sendt dig en e-mail med et link til at vælge en ny adgangskode.': 'We have sent you an email with a link to choose a new password.',
  'Adgangskoden skal være mindst 6 tegn.': 'The password must be at least 6 characters.',
  'Der findes allerede en konto med den e-mail.': 'An account with that email already exists.',
  'Denne adresse er ikke godkendt i Firebase (Authorized domains).': 'This address is not authorised in Firebase (Authorized domains).',
  'Log ud? Dine grupper bliver i skyen.': 'Sign out? Your groups stay in the cloud.',
  'Logget ind': 'Signed in', 'Det gik ikke:': 'That did not work:', 'App Check kunne ikke starte': 'App Check could not start',
  'Dit navn': 'Your name', 'Bruges også til at finde dig i dine egne spil.': 'Also used to find you in your own games.',
  'Skriv et navn.': 'Enter a name.', 'Dit navn er gemt.': 'Your name has been saved.', 'Kunne ikke gemme navnet:': 'Could not save the name:',
  'Dine tal': 'Your numbers', 'Du er ikke med i nogen delte grupper endnu.': 'You are not in any shared groups yet.',
  'Dine tal vises her, når du har spillet. Vælg nedenfor, hvem du er i dine grupper.': 'Your numbers appear here once you have played. Choose below who you are in your groups.',
  'Omfatter alle dine spil, både i grupper og egne spil. Betalinger stammer fra afsluttede gruppespil. Arketyperne sammenligner din spillestil med dine medspilleres.':
    'Covers all your games, in groups and on your own. Payments come from finished group games. The archetypes compare your style of play with that of the people you play with.',
  'Du er': 'You are', '– vælg dig selv –': '– choose yourself –', 'Andet navn': 'Another name',
  'Velkommen!': 'Welcome!', 'Du er nu med i': 'You have joined', 'Tryk på dit navn': 'Tap your name',
  'for at tilslutte dig.': 'to join.', '. Hvem er du ved bordet?': '. Who are you at the table?',

  // home
  'Nyt spil': 'New game', 'Tilslut spil': 'Join game', 'Igangværende spil': 'Games in progress', 'Dine grupper': 'Your groups',
  'Ingen grupper endnu.': 'No groups yet.', 'Mine egne spil': 'My own games', 'Eget spil': 'Own game', 'Slet spil': 'Delete game',
  'Takstoversigt': 'Scoring table', 'ikke delt endnu': 'not shared yet', 'delt': 'shared',
  'Føj Whist til hjemmeskærmen': 'Add Whist to your home screen',
  'Åbn browserens menu (⋮ eller ☰) og vælg "Føj til startskærm" eller "Installér app".': 'Open the browser menu (⋮ or ☰) and choose "Add to Home screen" or "Install app".',
  'Tryk på Del-knappen ⬆︎ nederst og vælg "Føj til hjemmeskærm".': 'Tap the Share button ⬆︎ at the bottom and choose "Add to Home Screen".',
  'Så åbner den som en rigtig app – uden browser.': 'It then opens as a real app, without the browser.',
  'Slet dette spil permanent?': 'Delete this game permanently?',
  'Offline · runder sendes, når nettet er tilbage': 'Offline · rounds are sent when you are back online',
  'Alt er gemt ✓': 'Everything is saved ✓',

  // join and new game
  'Indtast gruppens kode.': "Enter the group's code.", 'Fx K7Q2MX': 'E.g. K7Q2MX', 'Tilslut': 'Join', 'Har du fået en kode?': 'Have you been given a code?',
  'Den kode findes ikke. Tjek at den er skrevet rigtigt.': 'That code does not exist. Check that it is typed correctly.',
  'Kunne ikke tilslutte:': 'Could not join:',
  'Hvilken slags spil?': 'What kind of game?', 'Delt spil': 'Shared game', 'Mit eget spil': 'My own game',
  'For en fast spillegruppe. Alle med gruppens kode kan følge stillingen og indtaste runder, og resultaterne samles på en fælles rangliste.':
    "For a regular group. Everyone with the group's code can follow the standings and enter rounds, and the results build a shared ranking.",
  'Gemmes kun på denne telefon. Du indtaster selv spillerne, og spillet deles ikke.': 'Kept on this phone only. You enter the players yourself, and the game is not shared.',
  'Hvilken gruppe spiller?': 'Which group is playing?', 'Ny gruppe': 'New group', '+ Opret': '+ Create',
  'Gruppen får automatisk en kode, som de andre bruger til at tilslutte sig.': 'The group gets a code automatically, which the others use to join.',
  'Skriv et navn til gruppen.': 'Enter a name for the group.', 'Gruppen': 'The group', 'Min gruppe': 'My group',
  'Hvem er med?': 'Who is playing?', 'Fravælg dem, der ikke er med i aften.': 'Deselect anyone who is not playing tonight.',
  'Spil i aften': "Tonight's games", 'Fravælg de spil, I ikke spiller i aften.': 'Deselect the games you are not playing tonight.',
  'Der skal være mindst ét spil.': 'There must be at least one game.', 'Start spil': 'Start game',
  '+ Plads': '+ Seat', '− Plads': '− Seat', '+ Tilføj': '+ Add', 'Tilføj spiller': 'Add player',
  'Udfyld alle pladser, eller fjern de tomme.': 'Fill in every seat, or remove the empty ones.', 'To spillere har samme navn.': 'Two players have the same name.',
  'Skriv navnene som I sidder (med uret).': 'Enter the names in seating order (clockwise).', '↻ med uret': '↻ clockwise',
  'Tryk på to spillere for at bytte plads, så det passer med hvordan I sidder (med uret).': 'Tap two players to swap seats, so it matches how you sit (clockwise).',
  'Indtast slutresultat i stedet': 'Enter the final result instead',

  // group
  'Rangliste': 'Ranking', 'Tidligere spil': 'Earlier games', 'Ingen afsluttede spil endnu.': 'No finished games yet.',
  'Del kode': 'Share code', 'Gruppens kode:': "Group's code:", 'Koden og linket er kopieret.': 'The code and link have been copied.',
  'Andre logger ind og indtaster koden på forsiden. Derefter kan de følge gruppens spil live og selv indtaste runder.':
    "Others sign in and enter the code on the home screen. They can then follow the group's games live and enter rounds themselves.",
  'Koden bruges, når appen deles i skyen.': 'The code is used when the app is shared in the cloud.',
  'Medlemmer': 'Members', 'Ingen medlemmer endnu.': 'No members yet.',
  'Medlemmer, der ikke deltager i et spil, betaler gennemsnittet af de andres betaling. Tryk på et navn for at omdøbe det.':
    "Members who do not take part in a game pay the average of the others' payments. Tap a name to rename it.",
  'Spil og takster': 'Games and rates', 'Vælg spil, og ret pointtabel og betaling': 'Choose games, and edit the points table and payments',
  'Standardtakster · alle spil': 'Standard rates · all games', 'Ret gruppens spil og takster ›': "Edit the group's games and rates ›",
  'Slet gruppe': 'Delete group', 'Forlad gruppe': 'Leave group', 'Overdrag gruppen': 'Hand over the group',
  'Kunne ikke overdrage gruppen:': 'Could not hand over the group:', 'Kunne ikke forlade gruppen:': 'Could not leave the group:',
  'Ret spiller': 'Edit player', 'Spil uden': 'Plays without', 'Med i stillingen fra': 'In the standings from',
  'Kunne ikke gemme spillet i skyen': 'Could not save the game to the cloud', 'Kunne ikke opdatere gruppen': 'Could not update the group',
  'Kunne ikke oprette gruppen i skyen': 'Could not create the group in the cloud', 'Kunne ikke slette gruppen i skyen': 'Could not delete the group in the cloud',
  'Kunne ikke slette spillet i skyen': 'Could not delete the game in the cloud',

  // rules
  'Spil I spiller': 'Games you play', 'Fravalgte spil vises ikke, når man taster en runde.': 'Deselected games are not shown when entering a round.',
  'Stik-spil': 'Trick games', 'Point når melderen får præcis det meldte antal stik (7–13). Hvert stik over giver trinnet ekstra, og hvert stik for lidt koster trinnet mere.':
    'Points when the bidder takes exactly the number of tricks bid (7–13). Each trick over adds one step, and each trick short costs one step more.',
  'Faste spil': 'Fixed games', 'Regler': 'Rules', 'Klør som trumf giver dobbelt': 'Clubs as trumps scores double',
  'Højst point pr. modspiller': 'Most points per opponent', '0 = ingen grænse': '0 = no limit', 'Penge': 'Money',
  'Indskud pr. spil (kr)': 'Stake per game (kr)', 'Kr pr. minuspoint': 'Kr per minus point',
  'Ændringer gælder nye spil. Spil der allerede er startet, beholder de takster, de blev startet med.': 'Changes apply to new games. Games already started keep the rates they started with.',
  'Gemt. Nye spil i gruppen bruger nu disse spil og takster.': "Saved. New games in the group now use these games and rates.",
  'Sæt alle spil og takster tilbage til standard? (Først når du trykker Gem.)': 'Reset all games and rates to standard? (Only when you tap Save.)',
  'Nulstil til standard': 'Reset to standard', 'Ret spil og takster': 'Edit games and rates', 'Pointene følger gruppens takster.': "Points follow the group's rates.",
  'Ekstra spil': 'Extra games',

  // game
  'Runde': 'Round', 'runde': 'round', 'Giver': 'Dealer', 'giver': 'dealer', 'over': 'out', 'G': 'D',
  '+ Ny runde': '+ New round', 'Runder': 'Rounds', 'Spil': 'Game', 'Total': 'Total', 'Mangler runder:': 'Rounds short:',
  'Udvikling': 'Progress', 'Stillingen runde for runde': 'The standings round by round', 'Start': 'Start',
  'Fortryd runde': 'Undo round', 'Afslut spil': 'Finish game', 'Slet sidste runde?': 'Delete the last round?',
  'Afslut spillet og vis resultat?': 'Finish the game and show the result?', 'Startere': 'Starters', 'valgt': 'chosen',
  'Vælg de fire spillere, der starter. Derefter rykker bordet én plads med uret for hver runde.': 'Choose the four players who start. The table then moves one seat clockwise each round.',
  'Ingen runder endnu.': 'No rounds yet.', 'Indtastet resultat': 'Entered result', 'Betaler': 'Pays', 'I alt': 'Total',

  // round entry
  'Ved bordet:': 'At the table:', 'Hvilket spil?': 'Which game?', 'Hvor mange stik er meldt?': 'How many tricks were bid?',
  'Trumf': 'Trumps', 'Almindelig': 'Normal', '♣ Klør · dobbelt': '♣ Clubs · double', 'Hvem melder?': 'Who is bidding?',
  'Makker?': 'Partner?', 'Ingen – alene (1 mod 3)': 'None – alone (1 against 3)', 'Hvem går med?': 'Who joins in?',
  'Hvem vandt og tabte?': 'Who won and who lost?', 'Vundet': 'Won', 'Tabt': 'Lost', 'Gem runde': 'Save round',
  'Gem ændringer': 'Save changes', 'Ret runde': 'Edit round', 'Slet runde': 'Delete round',

  // result and podium
  'Resultat': 'Result', 'Samlet pulje': 'Total pot', 'Genåbn spil': 'Reopen game', 'Se kåringen igen': 'See the awards again',
  'Spillet er afsluttet 🏆': 'The game is over 🏆', 'Hvem var med?': 'Who played?', 'Fravælg dem, der ikke var med.': 'Deselect anyone who did not play.',
  'Slutpoint': 'Final points', 'Vælg hvem der var med.': 'Choose who played.', 'Der skal være mindst 4 spillere.': 'There must be at least 4 players.',
  'Gem resultat': 'Save result', 'Ret resultat': 'Edit result',
  'Skriv point for alle spillere (0 hvis de gik lige op).': 'Enter points for every player (0 if they broke even).',

  // settings
  'Indstillinger': 'Settings', 'Gælder kun på denne telefon': 'Applies to this phone only', 'Lyd': 'Sound', 'Vibration': 'Vibration',
  'Pop-ups': 'Pop-ups', 'Notifikationer': 'Notifications', 'Sprog': 'Language',
  'Appens sprog på denne telefon': "The app's language on this phone",
  'Kortlyd ved ny runde, fanfare når et spil eller en sæson slutter, klokke ved nye trofæer': 'A card sound for each new round, a fanfare when a game or season ends, a bell for new trophies',
  'Ved ny runde, 3 og 5 i træk, nye trofæer og når et spil eller en sæson slutter': 'For a new round, 3 and 5 in a row, new trophies and when a game or season ends',
  'Varm/kold stime, nye arketyper og nye trofæer': 'Hot and cold streaks, new archetypes and new trophies',
  'Ny runde, spil afsluttet, nyt trofæ og sæson afsluttet – når appen ligger i baggrunden': 'New round, game finished, new trophy and season finished – while the app is in the background',
  'Notifikationer er slået til': 'Notifications are on', 'Sådan ser de ud, når en anden taster en runde.': 'This is how they look when someone else enters a round.',
  'Denne browser understøtter ikke notifikationer.': 'This browser does not support notifications.',
  'På iPhone virker notifikationer kun, når appen er føjet til hjemmeskærmen. Åbn den derfra og prøv igen.': 'On iPhone, notifications only work when the app has been added to the home screen. Open it from there and try again.',
  'Notifikationer er slået fra. Åbn iPhonens Indstillinger → Notifikationer → Whist, slå "Tillad notifikationer" til og prøv igen.': 'Notifications are off. Open the iPhone Settings → Notifications → Whist, turn on "Allow Notifications" and try again.',
  'Notifikationer er slået fra. Hold fingeren på Whist-ikonet → ⓘ Appinfo → Notifikationer, slå dem til og prøv igen.': 'Notifications are off. Press and hold the Whist icon → ⓘ App info → Notifications, turn them on and try again.',
  'Notifikationer er blokeret. Tryk på ikonet til venstre for adressen → Tilladelser → Notifikationer → Tillad, og prøv igen.': 'Notifications are blocked. Tap the icon left of the address → Permissions → Notifications → Allow, and try again.',

  // stats, seasons, records, trophies
  'Alle sæsoner': 'All seasons', 'alle sæsoner': 'all seasons', 'alle spil': 'all games', 'Foreløbig afregning': 'Provisional settlement',
  'Samlet afregning': 'Total settlement', 'Afregning': 'Settlement', 'Afslut og afregn': 'Finish and settle',
  'Ingen afsluttede spil i denne sæson endnu.': 'No finished games this season yet.', 'Rekorder': 'Records',
  'Rekorder vises, når der er spillet nogle runder.': 'Records appear once a few rounds have been played.',
  'Spillere': 'Players', 'Spiller': 'Player', 'Statistikken vises, når der er spillet nogle runder.': 'The statistics appear once a few rounds have been played.',
  'Indbyrdes opgør': 'Head to head', 'Mod hinanden': 'Against each other', 'Som makkere': 'As partners', 'som makker': 'as partner',
  'Vælg to forskellige spillere.': 'Choose two different players.', 'Rangeret efter': 'Ranked by', 'Kåringer': 'Awards',
  'Sæsonens vinder': 'Season winner', 'Sæsonens sponsor': 'Season sponsor', 'Trofæer': 'Trophies', 'Nyt trofæ': 'New trophy',
  'Ny arketype!': 'New archetype!', 'Arketyper ved bordet': 'Archetypes at the table', 'Ingen arketype endnu': 'No archetype yet',
  'Ingen arketype endnu – de gives tidligst efter 8 spillede runder.': 'No archetype yet – they are given after 8 rounds at the earliest.',
  'Skiller sig ikke ud endnu': 'Does not stand out yet', 'Kr': 'Kr', 'kr betalt': 'kr paid', 'Point': 'Points', 'point i alt': 'points in total',
  'pr. runde': 'per round', 'point pr. melding': 'points per bid', 'melder i snit': 'average bid', 'stik i snit': 'average tricks',
  'meldinger vundet': 'bids won', 'runder vundet': 'rounds won', 'spil vundet': 'games won', 'vundet som modspiller': 'won as opponent',
  'gns. placering': 'average place', 'bedste stime': 'best streak', 'største gevinst': 'biggest win', 'største tab': 'biggest loss',
  'for få runder': 'too few rounds', 'delte spil': 'shared games', 'egne spil': 'own games', 'kun indtastede spil': 'entered games only',
  'Kun på denne telefon': 'Only on this phone', 'Længste stime': 'Longest streak',
  'Beløb = indskud pr. spil plus minuspoint efter gruppens takster.': "Amount = stake per game plus minus points, at the group's rates.",
  'Højeste score i ét spil': 'Highest score in one game', 'Laveste score i ét spil': 'Lowest score in one game', 'Største enkeltrunde': 'Biggest single round',
  'Længste vinderstime': 'Longest winning streak', 'Længste taberstime': 'Longest losing streak', 'Flest vundne spil': 'Most games won',
  'Flest tabte spil': 'Most games lost', 'Flest vundne runder': 'Most rounds won', 'Vundne runder': 'Rounds won', 'Flest tabte runder': 'Most rounds lost',
  'Flest vundne runder i træk': 'Most rounds won in a row', 'Flest vundne sol-spil': 'Most misère games won', 'Største comeback': 'Biggest comeback',
  'Flest sejre': 'Most wins', 'Skarpeste melder': 'Sharpest bidder', 'Vandt den største andel af sine spil': 'Won the largest share of their games',
  'Bedst til at vinde sine meldinger': 'Best at winning their bids', 'Lå sidst, men endte i plus': 'Was last, but finished in plus',
  // archetypes
  'Storspilleren': 'The High Roller', 'Melder flest stik i snit': 'Bids the most tricks on average',
  'Uforudsigelige': 'The Unpredictable', 'Melder vildt forskelligt og skifter spil hele tiden': 'Bids all over the place and keeps switching games',
  'Den Snu': 'The Sly One', 'Melder lavt, men ender med mange stik': 'Bids low, but ends up with many tricks',
  'Comeback-kongen': 'The Comeback King', 'Ligger sidst undervejs, men ender i plus': 'Trails along the way, but finishes in plus',
  'Gambleren': 'The Gambler', 'Går oftest alene 1 mod 3': 'Most often goes alone, 1 against 3',
  'Klovnen': 'The Clown', 'Taber flest af sine egne meldinger': 'Loses the most of their own bids',
  'Den Heldige': 'The Lucky One', 'Får præcis de stik der er meldt': 'Takes exactly the tricks that were bid',
  'Spøgelset': 'The Ghost', 'Kommer aldrig med den højeste melding': 'Never makes the highest bid',
  'Ræven': 'The Fox', 'Vinder mest som makker': 'Wins the most as a partner', 'Magneten': 'The Magnet', 'Bliver oftest valgt som makker': 'Is chosen as partner most often',
  'Muren': 'The Wall', 'Vinder oftest som modspiller': 'Most often wins as an opponent', 'Slangen': 'The Snake', 'Knækker flest store meldinger': 'Breaks the most big bids',
  // rule presets and money
  'Start fra': 'Start from', 'Vælg en skabelon, og tilpas den nedenfor. Intet gemmes, før du trykker Gem.': 'Choose a template and adjust it below. Nothing is saved until you tap Save.',
  'Alle betaler et indskud pr. spil, og minuspoint betales oveni. Pengene samles i en fælles pulje og gøres op, når sæsonen slutter.': 'Everyone pays a stake per game, plus their minus points. The money goes into a shared pot that is settled when the season ends.', 'I afregner direkte med hinanden, når sæsonen slutter: minuspoint betaler, pluspoint får.': 'You settle directly with each other when the season ends: minus points pay, plus points receive.', 'Når gruppen er oprettet, kommer du til pointoversigten, hvor du sætter jeres egne point for hvert spil. Alt kan rettes senere under Spil og takster. Gruppen får automatisk en kode, som de andre bruger til at tilslutte sig.': 'When the group is created you go to the points table, where you set your own points for each game. Everything can be changed later under Games and points. The group gets a code automatically, which the others use to join.', 'Den almindelige takstoversigt for 4 mands whist. Alt kan rettes senere under Spil og takster. Gruppen får automatisk en kode, som de andre bruger til at tilslutte sig.': 'The standard points table for 4-player whist. Everything can be changed later under Games and points. The group gets a code automatically, which the others use to join.',
  'Indskud pr. spil + minuspoint i en fælles pulje.': 'Stake per game + minus points into a shared pot.', 'Minuspoint betaler, pluspoint får.': 'Minus points pay, plus points receive.', 'Ingen penge, kun stillingen.': 'No money, just the standings.', 'Gøres op ved sæsonens slutning.': 'Settled when the season ends.', 'Mellem spillere': 'Between players', 'Standard': 'Standard', 'Du sætter pointene, når gruppen er oprettet.': 'You set the points once the group is created.', 'Den almindelige takstoversigt for 4 mands whist.': 'The standard points table for 4-player whist.', 'Alt kan rettes senere under Spil og takster. Gruppen får en kode, som de andre bruger til at tilslutte sig.': 'Everything can be changed later under Games and points. The group gets a code the others use to join.',
  'Tilføj spillerne i gruppen.': 'Add the players in the group.', 'Gruppe:': 'Group:', 'Eget spil:': 'Own game:', 'Point når melderen får præcis det meldte antal stik (7–13). Hvert stik over giver trinnet ekstra, og hvert stik for lidt koster trinnet mere. Retter du "Pr. stik over/under", følger de højere meldinger med.': 'Points when the caller takes exactly the bid (7–13). Each trick over adds the step, and each trick short costs the step more. If you change "Per trick over/under", the higher bids follow.',
  'Hvor lavt man kan melde': 'How low you can bid', 'Standard er 7. Vælger I lavere, kommer der felter til de meldinger i tabellen nedenfor.': 'Standard is 7. If you choose lower, fields for those bids appear in the table below.',
  'Gruppens kode': 'Group code', 'Del koden, så de andre kan tilslutte sig og selv taste runder.': 'Share the code so the others can join and enter rounds themselves.',
  'Tryk for at skifte mellem dansk og engelsk': 'Tap to switch between Danish and English', 'Skift sprog': 'Change language', 'Omdøb gruppen': 'Rename the group', 'Gruppens navn': 'Group name',
  'Pointoversigt': 'Points table', 'Standard takster': 'Standard points', 'Egne takster': 'Your own points', 'Klassisk': 'Classic', 'Om småpenge': 'For small change', 'Kun point': 'Points only', 'Enkel aften': 'Simple evening',
  'Alle spil, indskud til fælleskassen + 1 pr. minuspoint': 'All games, a stake into the shared pot + 1 per minus point',
  'Alle spil, I afregner direkte med hinanden: 1 pr. point': 'All games, you settle directly with each other: 1 per point',
  'Alle spil, ingen penge – kun stillingen tæller': 'All games, no money – only the standings count',
  'Kun Alm., Sol og Ren sol, uden klør-trumf, kun point': 'Only Normal, Misère and Pure misère, no clubs trumps, points only',
  'Kopiér fra en anden gruppe': 'Copy from another group', 'Fælleskasse': 'Shared pot', 'Mellem spillerne': 'Between players', 'Ingen penge': 'No money',
  'Alle betaler et indskud pr. spil, og minuspoint betales oveni. Pengene samles i en fælles pulje.': 'Everyone pays a stake per game, and minus points are paid on top. The money goes into a shared pot.',
  'I afregner direkte med hinanden: minuspoint betaler, pluspoint får. Appen viser, hvem der skal betale hvem.': 'You settle directly with each other: minus points pay, plus points receive. The app shows who pays whom.',
  'Der spilles kun om point. Ranglisten viser stillingen uden beløb.': 'You play for points only. The ranking shows the standings without amounts.',
  'Møntenhed': 'Currency', 'fx kr, €, $ eller £': 'e.g. kr, €, $ or £', 'Hvem betaler hvem': 'Who pays whom', 'Alle går lige op.': 'Everyone breaks even.',
  'går lige op': 'breaks even', 'betaler': 'pays', 'Foreløbig stilling': 'Provisional standings', 'Samlet stilling': 'Overall standings', 'Stilling': 'Standings',
  'Regler at starte med (kan altid rettes senere under Spil og takster):': 'Rules to start with (you can always change them later under Games and rates):',
  'Ret dine spil og takster ›': 'Edit your games and rates ›', 'Gemt. Dine nye egne spil bruger nu disse spil og takster.': 'Saved. Your new own games now use these games and rates.',
  'Fravælg de spil, I ikke spiller i aften. Pointene følger dine egne takster.': 'Deselect the games you are not playing tonight. Points follow your own rates.',
  'Fravælg de spil, I ikke spiller i aften. Pointene følger gruppens takster.': "Deselect the games you are not playing tonight. Points follow the group's rates.",
  'Navn, fx Torsdagsklubben': 'Name, e.g. The Thursday Club', 'ingen penge, kun point': 'no money, points only',
  // night summary, undo, table marks
  'Del aftenen': 'Share the night', 'Aftenens whist': "Tonight's whist", 'Vinder': 'Winner', 'Vinderne': 'Winners', 'Stillingen': 'Standings',
  'Største runde': 'Biggest round', 'Aftenens arketyper': "Tonight's archetypes", 'Aftenens stilling': "Tonight's standings", 'Genåbn': 'Reopen', 'Slet': 'Delete', 'Vinderstime': 'Winning streak', 'indtastet resultat': 'entered result', 'runder': 'rounds',
  'Billedet kunne ikke laves.': 'The picture could not be made.', 'Kunne ikke dele billedet.': 'Could not share the picture.',
  'Fortryd': 'Undo', 'melder først': 'bids first',
  'Klør-konge': 'King of Clubs', 'Vind 3 meldinger med klør som trumf': 'Win 3 bids with clubs as trumps',
  'Ensom ulv': 'Lone Wolf', 'Gå alene 1 mod 3 og vind': 'Go alone 1 against 3 and win', 'Enegænger': 'Loner', 'Vind 5 gange alene 1 mod 3': 'Win alone 1 against 3 five times',
  // trophies
  'Første spil': 'First game', 'Spil et spil færdigt': 'Finish a game', 'Stamgæst': 'Regular', 'Spil 10 spil': 'Play 10 games',
  'Veteran': 'Veteran', 'Spil 50 spil': 'Play 50 games', 'Første sejr': 'First win', 'Vind et spil': 'Win a game', 'Mester': 'Master',
  'Vind 10 spil': 'Win 10 games', 'Varm hånd': 'Hot hand', 'Vind 3 runder i træk': 'Win 3 rounds in a row', 'Ustoppelig': 'Unstoppable',
  'Vind 5 runder i træk': 'Win 5 rounds in a row', 'Solskin': 'Sunshine', 'Vind en sol': 'Win a misère', 'Solkonge': 'Sun King', 'Vind 10 sol': 'Win 10 misères',
  'Storspiller': 'Big player', 'Vind en melding på 10 stik eller mere': 'Win a bid of 10 tricks or more', 'Skarpskytte': 'Sharpshooter',
  'Få præcis det meldte 10 gange': 'Take exactly what was bid 10 times', 'Comeback': 'Comeback', 'Lig sidst og slut i plus': 'Be last and finish in plus',
  'Bolværk': 'Bulwark', 'Stop 25 meldinger som modspiller': 'Stop 25 bids as an opponent', '100 runder': '100 rounds', 'Spil 100 runder': 'Play 100 rounds',
};
// game names on the cards and in the lists
Object.assign(window.I18N_EN, GAME);

const n = (x, one, many) => (+x === 1 ? one : many);
const moneyEn = x => x.replace(/^I afregner med hinanden: (.+) pr\. point$/, 'you settle with each other: $1 per point')
  .replace(/^(.+) indskud \+ (.+) pr\. minuspoint$/, '$1 stake + $2 per minus point').replace(/^ingen penge, kun point$/, 'no money, points only');
window.I18N_RULES = [
  // round lines like "1. 8 Alm. (2v2) – 11 stik"
  [/^(\d+\. )?(\d+ )?(Alm\.|Halve|\d VIP|Sol|Ren sol|Bordoplægger|Ren bordoplægger)( ♣×2)? \((?:(2v2)|(1v3)|(\d+) på sol)\)(?: – (\d+) stik)?$/,
    (m, k, bid, g, c, v22, v13, many, st) => `${k || ''}${bid || ''}${game(g)}${c || ''} (${v22 ? '2v2' : v13 ? '1v3' : many + ' on misère'})${st ? ` – ${st} tricks` : ''}`],
  [/^± pr\. stik(.*)$/, '± per trick$1'], [/^får (.+)$/, 'receives $1'], [/^(.+) · kun på denne telefon$/, '$1 · only on this phone'],
  [/^Reglerne fra (.+) er hentet\. Tryk Gem for at bruge dem\.$/, 'The rules from $1 have been copied. Tap Save to use them.'],
  [/^Indskud pr\. spil \((.+)\)$/, 'Stake per game ($1)'], [/^(.+) pr\. minuspoint$/, '$1 per minus point'], [/^(.+) pr\. point$/, '$1 per point'],
  [/^(.+)\. Gruppen får automatisk en kode, som de andre bruger til at tilslutte sig\.$/, (m, d) => `${window.tr(d)}. The group gets a code automatically, which the others use to join.`],
  [/^Penge: (.+)\.$/, (m, x) => 'Money: ' + moneyEn(x) + '.'],
  [/^Runde (\d+) er gemt$/, 'Round $1 saved'], [/^Runde (\d+) er fjernet$/, 'Round $1 removed'], [/^(Vundet|Tabt) (\d+) i træk$/, (m, w, k) => `${w === 'Vundet' ? 'Won' : 'Lost'} ${k} in a row`],
  [/^Ret runde (\d+)$/, 'Edit round $1'], [/^Runde (\d+)$/, 'Round $1'], [/^Sæson (\d+)$/, 'Season $1'], [/^sæson (\d+)$/, 'season $1'],
  [/^(.+) giver kort$/, '$1 deals'], [/^(.+) giver næste runde$/, '$1 deals the next round'],
  [/^Sidder over: (.+)$/, 'Sitting out: $1'], [/^Ikke med: (.+) – de betaler gennemsnittet på ranglisten\.$/, 'Not playing: $1 – they pay the average on the ranking.'],
  [/^· (.+?) · (\d+) runder spillet$/, (m, d, r) => `· ${d} · ${r} ${n(r, 'round', 'rounds')} played`],
  [/^(\d+) spillere · (\d+) spil · (.+)$/, (m, p, g, rest) => `${p} ${n(p, 'player', 'players')} · ${g} ${n(g, 'game', 'games')} · ${window.tr(rest)}`],
  [/^(\d+) spillere · (\d+) spil$/, (m, p, g) => `${p} ${n(p, 'player', 'players')} · ${g} ${n(g, 'game', 'games')}`],
  [/^(\d+) spillere$/, (m, p) => `${p} ${n(p, 'player', 'players')}`], [/^(\d+) spil · kode (.+)$/, (m, g, c) => `${g} ${n(g, 'game', 'games')} · code ${c}`],
  [/^(.+?) · (\d+) runder · (\d+) spil pr\. spiller$/, (m, d, r, g) => `${d} · ${r} ${n(r, 'round', 'rounds')} · ${g} ${n(g, 'game', 'games')} per player`],
  [/^(.+?) · (\d+) runder$/, (m, d, r) => `${d} · ${r} ${n(r, 'round', 'rounds')}`],
  [/^(.+) vinder!$/, '$1 wins!'], [/^betaler (.+)$/, 'pays $1'], [/^Betaler = (.+)\.$/, 'Pays = $1.'], [/^(.+) vandt sæsonen$/, '$1 won the season'],
  [/^(.+) vandt$/, '$1 won'], [/^(.+) tabte$/, '$1 lost'], [/^(.+) tabte – takst (\d+)$/, '$1 lost – rate $2'], [/^(.+) vandt – takst (\d+)$/, '$1 won – rate $2'],
  [/^Alle sol-spillere tabte – takst (\d+)$/, 'All misère players lost – rate $1'],
  [/^Hvor mange stik fik (.+)\?$/, 'How many tricks did $1 take?'], [/^Vandt (.+)\?$/, 'Did $1 win?'], [/^Ingen – kun (.+)$/, 'None – only $1'],
  [/^Vælg dem, der også spiller (.+) – hver spiller sin egen\.$/, (m, g) => `Choose anyone else playing ${game(g)} – each plays their own.`],
  [/^Slet runde (\d+)\? Pointene bliver regnet om\.$/, 'Delete round $1? The points will be recalculated.'],
  [/^Slet spillet med (.+) permanent\?$/, 'Delete the game with $1 permanently?'],
  [/^Fjern (.+) fra gruppen\? Tidligere spil bevares\.$/, 'Remove $1 from the group? Earlier games are kept.'],
  [/^(.+) er allerede i gruppen\.$/, '$1 is already in the group.'], [/^Der er allerede en spiller, der hedder (.+)\.$/, 'There is already a player called $1.'],
  [/^Forlad (.+)\? Gruppen og dens spil forsvinder fra din telefon, men bliver hos de andre\.$/, 'Leave $1? The group and its games disappear from your phone, but stay with the others.'],
  [/^Slet gruppen (.+)\? Dens (\d+) spil slettes også og kan ikke gendannes\.$/, 'Delete the group $1? Its $2 games are deleted too and cannot be restored.'],
  [/^(.+) ejer nu (.+)\.$/, '$1 now owns $2.'],
  [/^Overdrag (.+) til (.+)\? (.+) bliver ejer og kan slette gruppen\. Du er stadig medlem og kan spille som før\.$/, 'Hand over $1 to $2? $3 becomes the owner and can delete the group. You stay a member and can play as before.'],
  [/^Der er ingen at overdrage til endnu\. Den nye ejer skal først oprette en konto, tilslutte sig med koden (.+) og vælge sit navn under "Hvem er du\?"\.$/,
    'There is no one to hand over to yet. The new owner must first create an account, join with the code $1 and choose their name under "Who are you?".'],
  [/^Gruppen "(.+)" er oprettet med koden (.+)\. Tilføj spillerne nedenfor – koden kan deles fra spillet\.$/, 'The group "$1" has been created with the code $2. Add the players below – the code can be shared from the game.'],
  [/^Pointene skal give 0 i alt, men giver nu (.+)\. Kontrollér tal og fortegn\.$/, 'The points must add up to 0, but now add up to $1. Check the numbers and signs.'],
  [/^(.+) har spillet færre runder\. Afslut alligevel\?$/, '$1 played fewer rounds. Finish anyway?'],
  [/^Afslut sæson (\d+) og afregn$/, 'Finish season $1 and settle'],
  [/^Afslut sæson (\d+) og afregn\? Stillingen bliver endelig, sæsonen gemmes med alle sine spil og statistik, og sæson (\d+) starter\.$/,
    'Finish season $1 and settle? The standings become final, the season is saved with all its games and statistics, and season $2 begins.'],
  [/^Sæson (\d+) er afsluttet 🏆$/, 'Season $1 is over 🏆'], [/^Sæson (\d+) er slut$/, 'Season $1 has ended'],
  [/^Tilføj mig som (.+)$/, 'Add me as $1'], [/^(.+) fører med (.+)$/, '$1 leads with $2'],
  [/^(\d+) sidder over hver runde\. Efter hver runde rykker alle én plads med uret\.$/, (m, k) => `${k} ${n(k, 'player sits', 'players sit')} out each round. After each round everyone moves one seat clockwise.`],
  [/^Tryk på den plads, (.+) skal bytte med\.$/, 'Tap the seat $1 should swap with.'],
  [/^(.+) · skriv hver spillers slutpoint$/, "$1 · enter each player's final points"],
  [/^(\d+) kr$/, '$1 kr'], [/^(.+) i træk$/, '$1 in a row'], [/^Vundet (\d+) i træk$/, 'Won $1 in a row'], [/^Tabt (\d+) i træk$/, 'Lost $1 in a row'],
  [/^(.+) af (.+) vundet \((\d+)%\)$/, '$1 of $2 won ($3%)'], [/^(\d+)% af spillene$/, '$1% of the games'], [/^(\d+)% vundet$/, '$1% won'],
  [/^bedst placeret i (\d+) fælles spil$/, 'placed higher in $1 shared games'], [/^(.+) og (.+) har ikke spillet sammen endnu\.$/, '$1 and $2 have not played together yet.'],
  [/^Nyt trofæ: (.+)$/, (m, x) => 'New trophy: ' + window.tr(x)], [/^Spillet (.+)$/, 'Played $1'],
  [/^Rækker viser meldte stik, kolonner opnåede stik\. Hvid er vundet, rød er tabt\.(?: \(højst (\d+)\)\.)?$/, (m, c) => `Rows show tricks bid, columns tricks taken. White is won, red is lost.${c ? ` (at most ${c}).` : ''}`],
  [/^1 mod 3: Melderen får eller betaler tre gange taksten.*$/, s => '1 against 3: the bidder wins or pays three times the rate, the others once each. 2 against 2: everyone wins or pays once. Players sitting out get 0.' +
    (s.match(/Klør som trumf \((.+?)\): taksten fordobles\./) ? ` Clubs as trumps (${game(s.match(/Klør som trumf \((.+?)\)/)[1])}): the rate is doubled.` : '') +
    (s.match(/højst (\d+): i 2 mod 2 vinder\/taber man højst (\d+), alene højst (\d+)\./) ? (([, a, b, c]) => ` The rate per opponent is at most ${a}: in 2 against 2 you win or lose at most ${b}, alone at most ${c}.`)(s.match(/højst (\d+): i 2 mod 2 vinder\/taber man højst (\d+), alene højst (\d+)\./)) : '') +
    ' Points in a round always add up to 0.' +
    (/Der spilles kun om point\./.test(s) ? ' You play for points only.' : '') +
    (s.match(/Penge: (.+) \(fx −40 point = (.+)\)\.$/) ? (([, m, l]) => ` Money: ${moneyEn(m)} (e.g. −40 points = ${l.replace(/^betaler/, 'pays').replace(/^får/, 'receives')}).`)(s.match(/Penge: (.+) \(fx −40 point = (.+)\)\.$/)) : '')],
];
})();
