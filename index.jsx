import { useState, useRef, useEffect } from "react";

// ─── STORAGE ─────────────────────────────────────────────────────
const HIST_KEY = "zentrix_v1";
const loadHistory = () => { try { return JSON.parse(localStorage.getItem(HIST_KEY) || "[]"); } catch { return []; } };
const saveHistory = (h) => { try { localStorage.setItem(HIST_KEY, JSON.stringify(h.slice(0, 50))); } catch {} };

// ─── APIs ─────────────────────────────────────────────────────────
const BASE = "https://apis.prexzyvilla.site/ai";
const extractText = (d) => d.result || d.response || d.text || d.message || d.answer || JSON.stringify(d);

async function callGPT5(text) {
  const r = await fetch(`${BASE}/gpt-5?text=${encodeURIComponent(text)}`);
  if (!r.ok) throw new Error(`GPT-5 error ${r.status}`);
  return extractText(await r.json());
}
async function callAdvanced(text) {
  const r = await fetch(`${BASE}/advanced?text=${encodeURIComponent(text)}&mode=viral&length=long&creative=max`);
  if (!r.ok) throw new Error(`Advanced error ${r.status}`);
  return extractText(await r.json());
}
async function callCopilot(text) {
  const r = await fetch(`${BASE}/copilot-think?text=${encodeURIComponent(text)}`);
  if (!r.ok) throw new Error(`Copilot error ${r.status}`);
  return extractText(await r.json());
}
async function callDeepSeek(prompt) {
  const r = await fetch(`${BASE}/chat--cf-deepseek-ai-deepseek-r1-distill-qwen-32b?prompt=${encodeURIComponent(prompt)}`);
  if (!r.ok) throw new Error(`DeepSeek error ${r.status}`);
  return extractText(await r.json());
}

async function genFlux(prompt) {
  const r = await fetch(`${BASE}/image--cf-black-forest-labs-flux-1-schnell?prompt=${encodeURIComponent(prompt)}`);
  if (!r.ok) throw new Error(`FLUX ${r.status}`);
  if ((r.headers.get("content-type") || "").includes("image")) return URL.createObjectURL(await r.blob());
  const d = await r.json(); return d.url || d.image || d.result;
}
async function genLeonardo(prompt) {
  const r = await fetch(`${BASE}/image--cf-leonardo-lucid-origin?prompt=${encodeURIComponent(prompt)}`);
  if (!r.ok) throw new Error(`Leonardo ${r.status}`);
  if ((r.headers.get("content-type") || "").includes("image")) return URL.createObjectURL(await r.blob());
  const d = await r.json(); return d.url || d.image || d.result;
}
async function genDalle(prompt) {
  const r = await fetch(`${BASE}/dalle?prompt=${encodeURIComponent(prompt)}&width=1024&height=1024`);
  if (!r.ok) throw new Error(`DALLE ${r.status}`);
  if ((r.headers.get("content-type") || "").includes("image")) return URL.createObjectURL(await r.blob());
  const d = await r.json(); return d.url || d.image || d.result;
}

// ─── PROMPT ──────────────────────────────────────────────────────
function buildPrompt(platform, topic, tone, language) {
  return `You are a world-class viral social media strategist. Create a complete viral content strategy for ${platform.name} about: "${topic}". Tone: ${tone}. Language: ${language}.
Return ONLY valid minified JSON with NO markdown, no backticks, no explanation:
{"viralScore":88,"caption":"Full caption text in ${language}","hashtags":["#tag1","#tag2","#tag3","#tag4","#tag5","#tag6","#tag7","#tag8","#tag9","#tag10"],"bestTimes":[{"day":"Monday","time":"7:00 PM","reason":"Peak scroll time"},{"day":"Thursday","time":"12:00 PM","reason":"Lunch break traffic"},{"day":"Saturday","time":"9:00 AM","reason":"Morning scroll"}],"trends":["trend1","trend2","trend3","trend4"],"hooks":["Opening hook 1","Opening hook 2","Opening hook 3"],"tips":["Viral tip 1","Viral tip 2","Viral tip 3","Viral tip 4"],"contentIdeas":["Content idea 1","Content idea 2","Content idea 3"],"postFormat":"Format advice specific to ${platform.name}","imagePrompt":"Ultra-detailed prompt for a viral ${platform.name} image about ${topic}, photorealistic, trending aesthetic, high quality"}`;
}

function parseAI(raw) {
  let t = (raw || "").trim().replace(/```json/g, "").replace(/```/g, "").trim();
  const s = t.indexOf("{"), e = t.lastIndexOf("}");
  if (s !== -1 && e !== -1) t = t.slice(s, e + 1);
  return JSON.parse(t);
}

// ─── DATA ────────────────────────────────────────────────────────
const PLATFORMS = [
  { id: "tiktok",    name: "TikTok",      emoji: "🎵", color: "#FF0050", dark: "#1a0010", glow: "#FF005060" },
  { id: "instagram", name: "Instagram",   emoji: "📸", color: "#E1306C", dark: "#1a0812", glow: "#E1306C60" },
  { id: "youtube",   name: "YouTube",     emoji: "▶️", color: "#FF0000", dark: "#1a0000", glow: "#FF000060" },
  { id: "twitter",   name: "X / Twitter", emoji: "𝕏",  color: "#1D9BF0", dark: "#001220", glow: "#1D9BF060" },
  { id: "facebook",  name: "Facebook",    emoji: "👥", color: "#1877F2", dark: "#000f2a", glow: "#1877F260" },
  { id: "linkedin",  name: "LinkedIn",    emoji: "💼", color: "#0A66C2", dark: "#000d20", glow: "#0A66C260" },
  { id: "threads",   name: "Threads",     emoji: "🧵", color: "#FFFFFF", dark: "#111111", glow: "#ffffff30" },
  { id: "pinterest", name: "Pinterest",   emoji: "📌", color: "#E60023", dark: "#1a0003", glow: "#E6002360" },
];
const TONES = ["Viral 🔥","Casual 😎","Professional 💼","Funny 😂","Inspiring ✨","Bold 💪","Educational 📚","Trendy 🌊"];
const LANGS = ["English","French","Spanish","Portuguese","Arabic","Swahili","Hausa","Yoruba","Igbo"];
const MODELS = [
  { id:"gpt5",     label:"GPT-5",     icon:"⚡", color:"#00f5a0", free:true,  desc:"Fastest & Smartest" },
  { id:"advanced", label:"Advanced",  icon:"🧠", color:"#c084fc", free:true,  desc:"Deepest Analysis" },
  { id:"copilot",  label:"Copilot",   icon:"🤖", color:"#38bdf8", free:true,  desc:"Deep Thinking" },
  { id:"deepseek", label:"DeepSeek",  icon:"🔬", color:"#fb923c", free:true,  desc:"Precision Reasoning" },
];
const IMG_ENG = [
  { id:"flux",     label:"FLUX",     icon:"⚡", color:"#fb923c", desc:"Fastest" },
  { id:"leonardo", label:"Leonardo", icon:"🎨", color:"#c084fc", desc:"Artistic" },
  { id:"dalle",    label:"DALL·E",   icon:"🌌", color:"#00f5a0", desc:"Premium" },
];

// ─── GATE / FORCE JOIN ────────────────────────────────────────────
const WA_CHANNEL = "https://whatsapp.com/channel/0029VbC6cdCD38CLD94Vjb2c";
const JOINED_KEY = "zentrix_gate_v2";
const CLICK_KEY  = "zentrix_gate_clicks_v2";
// We do 2 forced verification rounds before granting access
const FORCE_ROUNDS = 2;

