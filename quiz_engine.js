/**
 * quiz_engine.js
 * Handles the quiz-taking phase.
 * Manages timer, question flow, and result calculation.
 */

const QuizEngine = {
    state: {
        quiz: null,
        currentQuestionIndex: 0,
        answers: [],
        timerInterval: null,
        timeLeft: 0, // seconds
    },

    init(quizId) {
        const quiz = window.db.getQuizById(quizId);
        if (!quiz || !quiz.questions.length) {
            window.App.showToast('Quiz not found or has no questions', 'danger');
            return;
        }

        this.state = {
            quiz: quiz,
            currentQuestionIndex: 0,
            answers: new Array(quiz.questions.length).fill(null),
            timeLeft: quiz.timer * 60,
            timerInterval: null
        };

        window.App.navigateTo('quiz');
        this.renderQuizFrame();
        this.startTimer();
    },

    startTimer() {
        if (this.state.timerInterval) clearInterval(this.state.timerInterval);

        const timerDisplay = document.getElementById('timer-display');

        this.state.timerInterval = setInterval(() => {
            if (this.state.timeLeft <= 0) {
                this.finishQuiz();
                return;
            }
            this.state.timeLeft--;
            const mins = Math.floor(this.state.timeLeft / 60);
            const secs = this.state.timeLeft % 60;
            timerDisplay.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;

            if (this.state.timeLeft < 30) {
                timerDisplay.style.color = 'var(--danger)';
            }
        }, 1000);
    },

    renderQuizFrame() {
        const container = document.getElementById('quiz-view');
        container.innerHTML = `
            <div class="quiz-container" style="max-width: 800px; margin: 0 auto;">
                <div class="quiz-header glass-card" style="margin-bottom: 2rem; display: flex; justify-content: space-between; align-items: center; padding: 1.5rem;">
                    <div>
                        <h2 id="quiz-title">${this.state.quiz.title}</h2>
                        <span class="text-muted" id="question-counter">Question 1 of ${this.state.quiz.questions.length}</span>
                    </div>
                    <div class="timer-box" style="text-align: right;">
                        <span class="text-muted" style="font-size: 0.8rem; display: block;">Time Remaining</span>
                        <strong id="timer-display" style="font-size: 1.5rem; color: var(--secondary);">--:--</strong>
                    </div>
                </div>

                <div id="question-card" class="glass-card fade-in">
                    <!-- Current question injected here -->
                </div>

                <div class="quiz-footer" style="margin-top: 2rem; display: flex; justify-content: space-between; align-items: center;">
                    <button class="btn btn-secondary" id="prev-btn">Previous</button>
                    <button class="btn btn-primary" id="next-btn">Next Question</button>
                    <button class="btn btn-success hidden" id="submit-quiz-btn">Submit Quiz</button>
                </div>
            </div>
        `;

        this.renderQuestion();

        document.getElementById('prev-btn').onclick = () => this.prevQuestion();
        document.getElementById('next-btn').onclick = () => this.nextQuestion();
        document.getElementById('submit-quiz-btn').onclick = () => {
            if (confirm('Are you sure you want to submit your answers?')) this.finishQuiz();
        };
    },

    renderQuestion() {
        const q = this.state.quiz.questions[this.state.currentQuestionIndex];
        const card = document.getElementById('question-card');
        const counter = document.getElementById('question-counter');

        counter.textContent = `Question ${this.state.currentQuestionIndex + 1} of ${this.state.quiz.questions.length}`;

        let contentHtml = `<h3 style="margin-bottom: 1.5rem;">${q.text}</h3>`;

        if (q.type === 'fitb') {
            const currentAns = this.state.answers[this.state.currentQuestionIndex] || '';
            contentHtml += `
                <div class="form-group">
                    <input type="text" 
                        value="${currentAns}" 
                        oninput="QuizEngine.handleInput(this.value)" 
                        placeholder="Type your answer here..."
                        style="font-size: 1.1rem; padding: 1rem; background: rgba(255,255,255,0.05); border: 1px solid var(--glass-border); width: 100%; border-radius: 8px; color: var(--text-main);">
                </div>
            `;
        } else {
            // MCQ or TF
            const currentAns = this.state.answers[this.state.currentQuestionIndex];
            contentHtml += `
            <div class="options-grid" style="display: grid; gap: 1rem;">
                ${q.options.map((opt, idx) => `
                    <div class="option-item ${currentAns === idx ? 'selected' : ''}" 
                         onclick="QuizEngine.selectOption(${idx})" 
                         style="padding: 1.25rem; background: ${currentAns === idx ? 'rgba(14, 165, 233, 0.15)' : 'rgba(255,255,255,0.05)'}; border: 1px solid ${currentAns === idx ? 'var(--secondary)' : 'var(--glass-border)'}; border-radius: 8px; cursor: pointer; transition: var(--transition);">
                        <strong>${String.fromCharCode(65 + idx)}.</strong> ${opt}
                    </div>
                `).join('')}
            </div>`;
        }

        card.innerHTML = contentHtml;

        // Update footer buttons
        document.getElementById('prev-btn').classList.toggle('hidden', this.state.currentQuestionIndex === 0);

        const isLast = this.state.currentQuestionIndex === this.state.quiz.questions.length - 1;
        document.getElementById('next-btn').classList.toggle('hidden', isLast);
        document.getElementById('submit-quiz-btn').classList.toggle('hidden', !isLast);
    },

    selectOption(idx) {
        this.state.answers[this.state.currentQuestionIndex] = idx;
        const options = document.querySelectorAll('.option-item');
        options.forEach((el, i) => {
            el.style.borderColor = (i === idx) ? 'var(--secondary)' : 'var(--glass-border)';
            el.style.background = (i === idx) ? 'rgba(14, 165, 233, 0.15)' : 'rgba(255,255,255,0.05)';
        });
    },

    handleInput(val) {
        this.state.answers[this.state.currentQuestionIndex] = val;
    },

    nextQuestion() {
        if (this.state.currentQuestionIndex < this.state.quiz.questions.length - 1) {
            this.state.currentQuestionIndex++;
            this.renderQuestion();
        }
    },

    prevQuestion() {
        if (this.state.currentQuestionIndex > 0) {
            this.state.currentQuestionIndex--;
            this.renderQuestion();
        }
    },

    finishQuiz() {
        clearInterval(this.state.timerInterval);

        let correctCount = 0;
        const detailedResults = [];

        this.state.quiz.questions.forEach((q, idx) => {
            const userAns = this.state.answers[idx];
            let isCorrect = false;

            if (q.type === 'fitb') {
                // Case insensitive string comparison
                if (userAns && typeof userAns === 'string' && userAns.trim().toLowerCase() === q.correct.trim().toLowerCase()) {
                    isCorrect = true;
                }
            } else {
                if (userAns === q.correct) {
                    isCorrect = true;
                }
            }

            if (isCorrect) correctCount++;

            detailedResults.push({
                question: q,
                userAnswer: userAns,
                isCorrect: isCorrect
            });
        });

        const percentage = Math.round((correctCount / this.state.quiz.questions.length) * 100);

        const resultData = {
            userId: window.App.state.currentUser.id,
            quizId: this.state.quiz.id,
            quizTitle: this.state.quiz.title,
            score: correctCount,
            totalQuestions: this.state.quiz.questions.length,
            percentage: percentage,
            details: detailedResults
        };

        window.db.saveResult(resultData);
        this.renderResult(resultData, detailedResults);
    },

    renderResult(result, details) {
        const container = document.getElementById('quiz-view');

        // Helper to format answer display
        const formatAns = (q, ans) => {
            if (ans === null || ans === undefined) return '<span class="text-muted">Skipped</span>';
            if (q.type === 'fitb') return ans;
            return q.options[ans];
        };

        const detailsHtml = details.map((d, i) => `
            <div style="border-bottom: 1px solid var(--glass-border); padding: 1rem 0; text-align: left;">
                <div style="display: flex; gap: 0.5rem; margin-bottom: 0.5rem;">
                    <span style="color: ${d.isCorrect ? 'var(--success)' : 'var(--danger)'}; font-size: 1.2rem;">
                        <i class="fas ${d.isCorrect ? 'fa-check' : 'fa-times'}"></i>
                    </span>
                    <strong>${i + 1}. ${d.question.text}</strong>
                </div>
                <div style="padding-left: 2rem; font-size: 0.9rem;">
                    <div style="margin-bottom: 0.2rem;">Your Answer: <span style="color: ${d.isCorrect ? 'var(--success)' : 'var(--danger)'}">${formatAns(d.question, d.userAnswer)}</span></div>
                    ${!d.isCorrect ? `<div class="text-muted">Correct Answer: <span style="color: var(--success)">${d.question.type === 'fitb' ? d.question.correct : d.question.options[d.question.correct]}</span></div>` : ''}
                </div>
            </div>
        `).join('');

        container.innerHTML = `
            <div class="result-container glass-card fade-in" style="max-width: 600px; margin: 2rem auto; text-align: center;">
                <div class="result-icon" style="font-size: 4rem; color: ${result.percentage >= 50 ? 'var(--success)' : 'var(--danger)'}; margin-bottom: 1rem;">
                    <i class="fas ${result.percentage >= 50 ? 'fa-check-circle' : 'fa-times-circle'}"></i>
                </div>
                <h2>Quiz Completed!</h2>
                
                <div class="score-display" style="margin-bottom: 2rem; padding: 1.5rem; background: rgba(0,0,0,0.2); border-radius: 12px; display: inline-block;">
                    <div style="font-size: 3rem; font-weight: 800; line-height: 1;">${result.percentage}%</div>
                    <div class="text-muted" style="margin-top: 0.5rem;">You scored ${result.score} / ${result.totalQuestions}</div>
                </div>

                <div style="text-align: left; margin-bottom: 2rem;">
                    <h4 style="margin-bottom: 1rem; border-bottom: 1px solid var(--glass-border); padding-bottom: 0.5rem;">Detailed Breakdown</h4>
                    <div style="max-height: 300px; overflow-y: auto; padding-right: 0.5rem;">
                        ${detailsHtml}
                    </div>
                </div>

                <div class="result-actions" style="display: flex; gap: 1rem;">
                    <button class="btn btn-primary" onclick="App.navigateTo('dashboard')" style="flex: 1; justify-content: center;">Back to Home</button>
                </div>
            </div>
        `;
    }
};

window.QuizEngine = QuizEngine;
