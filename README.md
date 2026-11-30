# Poker Table
Learn four-seat fixed-limit Texas Hold’em in an English browser game with one human player, three computer opponents, and a computer dealer.
Start with 400 play-money chips per seat. The table uses 10/20 blinds, 20/40 limits, and a cap of four bet increases per street. Short stacks can call all-in. The coach, hand rankings, action history, and net chip changes explain each hand.
Run `python3 -m http.server 8000` in this folder, then visit `http://localhost:8000/`. For local offline installation use localhost. On a hosted copy, use HTTPS.
Open the game online once and allow its service worker to finish downloading the deck before playing offline. In browsers that support installation, use Install App or Add to Home Screen. Reloading starts a fresh practice session.
The card faces and backs use [Austin Gabriel’s Public Domain Deck](https://github.com/AustinGabriel/Public-Domain-and-CC0-Playing-Cards), distributed under [CC0](cards/LICENSE). The app icon is generated artwork.
