import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, setDoc, onSnapshot } from 'firebase/firestore';
import { Zap, Target, Flame, LogOut, CheckCircle2, Play, MessageSquare, X, ChevronLeft, Printer, FileText } from 'lucide-react';

const firebaseConfig = JSON.parse(__firebase_config);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'warrior-pro-hub';

const MASTER_SYLLABUS = {
  Maths: { Calculus: ["Polynomials", "Quadratic Equations", "Arithmetic Progressions"], Geometry: ["Triangles", "Circles", "Coordinate Geometry"], Trigonometry: ["Intro to Trig", "Applications of Trig"], General: ["Real Numbers", "Probability", "Statistics"] },
  Science: { Physics: ["Light", "Human Eye", "Electricity", "Magnetic Effects"], Chemistry: ["Chemical Reactions", "Acids & Salts", "Metals", "Carbon"], Biology: ["Life Processes", "Control", "Reproduction", "Heredity"] },
  SocialScience: { History: ["Nationalism in Europe", "Nationalism in India"], Geography: ["Resources", "Forests", "Water", "Agriculture"], Civics: ["Power Sharing", "Federalism", "Political Parties"], Economics: ["Development", "Sectors of Economy"] },
  English: { Literature: ["Letter to God", "Nelson Mandela", "Anne Frank"], Grammar: ["Tenses", "Modals", "Determiners"], Writing: ["Letter Writing", "Analytical Paragraph"] },
  Hindi: { Kshitij: ["Surdas", "Tulsidas", "Netaji ka Chashma"], Grammar: ["Alankar", "Vachya", "Pad Parichay"] }
};

