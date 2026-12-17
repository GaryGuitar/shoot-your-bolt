# Shoot Your Bolt: setup guide

You only do this once. It takes about 15 minutes. You need a computer for steps 1 and 2. Step 3 is on your phone.

What's in this folder:

- `index.html` is the DJ page. Scanning a card opens it on the phone.
- `cards.html` is the card printer.
- `songs.csv` is the song list. One row per card.
- `config.js`, `common.js` and `qrcode.js` make it all work. You don't need to touch them.

## Step 1. Put the game online (GitHub, free)

Spotify only works with a page that has a fixed web address, so the game lives on GitHub Pages. It's free.

1. Go to https://github.com/signup and make a free account. Pick a short username, because it becomes part of the web address on every card.
2. Connect it to Claude at https://claude.ai/connect-github.
3. Tell Claude in the project "GitHub is connected" and give your username. Claude creates the game's page and tells you its address, which looks like `https://YOURNAME.github.io/shoot-your-bolt/`.
4. Claude may ask you to make the project public (GitHub's free plan only serves public pages). Claude sends you the exact link. You'll see a red "Change visibility" button there: choose Public, then confirm. The song list will be public too, which is fine.

## Step 2. Make your Spotify key (Spotify Developer Dashboard)

1. Go to https://developer.spotify.com/dashboard and log in with your **Premium** Spotify account.
2. If it asks, accept the developer terms and confirm your email.
3. Press **Create app** and fill in the form:
   - App name: `Shoot Your Bolt`
   - App description: `Party game song player`
   - Website: leave it empty
   - Redirect URIs: paste the address from Step 1 exactly, including the `/` at the end, for example `https://YOURNAME.github.io/shoot-your-bolt/`, then press **Add**
   - Which APIs: tick **Web API** and **Web Playback SDK**
   - Tick the box to agree to the terms, then press **Save**
4. On your new app's page, press **Settings**. Copy the **Client ID** (32 letters and numbers). You do **not** need the Client Secret. Keep that one private.
5. Only if friends will log in with their own Spotify accounts: in **Settings > User Management**, add their name and the email of their Spotify account. Spotify allows up to 5 people. You don't need to add yourself.

## Step 3. First run on the phone

1. On the DJ phone, open the game's address from Step 1.
2. Paste the Client ID into the box and press **Save**. Or send the Client ID to Claude, who can save it into the game so no phone ever asks for it.
3. Press **Log in with Spotify** and log in with the Premium account. The phone remembers it.
4. Open the Spotify app on that phone once, play any song for a second and pause it. This wakes Spotify up so the game can find it.

## Printing the cards

1. On a computer, open the game's address and add `cards.html` to the end, for example `https://YOURNAME.github.io/shoot-your-bolt/cards.html`.
2. Press **Print**. In the print box:
   - Scale: **100%** or "Actual size" (not "Fit to page")
   - Margins: **None**
   - **Two-sided**, flip on **long edge**
   - Turn on "Background graphics" if you see it
3. Print one sheet first and hold it up to a light. The number on each back should sit behind the same number on the front. If they're swapped left to right, untick "Mirror backs" and print again.
4. Cut along the dotted lines. Thin card (about 250 gsm) feels nicest.

## Adding songs

Open `songs.csv` (on GitHub, press the pencil icon to edit it) and add a row:

```
card,artist,title,year,spotify,skip
21,Fleetwood Mac,Dreams,1977,,
```

- **card**: the next number. Mix the order up so card numbers don't hint at the decade.
- **spotify**: optional. Leave it empty and the game searches Spotify itself. If it ever picks the wrong version (a live one, say), find the right song in Spotify, choose Share > Copy song link, and paste the link here.
- **skip**: optional. Only for songs that open with silence: the number of seconds to skip, for example `2.5`.

Then print just the new cards by typing the numbers into the "Cards" box, for example `21-29`.

To check every song at once, open `cards.html`, choose **More options**, then **Check songs on Spotify**. (Log in on the player page in that same browser first.)

## Playing

- Scan a card with the phone's normal camera app. The page opens on that card.
- Press **Shoot your bolt!** after the table answers "Are you ready to play?".
- **2 seconds**, **5 seconds** (for testing, scores the same as 10) and **10 seconds** always play from the very start of the song. **Full song** lets it run. **Stop** stops it.
- **Reveal** shows artist, title and year. Then press **Scan next card** to scan the next one without leaving the page (the first time, allow camera access).
- Spotify plays through the phone's Spotify app. To use a Bluetooth or smart speaker, connect the phone to it as usual, or pick it under **Settings > Play songs on**.

## If something goes wrong

- **"Spotify isn't awake on this phone"**: open the Spotify app, play and pause any song, come back, and press the button again. Phones put Spotify to sleep after a while.
- **The 2 second clip is too long or too short**: under **Settings**, move the "Clip timing" slider. Right makes clips shorter.
- **"Spotify refused"**: the account playing isn't Premium, or isn't added under User Management (see Step 2.5).
- **Spoiler warning**: the Spotify app and the phone's lock screen show the song name. Keep the DJ phone's screen facing the DJ.
