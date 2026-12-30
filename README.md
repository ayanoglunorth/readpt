# readpt

An Android-first app for learning English from a book you actually want to read. Photograph the pages you are about to read, take a short "do you know this word?" quiz on the words they contain, then read them with tap-to-translate and your phone's text-to-speech. Words you save go into a notebook with spaced-repetition practice and CSV or Anki export.

It is built with Expo and React Native. The interface is in Turkish, and the target language is English.

## The idea

Vocabulary apps teach words from a list somebody else chose. readpt starts from your book. The quiz covers the words on the pages you are about to read, ranked by word frequency, so you learn what the next ten pages will throw at you. A level test sets the starting point, and your answers decide which words come back.

## What it does

- Scans pages of a paper book: the document scanner straightens and crops each page and on-device text recognition reads it. More pages can be added to the same book later. The page images are deleted as soon as their text is read.
- Lets you pick a page range by typing two numbers, tapping a length preset, or touching a map of the whole book. The map shows what you have already read.
- Quizzes you on the words from those pages before you read them.
- Translates a tapped word on the device when it can (ML Kit on Android, Apple Translation on iOS 18 and later). Otherwise it asks a small translation service for that single word.
- Reads the page aloud with the phone's text-to-speech.
- Follows your voice as you read aloud, with on-device speech recognition (Android 13 and later).
- Saves words with their sentence, and schedules them for review at growing intervals. Exports to CSV and Anki.
- Three reading surfaces: paper, sepia and night.

The quiz, level test and review logic lives in `engine/`, plain JavaScript with no React, so it can be reused on iOS or elsewhere unchanged. It is a port of the engine in the [Looptions](https://github.com/ayanoglunorth/looptions) browser extension.

## What leaves the phone

A book is copyrighted, so its text stays on the phone.

- Page scanning, text recognition, on-device translation and voice following run on the phone. Voice following is off when the phone has no offline speech model. Voices marked as network voices are not offered.
- The one thing sent out is a single word, when the phone cannot translate it itself. `src/lookup.ts` refuses to send anything longer. The translation worker answers with Cloudflare Workers AI or Microsoft Translator.
- The worker also receives anonymous totals of how many lookups were answered on the phone and by the worker.
- Book text is left out of Android's cloud backup (`plugins/backup-rules.js`). Saved words, each with its sentence, are backed up to your Google account like other app data. A direct phone-to-phone transfer copies everything.
- ML Kit (scanning, text recognition, translation) processes on the phone and sends Google usage metrics such as device information and performance, not images or text.

## Run it

You need Node.js and, for a phone build, the Android SDK or EAS Build.

```bash
npm install
npm test                   # engine tests
npx tsc --noEmit           # type check
npx expo start --web       # browser preview
npx expo run:android       # build and run on a device or emulator
```

Page scanning and voice following use native modules, so they need a development build (`npx expo run:android`), not Expo Go.

Copy `.env.example` to `.env` and set `EXPO_PUBLIC_LOOKUP_URL` to your own translation worker (the code is in the [Looptions](https://github.com/ayanoglunorth/looptions) repository) if you want lookups beyond on-device translation.

## Layout

```text
engine/   quiz, placement test, spaced repetition, export (plain JS, tested)
src/app/  screens (Expo Router)
plugins/  Expo config plugin for the Android backup rules
scripts/  rebuild the word-frequency list and the icons
docs/     design notes
```

The visual design is described in [`docs/DESIGN.md`](docs/DESIGN.md): cream paper, black ink, one orange, and hard offset shadows, drawn in code rather than with stock components.

## License

[MIT](LICENSE)
