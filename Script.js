(function () {
      "use strict";

      const STORE_KEY = "futureguard_v2_state";
      const BOARD_KEY = "futureguard_v2_board";
      const CFG_KEY = "futureguard_v2_config";
      const QUIZ_KEY = "futureguard_v2_quiz";
      const TEAMS = [
        { name: "Team Blue", color: "#38bdf8" },
        { name: "Team Purple", color: "#a855f7" },
        { name: "Team Orange", color: "#fb923c" },
        { name: "Team Green", color: "#34d399" }
      ];

      const ACTIVITIES = [
        { id: "ai-train", module: "ai", title: "1. Train Your Own AI", desc: "Classify animals to train a mini ML model." },
        { id: "ai-bias", module: "ai", title: "2. AI Bias Detective", desc: "Balance an unfair dataset to boost accuracy." },
        { id: "ai-prompt", module: "ai", title: "3. Prompt Battle Arena", desc: "Build a Role + Task + Context + Format prompt." },
        { id: "ai-image", module: "ai", title: "4. Image Recognition", desc: "Classify illustrated shapes like vision AI." },
        { id: "ai-ethics", module: "ai", title: "5. Responsible AI", desc: "Solve privacy, fake news & copyright dilemmas." },
        { id: "ai-myths", module: "ai", title: "6. AI Myth vs Fact Buster", desc: "Separate sci-fi myths from real AI facts." },
        { id: "cyber-pw", module: "cyber", title: "1. Password Detective", desc: "Spot weak patterns and upgrade fictional samples." },
        { id: "cyber-phish", module: "cyber", title: "2. Phishing Detective", desc: "Click sneaky red flags in a scam message." },
        { id: "cyber-footprint", module: "cyber", title: "3. Digital Footprint", desc: "Sort info into Safe, Think, or Never Share." },
        { id: "cyber-browse", module: "cyber", title: "4. Safe Browsing", desc: "Check fictional URLs for tricks & unsafe sites." },
        { id: "cyber-escape", module: "cyber", title: "5. Cyber Escape Room", desc: "Solve 5 locked security rooms to escape!" },
        { id: "cyber-firewall", module: "cyber", title: "6. Cyber Firewall Builder", desc: "Allow safe traffic & block suspicious packets." }
      ];

      const BADGES = [
        { id: "b-start", name: "Mission Starter", icon: "🚀", check: (s) => s.xp > 0 },
        { id: "b-train", name: "Data Trainer", icon: "🧠", check: (s) => s.doneActs.includes("ai-train") },
        { id: "b-myth", name: "Myth Buster", icon: "💥", check: (s) => s.doneActs.includes("ai-myths") },
        { id: "b-ai", name: "AI Explorer", icon: "🤖", check: (s) => ACTIVITIES.filter((a) => a.module === "ai").every((a) => s.doneActs.includes(a.id)) },
        { id: "b-phish", name: "Scam Spotter", icon: "🎣", check: (s) => s.doneActs.includes("cyber-phish") },
        { id: "b-fw", name: "Firewall Pro", icon: "🧱", check: (s) => s.doneActs.includes("cyber-firewall") },
        { id: "b-escape", name: "Vault Breaker", icon: "🔐", check: (s) => s.doneActs.includes("cyber-escape") },
        { id: "b-cyber", name: "Cyber Guardian", icon: "🛡️", check: (s) => ACTIVITIES.filter((a) => a.module === "cyber").every((a) => s.doneActs.includes(a.id)) },
        { id: "b-quiz", name: "Quiz Champion", icon: "⚡", check: (s) => s.quizScore > 0 }
      ];

      const DEFAULT_QUIZ = [
        { q: "What should you do if a stranger messages asking for your OTP?", opts: ["Send it quickly", "Ignore it & tell a trusted adult", "Post it in group chat", "Save it as your password"], ans: 1 },
        { q: "Which password is the strongest?", opts: ["12345678", "P@ssw0rd!", "Mango-Lantern-River-47!", "myname2013"], ans: 2 },
        { q: "Why can an AI model make biased mistakes?", opts: ["Unbalanced training data", "Too much electricity", "Screen brightness is low", "It forgot to sleep"], ans: 0 }
      ];

      function loadJSON(key, fallback) {
        try { const r = localStorage.getItem(key); return r ? JSON.parse(r) : fallback; } catch (_) { return fallback; }
      }
      function saveJSON(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {} }

      function defaultState() {
        return { nickname: "", team: "Team Blue", xp: 0, quizScore: 0, awarded: {}, doneActs: [], escapeRoom: 0, escapeSolved: [] };
      }

      function defaultConfig() {
        const unlockedActs = {};
        ACTIVITIES.forEach((a, i) => { unlockedActs[a.id] = i < 2 || a.id === "cyber-pw"; });
        return {
          pin: "2026", // Stored locally, never shown in UI
          modules: { ai: true, cyber: true, quiz: true },
          acts: unlockedActs
        };
      }

      let state = Object.assign(defaultState(), loadJSON(STORE_KEY, {}));
      if (!Array.isArray(state.doneActs)) state.doneActs = [];
      if (!Array.isArray(state.escapeSolved)) state.escapeSolved = [];
      if (!state.awarded || typeof state.awarded !== "object") state.awarded = {};

      let board = loadJSON(BOARD_KEY, []);
      if (!Array.isArray(board)) board = [];

      let config = Object.assign(defaultConfig(), loadJSON(CFG_KEY, {}));
      if (!config.modules) config.modules = { ai: true, cyber: true, quiz: true };
      if (!config.acts) config.acts = defaultConfig().acts;

      let quizBank = loadJSON(QUIZ_KEY, DEFAULT_QUIZ);
      if (!Array.isArray(quizBank)) quizBank = DEFAULT_QUIZ.slice();

      function saveState() { saveJSON(STORE_KEY, state); updateHUD(); }
      function saveConfig() { saveJSON(CFG_KEY, config); updateHUD(); }
      function saveQuizBank() { saveJSON(QUIZ_KEY, quizBank); updateHUD(); }

      function showToast(msg) {
        const t = document.getElementById("toast");
        t.textContent = msg;
        t.classList.add("show");
        clearTimeout(t._timer);
        t._timer = setTimeout(() => t.classList.remove("show"), 2600);
      }

      function awardXP(key, pts) {
        if (state.awarded[key]) return 0;
        state.awarded[key] = true;
        state.xp += pts;
        saveState();
        return pts;
      }

      function markDone(actId) {
        if (!state.doneActs.includes(actId)) {
          state.doneActs.push(actId);
          saveState();
        }
      }

      function esc(s) {
        return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
      }

      /* NAVIGATION */
      let quizTimerId = null;
      function showView(id) {
        if (id !== "quiz" && quizTimerId) { clearInterval(quizTimerId); quizTimerId = null; }
        document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
        const target = document.getElementById("view-" + id);
        if (target) target.classList.add("active");
        window.scrollTo({ top: 0, behavior: "smooth" });
        updateHUD();
        if (id === "instructor" && document.getElementById("inst-panel").style.display !== "none") renderInstructorPanel();
        if (id === "quiz") { renderParticipantQuiz(); renderQuizScoreboard(); }
      }

      function renderBadges(containerId) {
        const el = document.getElementById(containerId);
        if (!el) return;
        el.innerHTML = BADGES.map((b) =>
          '<div class="badge-tile ' + (b.check(state) ? "earned" : "") + '"><div class="badge-emoji">' + b.icon + '</div><div class="badge-name">' + b.name + '</div></div>'
        ).join("");
      }

      function renderHubCards(mod, containerId) {
        const el = document.getElementById(containerId);
        if (!el) return;
        el.innerHTML = ACTIVITIES.filter((a) => a.module === mod).map((a) => {
          const done = state.doneActs.includes(a.id);
          const unlocked = Boolean(config.acts[a.id]);
          const cls = done ? "done" : unlocked ? "" : "locked";
          const label = done ? "✓ Completed" : unlocked ? "Open Mission" : "🔒 Locked";
          return '<button type="button" class="act-card ' + cls + '" data-open="' + a.id + '" data-unlocked="' + unlocked + '">' +
            '<span class="act-badge">' + label + '</span>' +
            '<div class="act-title">' + a.title + '</div>' +
            '<div class="act-desc">' + a.desc + '</div></button>';
        }).join("");
        el.querySelectorAll("[data-open]").forEach((btn) => {
          btn.addEventListener("click", () => {
            if (btn.dataset.unlocked !== "true") {
              showToast("This mission is currently locked by your instructor.");
              return;
            }
            showView(btn.dataset.open);
          });
        });
      }

      function updateHUD() {
        const pct = Math.round((state.doneActs.length / ACTIVITIES.length) * 100);
        document.getElementById("hud-xp").innerHTML = "&#9889; " + state.xp + " XP";
        document.getElementById("hud-pct").textContent = pct + "% Done";
        document.getElementById("home-welcome").textContent = state.nickname ? "Welcome, " + state.nickname + " (" + state.team + ")!" : "Welcome, Explorer!";
        document.getElementById("home-progress-text").textContent = state.doneActs.length + " / " + ACTIVITIES.length + " Activities Completed";
        document.getElementById("home-progress-fill").style.width = pct + "%";

        const aiDone = ACTIVITIES.filter((a) => a.module === "ai" && state.doneActs.includes(a.id)).length;
        const cyDone = ACTIVITIES.filter((a) => a.module === "cyber" && state.doneActs.includes(a.id)).length;
        document.getElementById("ai-pct-text").textContent = aiDone + " / 6";
        document.getElementById("ai-progress-fill").style.width = Math.round((aiDone / 6) * 100) + "%";
        document.getElementById("cyber-pct-text").textContent = cyDone + " / 6";
        document.getElementById("cyber-progress-fill").style.width = Math.round((cyDone / 6) * 100) + "%";
        document.getElementById("quiz-count-text").textContent = quizBank.length + " Qs";

        document.getElementById("hub-card-ai").classList.toggle("locked", !config.modules.ai);
        document.getElementById("hub-card-cyber").classList.toggle("locked", !config.modules.cyber);
        document.getElementById("hub-card-quiz").classList.toggle("locked", !config.modules.quiz);

        renderHubCards("ai", "ai-activity-cards");
        renderHubCards("cyber", "cyber-activity-cards");
        renderBadges("home-badges");
        renderBadges("finish-badges");

        document.getElementById("finish-name").textContent = (state.nickname || "FutureGuard Explorer") + " — " + state.team;
        document.getElementById("finish-xp").textContent = state.xp;
        document.getElementById("finish-pct").textContent = pct + "%";
        document.getElementById("finish-badges-count").textContent = BADGES.filter((b) => b.check(state)).length + " / " + BADGES.length;
        document.getElementById("finish-summary").textContent = pct === 100 ? "Awesome work! All 12 missions cleared!" : "Completed " + state.doneActs.length + " of " + ACTIVITIES.length + " activities. Quiz score: " + state.quizScore + " pts.";
      }

      document.getElementById("brand-home").addEventListener("click", () => showView("home"));
      document.querySelectorAll("[data-goto]").forEach((b) => b.addEventListener("click", () => showView(b.dataset.goto)));
      document.getElementById("btn-open-ai").addEventListener("click", () => config.modules.ai ? showView("ai-hub") : showToast("AI Explorer is locked by your instructor."));
      document.getElementById("btn-open-cyber").addEventListener("click", () => config.modules.cyber ? showView("cyber-hub") : showToast("Cyber Detective is locked by your instructor."));
      document.getElementById("btn-open-quiz").addEventListener("click", () => config.modules.quiz ? showView("quiz") : showToast("Live Quiz Arena is locked by your instructor."));

      const nickInput = document.getElementById("input-nickname");
      const teamSelect = document.getElementById("input-team");
      nickInput.value = state.nickname;
      teamSelect.value = state.team;
      document.getElementById("btn-start-mission").addEventListener("click", () => {
        state.nickname = nickInput.value.trim() || "Explorer";
        state.team = teamSelect.value;
        saveState();
        if (config.modules.ai) showView("ai-hub");
        else if (config.modules.cyber) showView("cyber-hub");
        else if (config.modules.quiz) showView("quiz");
        else showToast("Wait for your instructor to unlock a section.");
      });

      /* AI 1: TRAIN AI */
      const TRAIN_DATA = [
        { id: "t1", icon: "🦁", name: "Lion", traits: "Fur, warm-blooded", ans: "Mammal" },
        { id: "t2", icon: "🦅", name: "Eagle", traits: "Feathers, beak, wings", ans: "Bird" },
        { id: "t3", icon: "🐠", name: "Clownfish", traits: "Gills, fins", ans: "Fish" },
        { id: "t4", icon: "🐬", name: "Dolphin", traits: "Breathes air, milk", ans: "Mammal" },
        { id: "t5", icon: "🐧", name: "Penguin", traits: "Feathers, beak", ans: "Bird" },
        { id: "t6", icon: "🦈", name: "Shark", traits: "Gills, fins", ans: "Fish" }
      ];
      const trainPicks = {};
      function initTrainAI() {
        const el = document.getElementById("ai-train-grid");
        el.innerHTML = TRAIN_DATA.map((d) =>
          '<div class="sample-card"><div style="font-size:2.1rem;">' + d.icon + '</div><div style="font-weight:800;">' + d.name + '</div><div style="font-size:0.76rem; color:var(--text-muted); margin-bottom:8px;">' + d.traits + '</div><select class="select" data-train="' + d.id + '" style="width:100%; padding:6px;"><option value="">Choose...</option><option>Mammal</option><option>Bird</option><option>Fish</option></select></div>'
        ).join("");
        el.querySelectorAll("[data-train]").forEach((s) => s.addEventListener("change", () => { trainPicks[s.dataset.train] = s.value; }));
      }
      document.getElementById("btn-train-hint").addEventListener("click", () => { document.getElementById("ai-train-fb").innerHTML = '<div class="feedback hint">Hint: Dolphins breathe air (Mammal) and penguins have feathers (Bird).</div>'; });
      document.getElementById("btn-train-check").addEventListener("click", () => {
        const c = TRAIN_DATA.filter((d) => trainPicks[d.id] === d.ans).length;
        if (c === TRAIN_DATA.length) { const xp = awardXP("ai-train-ok", 100); markDone("ai-train"); document.getElementById("ai-train-fb").innerHTML = '<div class="feedback ok">6/6 Perfect Training! ' + (xp ? '(+' + xp + ' XP)' : '(Already earned XP)') + '</div>'; }
        else { document.getElementById("ai-train-fb").innerHTML = '<div class="feedback err">Got ' + c + '/6 right. Check the animal traits and try again!</div>'; }
      });

      /* AI 2: BIAS */
      const BIAS_OPTIONS = [
        { id: "b1", label: "🌙 Black cat at night", good: true },
        { id: "b2", label: "☀️ Another bright sunny cat", good: false },
        { id: "b3", label: "🏠 Indoor cat on a dark sofa", good: true },
        { id: "b4", label: "🐕 Bright sunny dog in a park", good: true },
        { id: "b5", label: "🐱 Second bright daytime cat", good: false }
      ];
      const biasSet = new Set();
      function initBias() {
        const el = document.getElementById("ai-bias-options");
        el.innerHTML = BIAS_OPTIONS.map((o) => '<button type="button" class="option-btn" data-bias="' + o.id + '">' + o.label + '</button>').join("");
        el.querySelectorAll("[data-bias]").forEach((btn) => btn.addEventListener("click", () => {
          const id = btn.dataset.bias;
          if (biasSet.has(id)) { biasSet.delete(id); btn.classList.remove("selected-ok"); }
          else if (biasSet.size < 3) { biasSet.add(id); btn.classList.add("selected-ok"); }
        }));
      }
      document.getElementById("btn-bias-hint").addEventListener("click", () => { document.getElementById("ai-bias-fb").innerHTML = '<div class="feedback hint">Hint: Pick missing lighting examples — dark cats and a bright sunny dog!</div>'; });
      document.getElementById("btn-bias-check").addEventListener("click", () => {
        if (biasSet.size !== 3) { document.getElementById("ai-bias-fb").innerHTML = '<div class="feedback err">Select exactly 3 examples.</div>'; return; }
        const g = BIAS_OPTIONS.filter((o) => o.good && biasSet.has(o.id)).length;
        if (g === 3) { const xp = awardXP("ai-bias-ok", 100); markDone("ai-bias"); document.getElementById("ai-bias-fb").innerHTML = '<div class="feedback ok">Bias fixed! Accuracy jumped to 95%. ' + (xp ? '(+' + xp + ' XP)' : '(Already earned XP)') + '</div>'; }
        else { document.getElementById("ai-bias-fb").innerHTML = '<div class="feedback err">' + g + '/3 helpful examples. Avoid adding more sunny cats!</div>'; }
      });

      /* AI 3: PROMPT ARENA */
      document.querySelectorAll("[data-fill]").forEach((b) => b.addEventListener("click", () => { document.getElementById(b.dataset.fill).value = b.dataset.text; }));
      document.getElementById("btn-prompt-hint").addEventListener("click", () => { document.getElementById("ai-prompt-fb").innerHTML = '<div class="feedback hint">Hint: Write 10+ characters in Role, Task, Context, and Format!</div>'; });
      document.getElementById("btn-prompt-score").addEventListener("click", () => {
        let sc = 0; const miss = [];
        if (document.getElementById("pr-role").value.trim().length >= 10) sc += 25; else miss.push("Role");
        if (document.getElementById("pr-task").value.trim().length >= 12) sc += 25; else miss.push("Task");
        if (document.getElementById("pr-context").value.trim().length >= 10) sc += 25; else miss.push("Context");
        if (document.getElementById("pr-format").value.trim().length >= 10) sc += 25; else miss.push("Format");
        if (sc >= 75) { const xp = awardXP("ai-prompt-ok", 100); markDone("ai-prompt"); document.getElementById("ai-prompt-fb").innerHTML = '<div class="feedback ok">Prompt Score: ' + sc + '/100! ' + (xp ? '(+' + xp + ' XP)' : '(Already earned XP)') + '</div>'; }
        else { document.getElementById("ai-prompt-fb").innerHTML = '<div class="feedback err">Prompt Score: ' + sc + '/100. Add detail to: ' + miss.join(", ") + '.</div>'; }
      });

      /* AI 4: IMAGE RECOGNITION */
      const IMG_ITEMS = [
        { id: "im1", svg: '<svg width="84" height="84" viewBox="0 0 100 100"><polygon points="50,10 92,86 8,86" fill="#fbbf24" stroke="#f97316" stroke-width="6"/><rect x="46" y="36" width="8" height="26" rx="3" fill="#0f172a"/><circle cx="50" cy="73" r="5" fill="#0f172a"/></svg>', opts: ["Road Warning Sign", "Birthday Cake", "Sailboat"], ans: "Road Warning Sign" },
        { id: "im2", svg: '<svg width="84" height="84" viewBox="0 0 100 100"><rect x="14" y="28" width="72" height="50" rx="8" fill="#38bdf8" stroke="#e0f2fe" stroke-width="4"/><circle cx="50" cy="53" r="15" fill="#0f172a" stroke="#e0f2fe" stroke-width="4"/><rect x="34" y="18" width="22" height="10" rx="3" fill="#0284c7"/></svg>', opts: ["Toaster", "Camera", "Backpack"], ans: "Camera" },
        { id: "im3", svg: '<svg width="84" height="84" viewBox="0 0 100 100"><circle cx="50" cy="54" r="32" fill="#ef4444"/><path d="M50,22 Q58,8 68,14" stroke="#34d399" stroke-width="6" fill="none"/></svg>', opts: ["Apple", "Football", "Cone"], ans: "Apple" },
        { id: "im4", svg: '<svg width="84" height="84" viewBox="0 0 100 100"><rect x="18" y="20" width="64" height="44" rx="6" fill="#0f172a" stroke="#a855f7" stroke-width="5"/><polygon points="8,76 92,76 82,66 18,66" fill="#94a3b8"/></svg>', opts: ["Laptop", "Microwave", "Skateboard"], ans: "Laptop" }
      ];
      function initImageChallenge() {
        const el = document.getElementById("ai-image-list");
        el.innerHTML = IMG_ITEMS.map((item, i) => '<div class="sample-card" style="text-align:left; display:flex; gap:14px; align-items:center; flex-wrap:wrap; margin-bottom:10px;"><div style="background:#0b1329; padding:8px; border-radius:10px;">' + item.svg + '</div><div style="flex:1;"><div style="font-weight:700; margin-bottom:6px;">Object #' + (i + 1) + '</div><div style="display:flex; gap:8px; flex-wrap:wrap;">' + item.opts.map((o) => '<button type="button" class="option-btn" data-im="' + item.id + '" data-val="' + o + '">' + o + '</button>').join("") + '</div><div id="fb-' + item.id + '"></div></div></div>').join("");
        el.querySelectorAll("[data-im]").forEach((btn) => btn.addEventListener("click", () => {
          const item = IMG_ITEMS.find((x) => x.id === btn.dataset.im);
          const fb = document.getElementById("fb-" + item.id);
          if (btn.dataset.val === item.ans) { btn.classList.add("selected-ok"); const xp = awardXP("img-" + item.id, 25); fb.innerHTML = '<div class="feedback ok">Correct! ' + (xp ? '(+' + xp + ' XP)' : '') + '</div>'; if (IMG_ITEMS.every((x) => state.awarded["img-" + x.id])) markDone("ai-image"); }
          else { btn.classList.add("selected-err"); fb.innerHTML = '<div class="feedback err">Try checking the shape and colors again!</div>'; }
        }));
      }

      /* AI 5: ETHICS */
      const ETHICS_QS = [
        { id: "e1", q: "Should you paste your home address into a public AI chatbot?", opts: ["Yes, always", "No, keep personal details private"], ans: 1 },
        { id: "e2", q: "A viral clip looks like a deepfake. What should you do?", opts: ["Share immediately", "Verify with trusted news first"], ans: 1 },
        { id: "e3", q: "You used AI for a school poster. Best practice?", opts: ["Be honest and credit AI help", "Hide that AI helped"], ans: 0 },
        { id: "e4", q: "Best way to study with AI?", opts: ["Ask it to explain step by step", "Copy-paste without reading"], ans: 0 }
      ];
      function initEthics() {
        const el = document.getElementById("ai-ethics-list");
        el.innerHTML = ETHICS_QS.map((q, i) => '<div class="sample-card" style="text-align:left; margin-bottom:10px;"><div style="font-weight:700; margin-bottom:6px;">Q' + (i + 1) + '. ' + q.q + '</div><div class="option-list">' + q.opts.map((o, oi) => '<button type="button" class="option-btn" data-eq="' + q.id + '" data-oi="' + oi + '">' + o + '</button>').join("") + '</div><div id="fb-' + q.id + '"></div></div>').join("");
        el.querySelectorAll("[data-eq]").forEach((btn) => btn.addEventListener("click", () => {
          const q = ETHICS_QS.find((x) => x.id === btn.dataset.eq);
          const fb = document.getElementById("fb-" + q.id);
          if (Number(btn.dataset.oi) === q.ans) { btn.classList.add("selected-ok"); const xp = awardXP("eth-" + q.id, 25); fb.innerHTML = '<div class="feedback ok">Great ethical choice! ' + (xp ? '(+' + xp + ' XP)' : '') + '</div>'; if (ETHICS_QS.every((x) => state.awarded["eth-" + x.id])) markDone("ai-ethics"); }
          else { btn.classList.add("selected-err"); fb.innerHTML = '<div class="feedback err">Think about privacy and honesty!</div>'; }
        }));
      }

      /* AI 6: NEW MYTH VS FACT */
      const MYTHS = [
        { id: "m1", text: "AI models have human feelings and consciousness.", ans: "Myth", why: "AI predicts patterns in data — it does not feel emotions." },
        { id: "m2", text: "AI can make mistakes and invent false facts.", ans: "Fact", why: "Always double-check important AI answers with reliable sources." },
        { id: "m3", text: "Bigger, fairer datasets usually improve AI accuracy.", ans: "Fact", why: "Balanced examples help AI perform fairly across different situations." },
        { id: "m4", text: "Every AI app automatically keeps your secrets private.", ans: "Myth", why: "Always check privacy rules and never enter private info." }
      ];
      function initMyths() {
        const el = document.getElementById("ai-myths-list");
        el.innerHTML = MYTHS.map((m) =>
          '<div class="sample-card" style="text-align:left; margin-bottom:10px;"><div style="font-weight:700; margin-bottom:8px;">"' + m.text + '"</div><div style="display:flex; gap:8px; flex-wrap:wrap;"><button type="button" class="option-btn" data-my="' + m.id + '" data-val="Myth">Myth</button><button type="button" class="option-btn" data-my="' + m.id + '" data-val="Fact">Fact</button></div><div id="fb-' + m.id + '"></div></div>'
        ).join("");
        el.querySelectorAll("[data-my]").forEach((btn) => btn.addEventListener("click", () => {
          const m = MYTHS.find((x) => x.id === btn.dataset.my);
          const fb = document.getElementById("fb-" + m.id);
          if (btn.dataset.val === m.ans) { btn.classList.add("selected-ok"); const xp = awardXP("my-" + m.id, 25); fb.innerHTML = '<div class="feedback ok">Correct (' + m.ans + ')! ' + m.why + ' ' + (xp ? '(+' + xp + ' XP)' : '') + '</div>'; if (MYTHS.every((x) => state.awarded["my-" + x.id])) markDone("ai-myths"); }
          else { btn.classList.add("selected-err"); fb.innerHTML = '<div class="feedback err">Nope! Think about how real pattern-based AI works.</div>'; }
        }));
      }

      /* CYBER 1: PASSWORD DETECTIVE */
      const PW_QS = [
        { id: "pw1", weak: "12345678", opts: ["87654321", "Mango-River-Cloud-47!"], ans: 1 },
        { id: "pw2", weak: "P@ssw0rd!", opts: ["P@ssw0rd2026!", "Cobalt$Lantern-92-Orbit"], ans: 1 },
        { id: "pw3", weak: "arjun2013", opts: ["Velvet-Banyan-Rocket#8", "arjun2014"], ans: 0 },
        { id: "pw4", weak: "qwerty", opts: ["qwerty123", "kP9$mQ4#vR2!xL7"], ans: 1 }
      ];
      function initPasswordDetective() {
        const el = document.getElementById("cyber-pw-list");
        el.innerHTML = PW_QS.map((q) => '<div class="sample-card" style="text-align:left; margin-bottom:10px;"><div style="font-size:0.84rem; color:var(--orange); font-weight:700;">Weak sample: <code>' + q.weak + '</code></div><div class="option-list">' + q.opts.map((o, oi) => '<button type="button" class="option-btn" data-pw="' + q.id + '" data-oi="' + oi + '">Upgrade to: <code>' + o + '</code></button>').join("") + '</div><div id="fb-' + q.id + '"></div></div>').join("");
        el.querySelectorAll("[data-pw]").forEach((btn) => btn.addEventListener("click", () => {
          const q = PW_QS.find((x) => x.id === btn.dataset.pw);
          const fb = document.getElementById("fb-" + q.id);
          if (Number(btn.dataset.oi) === q.ans) { btn.classList.add("selected-ok"); const xp = awardXP("cpw-" + q.id, 25); fb.innerHTML = '<div class="feedback ok">Strong upgrade! ' + (xp ? '(+' + xp + ' XP)' : '') + '</div>'; if (PW_QS.every((x) => state.awarded["cpw-" + x.id])) markDone("cyber-pw"); }
          else { btn.classList.add("selected-err"); fb.innerHTML = '<div class="feedback err">Still too predictable!</div>'; }
        }));
      }

      /* CYBER 2: PHISHING */
      const phishFound = new Set();
      function initPhishing() {
        const el = document.getElementById("cyber-phish-list");
        el.innerHTML = '<div class="email-mock"><div style="font-size:0.82rem; color:var(--text-muted); margin-bottom:6px;">From: <span class="clue-chip" data-clue="sender">prizes@free-g4me-giveaway.invalid</span></div><div style="font-weight:800; margin-bottom:6px;">Subject: <span class="clue-chip" data-clue="prize">YOU WON 50,000 FREE COINS!</span></div><p style="margin:0; font-size:0.9rem;">Hello, <span class="clue-chip" data-clue="urgent">claim within 10 MINUTES!</span> Send your <span class="clue-chip" data-clue="otp">6-digit OTP code</span> now.</p></div>';
        el.querySelectorAll("[data-clue]").forEach((chip) => chip.addEventListener("click", () => {
          chip.classList.add("found"); phishFound.add(chip.dataset.clue);
          if (phishFound.size >= 4) { const xp = awardXP("cyber-phish-ok", 100); markDone("cyber-phish"); document.getElementById("cyber-phish-fb").innerHTML = '<div class="feedback ok">All 4 phishing clues spotted! ' + (xp ? '(+' + xp + ' XP)' : '(Already earned XP)') + '</div>'; }
          else { document.getElementById("cyber-phish-fb").innerHTML = '<div class="feedback hint">Found ' + phishFound.size + '/4 red flags.</div>'; }
        }));
      }

      /* CYBER 3: DIGITAL FOOTPRINT */
      const FP_ITEMS = [
        { id: "f1", text: "Favorite pizza topping", ans: "safe" },
        { id: "f2", text: "Fun nickname in a game", ans: "safe" },
        { id: "f3", text: "Group photo with friends", ans: "think" },
        { id: "f4", text: "Weekend vacation plan", ans: "think" },
        { id: "f5", text: "Home street address", ans: "never" },
        { id: "f6", text: "6-digit OTP code", ans: "never" }
      ];
      let fpPlacement = {};
      function resetFootprint() { fpPlacement = {}; FP_ITEMS.forEach((it) => { fpPlacement[it.id] = "pool"; }); renderFootprint(); document.getElementById("cyber-fp-fb").innerHTML = ""; }
      function renderFootprint() {
        const map = { pool: document.getElementById("fp-pool"), safe: document.getElementById("zone-safe"), think: document.getElementById("zone-think"), never: document.getElementById("zone-never") };
        Object.values(map).forEach((c) => { c.innerHTML = ""; });
        FP_ITEMS.forEach((it) => {
          const d = document.createElement("div"); d.className = "drag-item"; d.setAttribute("draggable", "true");
          d.innerHTML = '<span>' + it.text + '</span><div class="mini-btns"><button type="button" class="mini-btn" data-mv="safe">Safe</button><button type="button" class="mini-btn" data-mv="think">Think</button><button type="button" class="mini-btn" data-mv="never">Never</button></div>';
          d.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/plain", it.id));
          d.querySelectorAll("[data-mv]").forEach((b) => b.addEventListener("click", () => { fpPlacement[it.id] = b.dataset.mv; renderFootprint(); }));
          map[fpPlacement[it.id]].appendChild(d);
        });
      }
      document.querySelectorAll(".drop-zone").forEach((z) => {
        z.addEventListener("dragover", (e) => { e.preventDefault(); z.classList.add("over"); });
        z.addEventListener("dragleave", () => z.classList.remove("over"));
        z.addEventListener("drop", (e) => { e.preventDefault(); z.classList.remove("over"); const id = e.dataTransfer.getData("text/plain"); if (id && fpPlacement[id]) { fpPlacement[id] = z.dataset.zone; renderFootprint(); } });
      });
      document.getElementById("btn-fp-reset").addEventListener("click", resetFootprint);
      document.getElementById("btn-fp-check").addEventListener("click", () => {
        const c = FP_ITEMS.filter((it) => fpPlacement[it.id] === it.ans).length;
        if (c === 6) { const xp = awardXP("cyber-fp-ok", 100); markDone("cyber-footprint"); document.getElementById("cyber-fp-fb").innerHTML = '<div class="feedback ok">6/6 Perfect Privacy Sorting! ' + (xp ? '(+' + xp + ' XP)' : '(Already earned XP)') + '</div>'; }
        else { document.getElementById("cyber-fp-fb").innerHTML = '<div class="feedback err">' + c + '/6 correct. Check remaining items!</div>'; }
      });

      /* CYBER 4: SAFE BROWSING */
      const BROWSE_QS = [
        { id: "br1", url: "https://library.school.edu/science", ans: "safe" },
        { id: "br2", url: "http://free-prize.fake-login.invalid/claim", ans: "unsafe" },
        { id: "br3", url: "https://verify-account-now.xyz.invalid", ans: "unsafe" },
        { id: "br4", url: "https://wikipedia.org/wiki/Cybersecurity", ans: "safe" }
      ];
      function initSafeBrowsing() {
        const el = document.getElementById("cyber-browse-list");
        el.innerHTML = BROWSE_QS.map((q) => '<div class="sample-card" style="text-align:left; margin-bottom:10px;"><div class="url-display">' + q.url + '</div><div style="display:flex; gap:8px; flex-wrap:wrap;"><button type="button" class="option-btn" data-br="' + q.id + '" data-val="safe">Safe</button><button type="button" class="option-btn" data-br="' + q.id + '" data-val="unsafe">Unsafe</button></div><div id="fb-' + q.id + '"></div></div>').join("");
        el.querySelectorAll("[data-br]").forEach((btn) => btn.addEventListener("click", () => {
          const q = BROWSE_QS.find((x) => x.id === btn.dataset.br);
          const fb = document.getElementById("fb-" + q.id);
          if (btn.dataset.val === q.ans) { btn.classList.add("selected-ok"); const xp = awardXP("br-" + q.id, 25); fb.innerHTML = '<div class="feedback ok">Correct! ' + (xp ? '(+' + xp + ' XP)' : '') + '</div>'; if (BROWSE_QS.every((x) => state.awarded["br-" + x.id])) markDone("cyber-browse"); }
          else { btn.classList.add("selected-err"); fb.innerHTML = '<div class="feedback err">Check HTTPS and domain spelling!</div>'; }
        }));
      }

      /* CYBER 5: ESCAPE ROOM */
      const ESCAPE_ROOMS = [
        { title: "Room 1: Password Vault", q: "Strongest password habit?", opts: ["Same password everywhere", "Unique passphrases + password manager"], ans: 1, hint: "Unique logins stop one leak from breaking everything." },
        { title: "Room 2: Phishing Inbox", q: "Text asks for your OTP. Action?", opts: ["Ignore & tell a trusted adult", "Reply with OTP"], ans: 0, hint: "Real services never ask for OTPs via chat." },
        { title: "Room 3: Privacy Gate", q: "Posting a friend's photo?", opts: ["Ask permission first", "Tag their home address"], ans: 0, hint: "Respect others' privacy." },
        { title: "Room 4: Browser Bridge", q: "What does HTTPS padlock mean?", opts: ["Encrypted connection (still check domain!)", "Site is guaranteed honest"], ans: 0, hint: "Scam sites can also use HTTPS." },
        { title: "Room 5: Ethical Finale", q: "Found a harmless bug on a demo site?", opts: ["Report it politely to the admin", "Exploit it"], ans: 0, hint: "Ethical hackers help fix bugs safely." }
      ];
      function renderEscapeRoom() {
        document.getElementById("escape-pills").innerHTML = ESCAPE_ROOMS.map((_, i) => '<span class="room-pill ' + (state.escapeSolved.includes(i) ? "solved" : i <= state.escapeRoom ? "unlocked" : "") + '">Room ' + (i + 1) + '</span>').join("");
        const stage = document.getElementById("escape-stage");
        if (state.escapeSolved.length >= ESCAPE_ROOMS.length) { stage.innerHTML = '<div class="feedback ok">🎉 ALL 5 ROOMS ESCAPED! You are a Cyber Guardian!</div>'; return; }
        const idx = Math.min(state.escapeRoom, ESCAPE_ROOMS.length - 1), r = ESCAPE_ROOMS[idx];
        stage.innerHTML = '<div class="sample-card" style="text-align:left;"><h3 style="margin:0 0 8px; color:var(--orange);">' + r.title + '</h3><p>' + r.q + '</p><div class="option-list">' + r.opts.map((o, oi) => '<button type="button" class="option-btn" data-er="' + oi + '">' + o + '</button>').join("") + '</div><button type="button" class="btn btn-ghost btn-sm" id="btn-er-hint" style="margin-top:8px;">Hint</button><div id="er-fb"></div></div>';
        stage.querySelector("#btn-er-hint").addEventListener("click", () => { stage.querySelector("#er-fb").innerHTML = '<div class="feedback hint">Hint: ' + r.hint + '</div>'; });
        stage.querySelectorAll("[data-er]").forEach((b) => b.addEventListener("click", () => {
          if (Number(b.dataset.er) === r.ans) {
            if (!state.escapeSolved.includes(idx)) state.escapeSolved.push(idx);
            awardXP("esc-" + idx, 30);
            if (idx + 1 < ESCAPE_ROOMS.length) state.escapeRoom = idx + 1; else markDone("cyber-escape");
            saveState(); renderEscapeRoom();
          } else { stage.querySelector("#er-fb").innerHTML = '<div class="feedback err">Lock jammed — try again!</div>'; }
        }));
      }

      /* CYBER 6: NEW FIREWALL BUILDER */
      const FW_PACKETS = [
        { id: "fw1", text: "School Library HTTPS Request (library.school.edu)", ans: "allow", why: "Trusted encrypted school website traffic." },
        { id: "fw2", text: "Unknown app asking for microphone at 3 AM", ans: "block", why: "Unusual background permission request should be blocked." },
        { id: "fw3", text: "Official OS security update download", ans: "allow", why: "Security updates patch known flaws safely." },
        { id: "fw4", text: "Pop-up file named free_coins_installer.exe", ans: "block", why: "Suspicious executable from an unknown pop-up risks malware." }
      ];
      function initFirewall() {
        const el = document.getElementById("cyber-fw-list");
        el.innerHTML = FW_PACKETS.map((p) =>
          '<div class="sample-card" style="text-align:left; margin-bottom:10px;"><div style="font-weight:700; margin-bottom:8px;">&#128230; ' + p.text + '</div><div style="display:flex; gap:8px; flex-wrap:wrap;"><button type="button" class="option-btn" data-fw="' + p.id + '" data-val="allow">&#9989; Allow</button><button type="button" class="option-btn" data-fw="' + p.id + '" data-val="block">&#128683; Block</button></div><div id="fb-' + p.id + '"></div></div>'
        ).join("");
        el.querySelectorAll("[data-fw]").forEach((btn) => btn.addEventListener("click", () => {
          const p = FW_PACKETS.find((x) => x.id === btn.dataset.fw);
          const fb = document.getElementById("fb-" + p.id);
          if (btn.dataset.val === p.ans) { btn.classList.add("selected-ok"); const xp = awardXP("fw-" + p.id, 25); fb.innerHTML = '<div class="feedback ok">Rule saved (' + p.ans.toUpperCase() + ')! ' + p.why + ' ' + (xp ? '(+' + xp + ' XP)' : '') + '</div>'; if (FW_PACKETS.every((x) => state.awarded["fw-" + x.id])) markDone("cyber-firewall"); }
          else { btn.classList.add("selected-err"); fb.innerHTML = '<div class="feedback err">Risky firewall rule! Think about whether the source is trusted.</div>'; }
        }));
      }

      /* LIVE 30-SECOND SYNCHRONIZED QUIZ ARENA (BroadcastChannel + localStorage) */
      const LIVE_KEY = "futureguard_v2_live_quiz";
      const LIVE_DURATION = 30;
      let quizChannel = null;
      try { quizChannel = new BroadcastChannel("futureguard_live_quiz"); } catch (_) {}

      function defaultLive() {
        return { phase: "idle", qIndex: 0, startTime: 0, submissions: [], scores: {} };
      }

      let liveQuiz = Object.assign(defaultLive(), loadJSON(LIVE_KEY, {}));
      if (!Array.isArray(liveQuiz.submissions)) liveQuiz.submissions = [];
      if (!liveQuiz.scores || typeof liveQuiz.scores !== "object") liveQuiz.scores = {};

      let hostTimerId = null;

      function saveAndBroadcastLive() {
        saveJSON(LIVE_KEY, liveQuiz);
        if (quizChannel) { try { quizChannel.postMessage({ type: "sync" }); } catch (_) {} }
        renderParticipantQuiz();
        renderQuizScoreboard();
        renderInstructorHostConsole();
      }

      function getRemainingSec() {
        if (liveQuiz.phase !== "active" || !liveQuiz.startTime) return 0;
        const elapsed = Math.floor((Date.now() - liveQuiz.startTime) / 1000);
        return Math.max(0, LIVE_DURATION - elapsed);
      }

      function getPlayerKey() {
        return ((state.nickname || "Explorer").trim() || "Explorer") + "||" + state.team;
      }

      function syncScoresFromLiveToBoard() {
        Object.keys(liveQuiz.scores).forEach((k) => {
          const entry = liveQuiz.scores[k];
          const idx = board.findIndex((b) => b.nickname.toLowerCase() === entry.nickname.toLowerCase() && b.team === entry.team);
          if (idx >= 0) {
            board[idx].quizScore = Math.max(board[idx].quizScore || 0, entry.score);
          } else {
            board.push({ nickname: entry.nickname, team: entry.team, xp: 0, quizScore: entry.score, pct: 0 });
          }
        });
        saveJSON(BOARD_KEY, board);
      }

      function revealCurrentQuestion() {
        if (liveQuiz.phase !== "active") return;
        const item = quizBank[liveQuiz.qIndex];
        if (!item) return;
        liveQuiz.phase = "reveal";
        liveQuiz.submissions.forEach((sub) => {
          const key = sub.nickname + "||" + sub.team;
          if (!liveQuiz.scores[key]) liveQuiz.scores[key] = { nickname: sub.nickname, team: sub.team, score: 0 };
          if (sub.choice === item.ans && !sub.scored) {
            const pts = 100 + Math.max(0, sub.timeLeft) * 10;
            liveQuiz.scores[key].score += pts;
            sub.pointsEarned = pts;
            sub.scored = true;
            if (key === getPlayerKey()) {
              state.quizScore = liveQuiz.scores[key].score;
              awardXP("liveq-" + liveQuiz.qIndex, 25);
              saveState();
            }
          } else if (!sub.scored) {
            sub.pointsEarned = 0;
            sub.scored = true;
          }
        });
        syncScoresFromLiveToBoard();
        saveAndBroadcastLive();
      }

      function startLiveQuestion(idx) {
        if (!quizBank.length) { showToast("Add at least 1 quiz question first!"); return; }
        if (idx >= quizBank.length) {
          liveQuiz.phase = "finished";
          saveAndBroadcastLive();
          return;
        }
        liveQuiz.qIndex = idx;
        liveQuiz.phase = "active";
        liveQuiz.startTime = Date.now();
        liveQuiz.submissions = [];
        saveAndBroadcastLive();
      }

      function renderQuizScoreboard() {
        const scoreList = Object.values(liveQuiz.scores).slice().sort((a, b) => b.score - a.score);
        const totals = {};
        scoreList.forEach((s) => { totals[s.team] = (totals[s.team] || 0) + s.score; });
        const maxT = Math.max(100, ...Object.values(totals));
        document.getElementById("quiz-live-teams").innerHTML = TEAMS.map((t) => {
          const v = totals[t.name] || 0;
          return '<div class="team-bar-row"><div class="team-bar-top"><span>' + t.name + '</span><span>' + v + ' pts</span></div><div class="team-bar-track"><div class="team-bar-fill" style="width:' + Math.round((v / maxT) * 100) + '%; background:' + t.color + ';"></div></div></div>';
        }).join("");

        document.getElementById("quiz-live-tbody").innerHTML = scoreList.length
          ? scoreList.slice(0, 10).map((r, i) => '<tr><td>#' + (i + 1) + '</td><td>' + esc(r.nickname) + '</td><td>' + esc(r.team) + '</td><td><strong>' + r.score + '</strong></td></tr>').join("")
          : '<tr><td colspan="4" style="text-align:center; color:var(--text-muted);">Waiting for first question scores...</td></tr>';
      }

      function renderParticipantQuiz() {
        const stage = document.getElementById("quiz-arena-stage");
        if (!stage) return;
        const item = quizBank[liveQuiz.qIndex];

        if (liveQuiz.phase === "idle") {
          stage.innerHTML = '<div class="feedback hint"><strong>Waiting for instructor to open the next question...</strong><br>Make sure your nickname &amp; team are set on the Home screen!</div>';
          return;
        }
        if (liveQuiz.phase === "finished") {
          const me = liveQuiz.scores[getPlayerKey()];
          stage.innerHTML = '<div class="feedback ok"><strong>&#127881; Live Quiz Finished!</strong><br>Your total quiz score: <strong>' + (me ? me.score : 0) + ' pts</strong>. Check the Live Scoreboard!</div>';
          return;
        }
        if (!item) return;

        const myName = (state.nickname || "Explorer").trim() || "Explorer";
        const mySub = liveQuiz.submissions.find((s) => s.nickname === myName && s.team === state.team);
        const rem = getRemainingSec();

        if (liveQuiz.phase === "active") {
          stage.innerHTML =
            '<div style="display:flex; justify-content:space-between; align-items:center;"><span style="font-weight:700; color:var(--blue);">Question ' + (liveQuiz.qIndex + 1) + ' / ' + quizBank.length + '</span><span class="timer-num" id="p-timer-num">' + rem + 's</span></div>' +
            '<div class="timer-wrap"><div class="timer-track"><div class="timer-fill" id="p-timer-fill" style="width:' + Math.round((rem / LIVE_DURATION) * 100) + '%;"></div></div></div>' +
            '<h3 style="margin:10px 0 12px;">' + esc(item.q) + '</h3>' +
            '<div class="option-list">' + item.opts.map((o, oi) => {
              const picked = mySub && mySub.choice === oi;
              return '<button type="button" class="option-btn ' + (picked ? "selected-ok" : "") + '" data-pqa="' + oi + '" ' + (mySub ? "disabled" : "") + '>' + String.fromCharCode(65 + oi) + '. ' + esc(o) + '</button>';
            }).join("") + '</div>' +
            (mySub
              ? '<div class="feedback ok">Answer submitted in ' + mySub.elapsed + 's! Waiting for timer / instructor reveal...</div>'
              : '<div class="feedback hint">Tap an option fast — faster correct answers earn more points!</div>');

          stage.querySelectorAll("[data-pqa]").forEach((btn) => {
            btn.addEventListener("click", () => {
              if (liveQuiz.phase !== "active") return;
              const already = liveQuiz.submissions.some((s) => s.nickname === myName && s.team === state.team);
              if (already) return;
              const left = getRemainingSec();
              liveQuiz.submissions.push({
                nickname: myName,
                team: state.team,
                choice: Number(btn.dataset.pqa),
                timeLeft: left,
                elapsed: Math.max(1, LIVE_DURATION - left),
                scored: false,
                pointsEarned: 0
              });
              saveAndBroadcastLive();
            });
          });
        } else if (liveQuiz.phase === "reveal") {
          stage.innerHTML =
            '<div style="font-weight:700; color:var(--green); margin-bottom:6px;">Question ' + (liveQuiz.qIndex + 1) + ' — Answer Revealed!</div>' +
            '<h3 style="margin:0 0 10px;">' + esc(item.q) + '</h3>' +
            '<div class="option-list">' + item.opts.map((o, oi) => {
              let cls = "";
              if (oi === item.ans) cls = "selected-ok";
              else if (mySub && mySub.choice === oi) cls = "selected-err";
              return '<div class="option-btn ' + cls + '" style="cursor:default;">' + String.fromCharCode(65 + oi) + '. ' + esc(o) + (oi === item.ans ? " ✓" : "") + '</div>';
            }).join("") + '</div>' +
            (mySub
              ? '<div class="feedback ' + (mySub.choice === item.ans ? "ok" : "err") + '">' + (mySub.choice === item.ans ? "Correct! +" + mySub.pointsEarned + " pts (" + mySub.elapsed + "s)" : "Not quite! +0 pts") + '</div>'
              : '<div class="feedback err">No answer submitted in time.</div>');
        }
      }

      function renderInstructorHostConsole() {
        const box = document.getElementById("inst-host-question-box");
        const subCount = document.getElementById("inst-sub-count");
        const subBody = document.getElementById("inst-sub-tbody");
        const sbDiv = document.getElementById("inst-round-scoreboard");
        if (!box || !subCount || !subBody || !sbDiv) return;

        const item = quizBank[liveQuiz.qIndex];
        const rem = getRemainingSec();

        if (liveQuiz.phase === "idle") {
          box.innerHTML = '<div style="color:var(--text-muted);">Ready to start! Click <strong>Launch Question #1</strong> to display the question, all 4 options, and the 30s timer on both screens.</div>';
        } else if (liveQuiz.phase === "finished") {
          box.innerHTML = '<div class="feedback ok" style="margin:0;"><strong>Round Complete!</strong> Check the final scoreboard below or click <strong>Reset Quiz Round</strong> to play again.</div>';
        } else if (item) {
          box.innerHTML =
            '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;"><strong style="color:var(--orange);">Q' + (liveQuiz.qIndex + 1) + ' / ' + quizBank.length + ' (' + (liveQuiz.phase === "active" ? "LIVE" : "REVEALED") + ')</strong><span class="timer-num" id="h-timer-num">' + (liveQuiz.phase === "active" ? rem + "s" : "0s") + '</span></div>' +
            '<div class="timer-wrap"><div class="timer-track"><div class="timer-fill" id="h-timer-fill" style="width:' + (liveQuiz.phase === "active" ? Math.round((rem / LIVE_DURATION) * 100) : 0) + '%;"></div></div></div>' +
            '<div style="font-weight:800; font-size:1rem; margin:8px 0;">' + esc(item.q) + '</div>' +
            '<div class="two-col" style="gap:6px;">' + item.opts.map((o, oi) => {
              const showOk = liveQuiz.phase === "reveal" && oi === item.ans;
              return '<div class="option-btn ' + (showOk ? "selected-ok" : "") + '" style="cursor:default; padding:8px 10px; font-size:0.84rem;">' + String.fromCharCode(65 + oi) + '. ' + esc(o) + (showOk ? " ✓" : "") + '</div>';
            }).join("") + '</div>';
        }

        subCount.textContent = liveQuiz.submissions.length;
        subBody.innerHTML = liveQuiz.submissions.length
          ? liveQuiz.submissions.map((s) => {
              const status = liveQuiz.phase === "reveal"
                ? (s.choice === (item ? item.ans : -1) ? "✓ +" + s.pointsEarned : "✕ +0")
                : "Submitted";
              return '<tr><td>' + esc(s.nickname) + '</td><td>' + esc(s.team) + '</td><td>' + s.elapsed + 's</td><td>' + status + '</td></tr>';
            }).join("")
          : '<tr><td colspan="4" style="text-align:center; color:var(--text-muted);">No submissions yet.</td></tr>';

        if (liveQuiz.phase === "reveal" || liveQuiz.phase === "finished") {
          const sorted = Object.values(liveQuiz.scores).slice().sort((a, b) => b.score - a.score);
          sbDiv.innerHTML = '<div class="sample-card" style="text-align:left;"><h4 style="margin:0 0 8px; color:var(--orange);">&#127942; Scoreboard After Question ' + (liveQuiz.qIndex + 1) + '</h4>' +
            (sorted.length
              ? '<div class="table-wrap"><table><thead><tr><th>Rank</th><th>Participant</th><th>Team</th><th>Total Quiz Points</th></tr></thead><tbody>' + sorted.map((r, i) => '<tr><td>#' + (i + 1) + '</td><td>' + esc(r.nickname) + '</td><td>' + esc(r.team) + '</td><td><strong>' + r.score + ' pts</strong></td></tr>').join("") + '</tbody></table></div>'
              : '<div style="color:var(--text-muted); font-size:0.86rem;">No scores recorded yet.</div>') +
            '</div>';
        } else {
          sbDiv.innerHTML = "";
        }
      }

      // Tick loop keeps both host and participant timers smooth & auto-reveals at 0s
      if (hostTimerId) clearInterval(hostTimerId);
      hostTimerId = setInterval(() => {
        if (liveQuiz.phase !== "active") return;
        const rem = getRemainingSec();
        const pct = Math.round((rem / LIVE_DURATION) * 100);
        const pn = document.getElementById("p-timer-num"), pf = document.getElementById("p-timer-fill");
        const hn = document.getElementById("h-timer-num"), hf = document.getElementById("h-timer-fill");
        if (pn) pn.textContent = rem + "s";
        if (pf) pf.style.width = pct + "%";
        if (hn) hn.textContent = rem + "s";
        if (hf) hf.style.width = pct + "%";
        if (rem <= 0) revealCurrentQuestion();
      }, 400);

      // Sync across tabs/windows
      if (quizChannel) {
        quizChannel.onmessage = () => {
          liveQuiz = Object.assign(defaultLive(), loadJSON(LIVE_KEY, {}));
          renderParticipantQuiz();
          renderQuizScoreboard();
          renderInstructorHostConsole();
        };
      }
      window.addEventListener("storage", (e) => {
        if (e.key === LIVE_KEY) {
          liveQuiz = Object.assign(defaultLive(), loadJSON(LIVE_KEY, {}));
          renderParticipantQuiz();
          renderQuizScoreboard();
          renderInstructorHostConsole();
        }
      });

      document.getElementById("btn-host-start").addEventListener("click", () => startLiveQuestion(0));
      document.getElementById("btn-host-reveal").addEventListener("click", revealCurrentQuestion);
      document.getElementById("btn-host-next").addEventListener("click", () => startLiveQuestion(liveQuiz.qIndex + 1));
      document.getElementById("btn-host-end").addEventListener("click", () => {
        liveQuiz = defaultLive();
        saveAndBroadcastLive();
        showToast("Live Quiz round reset.");
      });

      /* BOARD & INSTRUCTOR DASHBOARD */
      function recordStudentToBoard(silent) {
        const entry = {
          nickname: state.nickname || "Explorer",
          team: state.team,
          xp: state.xp,
          quizScore: state.quizScore,
          pct: Math.round((state.doneActs.length / ACTIVITIES.length) * 100)
        };
        const existingIdx = board.findIndex((b) => b.nickname.toLowerCase() === entry.nickname.toLowerCase() && b.team === entry.team);
        if (existingIdx >= 0) board[existingIdx] = entry;
        else board.push(entry);
        saveJSON(BOARD_KEY, board);
        if (!silent) showToast("Score saved to dashboard!");
      }

      document.getElementById("btn-save-to-board").addEventListener("click", () => recordStudentToBoard(false));

      const restartModal = document.getElementById("modal-restart");
      document.getElementById("btn-open-restart").addEventListener("click", () => restartModal.classList.add("open"));
      document.getElementById("btn-cancel-restart").addEventListener("click", () => restartModal.classList.remove("open"));
      document.getElementById("btn-confirm-restart").addEventListener("click", () => {
        restartModal.classList.remove("open");
        state = defaultState(); saveState();
        nickInput.value = ""; phishFound.clear(); biasSet.clear();
        initAllActivities(); showView("home");
      });

      function renderInstructorPanel() {
        document.getElementById("inst-cur-student").textContent = (state.nickname || "Explorer") + " (" + state.team + ")";
        document.getElementById("inst-cur-score").textContent = state.xp + " XP / " + Math.round((state.doneActs.length / ACTIVITIES.length) * 100) + "%";
        document.getElementById("inst-sessions-count").textContent = board.length;

        // Team-wise visual bar dashboard
        const tTotals = {};
        board.forEach((b) => { tTotals[b.team] = (tTotals[b.team] || 0) + b.xp + (b.quizScore || 0); });
        const maxVal = Math.max(100, ...Object.values(tTotals));
        document.getElementById("inst-team-bars").innerHTML = TEAMS.map((t) => {
          const v = tTotals[t.name] || 0;
          return '<div class="team-bar-row"><div class="team-bar-top"><span>' + t.name + '</span><span>' + v + ' total pts</span></div><div class="team-bar-track"><div class="team-bar-fill" style="width:' + Math.round((v / maxVal) * 100) + '%; background:' + t.color + ';"></div></div></div>';
        }).join("");

        // Individual Leaderboard sorted by XP
        const sorted = board.slice().sort((a, b) => (b.xp + (b.quizScore || 0)) - (a.xp + (a.quizScore || 0)));
        document.getElementById("inst-tbody").innerHTML = sorted.length
          ? sorted.map((r, i) => '<tr><td>#' + (i + 1) + '</td><td>' + esc(r.nickname) + '</td><td>' + esc(r.team) + '</td><td>' + r.xp + '</td><td>' + (r.quizScore || 0) + '</td><td>' + r.pct + '%</td></tr>').join("")
          : '<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">No students recorded yet.</td></tr>';

        // Module Toggles
        const mods = [
          { key: "ai", label: "Module 1: AI Explorer" },
          { key: "cyber", label: "Module 2: Cyber Detective" },
          { key: "quiz", label: "Live 30s Quiz Arena" }
        ];
        const mEl = document.getElementById("inst-module-toggles");
        mEl.innerHTML = mods.map((m) => '<div class="toggle-row"><span>' + m.label + '</span><label class="switch"><input type="checkbox" data-mod="' + m.key + '" ' + (config.modules[m.key] ? "checked" : "") + '><span class="slider"></span></label></div>').join("");
        mEl.querySelectorAll("[data-mod]").forEach((cb) => cb.addEventListener("change", () => { config.modules[cb.dataset.mod] = cb.checked; saveConfig(); }));

        // Activity Toggles
        const aEl = document.getElementById("inst-activity-toggles");
        aEl.innerHTML = ACTIVITIES.map((a) => '<div class="toggle-row"><span>' + (a.module === "ai" ? "🤖 " : "🛡️ ") + a.title + '</span><label class="switch"><input type="checkbox" data-act="' + a.id + '" ' + (config.acts[a.id] ? "checked" : "") + '><span class="slider"></span></label></div>').join("");
        aEl.querySelectorAll("[data-act]").forEach((cb) => cb.addEventListener("change", () => { config.acts[cb.dataset.act] = cb.checked; saveConfig(); }));

        renderInstructorHostConsole();
        // Quiz Bank List
        document.getElementById("qz-bank-count").textContent = quizBank.length;
        const qList = document.getElementById("qz-bank-list");
        qList.innerHTML = quizBank.map((item, i) => '<div class="toggle-row" style="align-items:flex-start;"><div style="flex:1;"><strong>' + (i + 1) + '.</strong> ' + esc(item.q) + '<div style="font-size:0.74rem; color:var(--green);">Ans: ' + esc(item.opts[item.ans]) + '</div></div><button type="button" class="btn btn-danger btn-sm" data-delq="' + i + '">✕</button></div>').join("");
        qList.querySelectorAll("[data-delq]").forEach((b) => b.addEventListener("click", () => { quizBank.splice(Number(b.dataset.delq), 1); saveQuizBank(); renderInstructorPanel(); }));
      }

      document.getElementById("btn-inst-unlock").addEventListener("click", () => {
        const entered = document.getElementById("inst-pin-input").value.trim();
        if (entered === config.pin) {
          document.getElementById("inst-lock-card").style.display = "none";
          document.getElementById("inst-panel").style.display = "block";
          document.getElementById("inst-pin-fb").innerHTML = "";
          document.getElementById("inst-pin-input").value = "";
          renderInstructorPanel();
        } else {
          document.getElementById("inst-pin-fb").innerHTML = '<div class="feedback err" style="margin-top:10px;">Incorrect PIN. Access denied.</div>';
        }
      });

      document.getElementById("btn-inst-lock").addEventListener("click", () => {
        document.getElementById("inst-panel").style.display = "none";
        document.getElementById("inst-lock-card").style.display = "block";
      });

      document.getElementById("btn-change-pin").addEventListener("click", () => {
        const np = document.getElementById("inst-new-pin").value.trim();
        if (np.length < 4) { showToast("PIN must be at least 4 characters."); return; }
        config.pin = np; saveConfig(); document.getElementById("inst-new-pin").value = ""; showToast("Instructor PIN updated!");
      });

      document.getElementById("btn-unlock-all").addEventListener("click", () => { ACTIVITIES.forEach((a) => { config.acts[a.id] = true; }); saveConfig(); renderInstructorPanel(); showToast("All 12 activities unlocked!"); });
      document.getElementById("btn-lock-all").addEventListener("click", () => { ACTIVITIES.forEach((a) => { config.acts[a.id] = false; }); saveConfig(); renderInstructorPanel(); showToast("All activities locked!"); });
      document.getElementById("btn-unlock-next").addEventListener("click", () => {
        const next = ACTIVITIES.find((a) => !config.acts[a.id]);
        if (next) { config.acts[next.id] = true; saveConfig(); renderInstructorPanel(); showToast("Unlocked: " + next.title); }
        else showToast("All activities are already unlocked.");
      });

      document.getElementById("btn-qz-add").addEventListener("click", () => {
        const q = document.getElementById("qz-q").value.trim();
        const opts = [0, 1, 2, 3].map((i) => document.getElementById("qz-o" + i).value.trim());
        const ans = Number(document.getElementById("qz-ans").value);
        if (!q || opts.some((o) => !o)) { showToast("Please fill in the question and all 4 options."); return; }
        quizBank.push({ q, opts, ans }); saveQuizBank();
        document.getElementById("qz-q").value = "";
        [0, 1, 2, 3].forEach((i) => { document.getElementById("qz-o" + i).value = ""; });
        renderInstructorPanel(); showToast("Quiz question added!");
      });

      document.getElementById("btn-inst-save-cur").addEventListener("click", () => { recordStudentToBoard(false); renderInstructorPanel(); });
      document.getElementById("btn-inst-reset").addEventListener("click", () => restartModal.classList.add("open"));

      document.getElementById("btn-inst-export").addEventListener("click", () => {
        const rows = [["Nickname", "Team", "XP", "QuizScore", "Completion%"]];
        board.forEach((r) => rows.push([r.nickname, r.team, r.xp, r.quizScore || 0, r.pct]));
        const csv = rows.map((r) => r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(",")).join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a"); a.href = url; a.download = "futureguard_results.csv";
        document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
      });

      function initAllActivities() {
        initTrainAI(); initBias(); initImageChallenge(); initEthics(); initMyths();
        initPasswordDetective(); initPhishing(); resetFootprint(); initSafeBrowsing(); renderEscapeRoom(); initFirewall();
      }
      initAllActivities();
      renderParticipantQuiz();
      renderQuizScoreboard();
      renderInstructorHostConsole();
      updateHUD();
    })();