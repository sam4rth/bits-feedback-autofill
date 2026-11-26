// BITS ERP - auto-fill "Overall Sem Feedback" for every course with neutral answers.
// Run on: https://sis.erp.bits-pilani.ac.in/psc/sisprd/EMPLOYEE/SA/c/BITS_CUSTOM_SS_MENU.Z_STDFEED_SRCH_CM.GBL
// Test without submitting: run `window.FB_DRY_RUN = true` in the console first.
(async () => {
  'use strict';
  const LIST_PATH = '/psc/sisprd/EMPLOYEE/SA/c/BITS_CUSTOM_SS_MENU.Z_STDFEED_SRCH_CM.GBL';
  const DRY_RUN = window.FB_DRY_RUN === true;
  const RATING = 'neutral';
  const ATTENDANCE = '40-60%';
  // [most valuable (5.1), needs improvement (5.2)]
  const COMMENTS = [
    ['The course content followed the handout and covered the planned topics.', 'A few more solved examples in class would help.'],
    ['The lectures gave a reasonable overview of the core concepts.', 'Some topics felt rushed towards the end of the semester and could be paced more evenly.'],
    ['The reference material and slides were useful for revision.', 'More practice problems with solutions could be shared before exams.'],
    ['Solving problems in class helped in understanding the basics.', 'Evaluated components could be returned with a bit more feedback.'],
    ['The evaluation components were in line with what was taught.', 'Some derivations could be connected more clearly to applications.'],
    ['The course built on concepts from earlier courses in a reasonable way.', 'More interaction during lectures could help.'],
    ['The topics covered are relevant to the discipline.', 'Lecture slides could be shared a little earlier.'],
    ['Classes were generally conducted as per schedule.', 'A short recap at the start of each class would be helpful.'],
    ['The examples discussed in class helped connect theory with applications.', 'More real-world examples would make the topics more engaging.'],
    ['The course gave a fair foundation for further study in this area.', 'The weightage of topics in exams could be communicated earlier.'],
    ['Tutorial problems were helpful in practising the concepts.', 'Additional consultation hours before exams would help.'],
    ['The pace of the course was manageable for most topics.', 'Board work could be a little clearer for students sitting at the back.'],
    ['Doubts were addressed when raised.', 'Tutorial sessions could include more discussion of common mistakes.'],
    ['Course material shared online was helpful.', 'The pace in some lectures could be slightly slower.'],
    ['The structure of the course was clear from the handout.', 'More previous-year questions could be discussed.'],
    ['The assignments helped in applying the theory.', 'A clearer link between tutorials and lecture topics would help.'],
    ['The overall organisation of the course was satisfactory.', 'Reading references for each topic could be specified.'],
    ['Important concepts were revisited before the exams.', 'Timely announcements about schedule changes would help.'],
    ['The course introduced useful problem-solving approaches.', 'Including a few numerical problems in each lecture would be useful.'],
    ['The lectures and the textbook complemented each other reasonably well.', 'Nothing major; minor improvements in pacing would be sufficient.'],
  ];

  if (location.pathname !== LIST_PATH) {
    alert('Taking you to the Student Feedback page. Run the script again once it loads.');
    location.href = LIST_PATH;
    return;
  }
  if (window.__fbRunning) return alert('The feedback script is already running.');
  window.__fbRunning = true;

  const panel = document.createElement('pre');
  panel.style.cssText = 'position:fixed;top:8px;right:8px;z-index:99999;width:420px;max-height:60vh;overflow:auto;' +
    'background:#111;color:#0f0;font:12px monospace;padding:10px;border-radius:6px;white-space:pre-wrap';
  document.body.appendChild(panel);
  const log = (m) => { panel.textContent += m + '\n'; panel.scrollTop = 1e9; console.log('[feedback]', m); };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  // The ERP's speed varies a lot between people and times of day, so every wait is on page state with a long limit.
  const waitFor = async (fn, what, ms = 120000) => {
    for (const end = Date.now() + ms; Date.now() < end; await sleep(300)) {
      try { const v = fn(); if (v) return v; } catch (e) { /* frame mid-navigation */ }
    }
    throw new Error('Timed out waiting for ' + what);
  };

  const frame = document.createElement('iframe');
  frame.style.cssText = 'width:100%;height:650px;border:2px solid #888;margin-top:12px';
  document.body.appendChild(frame);
  const doc = () => frame.contentDocument;
  const CB = 'input[type=checkbox][id^="Z_STDFED_L3_WRK_CHECKBOX1$"]';
  const PAGER = 'select[id*="hpage"]';

  const openList = async () => {
    const loaded = new Promise((r) => { frame.onload = r; });
    frame.src = LIST_PATH + '?t=' + Date.now();
    await Promise.race([loaded, sleep(120000)]);
    return waitFor(() => doc().getElementById('Z_STDFEED_WRK_SAVE_BTN') && doc(), 'the course list');
  };
  // ERP popups inside the frame would freeze the script; log them instead. Also count the form's open requests.
  const instrument = () => {
    const w = frame.contentWindow;
    w.alert = (m) => log('ERP message: ' + m);
    w.confirm = (m) => { log('ERP asked: ' + m + ' -> OK'); return true; };
    w.__fbInflight = 0;
    const send = w.XMLHttpRequest.prototype.send;
    w.XMLHttpRequest.prototype.send = function (body) {
      w.__fbInflight++;
      this.addEventListener('loadend', () => { w.__fbInflight--; });
      return send.call(this, body);
    };
  };

  // Every checkbox click is a server round-trip; overlapping clicks get dropped, so wait out each one.
  const busy = () => {
    const wait = doc().getElementById('WAIT_win0');
    return frame.contentWindow.__fbInflight > 0 || (wait && getComputedStyle(wait).visibility === 'visible');
  };
  const settle = async () => { await sleep(300); await waitFor(() => !busy(), 'the ERP to respond', 120000); await sleep(300); };

  const fillPage = async ([valuable, improve]) => {
    const groups = new Map();
    for (const c of doc().querySelectorAll(CB)) {
      const t = c.closest('table');
      if (!groups.has(t)) groups.set(t, []);
      groups.get(t).push({ id: c.id, label: c.closest('tr').innerText.trim().toLowerCase() });
    }
    if (!groups.size) throw new Error('No questions found on the form');
    const wants = new Set();
    for (const g of groups.values()) {
      const want = g.find((x) => x.label === RATING) || g.find((x) => x.label === ATTENDANCE);
      if (!want) throw new Error('Unknown question options: ' + g.map((x) => x.label).join(' / '));
      wants.add(want.id);
    }
    // A slow server can drop or undo a click, so repeat until one full pass needs no clicks.
    for (let pass = 1; ; pass++) {
      let clicks = 0;
      for (const g of groups.values()) {
        for (const x of g) {
          const c = doc().getElementById(x.id); // re-query: the ERP may re-render after each click
          if (c.checked !== wants.has(x.id)) { c.click(); clicks++; await settle(); }
        }
      }
      if (!clicks) break;
      if (pass > 1) log(`  re-clicked ${clicks} dropped answer(s)`);
      if (pass === 5) throw new Error('the ERP kept dropping answers');
    }
    [...doc().querySelectorAll('textarea')].forEach((ta, i) => { ta.value = i === 0 ? valuable : improve; });
    return groups.size;
  };

  // Returns 'skipped' | 'locked' | 'filled' | 'submitted'. Throws on timeouts; the caller retries.
  const doCourse = async (i, name, comments) => {
    const d0 = await openList();
    const btn = d0.getElementById('Z_STDFEED_WRK_ADD_BTN$' + i);
    if (!btn || btn.disabled || /DISABLED/i.test(btn.className)) return 'skipped';
    btn.click();
    await waitFor(() => doc().getElementById('#ICSave') && doc().querySelector(CB), 'the feedback form');
    instrument();
    // A submitted form reopens locked with Save disabled; never touch it.
    if (doc().getElementById('#ICSave').disabled) return 'locked';

    const pages = doc().querySelector(PAGER)?.options.length || 1;
    let questions = 0;
    for (let p = 0; p < pages; p++) {
      if (p > 0) {
        const s = doc().querySelector(PAGER);
        s.selectedIndex = p;
        s.dispatchEvent(new Event('change', { bubbles: true }));
        await settle();
        await waitFor(() => doc().querySelector(PAGER)?.selectedIndex === p && doc().querySelector(CB), 'instructor ' + (p + 1));
      }
      questions += await fillPage(comments[(i * 3 + p) % comments.length]);
    }
    log(`  ${questions} questions, ${pages} instructor(s) filled`);
    if (DRY_RUN) return 'filled';

    doc().getElementById('#ICSave').click();
    // The ERP shows "Saving Page" in SAVED_win0, then hides it and its text gains "Saved".
    await waitFor(() => {
      const s = doc().getElementById('SAVED_win0');
      return s && getComputedStyle(s).display === 'none' && /\bSaved\b/.test(s.textContent) && !busy();
    }, 'the save to finish', 180000);
    return 'submitted';
  };

  try {
    log(DRY_RUN ? 'DRY RUN: forms are filled but NOT submitted.' : 'Filling and submitting all Overall Sem Feedback forms...');
    log('The ERP can be slow; this may take a while. Keep this tab open.');
    const rows = [...document.querySelectorAll('[id^="Z_STDFEED_WRK_ADD_BTN$"]')];
    if (!rows.length) throw new Error('No courses found. Wait for the course list to finish loading, then run again.');
    const comments = [...COMMENTS].sort(() => Math.random() - 0.5);
    const LABEL = { skipped: '- skip (closed)', locked: '- skip (already submitted)', filled: '~ filled, not saved', submitted: '+ submitted' };
    let done = 0, skipped = 0;

    for (let i = 0; i < rows.length; i++) {
      const cells = rows[i].closest('tr').innerText.split('\t').map((s) => s.trim()).filter(Boolean);
      const name = cells.slice(0, 5).join(' | ');
      log(`[${i + 1}/${rows.length}] ${name}`);
      let result;
      // Retrying is safe: a form that did get saved reopens locked and is skipped.
      for (let attempt = 1; !result; attempt++) {
        try { result = await doCourse(i, name, comments); }
        catch (e) {
          if (attempt === 3) throw new Error(`${name}: ${e.message} (tried 3 times)`);
          log(`  ${e.message}; retrying (${attempt + 1}/3)...`);
          await sleep(5000 * attempt);
        }
      }
      log('  ' + LABEL[result]);
      if (result === 'submitted') done++; else skipped++;
    }

    log(`\nDone: ${done} submitted, ${skipped} skipped.`);
    if (!DRY_RUN) {
      const d = await openList();
      d.getElementById('Z_STDFEED_WRK_SAVE_BTN').click();
      log('Clicked "Generate Code" - your code is shown in the box below.');
      frame.scrollIntoView();
    }
  } catch (e) {
    log('\nSTOPPED: ' + e.message + '\nNothing else was submitted. Reload the page and run again to retry.');
  } finally {
    window.__fbRunning = false;
  }
})();
