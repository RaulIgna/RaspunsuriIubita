// Global State
let quizMode = 'sequential'; // 'sequential', 'random', 'review'
let currentPool = [];        // List of question objects for the current session
let currentIndex = 0;        // Current question index in currentPool
let selectedOption = null;   // User's selected option index for current question
let correctCount = 0;
let incorrectCount = 0;

// Persistent Data loaded from LocalStorage
let sequentialIndex = 0;     // Progress in sequential mode (0 to quizQuestions.length - 1)
let wrongIndices = new Set(); // Indices of questions answered incorrectly across all sessions

// Load progress from LocalStorage
function loadProgress() {
  const savedSeqIndex = localStorage.getItem('quiz_seq_index');
  if (savedSeqIndex !== null) {
    sequentialIndex = parseInt(savedSeqIndex, 10);
  } else {
    sequentialIndex = 0;
  }

  const savedWrong = localStorage.getItem('quiz_wrong_indices');
  if (savedWrong !== null) {
    try {
      wrongIndices = new Set(JSON.parse(savedWrong));
    } catch (e) {
      wrongIndices = new Set();
    }
  } else {
    wrongIndices = new Set();
  }
}

// Save progress to LocalStorage
function saveProgress() {
  localStorage.setItem('quiz_seq_index', sequentialIndex.toString());
  localStorage.setItem('quiz_wrong_indices', JSON.stringify(Array.from(wrongIndices)));
}

// Helper to shuffle array in place
function shuffleArray(array) {
  const newArr = [...array];
  for (let i = newArr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
  }
  return newArr;
}

// Initialize Dashboard and Event Listeners
document.addEventListener('DOMContentLoaded', () => {
  loadProgress();
  showDashboard();
  
  // Set up resize handler for confetti canvas
  const canvas = document.getElementById('confetti-canvas');
  if (canvas) {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    window.addEventListener('resize', () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    });
  }
});

// Update dashboard text and statistics
function showDashboard() {
  loadProgress();
  
  // Hide other screens, show dashboard
  document.getElementById('screen-quiz').classList.remove('active');
  document.getElementById('screen-results').classList.remove('active');
  document.getElementById('screen-dashboard').classList.add('active');
  
  // Calculate statistics
  const totalQuestions = quizQuestions.length;
  const wrongCount = wrongIndices.size;
  const completionPercent = Math.min(100, Math.round((sequentialIndex / totalQuestions) * 100));
  
  // Update UI Elements
  document.getElementById('stat-progress').textContent = `${sequentialIndex}/${totalQuestions}`;
  document.getElementById('stat-percent').textContent = `${completionPercent}%`;
  document.getElementById('stat-wrong').textContent = wrongCount;
  
  // Resume Sequential Mode Text
  const btnSeqInfo = document.querySelector('#btn-seq .btn-mode-desc');
  const btnSeqBadge = document.querySelector('#btn-seq .btn-mode-badge');
  if (sequentialIndex >= totalQuestions) {
    btnSeqInfo.textContent = "Ai finalizat toate întrebările! Apasă pentru a reîncepe.";
    btnSeqBadge.textContent = "Finalizat";
  } else if (sequentialIndex > 0) {
    btnSeqInfo.textContent = `Continuă de la întrebarea ${sequentialIndex + 1}`;
    btnSeqBadge.textContent = `Pas ${sequentialIndex}/${totalQuestions}`;
  } else {
    btnSeqInfo.textContent = "Parcurge întrebările una câte una, în ordine.";
    btnSeqBadge.textContent = "Start";
  }
  
  // Setup review button based on whether there are wrong answers
  const btnReview = document.getElementById('btn-review');
  if (wrongCount === 0) {
    btnReview.classList.add('disabled');
    btnReview.disabled = true;
    document.querySelector('#btn-review .btn-mode-desc').textContent = "Nu ai nicio întrebare greșită de repetat.";
  } else {
    btnReview.classList.remove('disabled');
    btnReview.disabled = false;
    document.querySelector('#btn-review .btn-mode-desc').textContent = `Repetă cele ${wrongCount} întrebări greșite.`;
  }
}

