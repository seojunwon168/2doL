/**
 * DAMDA (담다) - 차분한 일상과 챙김의 기록
 * Client Application Logic
 */

(function () {
  'use strict';

  // --- Constants & Keys ---
  const STORAGE_KEY = 'damda_items_v1';
  const STORAGE_TRASH_KEY = 'damda_trash_v1';
  const THEME_KEY = 'damda_theme_pref';

  const AFFIRMATIONS = [
    '"조급해하지 않아도 괜찮아요. 한 가지씩 차분하게 담아가요."',
    '"비워낸 만큼 오늘 하루의 여유가 채워집니다."',
    '"준비된 물건 하나가 오늘의 마음에 평온을 줍니다."',
    '"작은 챙김들이 모여 걱정 없는 외출이 됩니다."',
    '"오늘 해야 할 일도, 나를 돌보는 일도 잊지 마세요."',
    '"한 걸음 한 걸음, 당신만의 속도로 충분합니다."'
  ];

  const PRESETS = {
    daily: [
      {
        title: '매일 출근 & 등교 기본템',
        category: 'outing',
        priority: 'important',
        subItems: ['스마트폰 & 보조배터리', '지갑 (신분증 & 카드)', '무선 이어폰', '사원증 / 학생증', '개인 텀블러', '휴대용 티슈']
      }
    ],
    travel: [
      {
        title: '1박 2일 여행 필수 세트',
        category: 'outing',
        priority: 'important',
        subItems: ['신분증 & 티켓 확인', '스마트폰 멀티 충전기', '세면도구 & 스킨케어 파우치', '비상 상비약 (소화제/두통약)', '여벌 옷 & 양말', '휴대용 3단 우산']
      }
    ],
    workout: [
      {
        title: '훈련 & 운동 장비 꾸러미',
        category: 'health',
        priority: 'important',
        subItems: ['축구화 (전용 트레이닝화)', '유니폼 & 운동복', '신가드 (정강이 보호대)', '대용량 물통 / 쉐이커', '개인 땀 수건']
      }
    ],
    cafe: [
      {
        title: '카페 작업 & 카공 파우치',
        category: 'work',
        priority: 'important',
        subItems: ['노트북 & 고속 충전기', '무선 마우스 & 마우스 패드', '노이즈 캔슬링 이어폰', '아이디어 메모 노트 & 볼펜']
      }
    ]
  };

  const INITIAL_STARTER_ITEMS = [
    {
      id: 'demo-1',
      title: '따뜻한 차 한 잔 마시며 오늘 일정 정리하기',
      type: 'todo',
      category: 'daily',
      priority: 'relax',
      dueDate: '2026-10-03',
      memo: '향긋한 캐모마일이나 보리차 추천',
      completed: false,
      createdAt: Date.now() - 3600000
    },
    {
      id: 'demo-2',
      title: '외출 전 현관 앞 가방 챙김 체크',
      type: 'todo',
      category: 'outing',
      priority: 'important',
      dueDate: '2026-10-03',
      memo: '빠진 소지품 없는지 확인',
      completed: false,
      createdAt: Date.now() - 3000000
    },
    {
      id: 'demo-3',
      title: '훈련 & 운동 장비',
      type: 'carry',
      category: 'health',
      priority: 'important',
      dueDate: '2026-10-05',
      memo: '체육관 사물함에 보관할 필수 장비들',
      completed: false,
      subItems: [
        { id: 'sub_1', text: '축구화 (트레이닝화)', completed: true },
        { id: 'sub_2', text: '유니폼 & 운동복', completed: true },
        { id: 'sub_3', text: '신가드 (정강이 보호대)', completed: false }
      ],
      createdAt: Date.now() - 2500000
    },
    {
      id: 'demo-4',
      title: '스마트폰 & 보조배터리',
      type: 'carry',
      category: 'outing',
      priority: 'important',
      dueDate: '2026-10-03',
      memo: '완충 여부 확인',
      completed: true,
      subItems: [],
      createdAt: Date.now() - 2000000
    },
    {
      id: 'demo-5',
      title: '얼음 담은 시원한 텀블러',
      type: 'carry',
      category: 'daily',
      priority: 'normal',
      dueDate: '2026-10-03',
      memo: '수분 보충 필수',
      completed: false,
      subItems: [],
      createdAt: Date.now() - 1500000
    }
  ];

  // --- State ---
  let items = [];
  let trashItems = [];
  let currentTab = 'todo'; // 'todo' | 'carry'
  let currentFilter = 'all'; // 'all' | 'active' | 'completed'
  let searchQuery = '';
  let currentSort = 'priority-desc';
  let editingItemId = null;

  // --- Audio Context for Completion Chime (Web Audio API) ---
  let audioCtx = null;

  // --- DOM Elements ---
  const htmlRoot = document.documentElement;
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const iconSun = themeToggleBtn.querySelector('.icon-sun');
  const iconMoon = themeToggleBtn.querySelector('.icon-moon');

  const dataMenuBtn = document.getElementById('dataMenuBtn');
  const dataModal = document.getElementById('dataModal');
  const closeDataModal = document.getElementById('closeDataModal');
  const exportDataBtn = document.getElementById('exportDataBtn');
  const importFileInput = document.getElementById('importFileInput');
  const resetAllBtn = document.getElementById('resetAllBtn');

  const currentDateStr = document.getElementById('currentDateStr');
  const dailyAffirmation = document.getElementById('dailyAffirmation');
  const todoRatio = document.getElementById('todoRatio');
  const todoProgressBar = document.getElementById('todoProgressBar');
  const carryRatio = document.getElementById('carryRatio');
  const carryProgressBar = document.getElementById('carryProgressBar');

  const navTabs = document.querySelectorAll('.nav-tab');
  const presetToggleBtn = document.getElementById('presetToggleBtn');
  const presetMenu = document.getElementById('presetMenu');

  const itemForm = document.getElementById('itemForm');
  const itemTitleInput = document.getElementById('itemTitleInput');
  const categorySelect = document.getElementById('categorySelect');
  const prioritySelect = document.getElementById('prioritySelect');
  const dueDateInput = document.getElementById('dueDateInput');
  const toggleMemoBtn = document.getElementById('toggleMemoBtn');
  const memoField = document.getElementById('memoField');
  const memoInput = document.getElementById('memoInput');
  const subItemsInput = document.getElementById('subItemsInput');

  const searchInput = document.getElementById('searchInput');
  const clearSearchBtn = document.getElementById('clearSearchBtn');
  const filterPills = document.querySelectorAll('.filter-pill');
  const resetCarryChecksBtn = document.getElementById('resetCarryChecksBtn');
  const toggleAllSubItemsBtn = document.getElementById('toggleAllSubItemsBtn');
  const toggleAllSubItemsText = document.getElementById('toggleAllSubItemsText');
  const sortSelect = document.getElementById('sortSelect');

  const listsContainer = document.getElementById('listsContainer');
  const todoList = document.getElementById('todoList');
  const carryList = document.getElementById('carryList');
  const todoCount = document.getElementById('todoCount');
  const carryCount = document.getElementById('carryCount');
  const todoEmpty = document.getElementById('todoEmpty');
  const carryEmpty = document.getElementById('carryEmpty');
  const cleanCompletedTodoBtn = document.getElementById('cleanCompletedTodoBtn');
  const cleanCompletedCarryBtn = document.getElementById('cleanCompletedCarryBtn');

  // Trash Elements
  const trashBtn = document.getElementById('trashBtn');
  const trashCountBadge = document.getElementById('trashCountBadge');
  const trashModal = document.getElementById('trashModal');
  const closeTrashModal = document.getElementById('closeTrashModal');
  const closeTrashModalBtn = document.getElementById('closeTrashModalBtn');
  const emptyTrashBtn = document.getElementById('emptyTrashBtn');
  const trashList = document.getElementById('trashList');
  const trashEmpty = document.getElementById('trashEmpty');
  const trashSummaryText = document.getElementById('trashSummaryText');

  // Edit Modal Elements
  const editModal = document.getElementById('editModal');
  const editForm = document.getElementById('editForm');
  const closeEditModal = document.getElementById('closeEditModal');
  const cancelEditBtn = document.getElementById('cancelEditBtn');
  const editTitleInput = document.getElementById('editTitleInput');
  const editTypeSelect = document.getElementById('editTypeSelect');
  const editCategorySelect = document.getElementById('editCategorySelect');
  const editPrioritySelect = document.getElementById('editPrioritySelect');
  const editDueDateInput = document.getElementById('editDueDateInput');
  const editMemoInput = document.getElementById('editMemoInput');

  const toast = document.getElementById('toast');
  const toastMessage = document.getElementById('toastMessage');

  // --- Initialization ---
  function init() {
    loadTheme();
    loadItems();
    loadTrash();
    setupDateAndAffirmation();
    bindEvents();
    updateInputStateForTab(currentTab);
    categorySelect.value = '';
    prioritySelect.value = '';
    dueDateInput.value = '';
    render();
  }

  // --- Storage & Loading ---
  function loadItems() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        items = JSON.parse(stored);
        items.forEach(item => {
          if (!Array.isArray(item.subItems)) {
            item.subItems = [];
          }
          if (item.id === 'demo-3' && item.subItems.length === 0) {
            item.subItems = [
              { id: 'sub_1', text: '축구화 (트레이닝화)', completed: true },
              { id: 'sub_2', text: '유니폼 & 운동복', completed: true },
              { id: 'sub_3', text: '신가드 (정강이 보호대)', completed: false }
            ];
          }
        });
      } else {
        items = [...INITIAL_STARTER_ITEMS];
        saveItems();
      }
    } catch (e) {
      console.error('Failed to load items from storage', e);
      items = [...INITIAL_STARTER_ITEMS];
    }
  }

  function saveItems() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      console.error('Failed to save items', e);
    }
  }

  // --- Trash Storage & Badge ---
  function loadTrash() {
    try {
      const stored = localStorage.getItem(STORAGE_TRASH_KEY);
      trashItems = stored ? JSON.parse(stored) : [];
      if (!Array.isArray(trashItems)) trashItems = [];
    } catch (e) {
      console.error('Failed to load trash from storage', e);
      trashItems = [];
    }
    updateTrashBadge();
  }

  function saveTrash() {
    try {
      localStorage.setItem(STORAGE_TRASH_KEY, JSON.stringify(trashItems));
    } catch (e) {
      console.error('Failed to save trash', e);
    }
  }

  function updateTrashBadge() {
    if (!trashCountBadge) return;
    const count = trashItems.length;
    if (count > 0) {
      trashCountBadge.textContent = count;
      trashCountBadge.classList.remove('hidden');
      trashCountBadge.classList.add('has-items');
    } else {
      trashCountBadge.textContent = '0';
      trashCountBadge.classList.add('hidden');
      trashCountBadge.classList.remove('has-items');
    }
  }

  // --- Theme Handling ---
  function loadTheme() {
    const savedTheme = localStorage.getItem(THEME_KEY);
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const activeTheme = savedTheme || (prefersDark ? 'dark' : 'light');
    applyTheme(activeTheme);
  }

  function applyTheme(theme) {
    document.body.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
    if (theme === 'dark') {
      iconSun.style.display = 'none';
      iconMoon.style.display = 'inline-block';
    } else {
      iconSun.style.display = 'inline-block';
      iconMoon.style.display = 'none';
    }
  }

  function toggleTheme() {
    const current = document.body.getAttribute('data-theme') || 'light';
    const nextTheme = current === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme);
    showToast(`${nextTheme === 'dark' ? '미드나잇' : '내추럴 웜'} 모드로 전환되었습니다.`);
  }

  // --- Date & Quote ---
  function setupDateAndAffirmation() {
    const now = new Date();
    const days = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
    const dateFormatted = `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일 ${days[now.getDay()]}`;
    currentDateStr.textContent = dateFormatted;

    const quoteIdx = now.getDate() % AFFIRMATIONS.length;
    dailyAffirmation.textContent = AFFIRMATIONS[quoteIdx];
  }

  // --- Web Audio API: Completion Chimes ---
  function getAudioContext() {
    if (!audioCtx) {
      const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioCtxClass();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function playCompletionChime() {
    try {
      const ctx = getAudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12); // A5

      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    } catch (e) {
      // Audio not permitted or interrupted; fail silently
    }
  }

  // --- CRUD Operations ---
  function addItem(itemData) {
    const newItem = {
      id: 'item_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      title: itemData.title.trim(),
      type: itemData.type, // 'todo' or 'carry'
      category: itemData.category || 'daily',
      priority: itemData.priority || 'normal',
      dueDate: itemData.dueDate || '',
      memo: itemData.memo ? itemData.memo.trim() : '',
      completed: false,
      subItems: Array.isArray(itemData.subItems) ? itemData.subItems : [],
      createdAt: Date.now()
    };

    items.unshift(newItem);
    saveItems();
    render();
    showToast(newItem.type === 'todo' ? '할 일에 담았습니다.' : '챙길 것에 담았습니다.');
  }

  function toggleComplete(id) {
    const item = items.find(i => i.id === id);
    if (!item) return;

    item.completed = !item.completed;
    // If it has sub-items, sync all of them with group status
    if (Array.isArray(item.subItems) && item.subItems.length > 0) {
      item.subItems.forEach(s => s.completed = item.completed);
    }

    if (item.completed) {
      playCompletionChime();
    }
    saveItems();
    render();
  }

  function toggleSubItem(itemId, subId) {
    const item = items.find(i => i.id === itemId);
    if (!item || !Array.isArray(item.subItems)) return;

    const sub = item.subItems.find(s => s.id === subId);
    if (!sub) return;

    sub.completed = !sub.completed;
    const allDone = item.subItems.length > 0 && item.subItems.every(s => s.completed);
    const wasCompleted = item.completed;
    item.completed = allDone;

    if (allDone && !wasCompleted) {
      playCompletionChime();
      showToast(`'${item.title}'의 모든 세부 물품을 챙겼습니다! ✨`);
    }

    saveItems();
    render();
  }

  function addSubItem(itemId, text) {
    const trimmed = text.trim();
    if (!trimmed) return;

    const item = items.find(i => i.id === itemId);
    if (!item) return;

    if (!Array.isArray(item.subItems)) {
      item.subItems = [];
    }

    item.subItems.push({
      id: 'sub_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      text: trimmed,
      completed: false
    });
    item.completed = false;
    item.collapsed = false; // ensure expanded when new item added

    saveItems();
    render();
    showToast(`'${trimmed}' 물품이 '${item.title}' 꾸러미에 추가되었습니다.`);
  }

  function deleteSubItem(itemId, subId) {
    const item = items.find(i => i.id === itemId);
    if (!item || !Array.isArray(item.subItems)) return;

    item.subItems = item.subItems.filter(s => s.id !== subId);
    if (item.subItems.length > 0) {
      item.completed = item.subItems.every(s => s.completed);
    }

    saveItems();
    render();
    showToast('세부 물품이 삭제되었습니다.');
  }

  function toggleCollapse(id) {
    const item = items.find(i => i.id === id);
    if (!item) return;
    item.collapsed = !item.collapsed;
    saveItems();
    render();
  }

  function toggleAllSubItems() {
    const carryWithSubs = items.filter(i => i.type === 'carry' && Array.isArray(i.subItems) && i.subItems.length > 0);
    if (carryWithSubs.length === 0) return;

    const anyExpanded = carryWithSubs.some(i => !i.collapsed);
    const targetState = anyExpanded; // if any is open, fold all; otherwise unfold all

    carryWithSubs.forEach(i => {
      i.collapsed = targetState;
    });

    saveItems();
    render();
    showToast(targetState ? '모든 꾸러미의 세부 물품을 접었습니다.' : '모든 꾸러미의 세부 물품을 펼쳤습니다.');
  }

  function deleteItem(id) {
    const item = items.find(i => i.id === id);
    if (!item) return;

    items = items.filter(i => i.id !== id);
    const trashed = {
      ...item,
      deletedAt: Date.now()
    };
    trashItems.unshift(trashed);
    saveItems();
    saveTrash();
    render();
    if (trashModal && !trashModal.classList.contains('hidden')) {
      renderTrashList();
    }
    showToast(`'${item.title}' 항목을 휴지통으로 이동했습니다.`);
  }

  function cyclePriority(id) {
    const item = items.find(i => i.id === id);
    if (!item) return;

    if (item.priority === 'normal') {
      item.priority = 'important';
      showToast(`'${item.title}' 중요(상단)로 변경되었습니다.`);
    } else if (item.priority === 'important') {
      item.priority = 'relax';
      showToast(`'${item.title}' 여유로 변경되었습니다.`);
    } else {
      item.priority = 'normal';
      showToast(`'${item.title}' 보통으로 변경되었습니다.`);
    }

    saveItems();
    render();
  }

  function openEditModal(id) {
    const item = items.find(i => i.id === id);
    if (!item) return;

    editingItemId = id;
    editTitleInput.value = item.title;
    editTypeSelect.value = item.type;
    editCategorySelect.value = item.category || 'daily';
    editPrioritySelect.value = item.priority || 'normal';
    editDueDateInput.value = item.dueDate || '';
    editMemoInput.value = item.memo || '';

    editModal.classList.remove('hidden');
    editTitleInput.focus();
  }

  function closeEdit() {
    editModal.classList.add('hidden');
    editingItemId = null;
    editForm.reset();
  }

  function saveEdit(e) {
    e.preventDefault();
    if (!editingItemId) return;

    const item = items.find(i => i.id === editingItemId);
    if (!item) return;

    const newTitle = editTitleInput.value.trim();
    if (!newTitle) return;

    item.title = newTitle;
    item.type = editTypeSelect.value;
    item.category = editCategorySelect.value;
    item.priority = editPrioritySelect.value;
    item.dueDate = editDueDateInput.value;
    item.memo = editMemoInput.value.trim();

    saveItems();
    closeEdit();
    render();
    showToast('변경사항이 저장되었습니다.');
  }

  function resetCarryChecks() {
    const carryItems = items.filter(i => i.type === 'carry');
    if (carryItems.length === 0) {
      showToast('챙길 것 목록이 비어있습니다.');
      return;
    }
    let count = 0;
    carryItems.forEach(i => {
      if (i.completed) {
        i.completed = false;
        count++;
      }
      if (Array.isArray(i.subItems)) {
        i.subItems.forEach(s => {
          if (s.completed) {
            s.completed = false;
            count++;
          }
        });
      }
    });
    saveItems();
    render();
    showToast(`외출 준비를 위해 모든 소지품 체크(${count}개)를 비웠습니다.`);
  }

  function clearCompleted(type) {
    const completedItems = items.filter(i => i.type === type && i.completed);
    if (completedItems.length === 0) {
      showToast('정리할 완료 항목이 없습니다.');
      return;
    }
    items = items.filter(i => !(i.type === type && i.completed));
    completedItems.forEach(item => {
      trashItems.unshift({
        ...item,
        deletedAt: Date.now()
      });
    });
    saveItems();
    saveTrash();
    render();
    if (trashModal && !trashModal.classList.contains('hidden')) {
      renderTrashList();
    }
    showToast(`완료된 항목 ${completedItems.length}개를 휴지통으로 정리했습니다.`);
  }

  // --- Trash View & Operations ---
  function formatDeletedTime(timestamp) {
    if (!timestamp) return '';
    const now = Date.now();
    const diff = Math.floor((now - timestamp) / 1000);
    if (diff < 60) return '방금 전 삭제';
    const diffMin = Math.floor(diff / 60);
    if (diffMin < 60) return `${diffMin}분 전 삭제`;
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return `${diffHour}시간 전 삭제`;
    const d = new Date(timestamp);
    const m = d.getMonth() + 1;
    const day = d.getDate();
    return `${m}월 ${day}일 삭제`;
  }

  function renderTrashList() {
    updateTrashBadge();

    if (trashSummaryText) {
      trashSummaryText.textContent = `보관 중인 항목 ${trashItems.length}개`;
    }

    if (emptyTrashBtn) {
      emptyTrashBtn.disabled = trashItems.length === 0;
      emptyTrashBtn.style.opacity = trashItems.length === 0 ? '0.45' : '1';
      emptyTrashBtn.style.cursor = trashItems.length === 0 ? 'default' : 'pointer';
    }

    if (!trashList || !trashEmpty) return;

    if (trashItems.length === 0) {
      trashList.innerHTML = '';
      trashEmpty.classList.remove('hidden');
      return;
    }

    trashEmpty.classList.add('hidden');
    trashList.innerHTML = trashItems.map(item => {
      const typeBadge = item.type === 'carry'
        ? '<span class="badge badge-type is-carry">🎒 챙길 것</span>'
        : '<span class="badge badge-type is-todo">✏️ 할 일</span>';

      const catLabel = getCategoryLabel(item.category);
      const timeStr = formatDeletedTime(item.deletedAt);

      let priorityBadge = '';
      if (item.priority === 'important') {
        priorityBadge = '<span class="badge badge-priority badge-priority-important">⭐️ 중요</span>';
      } else if (item.priority === 'relax') {
        priorityBadge = '<span class="badge badge-priority badge-priority-relax">🌿 여유</span>';
      } else if (item.priority === 'normal') {
        priorityBadge = '<span class="badge badge-priority badge-priority-normal">보통</span>';
      }

      const dueBadge = item.dueDate ? `<span class="badge badge-due">${item.dueDate}</span>` : '';

      let subsHTML = '';
      if (item.type === 'carry' && Array.isArray(item.subItems) && item.subItems.length > 0) {
        const subNames = item.subItems.map(s => escapeHTML(s.text)).join(', ');
        subsHTML = `
          <div class="trash-subs-preview">
            <span>📦 세부 물품 (${item.subItems.length}개):</span> ${subNames}
          </div>
        `;
      }

      const memoHTML = item.memo
        ? `<div class="trash-memo-preview">📝 ${escapeHTML(item.memo)}</div>`
        : '';

      return `
        <li class="trash-item-card" data-id="${item.id}">
          <div class="trash-item-header">
            <div class="trash-item-meta-badges">
              ${typeBadge}
              <span class="badge badge-cat">${catLabel}</span>
              ${priorityBadge}
              ${dueBadge}
            </div>
            ${timeStr ? `<span class="trash-time-badge">${timeStr}</span>` : ''}
          </div>

          <div class="trash-item-body">
            <div class="trash-item-title">${escapeHTML(item.title)}</div>
            ${subsHTML}
            ${memoHTML}
          </div>

          <div class="trash-item-actions">
            <button type="button" class="btn btn-sm btn-restore" data-action="restore-trash" data-id="${item.id}" title="원래 목록으로 복원">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="1 4 1 10 7 10"></polyline>
                <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path>
              </svg>
              복원
            </button>
            <button type="button" class="btn btn-sm btn-permanent-delete" data-action="permanent-delete" data-id="${item.id}" title="영구 삭제 (되돌릴 수 없음)">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              </svg>
              영구 삭제
            </button>
          </div>
        </li>
      `;
    }).join('');
  }

  function restoreTrashItem(id) {
    const idx = trashItems.findIndex(i => i.id === id);
    if (idx === -1) return;
    const [restored] = trashItems.splice(idx, 1);
    delete restored.deletedAt;
    items.unshift(restored);
    saveItems();
    saveTrash();
    render();
    renderTrashList();
    showToast(`'${restored.title}' 항목이 복원되었습니다.`);
  }

  function permanentDeleteTrashItem(id) {
    const item = trashItems.find(i => i.id === id);
    if (!item) return;
    if (confirm(`'${item.title}' 항목을 영구 삭제하시겠습니까?\n삭제 후에는 다시 복원할 수 없습니다.`)) {
      trashItems = trashItems.filter(i => i.id !== id);
      saveTrash();
      renderTrashList();
      showToast('항목이 영구 삭제되었습니다.');
    }
  }

  function emptyTrash() {
    if (trashItems.length === 0) {
      showToast('휴지통이 이미 비어 있습니다.');
      return;
    }
    if (confirm(`휴지통의 모든 항목(${trashItems.length}개)을 영구 삭제하시겠습니까?\n이 작업은 되돌릴 수 없습니다.`)) {
      trashItems = [];
      saveTrash();
      renderTrashList();
      showToast('휴지통을 완전히 비웠습니다.');
    }
  }

  function openTrashModal() {
    renderTrashList();
    if (trashModal) trashModal.classList.remove('hidden');
  }

  function closeTrash() {
    if (trashModal) trashModal.classList.add('hidden');
  }

  function loadPreset(presetKey) {
    const presetList = PRESETS[presetKey];
    if (!presetList) return;

    let addedCount = 0;
    presetList.forEach(p => {
      const exists = items.some(i => i.type === 'carry' && i.title.toLowerCase() === p.title.toLowerCase());
      if (!exists) {
        const subItems = (p.subItems || []).map((text, idx) => ({
          id: 'sub_' + Date.now() + '_' + idx,
          text,
          completed: false
        }));

        items.unshift({
          id: 'item_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
          title: p.title,
          type: 'carry',
          category: p.category,
          priority: p.priority,
          dueDate: new Date().toISOString().slice(0, 10),
          memo: '',
          completed: false,
          subItems: subItems,
          createdAt: Date.now()
        });
        addedCount++;
      }
    });

    saveItems();
    presetMenu.classList.add('hidden');
    switchTab('carry');
    showToast(`추천 챙김 보따리 '${presetList[0]?.title || ''}'를 불러왔습니다.`);
  }

  function switchTab(tabType) {
    currentTab = tabType;
    navTabs.forEach(t => {
      const isSelected = t.getAttribute('data-tab') === tabType;
      t.classList.toggle('active', isSelected);
      t.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    });

    updateInputStateForTab(tabType);
    render();
  }

  function updateInputStateForTab(type) {
    const targetTag = document.getElementById('inputTargetTag');
    const subItemsFieldWrap = document.getElementById('subItemsFieldWrap');

    if (type === 'carry') {
      itemTitleInput.placeholder = '챙길 물품 또는 큰 틀 이름 (예: 훈련 장비, 여행 세면 파우치)';
      if (targetTag) {
        targetTag.textContent = '🎒 챙길 것';
        targetTag.className = 'input-target-tag is-carry';
      }
      if (subItemsFieldWrap) {
        subItemsFieldWrap.classList.remove('hidden');
      }
      if (resetCarryChecksBtn) {
        resetCarryChecksBtn.classList.remove('hidden');
      }
      if (cleanCompletedTodoBtn) {
        cleanCompletedTodoBtn.classList.add('hidden');
      }
      if (cleanCompletedCarryBtn) {
        cleanCompletedCarryBtn.classList.remove('hidden');
      }
    } else {
      itemTitleInput.placeholder = '무엇을 담아둘까요? (예: 서류 검토하기, 산책 다녀오기)';
      if (targetTag) {
        targetTag.textContent = '✏️ 할 일';
        targetTag.className = 'input-target-tag is-todo';
      }
      if (subItemsFieldWrap) {
        subItemsFieldWrap.classList.add('hidden');
      }
      if (resetCarryChecksBtn) {
        resetCarryChecksBtn.classList.add('hidden');
      }
      if (toggleAllSubItemsBtn) {
        toggleAllSubItemsBtn.classList.add('hidden');
      }
      if (cleanCompletedTodoBtn) {
        cleanCompletedTodoBtn.classList.remove('hidden');
      }
      if (cleanCompletedCarryBtn) {
        cleanCompletedCarryBtn.classList.add('hidden');
      }
    }
  }

  // --- Backup & Data Handling ---
  function exportData() {
    const backupData = {
      items: items,
      trashItems: trashItems,
      version: 1,
      exportedAt: new Date().toISOString()
    };
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(backupData, null, 2));
    const downloadAnchor = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `damda_backup_${dateStr}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast('데이터(할 일, 챙길 것, 휴지통)가 JSON 파일로 백업되었습니다.');
  }

  function importData(file) {
    const reader = new FileReader();
    reader.onload = function (e) {
      try {
        const parsed = JSON.parse(e.target.result);
        if (Array.isArray(parsed)) {
          items = parsed;
          saveItems();
          render();
          dataModal.classList.add('hidden');
          showToast(`백업 파일에서 ${items.length}개 항목을 복원했습니다.`);
        } else if (parsed && Array.isArray(parsed.items)) {
          items = parsed.items;
          trashItems = Array.isArray(parsed.trashItems) ? parsed.trashItems : [];
          saveItems();
          saveTrash();
          render();
          updateTrashBadge();
          dataModal.classList.add('hidden');
          showToast(`백업 파일에서 항목 ${items.length}개, 휴지통 ${trashItems.length}개를 복원했습니다.`);
        } else {
          showToast('올바른 백업 파일 형식이 아닙니다.');
        }
      } catch (err) {
        showToast('파일을 읽는 중 오류가 발생했습니다.');
      }
    };
    reader.readAsText(file);
  }

  function resetAllData() {
    if (confirm('모든 할 일, 챙길 물품 및 휴지통 데이터를 영구 삭제하시겠습니까?')) {
      items = [];
      trashItems = [];
      saveItems();
      saveTrash();
      render();
      updateTrashBadge();
      dataModal.classList.add('hidden');
      showToast('모든 데이터가 초기화되었습니다.');
    }
  }

  // --- Rendering ---
  function getCategoryLabel(cat) {
    const map = {
      daily: '☕ 일상',
      work: '💼 업무·공부',
      outing: '🚶 외출·이동',
      health: '🌿 건강·운동',
      shopping: '🛒 구매·쇼핑',
      other: '📝 기타'
    };
    return map[cat] || '📝 기타';
  }

  function getDueBadge(dueDateStr) {
    if (!dueDateStr) return '';
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const due = new Date(dueDateStr + 'T00:00:00');
    const diffTime = due.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return `<span class="badge badge-due overdue">기한 지남</span>`;
    } else if (diffDays === 0) {
      return `<span class="badge badge-due overdue">오늘 마감</span>`;
    } else if (diffDays === 1) {
      return `<span class="badge badge-due">내일 마감 (D-1)</span>`;
    } else {
      return `<span class="badge badge-due">D-${diffDays}</span>`;
    }
  }

  function renderItemHTML(item) {
    const isCompleted = item.completed ? 'completed' : '';
    const isCarryClass = item.type === 'carry' ? 'is-carry' : 'is-todo';
    const catLabel = getCategoryLabel(item.category);
    const dueBadge = getDueBadge(item.dueDate);

    let priorityBadge = '';
    if (item.priority === 'important') {
      priorityBadge = `<button type="button" class="badge badge-priority badge-priority-important" data-action="cycle-priority" data-id="${item.id}" title="우선순위 변경 (클릭: 여유로 변경)">⭐️ 중요</button>`;
    } else if (item.priority === 'relax') {
      priorityBadge = `<button type="button" class="badge badge-priority badge-priority-relax" data-action="cycle-priority" data-id="${item.id}" title="우선순위 변경 (클릭: 보통으로 변경)">🌿 여유</button>`;
    } else {
      priorityBadge = `<button type="button" class="badge badge-priority badge-priority-normal" data-action="cycle-priority" data-id="${item.id}" title="우선순위 변경 (클릭: 중요로 변경)">보통</button>`;
    }

    const memoHTML = item.memo
      ? `<div class="item-memo-preview">${escapeHTML(item.memo)}</div>`
      : '';

    // Sub-items and group progress for carry items
    let groupProgressHTML = '';
    let subItemsSectionHTML = '';

    if (item.type === 'carry') {
      const hasSubs = Array.isArray(item.subItems) && item.subItems.length > 0;
      if (hasSubs) {
        const totalSubs = item.subItems.length;
        const doneSubs = item.subItems.filter(s => s.completed).length;
        const percent = Math.round((doneSubs / totalSubs) * 100);
        const isAllDone = doneSubs === totalSubs;
        const isCollapsed = searchQuery ? false : !!item.collapsed;

        // Sort sub-items: uncompleted first, completed sink to the bottom
        const sortedSubItems = [...item.subItems].sort((a, b) => {
          if (a.completed !== b.completed) {
            return a.completed ? 1 : -1;
          }
          return 0;
        });

        groupProgressHTML = `
          <div class="group-progress-wrap ${isAllDone ? 'all-done' : ''}">
            <div class="group-progress-header">
              <span class="group-progress-badge ${isAllDone ? 'all-done' : ''}">
                <span class="progress-num">${doneSubs} / ${totalSubs}</span> 챙김 (${percent}%)
              </span>
              <button type="button" class="btn-toggle-collapse ${isCollapsed ? 'is-collapsed' : ''}" data-action="toggle-collapse" data-id="${item.id}" title="${isCollapsed ? '세부 물품 목록 펼치기' : '세부 물품 목록 접기'}">
                <span class="collapse-label">${isCollapsed ? `${totalSubs}개 물품 펼치기` : '물품 접기'}</span>
                <svg class="collapse-icon" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </button>
            </div>
            <div class="sub-progress-track">
              <div class="sub-progress-bar" style="width: ${percent}%;"></div>
            </div>
          </div>
        `;

        subItemsSectionHTML = `
          <div class="sub-items-container ${isCollapsed ? 'is-collapsed' : ''}">
            <ul class="sub-items-checklist">
              ${sortedSubItems.map(sub => `
                <li class="sub-item-row ${sub.completed ? 'sub-completed' : ''}" data-item-id="${item.id}" data-sub-id="${sub.id}">
                  <label class="custom-checkbox sub-checkbox" title="${sub.completed ? '체크 해제' : '챙김 완료'}">
                    <input type="checkbox" ${sub.completed ? 'checked' : ''} data-action="toggle-sub" data-item-id="${item.id}" data-sub-id="${sub.id}">
                    <span class="checkbox-mark">
                      <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor">
                        <polyline points="20 6 9 17 4 12"></polyline>
                      </svg>
                    </span>
                  </label>
                  <span class="sub-item-text" data-action="toggle-sub" data-item-id="${item.id}" data-sub-id="${sub.id}">${escapeHTML(sub.text)}</span>
                  <button type="button" class="sub-item-del-btn" data-action="delete-sub" data-item-id="${item.id}" data-sub-id="${sub.id}" title="세부 물품 삭제" aria-label="삭제">&times;</button>
                </li>
              `).join('')}
            </ul>

            <form class="inline-sub-add-form" data-action="inline-add-sub" data-item-id="${item.id}">
              <input type="text" class="inline-sub-input" placeholder="+ 세부 물품 추가 (예: ${escapeHTML(item.title)} 안의 물건)" autocomplete="off">
              <button type="submit" class="inline-sub-add-btn">추가</button>
            </form>
          </div>
        `;
      } else {
        subItemsSectionHTML = `
          <div class="sub-items-container">
            <form class="inline-sub-add-form" data-action="inline-add-sub" data-item-id="${item.id}">
              <input type="text" class="inline-sub-input" placeholder="+ 세부 물품 추가하여 큰 틀로 만들기" autocomplete="off">
              <button type="submit" class="inline-sub-add-btn">추가</button>
            </form>
          </div>
        `;
      }
    }

    return `
      <li class="item-card ${isCompleted} ${isCarryClass}" data-id="${item.id}">
        <div class="item-main">
          <label class="custom-checkbox" title="${item.completed ? '체크 해제' : '완료 체크'}">
            <input type="checkbox" ${item.completed ? 'checked' : ''} data-action="toggle" data-id="${item.id}">
            <span class="checkbox-mark">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
            </span>
          </label>

          <div class="item-content">
            <div class="item-title-row">
              <span class="item-title">${escapeHTML(item.title)}</span>
              <div class="item-actions">
                <button class="icon-action-btn edit-btn" data-action="edit" data-id="${item.id}" title="수정" aria-label="수정">
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
                </button>
                <button class="icon-action-btn delete-btn" data-action="delete" data-id="${item.id}" title="삭제 (휴지통으로 이동)" aria-label="삭제">
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                </button>
              </div>
            </div>

            <div class="item-badges">
              <span class="badge badge-cat">${catLabel}</span>
              ${priorityBadge}
              ${dueBadge}
            </div>

            ${groupProgressHTML}
            ${memoHTML}
            ${subItemsSectionHTML}
          </div>
        </div>
      </li>
    `;
  }

  function filterAndSortItems(itemList) {
    let filtered = itemList;

    // Filter by search query
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(i => {
        const titleMatch = i.title.toLowerCase().includes(q);
        const memoMatch = i.memo && i.memo.toLowerCase().includes(q);
        const subMatch = Array.isArray(i.subItems) && i.subItems.some(s => s.text.toLowerCase().includes(q));
        return titleMatch || memoMatch || subMatch;
      });
    }

    // Filter by status pill
    if (currentFilter === 'active') {
      filtered = filtered.filter(i => !i.completed);
    } else if (currentFilter === 'completed') {
      filtered = filtered.filter(i => i.completed);
    }

    // Sort items
    return filtered.sort((a, b) => {
      // Completed items always sink to bottom unless completed-only view
      if (currentFilter === 'all' && a.completed !== b.completed) {
        return a.completed ? 1 : -1;
      }

      if (currentSort === 'priority-desc') {
        const priorityWeight = { important: 3, normal: 2, relax: 1 };
        const diff = (priorityWeight[b.priority] || 2) - (priorityWeight[a.priority] || 2);
        if (diff !== 0) return diff;
        return b.createdAt - a.createdAt;
      } else if (currentSort === 'created-desc') {
        return b.createdAt - a.createdAt;
      } else if (currentSort === 'due-asc') {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        const dueDiff = a.dueDate.localeCompare(b.dueDate);
        if (dueDiff !== 0) return dueDiff;
        const priorityWeight = { important: 3, normal: 2, relax: 1 };
        return (priorityWeight[b.priority] || 2) - (priorityWeight[a.priority] || 2);
      } else if (currentSort === 'title-asc') {
        return a.title.localeCompare(b.title, 'ko');
      }
      return 0;
    });
  }

  function updateHeroStats() {
    const todoTotal = items.filter(i => i.type === 'todo');
    const todoDone = todoTotal.filter(i => i.completed).length;
    const todoPercent = todoTotal.length > 0 ? Math.round((todoDone / todoTotal.length) * 100) : 0;

    todoRatio.textContent = `${todoDone} / ${todoTotal.length}`;
    todoProgressBar.style.width = `${todoPercent}%`;

    let carryTotal = 0;
    let carryDone = 0;
    items.filter(i => i.type === 'carry').forEach(i => {
      if (Array.isArray(i.subItems) && i.subItems.length > 0) {
        carryTotal += i.subItems.length;
        carryDone += i.subItems.filter(s => s.completed).length;
      } else {
        carryTotal += 1;
        if (i.completed) carryDone += 1;
      }
    });

    const carryPercent = carryTotal > 0 ? Math.round((carryDone / carryTotal) * 100) : 0;
    carryRatio.textContent = `${carryDone} / ${carryTotal}`;
    carryProgressBar.style.width = `${carryPercent}%`;
  }

  function render() {
    updateHeroStats();

    const todoItems = items.filter(i => i.type === 'todo');
    const carryItems = items.filter(i => i.type === 'carry');

    if (todoCount) todoCount.textContent = todoItems.length;
    if (carryCount) carryCount.textContent = carryItems.length;

    const tabCountTodo = document.getElementById('tabCountTodo');
    const tabCountCarry = document.getElementById('tabCountCarry');
    if (tabCountTodo) tabCountTodo.textContent = todoItems.length;
    if (tabCountCarry) tabCountCarry.textContent = carryItems.length;

    // Update Trash Badge
    updateTrashBadge();

    // Update Clean Completed Buttons in Toolbar
    const todoDoneCount = todoItems.filter(i => i.completed).length;
    const carryDoneCount = carryItems.filter(i => i.completed).length;
    if (cleanCompletedTodoBtn) {
      const span = cleanCompletedTodoBtn.querySelector('span');
      if (span) {
        span.textContent = todoDoneCount > 0 ? `완료 정리 (${todoDoneCount})` : '완료 정리';
      }
      cleanCompletedTodoBtn.style.opacity = todoDoneCount > 0 ? '1' : '0.65';
    }
    if (cleanCompletedCarryBtn) {
      const span = cleanCompletedCarryBtn.querySelector('span');
      if (span) {
        span.textContent = carryDoneCount > 0 ? `완료 정리 (${carryDoneCount})` : '완료 정리';
      }
      cleanCompletedCarryBtn.style.opacity = carryDoneCount > 0 ? '1' : '0.65';
    }

    // Update Bulk Toggle Button in Toolbar
    if (toggleAllSubItemsBtn) {
      const carryWithSubs = carryItems.filter(i => Array.isArray(i.subItems) && i.subItems.length > 0);
      if (currentTab !== 'carry' || carryWithSubs.length === 0) {
        toggleAllSubItemsBtn.classList.add('hidden');
      } else {
        toggleAllSubItemsBtn.classList.remove('hidden');
        const anyExpanded = carryWithSubs.some(i => !i.collapsed);
        if (toggleAllSubItemsText) {
          toggleAllSubItemsText.textContent = anyExpanded ? '모두 접기' : '모두 펼치기';
        }
      }
    }

    const visibleTodo = filterAndSortItems(todoItems);
    const visibleCarry = filterAndSortItems(carryItems);

    // Render To-do List
    if (visibleTodo.length === 0) {
      todoList.innerHTML = '';
      todoEmpty.classList.remove('hidden');
    } else {
      todoEmpty.classList.add('hidden');
      todoList.innerHTML = visibleTodo.map(renderItemHTML).join('');
    }

    // Render Carry List
    if (visibleCarry.length === 0) {
      carryList.innerHTML = '';
      carryEmpty.classList.remove('hidden');
    } else {
      carryEmpty.classList.add('hidden');
      carryList.innerHTML = visibleCarry.map(renderItemHTML).join('');
    }

    // Apply View Tab Classes to container
    listsContainer.className = 'lists-container';
    if (currentTab === 'carry') {
      listsContainer.classList.add('view-carry');
    } else {
      listsContainer.classList.add('view-todo');
    }
  }

  // --- Helper: Escape HTML ---
  function escapeHTML(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // --- Toast Notification ---
  let toastTimer = null;
  function showToast(msg) {
    toastMessage.textContent = msg;
    toast.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.add('hidden');
    }, 2400);
  }

  // --- Event Bindings ---
  function bindEvents() {
    // Theme toggle
    themeToggleBtn.addEventListener('click', toggleTheme);

    // Data Modal
    dataMenuBtn.addEventListener('click', () => {
      dataModal.classList.remove('hidden');
    });
    closeDataModal.addEventListener('click', () => {
      dataModal.classList.add('hidden');
    });
    dataModal.addEventListener('click', (e) => {
      if (e.target === dataModal) dataModal.classList.add('hidden');
    });
    exportDataBtn.addEventListener('click', exportData);
    importFileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) {
        importData(e.target.files[0]);
      }
    });
    resetAllBtn.addEventListener('click', resetAllData);

    // Tabs
    navTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const tabType = tab.getAttribute('data-tab');
        switchTab(tabType);
      });
    });

    // Stat cards click to switch tabs
    const todoStatCard = document.getElementById('todoStatCard');
    const carryStatCard = document.getElementById('carryStatCard');
    if (todoStatCard) {
      todoStatCard.style.cursor = 'pointer';
      todoStatCard.addEventListener('click', () => switchTab('todo'));
    }
    if (carryStatCard) {
      carryStatCard.style.cursor = 'pointer';
      carryStatCard.addEventListener('click', () => switchTab('carry'));
    }

    // Presets Dropdown
    presetToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      presetMenu.classList.toggle('hidden');
    });

    document.addEventListener('click', (e) => {
      if (!presetMenu.contains(e.target) && e.target !== presetToggleBtn) {
        presetMenu.classList.add('hidden');
      }
    });

    document.querySelectorAll('.preset-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const presetKey = btn.getAttribute('data-preset');
        loadPreset(presetKey);
      });
    });

    // Toggle Memo Field in Input
    toggleMemoBtn.addEventListener('click', () => {
      memoField.classList.toggle('hidden');
      if (!memoField.classList.contains('hidden')) {
        memoInput.focus();
      }
    });

    // Form Submit (Add Item)
    itemForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = itemTitleInput.value.trim();
      if (!title) {
        itemTitleInput.focus();
        showToast('내용을 입력해 주세요.');
        return;
      }

      const category = categorySelect.value;
      if (!category) {
        categorySelect.focus();
        showToast('카테고리를 선택해 주세요.');
        return;
      }

      const priority = prioritySelect.value;
      if (!priority) {
        prioritySelect.focus();
        showToast('우선순위를 선택해 주세요.');
        return;
      }

      const dueDate = dueDateInput.value;
      if (!dueDate) {
        dueDateInput.focus();
        showToast('기한/날짜를 설정해 주세요.');
        return;
      }

      const type = currentTab;

      let subItems = [];
      if (type === 'carry' && subItemsInput && subItemsInput.value.trim()) {
        const rawSubs = subItemsInput.value
          .split(/[,;\n]/)
          .map(s => s.trim())
          .filter(s => s.length > 0);
        subItems = rawSubs.map((text, idx) => ({
          id: 'sub_' + Date.now() + '_' + idx + '_' + Math.random().toString(36).substr(2, 4),
          text: text,
          completed: false
        }));
      }

      addItem({
        title,
        type,
        category,
        priority,
        dueDate,
        memo: memoInput.value,
        subItems
      });

      itemTitleInput.value = '';
      categorySelect.value = '';
      prioritySelect.value = '';
      dueDateInput.value = '';
      memoInput.value = '';
      if (subItemsInput) subItemsInput.value = '';
      memoField.classList.add('hidden');
      itemTitleInput.focus();
    });

    // Search Input
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.trim();
      clearSearchBtn.classList.toggle('hidden', searchQuery.length === 0);
      render();
    });

    clearSearchBtn.addEventListener('click', () => {
      searchInput.value = '';
      searchQuery = '';
      clearSearchBtn.classList.add('hidden');
      searchInput.focus();
      render();
    });

    // Filter Pills
    filterPills.forEach(pill => {
      pill.addEventListener('click', () => {
        filterPills.forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        currentFilter = pill.getAttribute('data-filter');
        render();
      });
    });

    // Sort Select
    sortSelect.addEventListener('change', (e) => {
      currentSort = e.target.value;
      render();
    });

    // Reset Carry Checks Button
    resetCarryChecksBtn.addEventListener('click', resetCarryChecks);

    // Toggle All Sub-items Button
    if (toggleAllSubItemsBtn) {
      toggleAllSubItemsBtn.addEventListener('click', toggleAllSubItems);
    }

    // Clean Completed Buttons
    cleanCompletedTodoBtn.addEventListener('click', () => clearCompleted('todo'));
    cleanCompletedCarryBtn.addEventListener('click', () => clearCompleted('carry'));

    // Trash Events
    if (trashBtn) trashBtn.addEventListener('click', openTrashModal);
    if (closeTrashModal) closeTrashModal.addEventListener('click', closeTrash);
    if (closeTrashModalBtn) closeTrashModalBtn.addEventListener('click', closeTrash);
    if (trashModal) {
      trashModal.addEventListener('click', (e) => {
        if (e.target === trashModal) closeTrash();
      });
    }
    if (emptyTrashBtn) emptyTrashBtn.addEventListener('click', emptyTrash);
    if (trashList) {
      trashList.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-action]');
        if (!btn) return;
        const action = btn.getAttribute('data-action');
        const id = btn.getAttribute('data-id');
        if (action === 'restore-trash') {
          restoreTrashItem(id);
        } else if (action === 'permanent-delete') {
          permanentDeleteTrashItem(id);
        }
      });
    }

    // Delegate Click for Items List (Checkbox, Edit, Delete, Sub-items, Collapse)
    listsContainer.addEventListener('click', (e) => {
      const target = e.target.closest('[data-action]');
      if (!target) return;

      const action = target.getAttribute('data-action');
      const id = target.getAttribute('data-id');

      if (action === 'toggle') {
        toggleComplete(id);
      } else if (action === 'toggle-collapse') {
        toggleCollapse(id);
      } else if (action === 'toggle-sub') {
        const itemId = target.getAttribute('data-item-id');
        const subId = target.getAttribute('data-sub-id');
        if (itemId && subId) toggleSubItem(itemId, subId);
      } else if (action === 'delete-sub') {
        const itemId = target.getAttribute('data-item-id');
        const subId = target.getAttribute('data-sub-id');
        if (itemId && subId) deleteSubItem(itemId, subId);
      } else if (action === 'cycle-priority') {
        cyclePriority(id);
      } else if (action === 'edit') {
        openEditModal(id);
      } else if (action === 'delete') {
        deleteItem(id);
      }
    });

    // Inline Sub-Item Add Form Submit
    listsContainer.addEventListener('submit', (e) => {
      const form = e.target.closest('[data-action="inline-add-sub"]');
      if (!form) return;
      e.preventDefault();
      const itemId = form.getAttribute('data-item-id');
      const input = form.querySelector('.inline-sub-input');
      if (!input) return;
      const text = input.value.trim();
      if (!text) {
        input.focus();
        return;
      }
      addSubItem(itemId, text);
      input.value = '';
    });

    // Edit Modal Events
    editForm.addEventListener('submit', saveEdit);
    closeEditModal.addEventListener('click', closeEdit);
    cancelEditBtn.addEventListener('click', closeEdit);
    editModal.addEventListener('click', (e) => {
      if (e.target === editModal) closeEdit();
    });

    // Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (trashModal && !trashModal.classList.contains('hidden')) closeTrash();
        if (!editModal.classList.contains('hidden')) closeEdit();
        if (!dataModal.classList.contains('hidden')) dataModal.classList.add('hidden');
        if (!presetMenu.classList.contains('hidden')) presetMenu.classList.add('hidden');
      }
    });
  }

  // Run on DOM load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