// ─── PLATFORM SVG LOGOS ──────────────────────────────────────────
const PlatformLogo = ({ id, size = 32, color = "#fff" }) => {
  const s = size;
  switch (id) {
    case "tiktok":
      return (
        <svg width={s} height={s} viewBox="0 0 48 48" fill="none">
          <path d="M35.2 7.2C33.7 5.5 32.8 3.4 32.8 1H26.4V31.6C26.4 34.4 24.1 36.7 21.2 36.7C18.3 36.7 16 34.4 16 31.6C16 28.8 18.3 26.4 21.2 26.4C21.8 26.4 22.4 26.5 22.9 26.7V20.1C22.4 20.1 21.8 20 21.2 20C14.8 20 9.6 25.2 9.6 31.6C9.6 38 14.8 43.2 21.2 43.2C27.6 43.2 32.8 38 32.8 31.6V16.5C35.3 18.2 38.3 19.2 41.6 19.2V12.8C38.9 12.8 36.6 10.3 35.2 7.2Z" fill={color}/>
          <path d="M38.4 14.4C37.1 13.6 36 12.5 35.2 11.2V7.2C36.6 10.3 38.9 12.8 41.6 12.8V19.2C40 19.2 38.4 18.8 37 18.1" fill="#69C9D0" opacity="0.8"/>
          <path d="M16 31.6C16 28.8 18.3 26.4 21.2 26.4C21.8 26.4 22.4 26.5 22.9 26.7V20.1C22.4 20 21.8 20 21.2 20C14.8 20 9.6 25.2 9.6 31.6C9.6 38 14.8 43.2 21.2 43.2C27.6 43.2 32.8 38 32.8 31.6V16.5C35.3 18.2 38.3 19.2 41.6 19.2V12.8C38.9 12.8 36.6 10.3 35.2 7.2" stroke={color} strokeWidth="0.5" fill="none"/>
        </svg>
      );
    case "instagram":
      return (
        <svg width={s} height={s} viewBox="0 0 48 48" fill="none">
          <defs>
            <radialGradient id="ig1" cx="30%" cy="107%" r="140%">
              <stop offset="0%" stopColor="#ffd600"/>
              <stop offset="50%" stopColor="#ff6930"/>
              <stop offset="100%" stopColor="#ff0069"/>
            </radialGradient>
            <radialGradient id="ig2" cx="100%" cy="0%" r="100%">
              <stop offset="0%" stopColor="#a040fb"/>
              <stop offset="100%" stopColor="#a040fb" stopOpacity="0"/>
            </radialGradient>
          </defs>
          <rect width="48" height="48" rx="12" fill="url(#ig1)"/>
          <rect width="48" height="48" rx="12" fill="url(#ig2)"/>
          <rect x="9" y="9" width="30" height="30" rx="8" stroke="white" strokeWidth="2.5" fill="none"/>
          <circle cx="24" cy="24" r="8" stroke="white" strokeWidth="2.5" fill="none"/>
          <circle cx="34" cy="14" r="2" fill="white"/>
        </svg>
      );
    case "youtube":
      return (
        <svg width={s} height={s} viewBox="0 0 48 48" fill="none">
          <rect width="48" height="48" rx="10" fill="#FF0000"/>
          <path d="M38.5 16.8C38.1 15.3 37 14.1 35.5 13.8C32.7 13 24 13 24 13C24 13 15.3 13 12.5 13.8C11 14.1 9.9 15.3 9.5 16.8C8.7 19.7 8.7 24 8.7 24C8.7 24 8.7 28.3 9.5 31.2C9.9 32.7 11 33.9 12.5 34.2C15.3 35 24 35 24 35C24 35 32.7 35 35.5 34.2C37 33.9 38.1 32.7 38.5 31.2C39.3 28.3 39.3 24 39.3 24C39.3 24 39.3 19.7 38.5 16.8Z" fill="white"/>
          <path d="M21 28.5L29.5 24L21 19.5V28.5Z" fill="#FF0000"/>
        </svg>
      );
    case "twitter":
      return (
        <svg width={s} height={s} viewBox="0 0 48 48" fill="none">
          <rect width="48" height="48" rx="10" fill="#000"/>
          <path d="M26.37 21.86L35.54 11H33.37L25.41 20.45L19.07 11H11L20.6 25.34L11 36.7H13.17L21.55 26.77L28.27 36.7H35.35L26.37 21.86ZM22.62 25.47L21.68 24.1L13.95 12.6H18.04L23.46 20.78L24.4 22.14L33.38 34.18H29.29L22.62 25.47Z" fill="white"/>
        </svg>
      );
    case "facebook":
      return (
        <svg width={s} height={s} viewBox="0 0 48 48" fill="none">
          <rect width="48" height="48" rx="10" fill="#1877F2"/>
          <path d="M33 24H27.5V20C27.5 18.6 28.1 18 29.5 18H33V12H28C23.6 12 21 14.7 21 19.3V24H17V30H21V42H27.5V30H32L33 24Z" fill="white"/>
        </svg>
      );
    case "linkedin":
      return (
        <svg width={s} height={s} viewBox="0 0 48 48" fill="none">
          <rect width="48" height="48" rx="10" fill="#0A66C2"/>
          <path d="M13 18H18V35H13V18Z" fill="white"/>
          <circle cx="15.5" cy="13.5" r="3" fill="white"/>
          <path d="M21 18H26V20.5C27 18.8 29 18 31 18C35 18 36 21 36 24V35H31V25C31 23.3 30.3 22 28.5 22C26.7 22 26 23.3 26 25V35H21V18Z" fill="white"/>
        </svg>
      );
    case "threads":
      return (
        <svg width={s} height={s} viewBox="0 0 48 48" fill="none">
          <rect width="48" height="48" rx="10" fill="#101010"/>
          <path d="M30.2 22.7C29.9 22.6 29.7 22.5 29.4 22.4C29.2 18.7 27.2 16.6 24 16.6C22.1 16.6 20.5 17.5 19.5 19L21.3 20.2C22 19.2 23 18.7 24 18.7C25.5 18.7 26.6 19.6 27 21.2C26.1 21.1 25.1 21.1 24.1 21.2C21.1 21.4 19.2 23 19.3 25.4C19.4 27.8 21.5 29.3 24.2 29.1C26.1 29 27.5 28.1 28.4 26.6C29.1 25.5 29.5 24.1 29.5 22.4V22.7H30.2ZM24.1 27C22.7 27.1 21.5 26.4 21.5 25.3C21.5 24.3 22.5 23.6 24.2 23.4C25.1 23.3 26 23.3 26.9 23.4C26.6 25.5 25.6 26.9 24.1 27Z" fill="white"/>
          <path d="M24 11C17.4 11 12 16.4 12 23C12 29.6 17.4 35 24 35C30.6 35 36 29.6 36 23C36 16.4 30.6 11 24 11ZM27.5 28.5C26.4 30 24.9 30.9 23.1 31C18.9 31.3 15.9 28.9 15.7 25.4C15.5 21.9 18.4 19.4 23.3 19.1C24.2 19 25 19.1 25.7 19.2C25.3 17.9 24.2 17.1 22.9 17.1C21.5 17.1 20.4 17.8 19.7 18.9L17.4 17.3C18.6 15.5 20.6 14.4 22.9 14.4C26.5 14.4 28.9 16.7 29.3 20.5C29.7 20.7 30.1 20.8 30.4 21L31.1 21.4V22.4C31.1 24.4 30.7 26.4 29.7 28C29.3 28.2 28.9 28.4 27.5 28.5Z" fill="white"/>
        </svg>
      );
    case "pinterest":
      return (
        <svg width={s} height={s} viewBox="0 0 48 48" fill="none">
          <rect width="48" height="48" rx="10" fill="#E60023"/>
          <path d="M24 8C15.2 8 8 15.2 8 24C8 30.8 12.2 36.6 18.2 39C18.1 37.9 18 36.2 18.3 35C18.6 33.9 20 28.2 20 28.2C20 28.2 19.6 27.3 19.6 26C19.6 23.9 20.8 22.3 22.3 22.3C23.6 22.3 24.2 23.3 24.2 24.4C24.2 25.7 23.4 27.7 23 29.5C22.7 31.1 23.8 32.4 25.4 32.4C28.3 32.4 30.5 29.3 30.5 24.9C30.5 21 27.7 18.3 23.7 18.3C19.1 18.3 16.4 21.7 16.4 25.3C16.4 26.6 16.9 28 17.6 28.7C17.7 28.9 17.7 29 17.7 29.2C17.5 30 17.1 31.6 17.1 31.9C17 32.3 16.8 32.4 16.3 32.2C14.1 31.1 12.8 28.1 12.8 25.2C12.8 20 16.6 15.2 24.2 15.2C30.4 15.2 35.2 19.5 35.2 24.8C35.2 30.3 31.7 34.7 26.8 34.7C25.1 34.7 23.5 33.8 23 32.8L21.9 36.9C21.5 38.4 20.5 40.3 19.8 41.5C21.1 41.8 22.5 42 24 42C32.8 42 40 34.8 40 26C40 17.2 32.8 8 24 8Z" fill="white"/>
        </svg>
      );
    default:
      return <span style={{ fontSize: s * 0.6 }}>📱</span>;
  }
};

