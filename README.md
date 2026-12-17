# Copy Edit This — starter project

A small, static React app for newsroom copy-editing exercises. Challenges are stored in `public/challenges.json`. Firebase is used only for the shared leaderboard; no login, Cloud Functions, or paid Blaze plan is required.

## Before you start

Install:
1. Node.js LTS: https://nodejs.org/
2. Firebase CLI: `npm install -g firebase-tools`

Use Windows Command Prompt (cmd.exe) for the commands below.

## 1. Run it on your laptop

Open Command Prompt in this project folder:

```bat
npm install
npm run dev
```

Open the local URL Vite prints (usually http://localhost:5173).

The challenge itself works without Firebase. The shared leaderboard appears only after Firebase is configured.

## 2. Create a Firebase project (free Spark plan)

1. Go to https://console.firebase.google.com/ and sign in with a Google account.
2. Click **Add project**. Give it a name, e.g. `copy-edit-this-newsroom`.
3. Google Analytics is optional; you can turn it off.
4. In the project, open **Build → Firestore Database** and click **Create database**.
5. Choose **Start in production mode**. Select a location close to your participants, preferably `asia-south1` (Mumbai), if offered. The database location cannot be changed later.
6. Open **Project settings** (gear icon) → **General** → **Your apps** → click the Web `</>` icon.
7. Register the app with a nickname such as `Copy Edit This Web`. You do not need Firebase Hosting setup from this wizard.
8. Firebase shows a configuration object. Copy its values into `src/firebase.ts`, replacing all `PASTE_...` placeholders.

## 3. Publish Firestore rules

In Firebase Console → **Firestore Database** → **Rules**, replace the rules with the complete contents of this project's `firestore.rules`, then click **Publish**.

These rules deliberately allow anyone who can reach the app to read the leaderboard and submit a score. They prevent updates/deletes and limit the shape of submitted data, but they do not prove that a score is genuine. Do not use this for confidential or high-stakes records.

## 4. Deploy the website

In Command Prompt, from the project folder:

```bat
npm run build
firebase login
firebase init hosting
```

During `firebase init hosting`:
- Select **Use an existing project**, then choose the Firebase project you created.
- Public directory: enter `dist`
- Configure as a single-page app: **Yes**
- Set up automatic builds with GitHub: **No**
- If asked whether to overwrite `dist/index.html`, choose **No**.

Then deploy:

```bat
firebase deploy
```

Firebase prints a Hosting URL, usually `https://YOUR-PROJECT-ID.web.app`. Share that URL in your Outlook email.

If Firebase CLI asks about Firestore during init, you can select Firestore and point it to the existing `firestore.rules`, or skip it; the rules can be published in the Firebase Console as described above.

## 5. Add a new edition

Open `public/challenges.json`. Add another object to the array, separated by a comma. Example:

```json
{
  "id": "edition-002",
  "title": "The Tuesday Copy Edit",
  "dateLabel": "Edition 2",
  "paragraph": "Paste the paragraph containing one mistake here.",
  "mistake": "the exact incorrect word or phrase",
  "correction": "the corrected wording",
  "explanation": "Explain briefly why the original wording is wrong.",
  "published": true
}
```

Important:
- `id` must be unique for every edition. Use simple IDs such as `edition-002`.
- The `mistake` must appear in the paragraph exactly once (ignoring case and basic punctuation).
- For a multi-word mistake, any word in that phrase is accepted.
- Set `published` to `false` to hide an edition.
- Save the file, then run `npm run build` and `firebase deploy` to publish the new edition.

The app currently shows the first published challenge in the JSON file. For a new edition, set the old one to `published: false` and the new one to `true`. Keep old edition IDs unchanged if you want old leaderboard data to remain associated with that edition.

## 6. Important limitations

- No sign-in is used. A nickname and random participant ID are stored in the browser's local storage.
- “One entry per participant” is enforced only in that browser. Clearing browser data, using private browsing, or switching devices can create another entry.
- The answer key is included in the downloaded challenge JSON. This is intentional per the agreed requirements; a technically curious participant could inspect it.
- The shared leaderboard is public to anyone who has the app URL. Anyone can potentially submit a fabricated score or nickname. The rules are basic guardrails, not anti-cheat protection.
- Firebase Spark has no-cost quotas, but quotas and product terms can change. Check the current Firebase pricing page before deployment: https://firebase.google.com/pricing
- Avoid putting confidential newsroom copy, unpublished sensitive material, or unnecessary personal information into challenges or scores unless your company approves the external service.

## Troubleshooting

**`firebase` is not recognized:** close and reopen Command Prompt after installing the Firebase CLI. If it still fails, run `npm install -g firebase-tools` again.

**Leaderboard says Firebase is not configured:** check that `src/firebase.ts` contains the exact config values from Firebase Console, save, rebuild, and redeploy.

**Permission denied in Firestore:** check that you published the supplied `firestore.rules` to the same Firebase project used in `src/firebase.ts`.

**New challenge does not appear:** check that the JSON is valid, `published` is `true`, and you rebuilt and redeployed.