// Start Quiz Mode
function startQuiz(mode) {
  quizMode = mode;
  correctCount = 0;
  incorrectCount = 0;
  currentIndex = 0;
  selectedOption = null;
  
  const totalQuestions = quizQuestions.length;
  
  if (mode === 'sequential') {
    // If completed, wrap around to start
    if (sequentialIndex >= totalQuestions) {
      sequentialIndex = 0;
      saveProgress();
    }
    
    // Pool starts from current sequentialIndex to the end
    currentPool = quizQuestions.map((q, idx) => ({ ...q, originalIndex: idx }));
    currentIndex = sequentialIndex;
  } else if (mode === 'random') {
    // All questions shuffled
    const pool = quizQuestions.map((q, idx) => ({ ...q, originalIndex: idx }));
    currentPool = shuffleArray(pool);
    currentIndex = 0;
  } else if (mode === 'review') {
    // Only wrong questions
    if (wrongIndices.size === 0) return;
    const pool = Array.from(wrongIndices).map(idx => ({
      ...quizQuestions[idx],
      originalIndex: idx
    }));
    currentPool = shuffleArray(pool);
    currentIndex = 0;
  }
  
  // Transition screens
  document.getElementById('screen-dashboard').classList.remove('active');
  document.getElementById('screen-results').classList.remove('active');
  document.getElementById('screen-quiz').classList.add('active');
  
  renderQuestion();
}

// Render Question view
function renderQuestion() {
  selectedOption = null;
  
  const questionData = currentPool[currentIndex];
  
  // Update header indicators
  const qNumElement = document.getElementById('q-number');
  const progressPercentElement = document.getElementById('progress-percent');
  const progressBar = document.getElementById('progress-bar');
  
  // Progress calculations
  let progressRatioText = "";
  let percentage = 0;
  
  if (quizMode === 'sequential') {
    progressRatioText = `Întrebarea ${currentIndex + 1} din ${currentPool.length}`;
    percentage = ((currentIndex) / currentPool.length) * 100;
  } else {
    progressRatioText = `Pasul ${currentIndex + 1} din ${currentPool.length}`;
    percentage = ((currentIndex) / currentPool.length) * 100;
  }
  
  qNumElement.textContent = progressRatioText;
  progressPercentElement.textContent = `${Math.round(percentage)}%`;
  progressBar.style.width = `${percentage}%`;
  
  // Render question text
  document.getElementById('question-text').textContent = questionData.question;
  
  // Render options
  const optionsList = document.getElementById('options-list');
  optionsList.innerHTML = '';
  
  questionData.options.forEach((optionText, idx) => {
    const optionBtn = document.createElement('button');
    optionBtn.className = 'option-btn';
    optionBtn.type = 'button';
    
    // Add option letter badge (A, B, C, D)
    const badge = document.createElement('div');
    badge.className = 'option-badge';
    badge.textContent = String.fromCharCode(65 + idx); // A, B, C, D...
    
    const text = document.createElement('div');
    text.className = 'option-text';
    text.textContent = optionText;
    
    optionBtn.appendChild(badge);
    optionBtn.appendChild(text);
    
    optionBtn.addEventListener('click', (e) => selectOption(idx, e));
    
    optionsList.appendChild(optionBtn);
  });
  
  // Hide feedback and next button until option selected
  const feedbackArea = document.getElementById('feedback-area');
  feedbackArea.style.display = 'none';
  feedbackArea.className = 'feedback-alert';
  
  const nextBtn = document.getElementById('btn-next');
  nextBtn.disabled = true;
  nextBtn.innerHTML = `Următoarea Întrebare <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>`;
}