export default function App() {
  const [user, setUser] = useState(null);
  const [studentName, setStudentName] = useState("");
  const [view, setView] = useState('login');
  const [activeSubject, setActiveSubject] = useState("Maths");
  const [activeItem, setActiveItem] = useState("");
  const [completedChapters, setCompletedChapters] = useState([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiOutput, setAiOutput] = useState("");
  const [modal, setModal] = useState(null);
  const [timeLeft, setTimeLeft] = useState({ d: 0, h: 0, m: 0, s: 0 });

  useEffect(() => {
    const initAuth = async () => {
      if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) { await signInWithCustomToken(auth, __initial_auth_token); } 
      else { await signInAnonymously(auth); }
    };
    initAuth();
    return onAuthStateChanged(auth, u => { if (u) setUser(u); });
  }, []);

  useEffect(() => {
    if (!user) return;
    return onSnapshot(doc(db, 'artifacts', appId, 'users', user.uid, 'profile', 'data'), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        if (data.name) setStudentName(data.name);
        if (data.completed) setCompletedChapters(data.completed);
        setView('dashboard');
      }
    });
  }, [user]);

  const save = async (list, name) => {
    if (!user) return;
    await setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'profile', 'data'), {
      name: name || studentName,
      completed: list || completedChapters,
      lastUpdated: new Date()
    }, { merge: true });
  };

  useEffect(() => {
    const timer = setInterval(() => {
      const dist = new Date("2026-02-15T00:00:00").getTime() - new Date().getTime();
      if (dist > 0) {
        setTimeLeft({
          d: Math.floor(dist / 86400000),
          h: Math.floor((dist % 86400000) / 3600000),
          m: Math.floor((dist % 3600000) / 60000),
          s: Math.floor((dist % 60000) / 1000)
        });
      }
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const generatePaper = async (paperName) => {
    setAiLoading(true); setView('content-view'); setActiveItem(`${activeSubject}: ${paperName}`);
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: `Generate a 2026 Board Pattern ${activeSubject} Question Paper for ${paperName}.` }] }] })
      });
      const data = await res.json();
      setAiOutput(data.candidates?.[0]?.content?.parts?.[0]?.text || "Offline.");
    } catch (e) { setAiOutput("Error."); } finally { setAiLoading(false); }
  };

  if (view === 'login') return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-[2rem] p-8 shadow-2xl text-center">
        <div className="bg-indigo-600 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 text-white"><Zap size={32} fill="white"/></div>
        <h1 className="text-3xl font-black text-slate-900 uppercase italic">Warrior Hub</h1>
        <form onSubmit={(e) => { e.preventDefault(); save(null, studentName); setView('dashboard'); }} className="mt-8 space-y-4">
          <input type="text" value={studentName} onChange={e => setStudentName(e.target.value)} placeholder="Enter Your Name" className="w-full bg-slate-50 border-2 p-4 rounded-2xl font-bold outline-none focus:border-indigo-600" required />
          <button type="submit" className="w-full bg-indigo-600 text-white py-4 rounded-2xl font-black shadow-xl">START NOW</button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b p-4 flex justify-between items-center">
        <div className="flex items-center gap-2 font-black italic uppercase" onClick={() => setView('dashboard')}><Zap className="text-indigo-600" size={20}/> Warrior Hub</div>
        <div className="text-right">
          <p className="text-[10px] font-black text-slate-400">STUDENT</p>
          <p className="text-sm font-black">{studentName}</p>
        </div>
      </header>
      <main className="max-w-4xl mx-auto p-4 space-y-6">
        {view === 'dashboard' ? (
          <>
            <div className="bg-slate-900 rounded-3xl p-6 text-white flex flex-col md:flex-row justify-between items-center gap-4">
              <h2 className="font-black italic">BOARDS 2026 COUNTDOWN</h2>
              <div className="flex gap-2">
                {[timeLeft.d, timeLeft.h, timeLeft.m, timeLeft.s].map((v, i) => (
                  <div key={i} className="bg-white/10 w-12 h-12 rounded-xl flex items-center justify-center font-black text-lg">{v}</div>
                ))}
              </div>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2">
              {Object.keys(MASTER_SYLLABUS).map(s => (
                <button key={s} onClick={() => setActiveSubject(s)} className={`px-4 py-2 rounded-xl font-black text-xs border-2 transition-all ${activeSubject === s ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-400 border-slate-100'}`}>{s.toUpperCase()}</button>
              ))}
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-white p-6 rounded-3xl border shadow-sm">
                <h3 className="font-black mb-4 flex gap-2"><Target className="text-indigo-600"/> Question Vault</h3>
                {["Full Mock Paper", "Previous Year", "MCQ Special"].map(item => (
                  <div key={item} onClick={() => generatePaper(item)} className="p-4 border rounded-xl mb-2 flex justify-between items-center hover:bg-slate-50 cursor-pointer font-bold text-sm">{item} <Play size={14}/></div>
                ))}
              </div>
              <div className="bg-indigo-600 p-6 rounded-3xl text-white">
                <Flame className="text-orange-400 mb-2"/>
                <h4 className="font-black">Warrior XP</h4>
                <div className="text-4xl font-black my-2">{completedChapters.length * 100}</div>
                <p className="text-xs opacity-70">Keep going, Rahul! You're doing great.</p>
              </div>
            </div>
            <div className="space-y-4">
              {Object.entries(MASTER_SYLLABUS[activeSubject]).map(([cat, chs]) => (
                <div key={cat}>
                  <p className="text-[10px] font-black text-indigo-500 uppercase mb-2 ml-2">{cat}</p>
                  {chs.map(ch => (
                    <div key={ch} className="bg-white p-4 rounded-2xl border mb-2 flex justify-between items-center shadow-sm">
                      <span className="font-bold text-slate-700">{ch}</span>
                      <button onClick={() => { const next = completedChapters.includes(ch) ? completedChapters.filter(x => x !== ch) : [...completedChapters, ch]; setCompletedChapters(next); save(next); }} className={`p-2 rounded-lg ${completedChapters.includes(ch) ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-300'}`}><CheckCircle2 size={18}/></button>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="space-y-4">
            <button onClick={() => setView('dashboard')} className="font-black text-indigo-600 text-xs flex items-center gap-1"><ChevronLeft size={16}/> BACK</button>
            <div className="bg-white rounded-3xl border shadow-xl overflow-hidden">
              <div className="bg-slate-900 p-6 text-white font-black italic">{activeItem}</div>
              <div className="p-8">
                {aiLoading ? <div className="animate-pulse text-slate-400 font-black text-center py-20">GENERATING CONTENT...</div> : <div className="whitespace-pre-wrap leading-relaxed text-slate-700">{aiOutput}</div>}
              </div>
              <div className="p-4 border-t text-center"><button onClick={() => window.print()} className="bg-slate-900 text-white px-6 py-2 rounded-xl font-black text-xs">PRINT / DOWNLOAD</button></div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}


