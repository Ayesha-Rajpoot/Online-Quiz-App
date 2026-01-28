/**
 * app.js
 * Main application controller.
 * Handles navigation, authentication UI, and view dispatching.
 */

const App = {
    // DOM Elements
    elements: {
        app: document.getElementById('app'),
        nav: document.getElementById('navbar'),
        main: document.getElementById('main-content'),
        userDisplay: document.getElementById('user-display'),
        logoutBtn: document.getElementById('logout-btn'),
        views: {
            auth: document.getElementById('auth-view'),
            dashboard: document.getElementById('dashboard-view'),
            quiz: document.getElementById('quiz-view'),
            admin: document.getElementById('admin-view')
        },
        toastContainer: document.getElementById('toast-container'),
        modalContainer: document.getElementById('modal-container'),
        modalContent: document.getElementById('modal-content')
    },

    // State
    state: {
        activeView: 'auth',
        currentUser: null
    },

    // Initialization
    init() {
        this.bindEvents();
        this.checkSession();
    },

    bindEvents() {
        this.elements.logoutBtn.addEventListener('click', () => this.handleLogout());

        // Close modal on outside click
        this.elements.modalContainer.addEventListener('click', (e) => {
            if (e.target === this.elements.modalContainer) this.closeModal();
        });
    },

    checkSession() {
        const user = window.db.getCurrentUser();
        if (user) {
            this.state.currentUser = user;
            this.navigateTo(user.role === 'admin' ? 'admin' : 'dashboard');
        } else {
            this.renderAuthView();
        }
    },

    // Navigation
    navigateTo(viewName) {
        // Hide all views
        Object.values(this.elements.views).forEach(v => v.classList.add('hidden'));

        // Show target view
        const targetView = this.elements.views[viewName];
        if (targetView) {
            targetView.classList.remove('hidden');
            targetView.classList.add('fade-in');
            this.state.activeView = viewName;
        }

        // Update Nav visibility
        if (viewName === 'auth') {
            this.elements.nav.classList.add('hidden');
        } else {
            this.elements.nav.classList.remove('hidden');
            this.elements.userDisplay.textContent = `Hello, ${this.state.currentUser.username} (${this.state.currentUser.role})`;
        }

        // Dispatch view-specific rendering
        this.dispatchViewRendering(viewName);
    },

    dispatchViewRendering(viewName) {
        switch (viewName) {
            case 'auth': this.renderAuthView(); break;
            case 'dashboard': this.renderUserDashboard(); break;
            case 'admin': this.renderAdminDashboard(); break;
            case 'quiz': /* Handled by quiz_engine */ break;
        }
    },

    // --- VIEW RENDERING (AUTH) ---
    renderAuthView() {
        const container = this.elements.views.auth;
        container.innerHTML = `
            <div class="glass-card fade-in">
                <div class="auth-header">
                    <div class="logo" style="justify-content: center; margin-bottom: 1rem;">
                        <i class="fas fa-brain"></i>
                        <span>Quizzy</span>
                    </div>
                    <h2>Welcome Back</h2>
                    <p class="text-muted">Sign in to start your learning journey</p>
                </div>

                <div class="auth-tabs">
                    <div class="auth-tab active" id="tab-login">Login</div>
                    <div class="auth-tab" id="tab-register">Register</div>
                </div>

                <form id="auth-form">
                    <div class="form-group">
                        <label>Username</label>
                        <input type="text" id="auth-username" required placeholder="Enter username">
                    </div>
                    <div class="form-group">
                        <label>Password</label>
                        <input type="password" id="auth-password" required placeholder="••••••••">
                    </div>
                    <div id="role-container" class="form-group hidden">
                        <label>Role</label>
                        <select id="auth-role">
                            <option value="user">User</option>
                            <option value="admin">Admin</option>
                        </select>
                    </div>
                    <button type="submit" class="btn btn-primary" style="width: 100%; justify-content: center; padding: 0.8rem;">
                        <span id="auth-submit-text">Login</span>
                    </button>
                </form>
            </div>
        `;

        const tabLogin = document.getElementById('tab-login');
        const tabRegister = document.getElementById('tab-register');
        const roleContainer = document.getElementById('role-container');
        const submitText = document.getElementById('auth-submit-text');

        let isLogin = true;

        const switchTab = (toLogin) => {
            isLogin = toLogin;
            tabLogin.classList.toggle('active', isLogin);
            tabRegister.classList.toggle('active', !isLogin);
            roleContainer.classList.toggle('hidden', isLogin);
            submitText.textContent = isLogin ? 'Login' : 'Register';
        };

        tabLogin.addEventListener('click', () => switchTab(true));
        tabRegister.addEventListener('click', () => switchTab(false));

        const form = document.getElementById('auth-form');
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const username = document.getElementById('auth-username').value;
            const password = document.getElementById('auth-password').value;

            if (isLogin) {
                const result = window.db.login(username, password);
                if (result.success) {
                    this.state.currentUser = result.user;
                    this.showToast('Login successful!', 'success');
                    this.navigateTo(result.user.role === 'admin' ? 'admin' : 'dashboard');
                } else {
                    this.showToast(result.message, 'danger');
                }
            } else {
                const role = document.getElementById('auth-role').value;
                const result = window.db.register(username, password, role);
                if (result.success) {
                    this.showToast('Registration successful! Please login.', 'success');
                    switchTab(true);
                } else {
                    this.showToast(result.message, 'danger');
                }
            }
        });
    },

    // --- VIEW RENDERING (USER DASHBOARD) ---
    renderUserDashboard() {
        const container = this.elements.views.dashboard;
        const quizzes = window.db.getAllQuizzes();
        const results = window.db.getResultsByUser(this.state.currentUser.id);

        container.innerHTML = `
            <div class="dashboard-header" style="margin-bottom: 2rem;">
                <h1>My Learning Dashboard</h1>
                <p class="text-muted">Explore available quizzes and track your progress</p>
            </div>

            <div class="dashboard-grid">
                <div class="stats-section glass-card" style="display: flex; gap: 2rem; padding: 1.5rem; margin-bottom: 2rem;">
                    <div class="stat-item">
                        <span class="text-muted" style="display: block; font-size: 0.8rem;">Quizzes Taken</span>
                        <strong style="font-size: 1.5rem;">${results.length}</strong>
                    </div>
                    <div class="stat-item">
                        <span class="text-muted" style="display: block; font-size: 0.8rem;">Average Score</span>
                        <strong style="font-size: 1.5rem;">${this.calculateAvgScore(results)}%</strong>
                    </div>
                </div>

                <div style="display: grid; grid-template-columns: 1.2fr 1fr; gap: 2rem;">
                    <div class="quizzes-section">
                        <h3 style="margin-bottom: 1rem;">Available Quizzes</h3>
                        <div id="quiz-list" style="display: grid; gap: 1rem;">
                            ${this.renderQuizCards(quizzes)}
                        </div>
                    </div>

                    <div class="history-section">
                        <h3 style="margin-bottom: 1rem;">Recent History</h3>
                        <div class="glass-card" style="padding: 0; overflow: hidden;">
                            <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.9rem;">
                                <thead style="background: rgba(255,255,255,0.05);">
                                    <tr>
                                        <th style="padding: 1rem;">Quiz</th>
                                        <th style="padding: 1rem;">Score</th>
                                        <th style="padding: 1rem;">Date</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${this.renderHistoryRows(results)}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        `;

        container.querySelectorAll('.start-quiz-btn').forEach(btn => {
            btn.addEventListener('click', () => this.startQuiz(btn.dataset.id));
        });
    },

    calculateAvgScore(results) {
        if (!results.length) return 0;
        const total = results.reduce((acc, r) => acc + r.percentage, 0);
        return Math.round(total / results.length);
    },

    renderQuizCards(quizzes) {
        if (!quizzes.length) return '<p class="text-muted">No quizzes available yet.</p>';
        return quizzes.map(q => `
            <div class="glass-card" style="padding: 1rem 1.5rem; display: flex; justify-content: space-between; align-items: center; border-left: 4px solid var(--secondary);">
                <div>
                    <h4 style="margin-bottom: 0.2rem;">${q.title}</h4>
                    <p class="text-muted" style="font-size: 0.8rem;">${q.questions.length} Questions • ${q.timer} min</p>
                </div>
                <button class="btn btn-primary start-quiz-btn" data-id="${q.id}">Start</button>
            </div>
        `).join('');
    },

    renderHistoryRows(results) {
        if (!results.length) return '<tr><td colspan="3" style="padding: 2rem; text-align: center;" class="text-muted">No history found</td></tr>';
        return [...results].reverse().map(r => `
            <tr style="border-top: 1px solid var(--glass-border);">
                <td style="padding: 0.8rem 1rem;">${r.quizTitle}</td>
                <td style="padding: 0.8rem 1rem;">
                    <span style="color: ${r.percentage >= 50 ? 'var(--success)' : 'var(--danger)'}">
                        ${r.score}/${r.totalQuestions} (${r.percentage}%)
                    </span>
                </td>
                <td style="padding: 0.8rem 1rem; font-size: 0.8rem;" class="text-muted">${new Date(r.date).toLocaleDateString()}</td>
            </tr>
        `).join('');
    },

    // --- VIEW RENDERING (ADMIN DASHBOARD) ---
    renderAdminDashboard() {
        const container = this.elements.views.admin;
        const quizzes = window.db.getAllQuizzes();

        container.innerHTML = `
            <div class="dashboard-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
                <div>
                    <h1>Admin Management</h1>
                    <p class="text-muted">Manage your quizzes and questions here</p>
                </div>
                <button id="add-quiz-btn" class="btn btn-primary">
                    <i class="fas fa-plus"></i> Add New Quiz
                </button>
            </div>

            <div class="glass-card" style="padding: 0; overflow: hidden;">
                <table style="width: 100%; border-collapse: collapse; text-align: left;">
                    <thead style="background: rgba(255,255,255,0.05);">
                        <tr>
                            <th style="padding: 1.25rem;">Quiz Title</th>
                            <th style="padding: 1.25rem;">Timer</th>
                            <th style="padding: 1.25rem;">Questions</th>
                            <th style="padding: 1.25rem; text-align: right;">Actions</th>
                        </tr>
                    </thead>
                    <tbody id="admin-quiz-list">
                        ${this.renderAdminQuizRows(quizzes)}
                    </tbody>
                </table>
            </div>
        `;

        document.getElementById('add-quiz-btn').addEventListener('click', () => this.showQuizModal());

        container.querySelectorAll('.edit-quiz').forEach(btn => {
            btn.addEventListener('click', () => this.showQuizModal(btn.dataset.id));
        });

        container.querySelectorAll('.delete-quiz').forEach(btn => {
            btn.addEventListener('click', () => {
                if (confirm('Are you sure you want to delete this quiz?')) {
                    window.db.deleteQuiz(btn.dataset.id);
                    this.showToast('Quiz deleted');
                    this.renderAdminDashboard();
                }
            });
        });
    },

    renderAdminQuizRows(quizzes) {
        if (!quizzes.length) return '<tr><td colspan="4" style="padding: 3rem; text-align: center;" class="text-muted">No quizzes created yet.</td></tr>';
        return quizzes.map(q => `
            <tr style="border-top: 1px solid var(--glass-border);">
                <td style="padding: 1rem 1.25rem;">
                    <strong>${q.title}</strong><br>
                    <small class="text-muted">${q.description}</small>
                </td>
                <td style="padding: 1rem 1.25rem;">${q.timer} min</td>
                <td style="padding: 1rem 1.25rem;">${q.questions.length}</td>
                <td style="padding: 1rem 1.25rem; text-align: right;">
                    <button class="btn btn-secondary btn-icon edit-quiz" data-id="${q.id}" title="Edit Quiz/Questions" style="margin-right: 0.5rem;">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-secondary btn-icon delete-quiz" data-id="${q.id}" title="Delete" style="color: var(--danger);">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    },

    // --- QUIZ CRUD HELPERS ---
    showQuizModal(quizId = null) {
        const quiz = quizId ? window.db.getQuizById(quizId) : { title: '', description: '', timer: 10, questions: [] };
        let tempQuestions = [...quiz.questions];

        const renderModal = () => {
            const contentHTML = `
                <div class="modal-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem;">
                    <h3>${quizId ? 'Edit Quiz' : 'Create New Quiz'}</h3>
                    <button class="btn btn-icon" id="closeModalBtn"><i class="fas fa-times"></i></button>
                </div>
                <div style="display: flex; gap: 2rem; max-height: 70vh; overflow: hidden;">
                    <!-- Left: Quiz Details -->
                    <form id="quiz-form" style="flex: 1; display: flex; flex-direction: column; overflow-y: auto; padding-right: 0.5rem;">
                        <input type="hidden" id="q-id" value="${quizId || ''}">
                        <div class="form-group">
                            <label>Quiz Title</label>
                            <input type="text" id="q-title" value="${quiz.title}" required placeholder="Ex: JavaScript Basics">
                        </div>
                        <div class="form-group">
                            <label>Description</label>
                            <textarea id="q-desc" placeholder="Brief info about the quiz" rows="2">${quiz.description}</textarea>
                        </div>
                        <div class="form-group">
                            <label>Timer (minutes)</label>
                            <input type="number" id="q-timer" value="${quiz.timer}" min="1" required>
                        </div>
                        
                        <div style="margin-top: auto; padding-top: 1rem; border-top: 1px solid var(--glass-border);">
                            <button type="submit" class="btn btn-primary" style="width: 100%; justify-content: center;">
                                ${quizId ? 'Update Quiz' : 'Save Quiz'}
                            </button>
                        </div>
                    </form>

                    <!-- Right: Questions Manager -->
                    <div style="flex: 1.5; display: flex; flex-direction: column; border-left: 1px solid var(--glass-border); padding-left: 2rem;">
                        <div style="margin-bottom: 1rem;">
                            <h4>Questions (<span id="q-count">${tempQuestions.length}</span>)</h4>
                        </div>
                        
                        <div id="questions-list" style="flex: 1; overflow-y: auto; margin-bottom: 1rem; padding-right: 0.5rem;">
                            ${this.renderQuestionsList(tempQuestions)}
                        </div>

                        <!-- Add Question Section -->
                        <div class="glass-card" style="padding: 1rem; background: rgba(255,255,255,0.02);">
                            <div style="margin-bottom: 0.5rem; display: flex; gap: 0.5rem;">
                                <select id="new-q-type" style="padding: 0.4rem; background: rgba(0,0,0,0.3); border: 1px solid var(--glass-border); color: var(--text-main); border-radius: 6px;">
                                    <option value="mcq">Multiple Choice</option>
                                    <option value="tf">True/False</option>
                                    <option value="fitb">Fill in the Blank</option>
                                </select>
                                <button type="button" id="show-add-q-form" class="btn btn-secondary btn-sm" style="flex: 1;">
                                    <i class="fas fa-plus"></i> New Question
                                </button>
                            </div>
                            
                            <!-- Inline Form for New Question -->
                            <div id="add-q-form-container" class="hidden" style="border-top: 1px solid var(--glass-border); padding-top: 1rem; margin-top: 1rem;">
                                <div class="form-group">
                                    <input type="text" id="new-q-text" placeholder="Question Text" style="margin-bottom: 0.5rem;">
                                </div>
                                <div id="new-q-options-container">
                                    <!-- Dynamic content based on type -->
                                </div>
                                <div style="display: flex; gap: 0.5rem; margin-top: 0.5rem;">
                                    <button type="button" id="confirm-add-q" class="btn btn-primary btn-sm" style="flex: 1;">Add</button>
                                    <button type="button" id="cancel-add-q" class="btn btn-secondary btn-sm">Cancel</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            this.elements.modalContent.innerHTML = contentHTML;
            this.elements.modalContainer.querySelector('.modal').style.maxWidth = '900px';
            this.bindModalEvents(quizId, tempQuestions);
        };

        this.elements.modalContainer.classList.remove('hidden');
        renderModal();
    },

    bindModalEvents(quizId, tempQuestions) {
        document.getElementById('closeModalBtn').onclick = () => {
            this.closeModal();
        };

        // --- Question Adding Logic ---
        const showAddBtn = document.getElementById('show-add-q-form');
        const formContainer = document.getElementById('add-q-form-container');
        const typeSelect = document.getElementById('new-q-type');
        const optionsContainer = document.getElementById('new-q-options-container');

        const renderOptionsInputs = (type) => {
            let html = '';
            if (type === 'mcq') {
                html = Array(4).fill(0).map((_, i) => `
                    <div style="display: flex; gap: 0.5rem; margin-bottom: 0.3rem;">
                        <input type="radio" name="new-correct" value="${i}" ${i === 0 ? 'checked' : ''}>
                        <input type="text" class="new-q-opt" placeholder="Option ${i + 1}">
                    </div>
                `).join('');
            } else if (type === 'tf') {
                html = `
                    <div style="display: flex; gap: 1rem; margin-bottom: 0.5rem;">
                        <label style="display: inline-flex; align-items: center; gap: 0.5rem; margin: 0; cursor: pointer;">
                            <input type="radio" name="new-correct" value="0" checked> True
                        </label>
                        <label style="display: inline-flex; align-items: center; gap: 0.5rem; margin: 0; cursor: pointer;">
                            <input type="radio" name="new-correct" value="1"> False
                        </label>
                    </div>
                `;
            } else if (type === 'fitb') {
                html = `<input type="text" id="new-q-answer" placeholder="Correct Answer">`;
            }
            optionsContainer.innerHTML = html;
        };

        showAddBtn.onclick = () => {
            renderOptionsInputs(typeSelect.value);
            formContainer.classList.remove('hidden');
            showAddBtn.classList.add('hidden');
        };

        document.getElementById('cancel-add-q').onclick = () => {
            formContainer.classList.add('hidden');
            showAddBtn.classList.remove('hidden');
            document.getElementById('new-q-text').value = '';
        };

        typeSelect.onchange = () => {
            if (!formContainer.classList.contains('hidden')) {
                renderOptionsInputs(typeSelect.value);
            }
        };

        document.getElementById('confirm-add-q').onclick = () => {
            const type = typeSelect.value;
            const text = document.getElementById('new-q-text').value.trim();
            if (!text) return alert('Enter question text');

            let questionObj = { type, text, options: [], correct: null };

            if (type === 'mcq') {
                const optInputs = document.querySelectorAll('.new-q-opt');
                const opts = Array.from(optInputs).map(i => i.value.trim());
                if (opts.some(o => !o)) return alert('Fill all options');
                questionObj.options = opts;
                questionObj.correct = parseInt(document.querySelector('input[name="new-correct"]:checked').value);
            } else if (type === 'tf') {
                questionObj.options = ['True', 'False'];
                questionObj.correct = parseInt(document.querySelector('input[name="new-correct"]:checked').value);
            } else if (type === 'fitb') {
                const ans = document.getElementById('new-q-answer').value.trim();
                if (!ans) return alert('Enter correct answer');
                questionObj.correct = ans; // String for FITB
                questionObj.options = [];
            }

            tempQuestions.push(questionObj);
            this.refreshModalQuestions(tempQuestions);

            // Reset form
            document.getElementById('new-q-text').value = '';
            document.getElementById('cancel-add-q').click();
        };

        // --- Save Quiz ---
        document.getElementById('quiz-form').onsubmit = (e) => {
            e.preventDefault();
            if (tempQuestions.length === 0) return alert('Add at least one question');

            const updatedQuiz = {
                id: quizId,
                title: document.getElementById('q-title').value,
                description: document.getElementById('q-desc').value,
                timer: parseInt(document.getElementById('q-timer').value),
                questions: tempQuestions
            };
            window.db.saveQuiz(updatedQuiz);
            this.showToast('Quiz saved!');
            this.closeModal();
            this.renderAdminDashboard();
        };

        this.bindQuestionDelete(tempQuestions);
    },

    refreshModalQuestions(tempQuestions) {
        document.getElementById('q-count').textContent = tempQuestions.length;
        document.getElementById('questions-list').innerHTML = this.renderQuestionsList(tempQuestions);
        this.bindQuestionDelete(tempQuestions);
    },

    bindQuestionDelete(tempQuestions) {
        this.elements.modalContent.querySelectorAll('.remove-question').forEach(btn => {
            btn.onclick = () => {
                tempQuestions.splice(parseInt(btn.dataset.index), 1);
                this.refreshModalQuestions(tempQuestions);
            };
        });
    },

    renderQuestionsList(questions) {
        if (!questions.length) return '<p class="text-muted" style="font-size: 0.85rem;">No questions yet.</p>';
        return questions.map((q, idx) => {
            let answerText = '';
            if (q.type === 'fitb') answerText = q.correct;
            else answerText = q.options[q.correct];

            return `
            <div style="padding: 0.75rem; background: rgba(255,255,255,0.03); border: 1px solid var(--glass-border); border-radius: 6px; margin-bottom: 0.5rem; display: flex; justify-content: space-between; align-items: flex-start;">
                <div style="font-size: 0.85rem;">
                    <span class="text-muted" style="font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.5px;">${q.type || 'MCQ'}</span><br>
                    <strong>${idx + 1}. ${q.text}</strong><br>
                    <small style="color: var(--success)">Correct: ${answerText}</small>
                </div>
                <button type="button" class="btn btn-icon remove-question" data-index="${idx}" style="color: var(--danger); padding: 0.2rem;">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            `;
        }).join('');
    },

    // --- QUIZ ENGINE ENTRY ---
    startQuiz(quizId) {
        if (window.QuizEngine) {
            window.QuizEngine.init(quizId);
        } else {
            this.showToast('Initializing quiz engine...', 'secondary');
        }
    },

    // --- LOGOUT ---
    handleLogout() {
        window.db.logout();
        this.state.currentUser = null;
        this.navigateTo('auth');
        this.showToast('Logged out successfully');
    },

    // --- UI HELPERS ---
    showToast(message, type = 'secondary') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        this.elements.toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(100%)';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    },

    showModal(contentHTML) {
        this.elements.modalContent.innerHTML = contentHTML;
        this.elements.modalContainer.classList.remove('hidden');
    },

    closeModal() {
        this.elements.modalContainer.classList.add('hidden');
        this.elements.modalContainer.querySelector('.modal').style.maxWidth = '';
        this.elements.modalContent.innerHTML = '';
    },
};

// Start the app
document.addEventListener('DOMContentLoaded', () => App.init());
window.App = App;