// User selects an option
function selectOption(optIdx, event) {
  if (selectedOption !== null) return; // Ignore clicks if already answered
  
  selectedOption = optIdx;
  const questionData = currentPool[currentIndex];
  const correctIdx = questionData.correctIndex;
  const isCorrect = (optIdx === correctIdx);
  
  const optionsList = document.getElementById('options-list');
  const optionButtons = optionsList.querySelectorAll('.option-btn');
  
  // Mark all option buttons as answered to stop hover states
  optionButtons.forEach(btn => btn.classList.add('answered'));
  
  // Show visual feedback on option buttons
  if (isCorrect) {
    correctCount++;
    optionButtons[optIdx].classList.add('correct');
    
    // Trigger small rewarding confetti explosion from touch/click location
    if (event) {
      triggerConfettiAt(event.clientX, event.clientY);
    } else {
      triggerConfettiAt(window.innerWidth / 2, window.innerHeight / 2);
    }
    
    // Remove from wrong list if user got it right now
    if (wrongIndices.has(questionData.originalIndex)) {
      wrongIndices.delete(questionData.originalIndex);
    }
  } else {
    incorrectCount++;
    optionButtons[optIdx].classList.add('wrong');
    
    // Highlight correct option
    if (correctIdx >= 0 && correctIdx < optionButtons.length) {
      optionButtons[correctIdx].classList.add('revealed-correct');
    }
    
    // Add to wrong list for later review
    wrongIndices.add(questionData.originalIndex);
  }
  
  // If sequential, advance the progress index
  if (quizMode === 'sequential') {
    // Only increment progress index if we are answering the furthest question
    if (currentIndex === sequentialIndex) {
      sequentialIndex++;
    }
  }
  
  saveProgress();
  
  // Render feedback message
  const feedbackArea = document.getElementById('feedback-area');
  feedbackArea.style.display = 'flex';
  if (isCorrect) {
    feedbackArea.classList.add('correct-alert');
    feedbackArea.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg> Răspuns corect!`;
  } else {
    feedbackArea.classList.add('wrong-alert');
    const correctLetter = String.fromCharCode(65 + correctIdx);
    feedbackArea.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg> Greșit. Răspunsul corect era: <strong>${correctLetter}</strong>`;
  }
  
  // Enable next button
  const nextBtn = document.getElementById('btn-next');
  nextBtn.disabled = false;
  
  // Update button text if it is the last question
  if (currentIndex === currentPool.length - 1) {
    nextBtn.innerHTML = `Vezi Rezultatele <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h20"/><path d="m15 5 7 7-7 7"/></svg>`;
  }
}

// Move to next question
function nextQuestion() {
  if (selectedOption === null) return; // Prevent skipping
  
  if (quizMode === 'sequential') {
    // In sequential mode, currentIndex increases naturally
    if (currentIndex < currentPool.length - 1) {
      currentIndex++;
      renderQuestion();
    } else {
      showResults();
    }
  } else {
    // For random/review mode
    if (currentIndex < currentPool.length - 1) {
      currentIndex++;
      renderQuestion();
    } else {
      showResults();
    }
  }
}

// Show Results screen
function showResults() {
  document.getElementById('screen-quiz').classList.remove('active');
  document.getElementById('screen-results').classList.add('active');
  
  const total = correctCount + incorrectCount;
  const scorePercent = total > 0 ? Math.round((correctCount / total) * 100) : 0;
  
  // Update UI elements
  document.getElementById('results-percent').textContent = `${scorePercent}%`;
  document.getElementById('results-ratio').textContent = `${correctCount} din ${total} corecte`;
  document.getElementById('results-correct').textContent = correctCount;
  document.getElementById('results-wrong').textContent = incorrectCount;
  
  // Custom emotional response based on score
  const emojiElement = document.getElementById('results-emoji');
  const titleElement = document.getElementById('results-title');
  const subtitleElement = document.getElementById('results-subtitle');
  
  if (scorePercent === 100) {
    emojiElement.textContent = "🏆";
    titleElement.textContent = "Perfect!";
    subtitleElement.textContent = "Ai răspuns corect la toate întrebările din acest set.";
    triggerBigConfetti();
  } else if (scorePercent >= 80) {
    emojiElement.textContent = "🌟";
    titleElement.textContent = "Felicitări!";
    subtitleElement.textContent = "Te-ai descurcat excelent. Continuă tot așa!";
    triggerBigConfetti();
  } else if (scorePercent >= 50) {
    emojiElement.textContent = "👍";
    titleElement.textContent = "Destul de bine!";
    subtitleElement.textContent = "Ai trecut testul, dar mai poți îmbunătăți performanța.";
  } else {
    emojiElement.textContent = "📚";
    titleElement.textContent = "Mai ai de învățat!";
    subtitleElement.textContent = "Încearcă să repeți întrebările greșite în modul de recapitulare.";
  }
  
  // Setup results action button for review mode
  const btnRetryWrong = document.getElementById('btn-retry-wrong');
  if (wrongIndices.size > 0) {
    btnRetryWrong.style.display = 'flex';
    btnRetryWrong.textContent = `Exersează greșelile (${wrongIndices.size})`;
  } else {
    btnRetryWrong.style.display = 'none';
  }
}

