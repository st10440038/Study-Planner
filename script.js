/* script.js — StudyFlow interactivity (vanilla JS + Bootstrap 5 used for UI components) */

document.addEventListener('DOMContentLoaded', () => {
  /* helpers */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from((r || document).querySelectorAll(s));
  function showMessage(container, text, type='success', ms=2000){
    if(!container) return;
    container.textContent = text;
    container.className = `message ${type==='error' ? 'error' : 'success'}`;
    setTimeout(()=> { container.textContent = ''; container.className = ''; }, ms);
  }

  /* ==================== DARK MODE toggle with persistence ==================== */
  const darkToggleBtns = $$('.dark-toggle');

  // Apply stored preference on page load
  if(localStorage.getItem('darkMode') === 'true'){
    document.body.classList.add('dark-mode');
    darkToggleBtns.forEach(b => b.setAttribute('aria-pressed', true));
  }

  darkToggleBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const isDark = document.body.classList.toggle('dark-mode');
      // Store the preference
      localStorage.setItem('darkMode', isDark);
      // Update aria-pressed for accessibility
      darkToggleBtns.forEach(b => b.setAttribute('aria-pressed', isDark));
    });
  });

  /* ==================== FONT SIZE controls inside settings ==================== */
  $$('.font-size-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.action;
      if(action === 'increase') document.documentElement.style.fontSize = '18px';
      if(action === 'decrease') document.documentElement.style.fontSize = '14px';
      if(action === 'reset') document.documentElement.style.fontSize = '';
      const msg = $('#settingsMessage');
      showMessage(msg, 'Display updated', 'success', 1400);
    });
  });

  /* ==================== CONTRAST toggle ==================== */
  const contrastBtn = $('#contrastToggle');
  if(contrastBtn) contrastBtn.addEventListener('click', () => {
    document.body.classList.toggle('high-contrast');
    showMessage($('#settingsMessage'), 'Contrast toggled', 'success', 1400);
  });

  /* ==================== Planner page functionality ==================== */
  const taskList = $('#taskList');
  if(taskList){
    const input = $('#taskInput');
    const timeInput = $('#taskTime');
    const addBtn = $('#addTaskBtn');
    const saveMsg = $('#saveMessage');

    function createTask(title, timeText){
      const wrapper = document.createElement('div');
      wrapper.className = 'task-item d-flex align-items-center';
      wrapper.setAttribute('tabindex','0');
      wrapper.innerHTML = `
        <div>
          <div class="fw-semibold task-title">${escapeHtml(title)}</div>
          <div class="small-muted">${escapeHtml(timeText || '—')}</div>
        </div>
        <div class="btn-group" role="group">
          <button class="btn btn-sm btn-outline-secondary mark-btn" title="Mark done" aria-label="Mark done">✓</button>
          <button class="btn btn-sm btn-outline-secondary edit-btn" title="Edit" aria-label="Edit">✎</button>
          <button class="btn btn-sm btn-outline-danger del-btn" title="Delete" aria-label="Delete">🗑</button>
        </div>
      `;
      return wrapper;
    }

    function escapeHtml(s){ return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'); }

    addBtn.addEventListener('click', () => {
      if(!input.value.trim()){
        showMessage(saveMsg, 'Please enter a task', 'error', 2000);
        input.focus();
        return;
      }
      const n = createTask(input.value.trim(), timeInput.value);
      taskList.prepend(n);
      attachTaskEvents(n);
      showMessage(saveMsg, 'Task added', 'success', 1600);
      input.value=''; timeInput.value='';
    });
    input.addEventListener('keydown', e => { if(e.key === 'Enter') addBtn.click(); });
    $$('.task-item').forEach(attachTaskEvents);

    function attachTaskEvents(node){
      const mark = node.querySelector('.mark-btn');
      const edit = node.querySelector('.edit-btn');
      const del = node.querySelector('.del-btn');

      mark && mark.addEventListener('click', () => {
        node.style.opacity = 0.6;
        node.style.textDecoration = 'line-through';
        showMessage(saveMsg, 'Marked complete', 'success', 1300);
      });

      del && del.addEventListener('click', () => {
        if(!confirm('Delete this task?')) return;
        const html = node.outerHTML;
        node.remove();
        const undoArea = $('#undoArea');
        undoArea.innerHTML = `<div class="small-muted">Task deleted</div><button id="undoBtn" class="btn btn-sm btn-outline-primary ms-2">Undo</button>`;
        $('#undoBtn')?.addEventListener('click', () => {
          taskList.insertAdjacentHTML('afterbegin', html);
          attachTaskEvents(taskList.firstElementChild);
          undoArea.innerHTML = '';
          showMessage(saveMsg, 'Task restored', 'success', 1400);
        });
        setTimeout(()=> { undoArea.innerHTML = ''; }, 6000);
      });

      edit && edit.addEventListener('click', () => {
        const titleEl = node.querySelector('.task-title');
        const timeEl = node.querySelector('.small-muted');
        const oldTitle = titleEl.textContent;
        const oldTime = timeEl.textContent === '—' ? '' : timeEl.textContent;
        titleEl.innerHTML = `<input class="form-control form-control-sm edit-title" value="${oldTitle}">`;
        timeEl.innerHTML = `<input class="form-control form-control-sm edit-time" type="time" value="${oldTime}">`;
        edit.textContent = '💾';
        edit.addEventListener('click', function saveOnce(){
          const newTitle = node.querySelector('.edit-title').value.trim();
          const newTime = node.querySelector('.edit-time').value;
          if(!newTitle){ alert('Title cannot be empty'); return; }
          titleEl.textContent = newTitle;
          timeEl.textContent = newTime || '—';
          edit.textContent = '✎';
          edit.removeEventListener('click', saveOnce);
          showMessage(saveMsg, 'Task updated', 'success', 1200);
        });
      });

      node.draggable = true;
      node.addEventListener('dragstart', e => { node.classList.add('dragging'); e.dataTransfer.setData('text/plain','drag'); });
      node.addEventListener('dragend', () => node.classList.remove('dragging'));
      taskList.addEventListener('dragover', e => {
        e.preventDefault();
        const dragging = taskList.querySelector('.dragging');
        if(!dragging) return;
        const after = getDragAfter(taskList, e.clientY);
        if(after == null) taskList.appendChild(dragging);
        else taskList.insertBefore(dragging, after);
      });
    }

    function getDragAfter(container, y){
      const items = [...container.querySelectorAll('.task-item:not(.dragging)')];
      return items.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height/2;
        if(offset < 0 && offset > closest.offset) return { offset, element: child };
        return closest;
      }, { offset: Number.NEGATIVE_INFINITY }).element;
    }
  }

  /* ==================== Checklist page ==================== */
  const checklist = $('#checklistList');
  if(checklist){
    checklist.addEventListener('change', e => {
      if(e.target.matches('input[type="checkbox"]')){
        const li = e.target.closest('li');
        if(e.target.checked) { li.style.textDecoration = 'line-through'; li.style.opacity = 0.6; showMessage($('#checkMsg'), 'Nice — checked!', 'success', 1200); }
        else { li.style.textDecoration = 'none'; li.style.opacity = 1; }
      }
    });
    $('#addCheckBtn')?.addEventListener('click', () => {
      const v = $('#newCheckItem').value.trim();
      if(!v){ showMessage($('#checkMsg'), 'Enter an item', 'error', 1600); return; }
      const li = document.createElement('li');
      li.innerHTML = `<label><input type="checkbox"> ${escapeHtml(v)}</label>`;
      checklist.prepend(li);
      $('#newCheckItem').value='';
      showMessage($('#checkMsg'), 'Added', 'success', 1200);
    });
    $('#newCheckItem')?.addEventListener('keydown', e => { if(e.key === 'Enter') $('#addCheckBtn').click(); });

    function escapeHtml(s){ return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'); }
  }

  /* ==================== Progress page ==================== */
  const fills = $$('.progress-fill');
  fills.forEach(f => {
    const target = f.dataset.progress || '0';
    setTimeout(()=> { f.style.width = `${target}%`; }, 180);
  });

  /* ==================== Streak page ==================== */
  const streakCountEl = $('#streakCount');
  if(streakCountEl){
    const btn = $('#streakAction');
    btn.addEventListener('click', () => {
      let n = parseInt(streakCountEl.textContent || '0', 10);
      n = n + 1;
      streakCountEl.textContent = n;
      showMessage($('#streakMsg'), `🔥 ${n}-day streak — well done!`, 'success', 1800);
    });
  }

  /* ==================== Settings feedback form ==================== */
  const feedbackForm = $('#feedbackForm');
  if(feedbackForm){
    feedbackForm.addEventListener('submit', e => {
      e.preventDefault();
      const name = $('#fbName').value.trim();
      const email = $('#fbEmail').value.trim();
      const q1 = $('#fbQ1').value.trim();
      if(!name || !email || !q1){ showMessage($('#settingsMessage'), 'Please complete required fields', 'error', 2000); return; }
      $('#feedbackWrap').innerHTML = `
        <div class="card custom">
          <h4>Thank you</h4>
          <p class="muted">Thanks for helping improve StudyFlow — your feedback is appreciated.</p>
          <button class="btn btn-primary mt-2" id="backToDashboard">Back to dashboard</button>
        </div>`;
      $('#backToDashboard')?.addEventListener('click', ()=> window.location.href = 'index.html');
    });
  }

  /* ==================== Help toggling inside settings ==================== */
  const helpToggle = $('#helpToggle');
  if(helpToggle){
    helpToggle.addEventListener('click', () => $('#helpPanel').classList.toggle('open'));
  }

}); // DOMContentLoaded end