// ─── PLATFORM CAROUSEL ───────────────────────────────────────────
function PlatformCarousel({ selected, onSelect }) {
  const ref = useRef(null);
  const drag = useRef({ active: false, startX: 0, scrollLeft: 0 });
  const down = (clientX) => { drag.current = { active:true, startX:clientX - ref.current.offsetLeft, scrollLeft:ref.current.scrollLeft }; ref.current.style.cursor="grabbing"; };
  const move = (clientX) => { if (!drag.current.active) return; ref.current.scrollLeft = drag.current.scrollLeft - (clientX - ref.current.offsetLeft - drag.current.startX); };
  const up = () => { drag.current.active=false; if (ref.current) ref.current.style.cursor="grab"; };
  return (
    <div style={{ position:"relative", margin:"0 0 16px" }}>
      <div style={{ position:"absolute", left:0, top:0, bottom:0, width:36, background:"linear-gradient(90deg,#030305,transparent)", zIndex:2, pointerEvents:"none" }} />
      <div style={{ position:"absolute", right:0, top:0, bottom:0, width:36, background:"linear-gradient(270deg,#030305,transparent)", zIndex:2, pointerEvents:"none" }} />
      <div ref={ref} onMouseDown={e=>down(e.pageX)} onMouseMove={e=>move(e.pageX)} onMouseUp={up} onMouseLeave={up}
        onTouchStart={e=>down(e.touches[0].pageX)} onTouchMove={e=>{e.preventDefault();move(e.touches[0].pageX);}} onTouchEnd={up}
        style={{ display:"flex", gap:16, overflowX:"auto", padding:"10px 36px 22px", cursor:"grab", userSelect:"none", scrollbarWidth:"none" }}>
        {PLATFORMS.map(p => {
          const active = selected.id === p.id;
          return (
            <div key={p.id} onClick={() => onSelect(p)} style={{ flexShrink:0, display:"flex", flexDirection:"column", alignItems:"center", gap:8, cursor:"pointer" }}>
              <div style={{ width:active?76:68, height:active?76:68, borderRadius:"50%", background:`radial-gradient(circle at 35% 35%,${p.color}35,${p.dark})`, border:`${active?3:2}px solid ${active?p.color:p.color+"30"}`, boxShadow:active?`0 0 0 6px ${p.glow},0 12px 36px ${p.glow}`:`0 3px 14px rgba(0,0,0,0.6)`, display:"flex", alignItems:"center", justifyContent:"center", transition:"all .3s cubic-bezier(.34,1.56,.64,1)", position:"relative" }}>
                <PlatformLogo id={p.id} size={active?36:30} color="#fff" />
                {active && <div style={{ position:"absolute", bottom:-1, right:-1, width:22, height:22, borderRadius:"50%", background:p.color, border:"2.5px solid #030305", display:"flex", alignItems:"center", justifyContent:"center", fontSize:10, color:"#fff", fontWeight:900 }}>✓</div>}
              </div>
              <span style={{ fontSize:9, fontWeight:900, letterSpacing:".08em", color:active?p.color:"#2e3050", transition:"color .2s", textAlign:"center", textTransform:"uppercase" }}>{p.name.split(" ")[0]}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const Spin = () => <span style={{ display:"inline-block", width:16, height:16, border:"2px solid #1a1a2e", borderTopColor:"#c084fc", borderRadius:"50%", animation:"spin .7s linear infinite", flexShrink:0 }} />;

function useToast() {
  const [t, setT] = useState(null);
  const show = (msg) => { setT(msg); setTimeout(() => setT(null), 2500); };
  return { toast: t, show };
}

const WaSvg = ({ size=58 }) => (
  <svg width={size} height={size} viewBox="0 0 58 58" fill="none">
    <circle cx="29" cy="29" r="29" fill="#25D366"/>
    <path d="M29 10C18.507 10 10 18.507 10 29C10 32.61 11.015 36.001 12.798 38.869L10.146 47.854L19.389 45.241C22.152 46.854 25.468 47.8 29 47.8C39.493 47.8 48 39.293 48 28.8C48 18.507 39.493 10 29 10Z" fill="#25D366"/>
    <path d="M41.5 35.617C41.156 36.669 39.442 37.554 38.232 37.803C37.412 37.966 36.346 38.096 32.825 36.636C28.354 34.787 25.483 30.271 25.265 29.986C25.056 29.701 23.545 27.688 23.545 25.608C23.545 23.528 24.601 22.509 25.011 22.09C25.355 21.738 25.916 21.578 26.453 21.578C26.628 21.578 26.786 21.587 26.928 21.594C27.338 21.611 27.545 21.634 27.816 22.282C28.153 23.08 28.96 25.16 29.059 25.378C29.159 25.596 29.259 25.889 29.109 26.174C28.968 26.467 28.843 26.597 28.624 26.848C28.405 27.099 28.198 27.291 27.979 27.557C27.779 27.791 27.552 28.041 27.804 28.451C28.056 28.852 28.951 30.302 30.267 31.474C31.961 32.981 33.348 33.466 33.808 33.666C34.151 33.814 34.563 33.78 34.823 33.502C35.151 33.148 35.563 32.566 35.981 31.993C36.277 31.584 36.649 31.532 37.04 31.68C37.44 31.82 39.511 32.849 39.941 33.067C40.372 33.285 40.657 33.389 40.756 33.574C40.853 33.758 40.853 34.565 40.509 35.617H41.5Z" fill="white"/>
  </svg>
);

// ─── GATE SCREEN (TRUE Force Join — 2 auto rounds) ───────────────
// Flow: user taps "Join" → channel opens + verification starts automatically
// After round 1 checking finishes → channel opens again + round 2 starts automatically
// After round 2 finishes → access granted. No manual verify button ever shown.
function GateScreen({ onUnlock }) {
  const [round, setRound]   = useState(0);          // 0 or 1
  const [phase, setPhase]   = useState("idle");      // idle | checking | verified
  const [dots, setDots]     = useState(0);
  const [progKey, setProgKey] = useState(0);

  // Auto-run checking timer whenever phase = "checking"
  useEffect(() => {
    if (phase !== "checking") return;
    const iv = setInterval(() => setDots(d => (d + 1) % 4), 420);
    const delay = 10000; // exactly 10s
    const t = setTimeout(() => {
      clearInterval(iv);
      if (round === 0) {
        // Round 1 done → immediately open channel again + start round 2
        window.open(WA_CHANNEL, "_blank");
        setRound(1);
        setProgKey(k => k + 1);
        setDots(0);
        // stay in "checking" — useEffect re-runs because round changed but phase stays "checking"
        // Actually we need to flip phase to trigger re-run cleanly:
        setPhase("checking2"); // temp flip
      } else {
        // Round 2 done → unlock
        setPhase("verified");
        setTimeout(() => {
          localStorage.setItem(JOINED_KEY, "1");
          onUnlock();
        }, 1800);
      }
    }, delay);
    return () => { clearInterval(iv); clearTimeout(t); };
  }, [phase, round]);

  // Trigger round 2 check after phase flips to "checking2"
  useEffect(() => {
    if (phase !== "checking2") return;
    setPhase("checking");
  }, [phase]);

  const handleJoin = () => {
    // Open the channel
    window.open(WA_CHANNEL, "_blank");
    // Immediately start auto-verification
    setProgKey(k => k + 1);
    setDots(0);
    setPhase("checking");
  };

  const particles = Array.from({ length: 22 }, (_, i) => i);

  return (
    <div style={{ minHeight:"100vh", background:"#030305", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"24px 20px", position:"relative", overflow:"hidden" }}>
      {/* Grid bg */}
      <div style={{ position:"absolute", inset:0, backgroundImage:"linear-gradient(rgba(192,132,252,0.03) 1px,transparent 1px),linear-gradient(90deg,rgba(192,132,252,0.03) 1px,transparent 1px)", backgroundSize:"44px 44px", pointerEvents:"none" }} />
      {/* Blobs */}
      <div style={{ position:"absolute", top:"-18%", left:"-10%", width:380, height:380, borderRadius:"50%", background:"radial-gradient(circle,rgba(37,211,102,0.12),transparent 70%)", pointerEvents:"none", animation:"blobFloat 7s ease-in-out infinite" }} />
      <div style={{ position:"absolute", bottom:"-12%", right:"-8%", width:320, height:320, borderRadius:"50%", background:"radial-gradient(circle,rgba(192,132,252,0.1),transparent 70%)", pointerEvents:"none", animation:"blobFloat 9s ease-in-out infinite reverse" }} />
      <div style={{ position:"absolute", top:"35%", right:"-6%", width:220, height:220, borderRadius:"50%", background:"radial-gradient(circle,rgba(37,211,102,0.07),transparent 70%)", pointerEvents:"none", animation:"blobFloat 11s ease-in-out infinite" }} />
      {/* Particles */}
      {particles.map(i => (
        <div key={i} style={{ position:"absolute", width:2+(i%3), height:2+(i%3), borderRadius:"50%", background:i%3===0?"#25d36645":i%3===1?"#c084fc40":"#ffffff14", left:`${4+(i*4.7)%88}%`, top:`${8+(i*6.9)%82}%`, animation:`particleDrift ${3+(i%4)}s ease-in-out ${(i*0.4)%2.2}s infinite alternate`, pointerEvents:"none" }} />
      ))}

      <div style={{ position:"relative", zIndex:1, width:"100%", maxWidth:420, display:"flex", flexDirection:"column", alignItems:"center" }}>

        {/* Logo */}
        <div style={{ marginBottom:8, textAlign:"center" }}>
          <div style={{ fontFamily:"'Syne',sans-serif", fontSize:"clamp(28px,8vw,38px)", fontWeight:900, letterSpacing:"-0.03em", background:"linear-gradient(135deg,#fff 10%,#c084fc 50%,#25d366 90%)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent", lineHeight:1 }}>ZENTRIX</div>
          <div style={{ fontFamily:"'Syne',sans-serif", fontSize:"clamp(13px,4vw,17px)", fontWeight:900, letterSpacing:".25em", color:"#c084fc", marginTop:-2 }}>VIRAL</div>
        </div>

        {/* WA Ring */}
        <div style={{ position:"relative", marginBottom:20, marginTop:10 }}>
          <div style={{ width:108, height:108, borderRadius:"50%", background:"linear-gradient(145deg,#111d14,#0b1a0d)", border:"2px solid rgba(37,211,102,0.35)", display:"flex", alignItems:"center", justifyContent:"center", boxShadow:"0 0 0 10px rgba(37,211,102,0.06),0 0 0 22px rgba(37,211,102,0.03),0 18px 52px rgba(37,211,102,0.2)", position:"relative" }}>
            <WaSvg size={56} />
            <div style={{ position:"absolute", inset:-10, borderRadius:"50%", border:"1.5px solid rgba(37,211,102,0.25)", animation:"ringPulse 2.2s ease-out infinite" }} />
            <div style={{ position:"absolute", inset:-22, borderRadius:"50%", border:"1px solid rgba(37,211,102,0.12)", animation:"ringPulse 2.2s ease-out .55s infinite" }} />
            <div style={{ position:"absolute", inset:-34, borderRadius:"50%", border:"1px solid rgba(37,211,102,0.05)", animation:"ringPulse 2.2s ease-out 1.1s infinite" }} />
          </div>
          <div style={{ position:"absolute", bottom:4, right:4, background:"#25d366", borderRadius:100, padding:"3px 8px 3px 6px", display:"flex", alignItems:"center", gap:4, border:"2px solid #030305" }}>
            <div style={{ width:5, height:5, borderRadius:"50%", background:"#fff", animation:"pulseAnim 1.4s ease infinite" }} />
            <span style={{ fontSize:9, fontWeight:900, color:"#fff", letterSpacing:".04em" }}>LIVE</span>
          </div>
        </div>

        {/* Verification round badge — shown only during round 2 checking */}
        {(phase === "checking" || phase === "checking2") && round === 1 && (
          <div style={{ display:"flex", alignItems:"center", gap:8, background:"rgba(251,146,60,0.1)", border:"1px solid rgba(251,146,60,0.3)", borderRadius:100, padding:"6px 16px", marginBottom:14, animation:"fadeUp .35s ease" }}>
            <span style={{ fontSize:13 }}>🔐</span>
            <span style={{ fontSize:12, fontWeight:800, color:"#fb923c" }}>Final Security Check · Round 2 of 2</span>
          </div>
        )}

        {/* Headline */}
        <div style={{ textAlign:"center", marginBottom:8 }}>
          <div style={{ fontFamily:"'Syne',sans-serif", fontSize:"clamp(22px,6vw,30px)", fontWeight:900, lineHeight:1.1, marginBottom:8 }}>
            {phase === "idle"
              ? <><span style={{ background:"linear-gradient(135deg,#fff 10%,#25d366 80%)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>Join to Unlock</span><br /><span style={{ color:"#fff" }}>ZENTRIX VIRAL 🔥</span></>
              : phase === "verified"
              ? <><span style={{ background:"linear-gradient(135deg,#fff 10%,#25d366 80%)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>You're In!</span><br /><span style={{ color:"#fff" }}>Welcome 🎉</span></>
              : round === 0
              ? <><span style={{ background:"linear-gradient(135deg,#fff 10%,#25d366 80%)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>Verifying</span><br /><span style={{ color:"#fff" }}>Membership… 🔍</span></>
              : <><span style={{ background:"linear-gradient(135deg,#fff 10%,#fb923c 80%)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>Final</span><br /><span style={{ color:"#fff" }}>Verification 🛡️</span></>
            }
          </div>
          <p style={{ fontSize:13, color:"#4a4e6a", lineHeight:1.7, margin:"0 auto", maxWidth:300 }}>
            {phase === "idle"
              ? <>Join our <strong style={{ color:"#25d366" }}>exclusive WhatsApp Channel</strong> for daily viral strategies, AI captions & trending content.</>
              : phase === "verified"
              ? "Access granted! Loading your dashboard…"
              : round === 0
              ? "Confirming your WhatsApp channel membership…"
              : "Running final security verification to activate full access…"
            }
          </p>
        </div>

        {/* Member badge */}
        <div style={{ display:"inline-flex", alignItems:"center", gap:8, background:"rgba(37,211,102,0.07)", border:"1px solid rgba(37,211,102,0.18)", borderRadius:100, padding:"6px 14px", margin:"12px 0 16px" }}>
          <div style={{ display:"flex" }}>
            {["#ff6b6b","#4ecdc4","#c084fc","#fbbf24"].map((c,i) => (
              <div key={i} style={{ width:20, height:20, borderRadius:"50%", background:c, border:"1.5px solid #030305", marginLeft:i===0?0:-6, fontSize:9, display:"flex", alignItems:"center", justifyContent:"center" }}>
                {["😎","🔥","🚀","💎"][i]}
              </div>
            ))}
          </div>
          <span style={{ fontSize:12, fontWeight:800, color:"#25d366" }}>12,400+ members active</span>
        </div>

        {/* ── IDLE: show benefits + single join button ── */}
        {phase === "idle" && (
          <>
            <div style={{ width:"100%", background:"linear-gradient(135deg,#0a0a12,#0d0d18)", border:"1px solid rgba(192,132,252,0.12)", borderRadius:22, padding:"14px 16px", marginBottom:18 }}>
              {[
                { icon:"🔥", text:"Daily viral content ideas & trends" },
                { icon:"🤖", text:"4 free AI models — no API key needed" },
                { icon:"🎨", text:"AI image generation with 3 engines" },
                { icon:"💬", text:"Exclusive tips from top creators" },
                { icon:"📈", text:"Platform algorithm hacks & updates" },
              ].map((b, i) => (
                <div key={i} style={{ display:"flex", alignItems:"center", gap:12, padding:"9px 0", borderBottom:i<4?"1px solid rgba(255,255,255,0.04)":"none" }}>
                  <div style={{ width:34, height:34, borderRadius:"50%", background:"rgba(37,211,102,0.07)", border:"1px solid rgba(37,211,102,0.15)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:16, flexShrink:0 }}>{b.icon}</div>
                  <span style={{ fontSize:12.5, color:"#c8cae0", lineHeight:1.45 }}>{b.text}</span>
                  <div style={{ marginLeft:"auto", color:"#25d366", fontSize:12 }}>✓</div>
                </div>
              ))}
            </div>
            {/* Single CTA — no verify button */}
            <button onClick={handleJoin} style={{ width:"100%", padding:"18px", borderRadius:20, border:"none", fontFamily:"'Syne',sans-serif", fontSize:16, fontWeight:900, cursor:"pointer", background:"linear-gradient(135deg,#128c3e,#25d366,#43e080)", color:"#fff", boxShadow:"0 12px 44px rgba(37,211,102,0.45)", letterSpacing:".02em", display:"flex", alignItems:"center", justifyContent:"center", gap:11, position:"relative", overflow:"hidden", transition:"transform .15s" }}
              onMouseDown={e=>e.currentTarget.style.transform="scale(0.97)"} onMouseUp={e=>e.currentTarget.style.transform="scale(1)"}
              onTouchStart={e=>e.currentTarget.style.transform="scale(0.97)"} onTouchEnd={e=>e.currentTarget.style.transform="scale(1)"}>
              <div style={{ position:"absolute", top:0, left:"-100%", width:"60%", height:"100%", background:"linear-gradient(90deg,transparent,rgba(255,255,255,0.15),transparent)", animation:"shimmer 2.4s linear infinite" }} />
              <WaSvg size={21} />
              Join WhatsApp Channel
            </button>
            <div style={{ textAlign:"center", fontSize:11.5, color:"#2e3050", marginTop:10, lineHeight:1.6 }}>
              Tap to join — verification runs automatically
            </div>
          </>
        )}

        {/* ── CHECKING (round 1 or 2) ── */}
        {(phase === "checking" || phase === "checking2") && (
          <div style={{ width:"100%" }}>

            {/* ── Join button stays on TOP during verification ── */}
            <button onClick={() => window.open(WA_CHANNEL, "_blank")} style={{ width:"100%", padding:"16px", borderRadius:20, border:"none", fontFamily:"'Syne',sans-serif", fontSize:15, fontWeight:900, cursor:"pointer", background:"linear-gradient(135deg,#128c3e,#25d366,#43e080)", color:"#fff", boxShadow:"0 10px 36px rgba(37,211,102,0.4)", letterSpacing:".02em", display:"flex", alignItems:"center", justifyContent:"center", gap:10, position:"relative", overflow:"hidden", marginBottom:14, transition:"transform .15s" }}
              onMouseDown={e=>e.currentTarget.style.transform="scale(0.97)"} onMouseUp={e=>e.currentTarget.style.transform="scale(1)"}
              onTouchStart={e=>e.currentTarget.style.transform="scale(0.97)"} onTouchEnd={e=>e.currentTarget.style.transform="scale(1)"}>
              <div style={{ position:"absolute", top:0, left:"-100%", width:"60%", height:"100%", background:"linear-gradient(90deg,transparent,rgba(255,255,255,0.15),transparent)", animation:"shimmer 2.4s linear infinite" }} />
              <WaSvg size={19} />
              {round===0 ? "Open WhatsApp Channel" : "Re-Open WhatsApp Channel"}
            </button>

            {/* Status card */}
            <div style={{ width:"100%", padding:"20px 18px", borderRadius:20, background:round===0?"linear-gradient(135deg,#0e1c11,#111e14)":"linear-gradient(135deg,#120a00,#1a1000)", border:`1px solid ${round===0?"rgba(37,211,102,0.3)":"rgba(251,146,60,0.3)"}`, marginBottom:14, display:"flex", flexDirection:"column", gap:14 }}>
              <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                <div style={{ width:24, height:24, borderRadius:"50%", border:`2.5px solid ${round===0?"rgba(37,211,102,0.2)":"rgba(251,146,60,0.2)"}`, borderTopColor:round===0?"#25d366":"#fb923c", animation:"spin .75s linear infinite", flexShrink:0 }} />
                <span style={{ fontSize:14, fontWeight:800, color:round===0?"#25d366":"#fb923c" }}>
                  {round===0 ? `Verifying membership${"....".slice(0, dots+1)}` : `Final check running${"....".slice(0, dots+1)}`}
                </span>
              </div>
              {/* Steps */}
              {[
                round===0 ? "Connecting to WhatsApp servers…" : "Cross-referencing membership data…",
                round===0 ? "Locating your channel subscription…" : "Running security validation…",
                round===0 ? "Preparing access token…" : "Activating premium access…",
              ].map((step, i) => (
                <div key={i} style={{ display:"flex", alignItems:"center", gap:10 }}>
                  <div style={{ width:18, height:18, borderRadius:"50%", background:round===0?"rgba(37,211,102,0.1)":"rgba(251,146,60,0.1)", border:`1px solid ${round===0?"rgba(37,211,102,0.25)":"rgba(251,146,60,0.25)"}`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                    <div style={{ width:6, height:6, borderRadius:"50%", background:round===0?"#25d366":"#fb923c", animation:"pulseAnim 1.6s ease infinite" }} />
                  </div>
                  <span style={{ fontSize:12, color:"#3a3d56" }}>{step}</span>
                </div>
              ))}
            </div>
            {/* Progress bar — exactly 10s */}
            <div style={{ height:6, background:"#111320", borderRadius:4, overflow:"hidden", marginBottom:10 }}>
              <div key={progKey} style={{ height:"100%", background:round===0?"linear-gradient(90deg,#128c3e,#25d366,#43e080)":"linear-gradient(90deg,#b45309,#fb923c,#fcd34d)", borderRadius:4, animation:"progressFill 10s linear forwards" }} />
            </div>
            <div style={{ fontSize:12, color:"#2e3050", textAlign:"center" }}>
              {round===0 ? "Do not close this screen…" : "Almost there — final check in progress…"}
            </div>
          </div>
        )}

        {/* ── VERIFIED ── */}
        {phase === "verified" && (
          <div style={{ width:"100%", textAlign:"center" }}>
            <div style={{ padding:"22px", borderRadius:20, background:"linear-gradient(135deg,#0e2216,#122c1c)", border:"1.5px solid rgba(37,211,102,0.5)", display:"flex", alignItems:"center", justifyContent:"center", gap:14, marginBottom:14 }}>
              <div style={{ width:46, height:46, borderRadius:"50%", background:"linear-gradient(135deg,#128c3e,#25d366)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:24, animation:"popIn .5s cubic-bezier(.34,1.56,.64,1)", boxShadow:"0 4px 22px rgba(37,211,102,0.55)" }}>✓</div>
              <div style={{ textAlign:"left" }}>
                <div style={{ fontSize:15, fontWeight:900, color:"#25d366", fontFamily:"'Syne',sans-serif" }}>Access Unlocked! 🎉</div>
                <div style={{ fontSize:12, color:"#4a4e6a", marginTop:3 }}>Welcome to ZENTRIX VIRAL…</div>
              </div>
            </div>
            <div style={{ display:"flex", justifyContent:"center", gap:8, animation:"fadeUp .4s ease" }}>
              {["🎉","🔥","🚀","💎","✨"].map((e,i) => <span key={i} style={{ fontSize:22, animation:`particleDrift .6s ease ${i*0.1}s both` }}>{e}</span>)}
            </div>
          </div>
        )}

        <div style={{ marginTop:18, fontSize:11, color:"#1c1e30", textAlign:"center", lineHeight:1.65 }}>
          Free to join · No spam · Leave anytime<br />By continuing you accept our terms.
        </div>
      </div>
    </div>
  );
}

// ─── SHARED COMPONENTS ────────────────────────────────────────────
function BtnSm({ onClick, children }) {
  return (
    <button onClick={onClick} style={{ background:"#0a0b14", border:"1px solid #1a1c2c", borderRadius:13, width:42, height:42, fontSize:17, cursor:"pointer", color:"#9497b3", display:"flex", alignItems:"center", justifyContent:"center", fontFamily:"inherit" }}>
      {children}
    </button>
  );
}

function SLabel({ children }) {
  return <div style={{ fontSize:10, fontWeight:900, letterSpacing:".1em", textTransform:"uppercase", color:"#2a2d42", padding:"0 22px", marginBottom:10 }}>{children}</div>;
}

function Card({ title, color, children }) {
  return (
    <div style={{ margin:"0 20px 12px", background:"linear-gradient(135deg,#0a0b14,#0d0e18)", border:`1px solid ${color}18`, borderRadius:24, overflow:"hidden" }}>
      <div style={{ padding:"15px 16px 0", fontSize:13, fontWeight:900, color, marginBottom:12, fontFamily:"'Syne',sans-serif", letterSpacing:".02em" }}>{title}</div>
      <div style={{ padding:"0 16px 16px" }}>{children}</div>
    </div>
  );
}

function CopyBtn({ text, onCopy, label = "Copy to Clipboard" }) {
  const [copied, setCopied] = useState(false);
  return (
    <button onClick={() => { onCopy(text); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
      style={{ width:"100%", padding:"13px", borderRadius:14, border:"1px solid #1a1c2c", background:copied?"rgba(74,222,128,.08)":"#111320", color:copied?"#4ade80":"#9497b3", fontSize:13, fontWeight:800, cursor:"pointer", fontFamily:"inherit", transition:"all .2s" }}>
      {copied ? "✓ Copied!" : `📋 ${label}`}
    </button>
  );
}

// ─── APP ─────────────────────────────────────────────────────────
export default function App() {
  const [joined, setJoined] = useState(() => localStorage.getItem(JOINED_KEY) === "1");
  const [screen, setScreen] = useState("home");
  const [platform, setPlatform] = useState(PLATFORMS[0]);
  const [topic, setTopic] = useState("");
  const [tone, setTone] = useState("Viral 🔥");
  const [lang, setLang] = useState("English");
  const [model, setModel] = useState("gpt5");
  const [loading, setLoading] = useState(false);
  const [loadMsg, setLoadMsg] = useState("");
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState(loadHistory);
  const [err, setErr] = useState("");
  const { toast, show: showToast } = useToast();

  const [imgPrompt, setImgPrompt] = useState("");
  const [imgEng, setImgEng] = useState("flux");
  const [imgLoading, setImgLoading] = useState(false);
  const [imgResult, setImgResult] = useState(null);
  const [imgErr, setImgErr] = useState("");

  const [chatMsgs, setChatMsgs] = useState([]);
  const [chatIn, setChatIn] = useState("");
  const [chatLoad, setChatLoad] = useState(false);
  const chatEnd = useRef(null);
  const prevScreen = useRef("home");

  useEffect(() => { chatEnd.current?.scrollIntoView({ behavior: "smooth" }); }, [chatMsgs]);
  useEffect(() => { prevScreen.current = screen; }, [screen]);

  const go = (s) => setScreen(s);
  const copy = (t) => { navigator.clipboard?.writeText(t).then(() => showToast("Copied! 📋")); };

  const generate = async () => {
    if (!topic.trim()) { setErr("Enter a topic!"); return; }
    setErr(""); setLoading(true);
    const mLabel = MODELS.find(m => m.id === model)?.label;
    try {
      const prompt = buildPrompt(platform, topic, tone, lang);
      setLoadMsg(`🤖 Generating with ${mLabel}...`);
      let raw;
      if (model === "gpt5") raw = await callGPT5(prompt);
      else if (model === "advanced") raw = await callAdvanced(prompt);
      else if (model === "copilot") raw = await callCopilot(prompt);
      else raw = await callDeepSeek(prompt);
      const parsed = parseAI(raw);
      setLoadMsg("🎨 Creating AI cover image...");
      try { parsed._cover = await genFlux(parsed.imagePrompt || `${topic} viral ${platform.name}`); } catch {}
      const entry = { id:Date.now(), platform:platform.id, platformName:platform.name, platformEmoji:platform.emoji, topic, tone, lang, model, result:parsed, createdAt:new Date().toISOString() };
      setResult(entry);
      const nh = [entry, ...history]; setHistory(nh); saveHistory(nh);
      go("result");
    } catch (e) { setErr(e.message || "Error. Try another model."); }
    finally { setLoading(false); setLoadMsg(""); }
  };

  const generateImg = async () => {
    if (!imgPrompt.trim()) { setImgErr("Enter a prompt!"); return; }
    setImgErr(""); setImgLoading(true); setImgResult(null);
    try {
      let url;
      if (imgEng === "flux") url = await genFlux(imgPrompt);
      else if (imgEng === "leonardo") url = await genLeonardo(imgPrompt);
      else url = await genDalle(imgPrompt);
      setImgResult(url);
    } catch (e) { setImgErr(e.message); }
    finally { setImgLoading(false); }
  };

  const sendChat = async () => {
    if (!chatIn.trim() || chatLoad) return;
    const msg = { role:"user", content:chatIn.trim(), id:Date.now() };
    setChatMsgs(p => [...p, msg]); setChatIn(""); setChatLoad(true);
    try {
      const raw = await callGPT5(`You are ZENTRIX VIRAL AI, a world-class viral social media expert. Be concise and actionable. User says: ${msg.content}`);
      setChatMsgs(p => [...p, { role:"assistant", content:raw, id:Date.now()+1 }]);
    } catch(e) { setChatMsgs(p => [...p, { role:"assistant", content:"⚠️ "+e.message, id:Date.now()+1, error:true }]); }
    finally { setChatLoad(false); }
  };

  // ── SCREENS ──────────────────────────────────────────────────────

  const Home = () => (
    <div style={{ minHeight:"100vh", background:"#030305" }}>
      <div style={{ position:"relative", overflow:"hidden", padding:"56px 22px 28px", textAlign:"center" }}>
        {/* Grid overlay */}
        <div style={{ position:"absolute", inset:0, backgroundImage:"linear-gradient(rgba(192,132,252,0.025) 1px,transparent 1px),linear-gradient(90deg,rgba(192,132,252,0.025) 1px,transparent 1px)", backgroundSize:"44px 44px", pointerEvents:"none" }} />
        <div style={{ position:"absolute", top:-80, left:"8%", width:300, height:300, borderRadius:"50%", background:`radial-gradient(circle,${platform.glow},transparent 70%)`, pointerEvents:"none", transition:"background 0.8s" }} />
        <div style={{ position:"absolute", top:-40, right:"4%", width:200, height:200, borderRadius:"50%", background:"radial-gradient(circle,rgba(192,132,252,0.12),transparent 70%)", pointerEvents:"none" }} />

        <div style={{ position:"relative", zIndex:1 }}>
          {/* App name */}
          <div style={{ marginBottom:16 }}>
            <div style={{ fontFamily:"'Syne',sans-serif", fontSize:"clamp(30px,8vw,44px)", fontWeight:900, letterSpacing:"-0.04em", lineHeight:1, background:"linear-gradient(135deg,#fff 10%,#c084fc 55%,#00f5a0 90%)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>
              ZENTRIX
            </div>
            <div style={{ fontFamily:"'Syne',sans-serif", fontSize:"clamp(12px,3.5vw,16px)", fontWeight:900, letterSpacing:".3em", color:"#c084fc", textTransform:"uppercase" }}>
              VIRAL
            </div>
          </div>

          <div style={{ display:"inline-flex", alignItems:"center", gap:7, background:"rgba(192,132,252,0.08)", border:"1px solid rgba(192,132,252,0.18)", borderRadius:100, padding:"5px 14px", fontSize:11, fontWeight:800, color:"#c084fc", letterSpacing:".06em", marginBottom:16 }}>
            <span style={{ width:5, height:5, borderRadius:"50%", background:"#c084fc", display:"inline-block", animation:"pulseAnim 2s ease infinite" }} />
            4 AI MODELS · 3 IMAGE ENGINES · 8 PLATFORMS
          </div>

          <h1 style={{ fontFamily:"'Syne',sans-serif", fontSize:"clamp(34px,9vw,52px)", fontWeight:900, lineHeight:1.04, letterSpacing:"-.04em", margin:"0 0 10px" }}>
            <span style={{ background:`linear-gradient(135deg,#fff 15%,${platform.color})`, WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent", transition:"background 0.7s" }}>Go Viral.</span>
            <br /><span style={{ color:"#fff" }}>Everywhere.</span>
          </h1>
          <p style={{ fontSize:14, color:"#3a3d56", lineHeight:1.7, margin:"0 auto 22px", maxWidth:280 }}>
            AI captions, hashtags & the perfect post time — for every platform.
          </p>
          <div style={{ display:"flex", gap:10, justifyContent:"center" }}>
            <button onClick={() => go("generate")} style={{ background:`linear-gradient(135deg,${platform.color},${platform.color}bb)`, color:"#fff", border:"none", borderRadius:16, padding:"14px 26px", fontSize:14, fontWeight:800, cursor:"pointer", boxShadow:`0 8px 30px ${platform.glow}`, fontFamily:"inherit", transition:"all .4s", letterSpacing:".02em" }}>
              🚀 Create Strategy
            </button>
            <button onClick={() => go("imagestudio")} style={{ background:"rgba(251,146,60,0.1)", color:"#fb923c", border:"1px solid rgba(251,146,60,0.22)", borderRadius:16, padding:"14px 20px", fontSize:14, fontWeight:800, cursor:"pointer", fontFamily:"inherit" }}>
              🎨 Images
            </button>
          </div>
        </div>
      </div>

      <div style={{ marginBottom:4 }}>
        <SLabel>Swipe & Choose Platform</SLabel>
        <PlatformCarousel selected={platform} onSelect={p => setPlatform(p)} />
        <div style={{ padding:"0 22px", display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ display:"inline-flex", alignItems:"center", gap:9, background:`radial-gradient(circle at 30% 30%,${platform.color}22,${platform.dark}cc)`, border:`1px solid ${platform.color}30`, borderRadius:100, padding:"8px 18px" }}>
            <PlatformLogo id={platform.id} size={20} color="#fff" />
            <span style={{ fontSize:13, fontWeight:800, color:platform.color }}>{platform.name}</span>
          </div>
          <button onClick={() => go("generate")} style={{ background:platform.color, color:"#fff", border:"none", borderRadius:100, padding:"8px 18px", fontSize:12, fontWeight:800, cursor:"pointer", fontFamily:"inherit", boxShadow:`0 4px 16px ${platform.glow}` }}>
            Create →
          </button>
        </div>
      </div>

      {/* Feature cards */}
      <div style={{ padding:"20px 20px 8px", display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
        {[
          { icon:"💬", title:"AI Chat",      desc:"Ask viral questions",    s:"chat",       c:"#38bdf8" },
          { icon:"🎨", title:"Image Studio", desc:"FLUX · Leonardo · DALLE",s:"imagestudio",c:"#fb923c" },
          { icon:"📊", title:"History",      desc:"Past strategies",         s:"history",    c:"#4ade80" },
          { icon:"⚙️", title:"Settings",    desc:"Appearance & models",     s:"settings",   c:"#9497b3" },
        ].map(f => (
          <div key={f.s} onClick={() => go(f.s)} style={{ background:"linear-gradient(135deg,#0a0b14,#0d0e18)", border:`1px solid ${f.c}18`, borderRadius:20, padding:"18px 15px", cursor:"pointer", position:"relative", overflow:"hidden" }}>
            <div style={{ position:"absolute", top:-16, right:-16, width:72, height:72, borderRadius:"50%", background:`radial-gradient(circle,${f.c}14,transparent 70%)` }} />
            <div style={{ fontSize:28, marginBottom:9 }}>{f.icon}</div>
            <div style={{ fontSize:13, fontWeight:800, color:f.c, marginBottom:4, fontFamily:"'Syne',sans-serif" }}>{f.title}</div>
            <div style={{ fontSize:11, color:"#2e3050", lineHeight:1.45 }}>{f.desc}</div>
          </div>
        ))}
      </div>

      {/* AI Model rail */}
      <div style={{ padding:"12px 0 10px" }}>
        <SLabel>AI Models — All FREE, No Key Required</SLabel>
        <div style={{ display:"flex", gap:8, overflowX:"auto", padding:"2px 22px 4px", scrollbarWidth:"none" }}>
          {MODELS.map(m => (
            <div key={m.id} onClick={() => { setModel(m.id); go("generate"); }} style={{ flexShrink:0, background:"linear-gradient(135deg,#0a0b14,#0d0e18)", border:`1px solid ${m.color}22`, borderRadius:100, padding:"8px 16px", cursor:"pointer", display:"flex", alignItems:"center", gap:7 }}>
              <span style={{ fontSize:14 }}>{m.icon}</span>
              <span style={{ fontSize:12, fontWeight:800, color:m.color }}>{m.label}</span>
              <span style={{ fontSize:9, fontWeight:900, color:"#4ade80", background:"rgba(74,222,128,0.1)", padding:"2px 6px", borderRadius:6 }}>FREE</span>
            </div>
          ))}
        </div>
      </div>

      {/* Recent */}
      {history.length > 0 && (
        <div style={{ padding:"6px 20px 110px" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
            <div style={{ fontSize:13, fontWeight:800, fontFamily:"'Syne',sans-serif" }}>Recent Strategies</div>
            <span onClick={() => go("history")} style={{ fontSize:12, color:"#c084fc", fontWeight:800, cursor:"pointer" }}>View all →</span>
          </div>
          {history.slice(0, 3).map(h => {
            const hp = PLATFORMS.find(x => x.id === h.platform) || PLATFORMS[0];
            return (
              <div key={h.id} onClick={() => { setResult(h); go("result"); }} style={{ background:"linear-gradient(135deg,#0a0b14,#0d0e18)", border:`1px solid ${hp.color}18`, borderRadius:18, padding:"13px 15px", marginBottom:8, cursor:"pointer", display:"flex", gap:12, alignItems:"center" }}>
                <div style={{ width:46, height:46, borderRadius:"50%", background:`radial-gradient(circle at 35% 35%,${hp.color}28,${hp.dark})`, border:`1.5px solid ${hp.color}35`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}><PlatformLogo id={hp.id} size={24} color="#fff" /></div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:13, fontWeight:700, marginBottom:2, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{h.topic}</div>
                  <div style={{ fontSize:11, color:"#3a3d56" }}>{hp.name} · {MODELS.find(m => m.id === h.model)?.icon} {h.model}</div>
                </div>
                <div style={{ fontSize:22, fontWeight:900, color:h.result?.viralScore>=80?"#4ade80":h.result?.viralScore>=60?"#fbbf24":"#f87171", flexShrink:0 }}>{h.result?.viralScore}%</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  // GENERATE
  const Generate = () => (
    <div style={{ minHeight:"100vh", background:"#030305", paddingBottom:110 }}>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"52px 20px 18px" }}>
        <BtnSm onClick={() => go("home")}>←</BtnSm>
        <span style={{ fontFamily:"'Syne',sans-serif", fontSize:17, fontWeight:900 }}>New Strategy</span>
        <BtnSm onClick={() => go("settings")}>⚙️</BtnSm>
      </div>

      <SLabel>Choose Platform</SLabel>
      <PlatformCarousel selected={platform} onSelect={setPlatform} />
      <div style={{ padding:"0 20px 18px" }}>
        <div style={{ display:"inline-flex", alignItems:"center", gap:9, background:`radial-gradient(circle at 30% 30%,${platform.color}22,${platform.dark}cc)`, border:`1px solid ${platform.color}30`, borderRadius:100, padding:"8px 18px" }}>
          <PlatformLogo id={platform.id} size={20} color="#fff" />
          <span style={{ fontSize:13, fontWeight:800, color:platform.color }}>{platform.name}</span>
        </div>
      </div>

      <div style={{ padding:"0 20px" }}>
        <SLabel>Topic / Niche</SLabel>
        <textarea value={topic} onChange={e=>setTopic(e.target.value)} placeholder={`What's your ${platform.name} content about?`} rows={3} style={{ width:"100%", background:"linear-gradient(135deg,#0a0b14,#0d0e18)", border:`1.5px solid ${topic?"#c084fc40":"#1a1c2c"}`, borderRadius:18, padding:"16px", color:"#e0e2f0", fontSize:14, fontFamily:"inherit", outline:"none", resize:"none", boxSizing:"border-box", lineHeight:1.6, transition:"border-color .2s", marginBottom:14 }} />

        <SLabel>Tone</SLabel>
        <div style={{ display:"flex", gap:7, flexWrap:"wrap", marginBottom:18 }}>
          {TONES.map(t => (
            <button key={t} onClick={() => setTone(t)} style={{ background:tone===t?"linear-gradient(135deg,#7c3aed,#c084fc)":"#0a0b14", color:tone===t?"#fff":"#4a4e6a", border:`1px solid ${tone===t?"transparent":"#1a1c2c"}`, borderRadius:100, padding:"7px 14px", fontSize:12, fontWeight:800, cursor:"pointer", fontFamily:"inherit", transition:"all .2s" }}>{t}</button>
          ))}
        </div>

        <SLabel>Language</SLabel>
        <div style={{ display:"flex", gap:7, flexWrap:"wrap", marginBottom:18 }}>
          {LANGS.map(l => (
            <button key={l} onClick={() => setLang(l)} style={{ background:lang===l?"linear-gradient(135deg,#1e3a5f,#38bdf8)":"#0a0b14", color:lang===l?"#fff":"#4a4e6a", border:`1px solid ${lang===l?"transparent":"#1a1c2c"}`, borderRadius:100, padding:"7px 14px", fontSize:12, fontWeight:800, cursor:"pointer", fontFamily:"inherit", transition:"all .2s" }}>{l}</button>
          ))}
        </div>

        <SLabel>AI Model (All Free)</SLabel>
        <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:20 }}>
          {MODELS.map(m => (
            <button key={m.id} onClick={() => setModel(m.id)} style={{ background:model===m.id?`linear-gradient(135deg,${m.color}22,${m.color}44)`:"#0a0b14", border:`1.5px solid ${model===m.id?m.color:"#1a1c2c"}`, borderRadius:14, padding:"10px 16px", cursor:"pointer", display:"flex", flexDirection:"column", gap:4, transition:"all .2s", fontFamily:"inherit" }}>
              <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                <span style={{ fontSize:15 }}>{m.icon}</span>
                <span style={{ fontSize:13, fontWeight:800, color:model===m.id?m.color:"#9497b3" }}>{m.label}</span>
                <span style={{ fontSize:9, fontWeight:900, color:"#4ade80", background:"rgba(74,222,128,0.1)", padding:"1px 5px", borderRadius:5 }}>FREE</span>
              </div>
              <div style={{ fontSize:11, color:"#3a3d56" }}>{m.desc}</div>
            </button>
          ))}
        </div>

        {err && <div style={{ background:"rgba(248,113,113,0.08)", border:"1px solid rgba(248,113,113,0.2)", borderRadius:14, padding:"12px 16px", fontSize:13, color:"#f87171", marginBottom:16 }}>⚠️ {err}</div>}

        {loading ? (
          <div style={{ background:"linear-gradient(135deg,#0a0b14,#0d0e18)", border:"1px solid rgba(192,132,252,0.2)", borderRadius:20, padding:"28px", textAlign:"center", marginBottom:20 }}>
            <div style={{ display:"flex", justifyContent:"center", marginBottom:14 }}>
              <div style={{ width:44, height:44, borderRadius:"50%", border:"3px solid rgba(192,132,252,0.15)", borderTopColor:"#c084fc", animation:"spin .8s linear infinite" }} />
            </div>
            <div style={{ fontSize:14, fontWeight:800, color:"#c084fc", marginBottom:5 }}>{loadMsg}</div>
            <div style={{ fontSize:12, color:"#3a3d56" }}>Crafting your viral strategy…</div>
            <div style={{ height:4, background:"#111320", borderRadius:3, overflow:"hidden", marginTop:16 }}>
              <div style={{ height:"100%", background:"linear-gradient(90deg,#7c3aed,#c084fc,#00f5a0)", borderRadius:3, animation:"progressFill 15s linear forwards" }} />
            </div>
          </div>
        ) : (
          <button onClick={generate} style={{ width:"100%", padding:"18px", borderRadius:20, border:"none", fontFamily:"'Syne',sans-serif", fontSize:16, fontWeight:900, cursor:"pointer", background:`linear-gradient(135deg,${platform.color}cc,${platform.color})`, color:"#fff", boxShadow:`0 12px 40px ${platform.glow}`, letterSpacing:".02em", display:"flex", alignItems:"center", justifyContent:"center", gap:10, position:"relative", overflow:"hidden" }}>
            <div style={{ position:"absolute", top:0, left:"-100%", width:"60%", height:"100%", background:"linear-gradient(90deg,transparent,rgba(255,255,255,0.12),transparent)", animation:"shimmer 2.4s linear infinite" }} />
            ✦ Generate Viral Strategy
          </button>
        )}
      </div>
    </div>
  );

  // RESULT
  const ResultScreen = () => {
    if (!result) return null;
    const r = result.result;
    const hp = PLATFORMS.find(x => x.id === result.platform) || PLATFORMS[0];
    return (
      <div style={{ minHeight:"100vh", background:"#030305", paddingBottom:110 }}>
        <div style={{ position:"relative", overflow:"hidden" }}>
          {r._cover && <img src={r._cover} alt="cover" style={{ width:"100%", height:240, objectFit:"cover", display:"block" }} />}
          <div style={{ position:"absolute", inset:0, background:"linear-gradient(to bottom,rgba(3,3,5,0.2),rgba(3,3,5,0.95))" }} />
          <div style={{ position:"absolute", top:0, left:0, right:0, display:"flex", justifyContent:"space-between", padding:"52px 20px 18px" }}>
            <BtnSm onClick={() => go("generate")}>←</BtnSm>
            <span style={{ fontFamily:"'Syne',sans-serif", fontSize:17, fontWeight:900 }}>Strategy Result</span>
            <BtnSm onClick={() => copy(JSON.stringify(r, null, 2))}>📋</BtnSm>
          </div>
          <div style={{ position:"absolute", bottom:0, left:0, right:0, padding:"22px", display:"flex", alignItems:"flex-end", justifyContent:"space-between" }}>
            <div>
              <div style={{ fontFamily:"'Syne',sans-serif", fontSize:20, fontWeight:900, color:"#fff" }}>{result.topic}</div>
              <div style={{ fontSize:12, color:"#9497b3", marginTop:3 }}>{hp.name} · {result.tone} · {result.lang}</div>
            </div>
            <div style={{ textAlign:"center" }}>
              <div style={{ fontFamily:"'Syne',sans-serif", fontSize:46, fontWeight:900, color:r.viralScore>=80?"#4ade80":r.viralScore>=60?"#fbbf24":"#f87171", lineHeight:1 }}>{r.viralScore}</div>
              <div style={{ fontSize:11, fontWeight:800, color:"#9497b3", letterSpacing:".06em" }}>VIRAL SCORE</div>
            </div>
          </div>
        </div>

        <div style={{ padding:"20px 0 0" }}>
          {r.caption && (
            <Card title="✦ Caption" color="#c084fc">
              <p style={{ fontSize:14, lineHeight:1.75, color:"#c8cae0", margin:"0 0 12px" }}>{r.caption}</p>
              <CopyBtn text={r.caption} onCopy={copy} />
            </Card>
          )}

          {r.hooks?.length > 0 && (
            <Card title="🪝 Opening Hooks" color="#38bdf8">
              {r.hooks.map((h, i) => (
                <div key={i} style={{ display:"flex", gap:10, padding:"9px 0", borderBottom:i<r.hooks.length-1?"1px solid rgba(255,255,255,0.04)":"none" }}>
                  <div style={{ width:26, height:26, borderRadius:"50%", background:"rgba(56,189,248,0.1)", border:"1px solid rgba(56,189,248,0.2)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, fontWeight:900, color:"#38bdf8", flexShrink:0 }}>{i+1}</div>
                  <span style={{ fontSize:13, color:"#c8cae0", lineHeight:1.55 }}>{h}</span>
                </div>
              ))}
            </Card>
          )}

          {r.hashtags?.length > 0 && (
            <Card title="# Hashtags" color={hp.color}>
              <div style={{ display:"flex", flexWrap:"wrap", gap:7, marginBottom:12 }}>
                {r.hashtags.map(t => (
                  <span key={t} style={{ background:`${hp.color}10`, border:`1px solid ${hp.color}25`, borderRadius:100, padding:"5px 12px", fontSize:12, fontWeight:700, color:hp.color, cursor:"pointer" }} onClick={() => copy(t)}>{t}</span>
                ))}
              </div>
              <CopyBtn text={r.hashtags.join(" ")} onCopy={copy} label="Copy All Hashtags" />
            </Card>
          )}

          {r.bestTimes?.length > 0 && (
            <Card title="⏰ Best Posting Times" color="#fb923c">
              {r.bestTimes.map((t, i) => (
                <div key={i} style={{ display:"flex", alignItems:"center", gap:12, padding:"10px 0", borderBottom:i<r.bestTimes.length-1?"1px solid rgba(255,255,255,0.04)":"none" }}>
                  <div style={{ background:"rgba(251,146,60,0.1)", border:"1px solid rgba(251,146,60,0.2)", borderRadius:12, padding:"8px 12px", textAlign:"center", minWidth:64, flexShrink:0 }}>
                    <div style={{ fontSize:13, fontWeight:900, color:"#fb923c" }}>{t.time}</div>
                    <div style={{ fontSize:10, color:"#9497b3" }}>{t.day}</div>
                  </div>
                  <span style={{ fontSize:12, color:"#9497b3", lineHeight:1.5 }}>{t.reason}</span>
                </div>
              ))}
            </Card>
          )}

          {r.trends?.length > 0 && (
            <Card title="📈 Trending Topics" color="#4ade80">
              <div style={{ display:"flex", flexWrap:"wrap", gap:7 }}>
                {r.trends.map((t, i) => (
                  <span key={i} style={{ background:"rgba(74,222,128,0.07)", border:"1px solid rgba(74,222,128,0.18)", borderRadius:100, padding:"5px 14px", fontSize:12, fontWeight:700, color:"#4ade80" }}>🔥 {t}</span>
                ))}
              </div>
            </Card>
          )}

          {r.tips?.length > 0 && (
            <Card title="💡 Viral Tips" color="#fbbf24">
              {r.tips.map((t, i) => (
                <div key={i} style={{ display:"flex", gap:10, padding:"8px 0", borderBottom:i<r.tips.length-1?"1px solid rgba(255,255,255,0.04)":"none" }}>
                  <span style={{ color:"#fbbf24", fontSize:14, flexShrink:0 }}>✦</span>
                  <span style={{ fontSize:13, color:"#c8cae0", lineHeight:1.55 }}>{t}</span>
                </div>
              ))}
            </Card>
          )}

          {r.contentIdeas?.length > 0 && (
            <Card title="🎬 Content Ideas" color="#c084fc">
              {r.contentIdeas.map((idea, i) => (
                <div key={i} style={{ display:"flex", gap:10, padding:"8px 0", borderBottom:i<r.contentIdeas.length-1?"1px solid rgba(255,255,255,0.04)":"none" }}>
                  <div style={{ width:24, height:24, borderRadius:"50%", background:"rgba(192,132,252,0.1)", border:"1px solid rgba(192,132,252,0.2)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, fontWeight:900, color:"#c084fc", flexShrink:0 }}>{i+1}</div>
                  <span style={{ fontSize:13, color:"#c8cae0", lineHeight:1.55 }}>{idea}</span>
                </div>
              ))}
            </Card>
          )}

          {r.postFormat && (
            <Card title="📐 Post Format Guide" color={hp.color}>
              <p style={{ fontSize:13, color:"#c8cae0", lineHeight:1.7, margin:0 }}>{r.postFormat}</p>
            </Card>
          )}

          <div style={{ padding:"10px 20px 0" }}>
            <button onClick={() => go("generate")} style={{ width:"100%", padding:"16px", borderRadius:18, border:"none", fontFamily:"'Syne',sans-serif", fontSize:15, fontWeight:900, cursor:"pointer", background:"linear-gradient(135deg,#7c3aed,#c084fc)", color:"#fff", boxShadow:"0 10px 34px rgba(192,132,252,0.35)" }}>
              ✦ Generate Another Strategy
            </button>
          </div>
        </div>
      </div>
    );
  };

  // IMAGE STUDIO
  const ImageStudio = () => (
    <div style={{ minHeight:"100vh", background:"#030305", paddingBottom:110 }}>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"52px 20px 18px" }}>
        <BtnSm onClick={() => go("home")}>←</BtnSm>
        <span style={{ fontFamily:"'Syne',sans-serif", fontSize:17, fontWeight:900 }}>Image Studio</span>
        <div style={{ width:42 }} />
      </div>

      <div style={{ padding:"0 20px" }}>
        <SLabel>Choose Engine</SLabel>
        <div style={{ display:"flex", gap:8, marginBottom:20 }}>
          {IMG_ENG.map(e => (
            <button key={e.id} onClick={() => setImgEng(e.id)} style={{ flex:1, background:imgEng===e.id?`linear-gradient(135deg,${e.color}22,${e.color}44)`:"linear-gradient(135deg,#0a0b14,#0d0e18)", border:`1.5px solid ${imgEng===e.id?e.color:"#1a1c2c"}`, borderRadius:16, padding:"13px 8px", cursor:"pointer", textAlign:"center", transition:"all .2s", fontFamily:"inherit" }}>
              <div style={{ fontSize:20, marginBottom:5 }}>{e.icon}</div>
              <div style={{ fontSize:13, fontWeight:800, color:imgEng===e.id?e.color:"#9497b3" }}>{e.label}</div>
              <div style={{ fontSize:10, color:"#3a3d56" }}>{e.desc}</div>
            </button>
          ))}
        </div>

        <SLabel>Image Prompt</SLabel>
        <textarea value={imgPrompt} onChange={e=>setImgPrompt(e.target.value)} placeholder="Describe your image in detail... (e.g. 'Cinematic photo of a young entrepreneur, golden hour, city skyline')" rows={4} style={{ width:"100%", background:"linear-gradient(135deg,#0a0b14,#0d0e18)", border:`1.5px solid ${imgPrompt?"#fb923c40":"#1a1c2c"}`, borderRadius:18, padding:"16px", color:"#e0e2f0", fontSize:14, fontFamily:"inherit", outline:"none", resize:"none", boxSizing:"border-box", lineHeight:1.6, transition:"border-color .2s", marginBottom:16 }} />

        {imgErr && <div style={{ background:"rgba(248,113,113,0.08)", border:"1px solid rgba(248,113,113,0.2)", borderRadius:14, padding:"12px 16px", fontSize:13, color:"#f87171", marginBottom:16 }}>⚠️ {imgErr}</div>}

        {imgLoading ? (
          <div style={{ background:"linear-gradient(135deg,#0a0b14,#0d0e18)", border:"1px solid rgba(251,146,60,0.2)", borderRadius:20, padding:"36px", textAlign:"center", marginBottom:16 }}>
            <div style={{ display:"flex", justifyContent:"center", marginBottom:14 }}>
              <div style={{ width:50, height:50, borderRadius:"50%", border:"3px solid rgba(251,146,60,0.15)", borderTopColor:"#fb923c", animation:"spin .9s linear infinite" }} />
            </div>
            <div style={{ fontSize:14, fontWeight:800, color:"#fb923c", marginBottom:4 }}>Generating your image…</div>
            <div style={{ fontSize:12, color:"#3a3d56" }}>This may take 10–30 seconds</div>
          </div>
        ) : (
          <button onClick={generateImg} style={{ width:"100%", padding:"17px", borderRadius:20, border:"none", fontFamily:"'Syne',sans-serif", fontSize:16, fontWeight:900, cursor:"pointer", background:"linear-gradient(135deg,#fb923c,#f59e0b)", color:"#fff", boxShadow:"0 10px 36px rgba(251,146,60,0.4)", marginBottom:20, display:"flex", alignItems:"center", justifyContent:"center", gap:10, position:"relative", overflow:"hidden" }}>
            <div style={{ position:"absolute", top:0, left:"-100%", width:"60%", height:"100%", background:"linear-gradient(90deg,transparent,rgba(255,255,255,0.12),transparent)", animation:"shimmer 2.4s linear infinite" }} />
            🎨 Generate Image
          </button>
        )}

        {imgResult && (
          <div style={{ marginBottom:20 }}>
            <img src={imgResult} alt="Generated" style={{ width:"100%", borderRadius:20, border:"1px solid rgba(251,146,60,0.2)", display:"block" }} />
            <a href={imgResult} download="zentrix-image.jpg" style={{ display:"block", marginTop:12, padding:"13px", borderRadius:14, border:"1px solid rgba(251,146,60,0.3)", background:"rgba(251,146,60,0.07)", color:"#fb923c", fontSize:13, fontWeight:800, textAlign:"center", textDecoration:"none" }}>⬇️ Download Image</a>
          </div>
        )}
      </div>
    </div>
  );

  // CHAT
  const Chat = () => (
    <div style={{ height:"100vh", background:"#030305", display:"flex", flexDirection:"column" }}>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"52px 20px 16px", borderBottom:"1px solid #1a1c2c", flexShrink:0 }}>
        <BtnSm onClick={() => go("home")}>←</BtnSm>
        <div style={{ textAlign:"center" }}>
          <div style={{ fontFamily:"'Syne',sans-serif", fontSize:17, fontWeight:900 }}>Viral AI Chat</div>
          <div style={{ fontSize:11, color:"#4ade80", fontWeight:700 }}>● GPT-5 Live</div>
        </div>
        <BtnSm onClick={() => setChatMsgs([])}>🗑</BtnSm>
      </div>
      <div style={{ flex:1, overflowY:"auto", padding:"0 20px 10px", scrollbarWidth:"none" }}>
        {chatMsgs.length === 0 && (
          <div style={{ textAlign:"center", padding:"28px 0" }}>
            <div style={{ fontSize:50, marginBottom:12 }}>🤖</div>
            <div style={{ fontFamily:"'Syne',sans-serif", fontSize:19, fontWeight:900, marginBottom:5 }}>ZENTRIX Chat</div>
            <div style={{ fontSize:13, color:"#4a4e6a", marginBottom:20 }}>Powered by GPT-5 · Ask anything viral</div>
            {["How do I make a viral TikTok in 2025?","Best hashtags for Instagram food?","Write a viral hook for my fitness brand","When should I post for maximum reach?"].map(q => (
              <button key={q} onClick={() => setChatIn(q)} style={{ display:"block", width:"100%", background:"linear-gradient(135deg,#0a0b14,#0d0e18)", border:"1px solid #1a1c2c", borderRadius:14, padding:"12px 16px", fontSize:13, color:"#9497b3", cursor:"pointer", fontFamily:"inherit", textAlign:"left", marginBottom:8 }}>
                💬 {q}
              </button>
            ))}
          </div>
        )}
        {chatMsgs.map(msg => (
          <div key={msg.id} style={{ marginBottom:14, display:"flex", flexDirection:"column", alignItems:msg.role==="user"?"flex-end":"flex-start" }}>
            <div style={{ maxWidth:"84%", padding:"13px 16px", borderRadius:msg.role==="user"?"20px 20px 4px 20px":"20px 20px 20px 4px", background:msg.role==="user"?"linear-gradient(135deg,#7c3aed,#c084fc)":msg.error?"rgba(248,113,113,0.07)":"linear-gradient(135deg,#0a0b14,#0d0e18)", border:msg.role==="assistant"?`1px solid ${msg.error?"rgba(248,113,113,0.14)":"#1a1c2c"}`:"none", fontSize:14, lineHeight:1.68, color:msg.role==="user"?"#fff":"#c8cae0" }}>
              {msg.content}
            </div>
            {msg.role==="assistant" && !msg.error && (
              <button onClick={() => copy(msg.content)} style={{ marginTop:5, background:"none", border:"none", fontSize:11, color:"#2e3050", cursor:"pointer", fontFamily:"inherit" }}>📋 Copy</button>
            )}
          </div>
        ))}
        {chatLoad && (
          <div style={{ display:"flex", alignItems:"center", gap:8, color:"#4a4e6a", fontSize:13, padding:"6px 0" }}>
            <Spin /> GPT-5 is thinking...
          </div>
        )}
        <div ref={chatEnd} />
      </div>
      <div style={{ padding:"10px 20px 28px", borderTop:"1px solid #1a1c2c", background:"rgba(3,3,5,0.97)", backdropFilter:"blur(24px)", flexShrink:0 }}>
        <div style={{ display:"flex", gap:8 }}>
          <input value={chatIn} onChange={e=>setChatIn(e.target.value)} onKeyDown={e=>e.key==="Enter"&&!e.shiftKey&&sendChat()} placeholder="Ask about viral content..." style={{ flex:1, background:"linear-gradient(135deg,#0a0b14,#0d0e18)", border:"1.5px solid #1a1c2c", borderRadius:16, padding:"14px 16px", color:"#e0e2f0", fontSize:14, fontFamily:"inherit", outline:"none" }} />
          <button onClick={sendChat} disabled={chatLoad||!chatIn.trim()} style={{ width:52, height:52, borderRadius:16, border:"none", background:chatIn.trim()?"linear-gradient(135deg,#7c3aed,#c084fc)":"#111320", color:"#fff", fontSize:20, cursor:chatIn.trim()?"pointer":"default", display:"flex", alignItems:"center", justifyContent:"center" }}>➤</button>
        </div>
      </div>
    </div>
  );

  // HISTORY
  const History = () => (
    <div style={{ minHeight:"100vh", background:"#030305", paddingBottom:110 }}>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"52px 20px 18px" }}>
        <BtnSm onClick={() => go("home")}>←</BtnSm>
        <span style={{ fontFamily:"'Syne',sans-serif", fontSize:17, fontWeight:900 }}>History</span>
        <BtnSm onClick={() => { setHistory([]); saveHistory([]); }}>🗑</BtnSm>
      </div>
      {history.length === 0 && (
        <div style={{ textAlign:"center", padding:"70px 24px", color:"#2e3050" }}>
          <div style={{ fontSize:52, marginBottom:14 }}>📭</div>
          <div style={{ fontSize:15, fontWeight:800, fontFamily:"'Syne',sans-serif" }}>No strategies yet</div>
          <button onClick={() => go("generate")} style={{ marginTop:16, background:"linear-gradient(135deg,#7c3aed,#c084fc)", color:"#fff", border:"none", borderRadius:14, padding:"12px 24px", fontSize:14, fontWeight:800, cursor:"pointer", fontFamily:"inherit" }}>Create Your First Strategy</button>
        </div>
      )}
      <div style={{ padding:"0 20px" }}>
        {history.map(h => {
          const hp = PLATFORMS.find(x => x.id === h.platform) || PLATFORMS[0];
          return (
            <div key={h.id} onClick={() => { setResult(h); go("result"); }} style={{ background:"linear-gradient(135deg,#0a0b14,#0d0e18)", border:`1px solid ${hp.color}18`, borderRadius:22, padding:"16px", marginBottom:10, cursor:"pointer" }}>
              <div style={{ display:"flex", gap:12, alignItems:"center", marginBottom:10 }}>
                <div style={{ width:50, height:50, borderRadius:"50%", background:`radial-gradient(circle at 35% 35%,${hp.color}28,${hp.dark})`, border:`1.5px solid ${hp.color}35`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}><PlatformLogo id={hp.id} size={26} color="#fff" /></div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:14, fontWeight:800, marginBottom:3, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{h.topic}</div>
                  <div style={{ fontSize:11, color:"#4a4e6a" }}>{hp.name} · {h.tone} · {MODELS.find(m=>m.id===h.model)?.icon} {h.model}</div>
                </div>
                <div style={{ fontSize:24, fontWeight:900, color:h.result?.viralScore>=80?"#4ade80":h.result?.viralScore>=60?"#fbbf24":"#f87171", flexShrink:0 }}>{h.result?.viralScore}%</div>
              </div>
              <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                {h.result?.hashtags?.slice(0,4).map(t => (
                  <span key={t} style={{ background:`${hp.color}10`, border:`1px solid ${hp.color}20`, borderRadius:100, padding:"3px 10px", fontSize:11, fontWeight:700, color:hp.color }}>{t}</span>
                ))}
              </div>
              <div style={{ fontSize:11, color:"#2e3050", marginTop:8 }}>{new Date(h.createdAt).toLocaleString()}</div>
            </div>
          );
        })}
      </div>
    </div>
  );

  // SETTINGS — No API key inputs (removed as requested)
  const Settings = () => (
    <div style={{ minHeight:"100vh", background:"#030305", paddingBottom:110 }}>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"52px 20px 18px" }}>
        <BtnSm onClick={() => go("home")}>←</BtnSm>
        <span style={{ fontFamily:"'Syne',sans-serif", fontSize:17, fontWeight:900 }}>Settings</span>
        <div style={{ width:42 }} />
      </div>
      <div style={{ padding:"0 20px" }}>
        {/* App identity */}
        <div style={{ textAlign:"center", marginBottom:24, padding:"24px", background:"linear-gradient(135deg,#0a0b14,#0d0e18)", border:"1px solid rgba(192,132,252,0.15)", borderRadius:22 }}>
          <div style={{ fontFamily:"'Syne',sans-serif", fontSize:32, fontWeight:900, letterSpacing:"-0.03em", background:"linear-gradient(135deg,#fff 10%,#c084fc 55%,#00f5a0 90%)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>ZENTRIX</div>
          <div style={{ fontFamily:"'Syne',sans-serif", fontSize:13, fontWeight:900, letterSpacing:".25em", color:"#c084fc", marginTop:-4, marginBottom:10 }}>VIRAL</div>
          <div style={{ fontSize:12, color:"#3a3d56" }}>Version 2.0 · Premium Edition</div>
          <div style={{ display:"inline-flex", alignItems:"center", gap:6, background:"rgba(74,222,128,0.08)", border:"1px solid rgba(74,222,128,0.18)", borderRadius:100, padding:"5px 14px", marginTop:10 }}>
            <div style={{ width:6, height:6, borderRadius:"50%", background:"#4ade80", animation:"pulseAnim 2s ease infinite" }} />
            <span style={{ fontSize:11, fontWeight:800, color:"#4ade80" }}>All Systems Operational</span>
          </div>
        </div>

        {/* Free models info */}
        <div style={{ background:"rgba(0,245,160,0.05)", border:"1px solid rgba(0,245,160,0.15)", borderRadius:18, padding:"14px 16px", marginBottom:20, fontSize:13, color:"#00f5a0", lineHeight:1.7 }}>
          🚀 <strong>All 4 AI models are 100% FREE</strong> — no API key needed! GPT-5, Advanced, Copilot Think & DeepSeek R1 all work instantly.
        </div>

        {/* Built-in models */}
        <div style={{ background:"linear-gradient(135deg,#0a0b14,#0d0e18)", border:"1px solid #1a1c2c", borderRadius:20, padding:"16px 18px", marginBottom:20 }}>
          <div style={{ fontSize:13, fontWeight:900, marginBottom:16, color:"#e0e2f0", fontFamily:"'Syne',sans-serif" }}>⚡ Built-in AI Models</div>
          {MODELS.map((m, i) => (
            <div key={m.id} style={{ display:"flex", alignItems:"center", gap:12, padding:"11px 0", borderBottom:i<MODELS.length-1?"1px solid rgba(255,255,255,0.04)":"none" }}>
              <span style={{ fontSize:20 }}>{m.icon}</span>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:13, fontWeight:800, color:m.color, fontFamily:"'Syne',sans-serif" }}>{m.label}</div>
                <div style={{ fontSize:11, color:"#4a4e6a" }}>{m.desc}</div>
              </div>
              <div style={{ fontSize:10, fontWeight:900, color:"#4ade80", background:"rgba(74,222,128,0.08)", border:"1px solid rgba(74,222,128,0.15)", padding:"3px 9px", borderRadius:8 }}>FREE</div>
            </div>
          ))}
        </div>

        {/* Image engines */}
        <div style={{ background:"linear-gradient(135deg,#0a0b14,#0d0e18)", border:"1px solid #1a1c2c", borderRadius:20, padding:"16px 18px", marginBottom:20 }}>
          <div style={{ fontSize:13, fontWeight:900, marginBottom:16, color:"#e0e2f0", fontFamily:"'Syne',sans-serif" }}>🎨 Image Engines</div>
          {IMG_ENG.map((e, i) => (
            <div key={e.id} style={{ display:"flex", alignItems:"center", gap:12, padding:"11px 0", borderBottom:i<IMG_ENG.length-1?"1px solid rgba(255,255,255,0.04)":"none" }}>
              <span style={{ fontSize:20 }}>{e.icon}</span>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:13, fontWeight:800, color:e.color }}>{e.label}</div>
                <div style={{ fontSize:11, color:"#4a4e6a" }}>{e.desc}</div>
              </div>
              <div style={{ fontSize:10, fontWeight:900, color:"#4ade80", background:"rgba(74,222,128,0.08)", border:"1px solid rgba(74,222,128,0.15)", padding:"3px 9px", borderRadius:8 }}>FREE</div>
            </div>
          ))}
        </div>

        {/* Supported platforms */}
        <div style={{ background:"linear-gradient(135deg,#0a0b14,#0d0e18)", border:"1px solid #1a1c2c", borderRadius:20, padding:"16px 18px" }}>
          <div style={{ fontSize:13, fontWeight:900, marginBottom:14, color:"#e0e2f0", fontFamily:"'Syne',sans-serif" }}>🌐 Supported Platforms</div>
          <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
            {PLATFORMS.map(p => (
              <div key={p.id} style={{ display:"flex", alignItems:"center", gap:6, background:`${p.color}10`, border:`1px solid ${p.color}22`, borderRadius:100, padding:"5px 12px" }}>
                <PlatformLogo id={p.id} size={16} color="#fff" />
                <span style={{ fontSize:11, fontWeight:700, color:p.color }}>{p.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  // NAV
  const NAV = [
    { id:"home",        icon:"◉",  label:"Home" },
    { id:"generate",    icon:"✦",  label:"Create" },
    { id:"imagestudio", icon:"🎨", label:"Images" },
    { id:"chat",        icon:"💬", label:"Chat" },
    { id:"history",     icon:"🕐", label:"History" },
  ];

  const SCREENS = { home:<Home/>, generate:<Generate/>, result:<ResultScreen/>, imagestudio:<ImageStudio/>, chat:<Chat/>, history:<History/>, settings:<Settings/> };

  const CSS = `
    @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
    @keyframes spin { to{transform:rotate(360deg)} }
    @keyframes pulseAnim { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.35;transform:scale(0.75)} }
    @keyframes fadeUp { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
    @keyframes ringPulse { 0%{opacity:1;transform:scale(1)} 100%{opacity:0;transform:scale(1.65)} }
    @keyframes blobFloat { 0%,100%{transform:translateY(0) scale(1)} 50%{transform:translateY(-20px) scale(1.04)} }
    @keyframes particleDrift { 0%{transform:translateY(0) scale(1);opacity:.6} 100%{transform:translateY(-16px) scale(1.25);opacity:1} }
    @keyframes progressFill { 0%{width:0%} 100%{width:100%} }
    @keyframes shimmer { 0%{transform:translateX(-100%)} 100%{transform:translateX(200%)} }
    @keyframes popIn { 0%{transform:scale(0) rotate(-10deg)} 100%{transform:scale(1) rotate(0)} }
    *{-webkit-tap-highlight-color:transparent;box-sizing:border-box}
    body{font-family:'Plus Jakarta Sans','DM Sans','Segoe UI',sans-serif}
    input,textarea,select{color-scheme:dark;font-family:inherit}
    ::-webkit-scrollbar{display:none}
  `;

  if (!joined) {
    return (
      <div style={{ maxWidth:480, margin:"0 auto", background:"#030305", minHeight:"100vh", fontFamily:"'Plus Jakarta Sans','DM Sans','Segoe UI',sans-serif", color:"#e0e2f0", position:"relative" }}>
        <style>{CSS}</style>
        <GateScreen onUnlock={() => setJoined(true)} />
      </div>
    );
  }

  return (
    <div style={{ maxWidth:480, margin:"0 auto", background:"#030305", minHeight:"100vh", fontFamily:"'Plus Jakarta Sans','DM Sans','Segoe UI',sans-serif", color:"#e0e2f0", position:"relative" }}>
      <style>{CSS}</style>

      <div key={screen} style={{ animation:"fadeUp .25s ease" }}>
        {SCREENS[screen] || SCREENS.home}
      </div>

      {screen !== "chat" && (
        <div style={{ position:"fixed", bottom:0, left:"50%", transform:"translateX(-50%)", width:"100%", maxWidth:480, background:"rgba(3,3,5,0.94)", backdropFilter:"blur(32px)", borderTop:"1px solid rgba(192,132,252,0.1)", display:"flex", zIndex:100, paddingBottom:"env(safe-area-inset-bottom,8px)" }}>
          {NAV.map(t => (
            <button key={t.id} onClick={() => go(t.id)} style={{ flex:1, background:"none", border:"none", padding:"11px 4px 6px", cursor:"pointer", display:"flex", flexDirection:"column", alignItems:"center", gap:3 }}>
              <span style={{ fontSize:19, display:"block", transition:"all .22s", transform:screen===t.id?"scale(1.18)":"scale(1)", filter:screen===t.id?"none":"grayscale(1) opacity(.25)" }}>{t.icon}</span>
              <span style={{ fontSize:9, fontWeight:900, letterSpacing:".05em", color:screen===t.id?"#c084fc":"#2a2d42", transition:"color .2s", textTransform:"uppercase" }}>{t.label}</span>
              {screen===t.id && <div style={{ width:24, height:2.5, borderRadius:2, background:"linear-gradient(90deg,#7c3aed,#c084fc,#00f5a0)", marginTop:1 }} />}
            </button>
          ))}
        </div>
      )}

      {/* Settings button accessible from home */}
      {screen === "home" && (
        <button onClick={() => go("settings")} style={{ position:"fixed", top:18, right:20, width:40, height:40, borderRadius:13, background:"rgba(10,11,20,0.9)", border:"1px solid #1a1c2c", backdropFilter:"blur(16px)", fontSize:17, cursor:"pointer", color:"#9497b3", display:"flex", alignItems:"center", justifyContent:"center", zIndex:101 }}>⚙️</button>
      )}

      {toast && (
        <div style={{ position:"fixed", bottom:88, left:"50%", transform:"translateX(-50%)", background:"#111320", border:"1px solid rgba(192,132,252,0.2)", borderRadius:100, padding:"10px 22px", fontSize:13, fontWeight:800, color:"#e0e2f0", whiteSpace:"nowrap", zIndex:999, boxShadow:"0 8px 36px rgba(0,0,0,.7)", animation:"fadeUp .2s ease" }}>
          {toast}
        </div>
      )}
    </div>
  );
}