// Exit quiz back to dashboard
function quitQuiz() {
  if (selectedOption === null && currentIndex < currentPool.length && quizMode === 'sequential') {
    // If quitting mid-question in sequential mode, don't show prompt, just exit.
    // It remembers their last sequentialIndex anyway.
  }
  showDashboard();
}

// Reset entire progress
function resetProgress() {
  if (confirm("Sigur vrei să ștergi progresul? Asta va reseta istoricul și întrebările greșite salvate.")) {
    sequentialIndex = 0;
    wrongIndices.clear();
    saveProgress();
    showDashboard();
  }
}

// Confetti Micro-Animations
let activeConfettiAnim = null;

function triggerConfettiAt(x, y) {
  const canvas = document.getElementById('confetti-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  
  // Initialize particles
  const colors = ['#818cf8', '#10b981', '#f59e0b', '#3b82f6', '#ec4899'];
  const particles = [];
  
  for (let i = 0; i < 30; i++) {
    particles.push({
      x: x,
      y: y,
      vx: (Math.random() - 0.5) * 10,
      vy: (Math.random() - 0.5) * 10 - 4, // explode slightly upward
      r: Math.random() * 4 + 3,
      color: colors[Math.floor(Math.random() * colors.length)],
      opacity: 1,
      dOpacity: Math.random() * 0.02 + 0.015
    });
  }
  
  function update() {
    let active = false;
    for (let p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.25; // gravity
      p.opacity -= p.dOpacity;
      if (p.opacity > 0) {
        active = true;
      }
    }
    
    // Draw
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let p of particles) {
      if (p.opacity > 0) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.opacity;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    
    if (active) {
      requestAnimationFrame(update);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }
  
  requestAnimationFrame(update);
}

function triggerBigConfetti() {
  const canvas = document.getElementById('confetti-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  
  const colors = ['#818cf8', '#10b981', '#f59e0b', '#3b82f6', '#ec4899'];
  const particles = [];
  
  // Generate particles from bottom left and bottom right corners
  const createConfettiBurst = (startX, startY, angleDir) => {
    for (let i = 0; i < 50; i++) {
      const angle = angleDir + (Math.random() - 0.5) * 0.5;
      const speed = Math.random() * 15 + 10;
      particles.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        r: Math.random() * 5 + 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        opacity: 1,
        dOpacity: Math.random() * 0.01 + 0.008
      });
    }
  };
  
  createConfettiBurst(0, canvas.height, -Math.PI / 4);
  createConfettiBurst(canvas.width, canvas.height, -3 * Math.PI / 4);
  
  function update() {
    let active = false;
    for (let p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.25; // gravity
      p.vx *= 0.98; // drag
      p.opacity -= p.dOpacity;
      if (p.opacity > 0 && p.y < canvas.height + 20) {
        active = true;
      }
    }
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let p of particles) {
      if (p.opacity > 0 && p.y < canvas.height + 20) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.opacity;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    
    if (active) {
      requestAnimationFrame(update);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }
  
  requestAnimationFrame(update);
}
