/* ============================================================
   Learning tracks: cross site progress

   This page is a shell. It owns no courses and stores no state of its own.
   Each track lives in its own project, deploys independently, and keeps its
   own learner progress in localStorage under its own prefix. This file reads
   those stores and summarises them.

   The one constraint worth understanding: localStorage is per origin. When
   all three sites are served from the same origin (the usual GitHub Pages
   case, `user.github.io/<repo>/`, where the origin is `user.github.io`), this
   page can read both tracks' progress and the numbers below are real. When a
   track is on a different origin, its store is invisible here and the track
   simply renders without progress, which is why every read is written to
   degrade rather than throw.
   ============================================================ */

const Tracks = (function () {

  /* ---------- Track manifest ----------
     `href` is where the track's own site lives. The defaults are relative
     paths that work when the whole ~/projects folder is served locally, which
     is how this is demonstrated on a laptop. Replace each with the deployed
     URL when the tracks go live, for example:
       href: "https://alyssamazziotta.github.io/sales-enablement/"
     Nothing else needs to change. */

  const TRACKS = [
    {
      id: "sales-enablement",
      name: "Sales Enablement",
      blurb: "How a sales enablement function actually gets built: the charter that defines the mandate, the data that proves it worked, and the training, technology, job aids, certification and coaching that do the work.",
      href: "../sales-enablement/index.html",
      storagePrefix: "ese_progress_",
      accent: "teal",
      iconSvg: '<path d="M3 3v18h18"></path><path d="M7 15l4-5 3 3 5-7"></path>',
      courses: [
        { id: "sales-enablement", name: "Elements of Sales Enablement", modules: 9, live: true },
      ],
      placeholderCount: 11,
    },
    {
      id: "ai",
      name: "Artificial Intelligence",
      blurb: "Getting comfortable and productive with AI, from what it actually is and how models work through to using it responsibly and building your own tools.",
      href: "../course-portfolio/index.html",
      storagePrefix: "berwynai_progress_",
      accent: "indigo",
      iconSvg: '<circle cx="12" cy="12" r="3.4"></circle>' +
               '<path d="M12 2v3 M12 19v3 M4.9 4.9l2.1 2.1 M17 17l2.1 2.1 M2 12h3 M19 12h3 M4.9 19.1l2.1-2.1 M17 7l2.1-2.1"></path>',
      courses: [
        { id: "ai-fundamentals", name: "AI Fundamentals", modules: 5, live: true },
      ],
      placeholderCount: 4,
    },
  ];

  /* A ladder spanning both tracks, so the figure on this page means something
     different from the per track level shown inside each site. Roughly 1,375
     XP is available in the AI track and 2,200 in Sales Enablement. */
  const LEVELS = [
    { level: 1, name: "Getting Started", at: 0 },
    { level: 2, name: "Building", at: 600 },
    { level: 3, name: "Practitioner", at: 1400 },
    { level: 4, name: "Advanced", at: 2300 },
    { level: 5, name: "Across the Board", at: 3200 },
  ];

  /* ---------- Badge catalogue ----------
     Each track's site owns its own badge definitions. These are mirrored here
     so the trophy case can name and draw a badge this page never awarded. Ids
     must match the ones the tracks write, which is what `earned` keys off. */

  const ICONS = {
    flag: "M4 2v20M4 3h13l-2 4 2 4H4",
    check: "M20 6L9 17l-5-5",
    crown: "M3 18h18M3 18l1-10 5 4 3-7 3 7 5-4 1 10",
    seal: "M12 2l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4L4.2 7.7l5.4-.8z M8 17v5l4-2 4 2v-5",
    compass: "M12 2a10 10 0 100 20 10 10 0 000-20zM16 8l-2.5 5.5L8 16l2.5-5.5z",
    flame: "M12 2c2 4-3 5-3 9a3 3 0 006 0c0-1.5-.7-2.4-.7-2.4S17 11 17 14a5 5 0 01-10 0C7 8 12 7 12 2z",
    tools: "M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94z",
  };

  const BADGES = {
    "first-steps":     { name: "First Steps",     icon: ICONS.flag,    how: "Finish your first module" },
    "scenario-solver": { name: "Scenario Solver", icon: ICONS.compass, how: "Work through every decision scenario" },
    "hands-on":        { name: "Hands On",        icon: ICONS.tools,   how: "Complete every hands on exercise" },
    "course-complete": { name: "Course Complete", icon: ICONS.check,   how: "Finish every module" },
    "certified":       { name: "Certified",       icon: ICONS.seal,    how: "Pass the certification exam" },
    "flawless":        { name: "Flawless",        icon: ICONS.crown,   how: "Score full marks on every quiz" },
    "consistent":      { name: "Consistent",      icon: ICONS.flame,   how: "Study on three days in a row" },
  };

  /* Which badges each track can award. The AI track has no hands on exercises,
     so listing that badge under it would show a tile that can never unlock. */
  const TRACK_BADGES = {
    "sales-enablement": ["first-steps", "scenario-solver", "hands-on", "course-complete", "certified", "flawless", "consistent"],
    "ai":               ["first-steps", "scenario-solver", "course-complete", "certified", "flawless", "consistent"],
  };

  /* ---------- Reading another site's store ---------- */

  function readCourse(prefix, courseId) {
    try {
      const raw = localStorage.getItem(prefix + courseId);
      if (!raw) return null;
      const d = JSON.parse(raw);
      return {
        lessons: d.lessons || {},
        exam: d.exam || null,
        xpEvents: d.xpEvents || {},
        badges: d.badges || {},
        streakDays: (d.streak && Array.isArray(d.streak.days)) ? d.streak.days : [],
      };
    } catch (e) {
      /* Corrupt or unreadable store: treat as not started rather than
         breaking the page for the other track. */
      return null;
    }
  }

  function summarise(track) {
    let xp = 0, done = 0, total = 0, examsPassed = 0;
    const badgeIds = {};
    const days = {};

    track.courses.forEach(function (c) {
      total += c.modules;
      const d = readCourse(track.storagePrefix, c.id);
      if (!d) return;
      done += Object.keys(d.lessons).filter((k) => d.lessons[k]).length;
      xp += Object.keys(d.xpEvents).reduce((s, k) => s + (d.xpEvents[k] || 0), 0);
      Object.keys(d.badges).forEach((b) => { badgeIds[b] = true; });
      d.streakDays.forEach((day) => { days[day] = true; });
      if (d.exam && d.exam.passed) examsPassed++;
    });

    return {
      xp: xp,
      modulesDone: done,
      modulesTotal: total,
      badgeIds: Object.keys(badgeIds),
      badges: Object.keys(badgeIds).length,
      days: Object.keys(days),
      examsPassed: examsPassed,
      started: done > 0 || xp > 0,
      pct: total ? Math.round((done / total) * 100) : 0,
    };
  }

  /* ---------- Streak across both tracks ----------
     Each site tracks its own streak, so studying AI on Monday and sales
     enablement on Tuesday reads as two one day streaks there and a two day
     streak here. Merging the distinct days is the honest combined figure. */

  function todayStamp() {
    const d = new Date();
    return d.getFullYear() + "-" +
      String(d.getMonth() + 1).padStart(2, "0") + "-" +
      String(d.getDate()).padStart(2, "0");
  }

  function combinedStreak() {
    const all = {};
    TRACKS.forEach((t) => summarise(t).days.forEach((d) => { all[d] = true; }));
    const days = Object.keys(all).sort();
    if (!days.length) return 0;

    const oneDay = 86400000;
    const parse = (s) => {
      const p = s.split("-");
      return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])).getTime();
    };

    if (Math.round((parse(todayStamp()) - parse(days[days.length - 1])) / oneDay) > 1) return 0;

    let streak = 1;
    for (let i = days.length - 1; i > 0; i--) {
      if (Math.round((parse(days[i]) - parse(days[i - 1])) / oneDay) === 1) streak++;
      else break;
    }
    return streak;
  }

  function levelInfo(xp) {
    let current = LEVELS[0];
    for (let i = 0; i < LEVELS.length; i++) {
      if (xp >= LEVELS[i].at) current = LEVELS[i];
    }
    const next = LEVELS.find((l) => l.at > xp) || null;
    const span = next ? next.at - current.at : 1;
    const into = next ? xp - current.at : 1;
    return {
      level: current.level,
      name: current.name,
      xp: xp,
      nextAt: next ? next.at : null,
      nextName: next ? next.name : null,
      pct: next ? Math.round((into / span) * 100) : 100,
    };
  }

  /* ---------- Rendering ---------- */

  function renderXpBar(el, xp) {
    if (!el) return;
    const info = levelInfo(xp);
    el.innerHTML =
      '<div class="xp-head">' +
        '<span class="xp-level">Level ' + info.level + ': ' + info.name + '</span>' +
        '<span class="xp-total">' + info.xp + ' XP</span>' +
      '</div>' +
      '<div class="xp-track"><div class="xp-fill" style="width:' + info.pct + '%"></div></div>' +
      '<div class="xp-next">' +
        (info.nextAt ? (info.nextAt - info.xp) + ' XP to ' + info.nextName : 'Top level reached') +
      '</div>';
  }

  function renderTracks(el) {
    if (!el) return;

    el.innerHTML = TRACKS.map(function (t) {
      const s = summarise(t);
      const liveCount = t.courses.filter((c) => c.live).length;
      const totalCourses = liveCount + t.placeholderCount;

      const cta = !s.started ? "Start this track"
        : s.modulesDone >= s.modulesTotal ? "Review this track"
        : "Continue this track";

      const progress = s.started
        ? '<div class="track-progress">' +
            '<div class="progress-track" style="margin:0 0 6px;">' +
              '<div class="progress-fill" style="width:' + s.pct + '%"></div>' +
            '</div>' +
            '<span class="progress-label">' + s.modulesDone + ' of ' + s.modulesTotal +
              ' modules complete (' + s.pct + '%)</span>' +
          '</div>'
        : '<div class="track-progress is-empty"><span class="progress-label">Not started yet</span></div>';

      return '' +
        '<a class="track-card track-' + t.accent + '" href="' + t.href + '">' +
          '<div class="track-head">' +
            '<div class="track-icon" aria-hidden="true">' +
              '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" ' +
              'stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
              t.iconSvg + '</svg>' +
            '</div>' +
            '<div>' +
              '<span class="track-kicker">Learning track</span>' +
              '<h3>' + t.name + '</h3>' +
            '</div>' +
          '</div>' +
          '<p class="desc">' + t.blurb + '</p>' +
          '<div class="track-stats">' +
            '<span class="stat">' + liveCount + ' of ' + totalCourses + ' courses live</span>' +
            '<span class="stat">' + s.modulesTotal + ' modules</span>' +
            (s.badges ? '<span class="stat">' + s.badges + ' badges earned</span>' : '') +
            (s.examsPassed ? '<span class="stat is-earned">Certified</span>' : '') +
          '</div>' +
          progress +
          '<span class="card-cta">' + cta + '</span>' +
        '</a>';
    }).join("");
  }

  /* A trophy case split by track, because the same badge id means something
     different in each one: Course Complete in the AI track is five lessons,
     in sales enablement it is nine modules. Grouping keeps that honest. */
  function renderTrophyCase(el) {
    if (!el) return;

    el.innerHTML = TRACKS.map(function (t) {
      const earned = summarise(t).badgeIds;
      const ids = TRACK_BADGES[t.id] || [];
      const gotCount = ids.filter((id) => earned.indexOf(id) !== -1).length;

      return '' +
        '<div class="trophy-group">' +
          '<div class="trophy-group-head">' +
            '<h4>' + t.name + '</h4>' +
            '<span>' + gotCount + ' of ' + ids.length + '</span>' +
          '</div>' +
          '<div class="trophy-case">' +
            ids.map(function (id) {
              const b = BADGES[id];
              if (!b) return "";
              const got = earned.indexOf(id) !== -1;
              return '<div class="badge-tile' + (got ? " is-earned" : "") + '" title="' + b.how + '">' +
                '<div class="badge-icon">' +
                  '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" ' +
                  'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' + b.icon + '"/></svg>' +
                '</div>' +
                '<div class="badge-name">' + b.name + '</div>' +
                '<div class="badge-how">' + (got ? "Unlocked" : b.how) + '</div>' +
              '</div>';
            }).join("") +
          '</div>' +
        '</div>';
    }).join("");
  }

  /* One tile per live course across both tracks, plus a muted tile for the
     rest of the catalogue so the scale of what is planned stays visible. */
  function renderCertifications(el) {
    if (!el) return;
    let html = "";
    let upcoming = 0;

    TRACKS.forEach(function (t) {
      upcoming += t.placeholderCount;
      t.courses.forEach(function (c) {
        if (!c.live) { upcoming++; return; }
        const d = readCourse(t.storagePrefix, c.id);
        const passed = !!(d && d.exam && d.exam.passed);
        const status = passed
          ? "Passed " + new Date(d.exam.date).toLocaleDateString(undefined,
              { month: "short", day: "numeric", year: "numeric" })
          : "Not yet earned";

        html += '<div class="cert-tile' + (passed ? " is-earned" : "") + '">' +
          '<div class="cert-seal">' +
            (passed
              ? '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" ' +
                'stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="' + ICONS.seal + '"/></svg>'
              : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" ' +
                'stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
                '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>') +
          '</div>' +
          '<div class="cert-body">' +
            '<div class="cert-name">' + c.name + '</div>' +
            '<div class="cert-status">' + t.name + " track &middot; " + status + '</div>' +
          '</div>' +
        '</div>';
      });
    });

    html += '<div class="cert-tile is-upcoming">' +
      '<div class="cert-seal">' +
        '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" ' +
        'stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>' +
      '</div>' +
      '<div class="cert-body">' +
        '<div class="cert-name">' + upcoming + ' more</div>' +
        '<div class="cert-status">Courses in development</div>' +
      '</div>' +
    '</div>';

    el.innerHTML = html;
  }

  function renderStreak(el) {
    if (!el) return;
    const streak = combinedStreak();
    el.innerHTML =
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" ' +
      'stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + ICONS.flame + '"/></svg>' +
      '<span>' + streak + ' ' + (streak === 1 ? "day" : "days") + ' in a row</span>';
    el.classList.toggle("is-active", streak > 0);
  }

  /* Mock standings. There is no backend and no real competition: the peer rows
     are fixed sample data and only the "You" row reflects real XP. It shows the
     pattern without pretending a server exists, and the panel says so. */
  const MOCK_PEERS = [
    { name: "Priya R.", xp: 2840, emoji: "\u{1F947}" },
    { name: "Marcus T.", xp: 2310, emoji: "\u{1F948}" },
    { name: "Dana K.", xp: 1960, emoji: "\u{1F949}" },
    { name: "Sam O.", xp: 1420, emoji: "\u{1F4DA}" },
    { name: "Lea M.", xp: 980, emoji: "\u{1F331}" },
    { name: "Chris B.", xp: 540, emoji: "\u{1F423}" },
  ];

  function renderLeaderboard(el) {
    if (!el) return;
    const rows = MOCK_PEERS
      .concat([{ name: "You", xp: totalXp(), emoji: "\u{2B50}", isYou: true }])
      .sort((a, b) => b.xp - a.xp);

    const myRank = rows.findIndex((r) => r.isYou) + 1;
    const top = rows[0].xp;

    el.innerHTML =
      '<div class="lb-head">' +
        '<span class="lb-rank-big">#' + myRank + '</span>' +
        '<span class="lb-rank-note">of ' + rows.length + ' learners this month</span>' +
      '</div>' +
      '<ul class="lb-list">' +
        rows.map(function (r) {
          const pct = top ? Math.max(3, Math.round((r.xp / top) * 100)) : 3;
          return '<li class="lb-row' + (r.isYou ? " is-you" : "") + '">' +
            '<span class="lb-who"><i class="emo">' + r.emoji + '</i>' + r.name + '</span>' +
            '<span class="lb-bar"><i style="width:' + pct + '%"></i></span>' +
            '<span class="lb-xp">' + r.xp + '</span>' +
          '</li>';
        }).join("") +
      '</ul>' +
      '<p class="lb-note">Sample standings for design purposes. Only your own score is real.</p>';
  }

  function totalXp() {
    return TRACKS.reduce((sum, t) => sum + summarise(t).xp, 0);
  }

  function anyStarted() {
    return TRACKS.some((t) => summarise(t).started);
  }

  return {
    TRACKS, LEVELS, BADGES, TRACK_BADGES,
    levelInfo, summarise, combinedStreak, totalXp, anyStarted,
    renderTracks, renderXpBar, renderTrophyCase,
    renderCertifications, renderStreak, renderLeaderboard,
  };
})();
