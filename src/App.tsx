import { useEffect, useMemo, useState } from "react";
import {
  collection, getDocs, query, where, doc, setDoc, serverTimestamp
} from "firebase/firestore";
import { db, firebaseConfigured } from "./firebase";
import type { Challenge, Score } from "./types";

type Token = { text: string; start: number; end: number };
const tokenise = (text: string): Token[] => {
  const out: Token[] = [];
  const re = /\S+/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text))) out.push({ text: match[0], start: match.index, end: match.index + match[0].length });
  return out;
};
const normalise = (s: string) => s.toLocaleLowerCase().replace(/[“”‘’"'.,!?;:()[\]{}]/g, "");

function phraseIndexes(
  paragraph: string,
  phrase: string,
  occurrence: number
): number[] {
  const words = tokenise(paragraph);
  const target = tokenise(phrase).map(t => normalise(t.text));

  if (!target.length || occurrence < 1) return [];

  let matchCount = 0;

  for (let i = 0; i <= words.length - target.length; i++) {
    const candidate = words
      .slice(i, i + target.length)
      .map(t => normalise(t.text));

    if (candidate.every((w, j) => w === target[j])) {
      matchCount++;

      if (matchCount === occurrence) {
        return target.map((_, j) => i + j);
      }
    }
  }

  return [];
}

function App() {
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [nickname, setNickname] = useState(localStorage.getItem("cet-nickname") || "");
  const [nameSaved, setNameSaved] = useState(Boolean(localStorage.getItem("cet-nickname")));
  const [attempts, setAttempts] = useState(0);
  const [wrongIndex, setWrongIndex] = useState<number | null>(null);
  const [completed, setCompleted] = useState(false);
  const [leaderboard, setLeaderboard] = useState<Score[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/challenges.json")
      .then(r => { if (!r.ok) throw new Error("Could not load challenges.json"); return r.json(); })
      .then((items: Challenge[]) => {
        const published = items.filter(c => c.published);
        setChallenges(published);
        setSelectedId(published[0]?.id || "");
      })
      .catch(() => setMessage("Couldn't load the challenges. Please refresh or contact the person who shared this edition."))
      .finally(() => setLoading(false));
  }, []);

  const challenge = challenges.find(c => c.id === selectedId);
  const tokens = useMemo(() => challenge ? tokenise(challenge.paragraph) : [], [challenge]);
  const correctIndexes = useMemo(
  () => challenge
    ? phraseIndexes(
        challenge.paragraph,
        challenge.mistake.text,
        challenge.mistake.occurrence
      )
    : [],
  [challenge]
);
  const attemptKey = challenge ? `cet-${challenge.id}-completed` : "";
  const participantId = useMemo(() => {
    let id = localStorage.getItem("cet-participant-id");
    if (!id) { id = crypto.randomUUID(); localStorage.setItem("cet-participant-id", id); }
    return id;
  }, []);

  useEffect(() => {
    if (!challenge) return;
    const saved = localStorage.getItem(attemptKey);
    setCompleted(Boolean(saved));
    setAttempts(0);
    setWrongIndex(null);
    setMessage("");
  }, [challenge?.id]);

  async function loadLeaderboard(challengeId: string) {
    if (!db) { setLeaderboard([]); return; }
    try {
      const q = query(collection(db, "scores"), where("challengeId", "==", challengeId));
      const snapshot = await getDocs(q);
      const rows = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Score));
      rows.sort((a, b) => a.incorrectAttempts - b.incorrectAttempts || a.completedAt - b.completedAt);
      setLeaderboard(rows.slice(0, 20));
    } catch {
      setMessage("The shared leaderboard couldn't be loaded. Check your Firebase setup and Firestore rules.");
    }
  }

  useEffect(() => { if (challenge) void loadLeaderboard(challenge.id); }, [challenge?.id]);

  function chooseWord(index: number) {
    if (!challenge || completed || !nameSaved) return;
    if (correctIndexes.includes(index)) {
      setCompleted(true);
      localStorage.setItem(attemptKey, "yes");
      setWrongIndex(null);
      void saveScore(challenge, attempts);
    } else {
      setAttempts(n => n + 1);
      setWrongIndex(index);
    }
  }

  async function saveScore(c: Challenge, incorrectAttempts: number) {
    if (!db) return;
    const id = `${c.id}_${participantId}`;
    const row = {
      challengeId: c.id,
      nickname: nickname.trim().slice(0, 30),
      incorrectAttempts,
      completedAt: Date.now(),
      createdAt: serverTimestamp()
    };
    try {
      await setDoc(doc(db, "scores", id), row);
      await loadLeaderboard(c.id);
    } catch {
      setMessage("You found the mistake, but your score couldn't be saved to the shared leaderboard.");
    }
  }

  function saveNickname() {
    const clean = nickname.trim().slice(0, 30);
    if (!clean) return;
    localStorage.setItem("cet-nickname", clean);
    setNickname(clean);
    setNameSaved(true);
  }

  if (loading) return <main className="shell"><p className="muted">Loading edition…</p></main>;

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand-mark">LM</div>
        <div><div className="brand">LANGUAGE MATTERS QUIZ</div><div className="tagline">An exercise in language and grammar.</div></div>
        <span className="edition-pill">HAPPIEST HEALTH KNOWLEDGE</span>
      </header>

      <section className="intro">
        <p className="eyebrow">Quiz #1</p>
        <h1>Spot the error</h1>
        <p className="intro-copy">Here is one passage that contains one error in grammar or usage. Click on the word or words you think are wrong. If you get it right, you will see the explanation. If you're wrong, try again.</p>
      </section>

      {!nameSaved ? (
        <section className="name-panel">
          <label htmlFor="nickname">What should we call you on the leaderboard?</label>
          <div className="name-row">
            <input id="nickname" value={nickname} maxLength={30} onChange={e => setNickname(e.target.value)} onKeyDown={e => e.key === "Enter" && saveNickname()} placeholder="Your name or newsroom nickname" />
            <button onClick={saveNickname}>Let's begin</button>
          </div>
          <p className="fineprint">No account or password. Your nickname is used for the leaderboard.</p>
        </section>
      ) : (
        <div className="welcome-row"><span>Playing as <strong>{nickname}</strong></span><button className="text-button" onClick={() => { setNameSaved(false); }}>Change name</button></div>
      )}

      {message && <div className="notice">{message}</div>}

      {challenge ? (
        <div className="content-grid">
          <section className="challenge-card">
            <div className="card-meta"><span>{challenge.dateLabel || "CURRENT EDITION"}</span><span>01 MISTAKE</span></div>
            <h2>{challenge.title}</h2>
            <p className="instruction">{completed ? "You found it. Here's the copy desk's explanation." : "Click any word that you think is incorrect."}</p>
            <div className="paragraph" aria-label="Challenge paragraph">
              {tokens.map((token, i) => (
                <span key={`${token.start}-${i}`}>
                  <button
                    className={`word ${wrongIndex === i ? "wrong" : ""} ${completed && correctIndexes.includes(i) ? "correct" : ""}`}
                    onClick={() => chooseWord(i)}
                    disabled={completed || !nameSaved}
                    aria-label={`Select word ${token.text}`}
                  >{token.text}</button>{" "}
                </span>
              ))}
            </div>
            {!nameSaved && <p className="hint">Enter a nickname above to start.</p>}
            {!completed && nameSaved && <div className="attempt-line">{attempts === 0 ? "Take your time. Every word is clickable." : `Not quite. ${attempts} ${attempts === 1 ? "attempt" : "attempts"} so far — try again.`}</div>}
            {completed && (
              <div className="answer-panel">
                <div className="success-label">✓ NICE CATCH</div>
                <h3>The correction: <span>{challenge.correctionLabel}</span></h3>
                <p>{challenge.explanation}</p>
                <div className="corrected-copy">
                  <div className="eyebrow">THE CLEAN COPY</div>
                  {challenge.correction}
                </div>
                <p className="score-note">You got there in {attempts + 1} {attempts + 1 === 1 ? "click" : "clicks"}.</p>
              </div>
            )}
          </section>

          <aside className="leader-card">
            <div className="leader-heading"><div><p className="eyebrow">THE NEWSROOM</p><h2>Leaderboard</h2></div><span className="trophy">✳</span></div>
            <p className="leader-sub">Fewest wrong clicks wins. Ties go to the earliest finish.</p>
            {!firebaseConfigured ? <div className="empty-state">Connect Firebase to enable the shared leaderboard.</div> :
              leaderboard.length === 0 ? <div className="empty-state">No scores yet. Be the first to finish.</div> :
              <ol className="leader-list">{leaderboard.map((row, i) => <li key={row.id}><span className="rank">{String(i + 1).padStart(2, "0")}</span><span className="player">{row.nickname}</span><span className="mistakes">{row.incorrectAttempts} wrong</span></li>)}</ol>}
            <div className="leader-foot">ONE EDITION · ONE ENTRY PER BROWSER</div>
          </aside>
        </div>
      ) : <div className="empty-state">No published challenge was found in <code>public/challenges.json</code>.</div>}

      <footer>HAPPIEST HEALTH KNOWLEDGE <span>·</span> READ IT TWICE. THEN READ IT AGAIN.</footer>
    </main>
  );
}

export default App;
