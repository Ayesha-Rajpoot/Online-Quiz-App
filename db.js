/**
 * db.js
 * Database abstraction layer using localStorage.
 * Simulates a relational database for Users, Quizzes, and Results.
 */

const DB_KEYS = {
    USERS: 'quiz_users',
    QUIZZES: 'quiz_data',
    RESULTS: 'quiz_results',
    CURRENT_USER: 'quiz_current_session'
};

// Initialize DB with some sample data if empty
const initDB = () => {
    if (!localStorage.getItem(DB_KEYS.USERS)) {
        // Default admin account: admin / admin123
        const adminUser = {
            id: 'u_' + Date.now(),
            username: 'admin',
            password: 'admin123', // In a real app, this would be hashed
            role: 'admin'
        };
        localStorage.setItem(DB_KEYS.USERS, JSON.stringify([adminUser]));
    }
    if (!localStorage.getItem(DB_KEYS.QUIZZES)) {
        localStorage.setItem(DB_KEYS.QUIZZES, JSON.stringify([]));
    }
    if (!localStorage.getItem(DB_KEYS.RESULTS)) {
        localStorage.setItem(DB_KEYS.RESULTS, JSON.stringify([]));
    }
};

const db = {
    // --- AUTHENTICATION ---
    register: (username, password, role = 'user') => {
        const users = JSON.parse(localStorage.getItem(DB_KEYS.USERS));
        if (users.find(u => u.username === username)) {
            return { success: false, message: 'Username already exists' };
        }
        const newUser = { id: 'u_' + Date.now(), username, password, role };
        users.push(newUser);
        localStorage.setItem(DB_KEYS.USERS, JSON.stringify(users));
        return { success: true, user: newUser };
    },

    login: (username, password) => {
        const users = JSON.parse(localStorage.getItem(DB_KEYS.USERS));
        const user = users.find(u => u.username === username && u.password === password);
        if (user) {
            localStorage.setItem(DB_KEYS.CURRENT_USER, JSON.stringify(user));
            return { success: true, user };
        }
        return { success: false, message: 'Invalid credentials' };
    },

    logout: () => {
        localStorage.removeItem(DB_KEYS.CURRENT_USER);
    },

    getCurrentUser: () => {
        return JSON.parse(localStorage.getItem(DB_KEYS.CURRENT_USER));
    },

    // --- QUIZZES ---
    getAllQuizzes: () => {
        return JSON.parse(localStorage.getItem(DB_KEYS.QUIZZES));
    },

    getQuizById: (id) => {
        const quizzes = JSON.parse(localStorage.getItem(DB_KEYS.QUIZZES));
        return quizzes.find(q => q.id === id);
    },

    saveQuiz: (quizData) => {
        const quizzes = JSON.parse(localStorage.getItem(DB_KEYS.QUIZZES));
        if (quizData.id) {
            // Update
            const index = quizzes.findIndex(q => q.id === quizData.id);
            if (index !== -1) {
                quizzes[index] = { ...quizzes[index], ...quizData };
            }
        } else {
            // Create
            quizData.id = 'q_' + Date.now();
            quizData.createdAt = new Date().toISOString();
            quizzes.push(quizData);
        }
        localStorage.setItem(DB_KEYS.QUIZZES, JSON.stringify(quizzes));
        return quizData;
    },

    deleteQuiz: (id) => {
        let quizzes = JSON.parse(localStorage.getItem(DB_KEYS.QUIZZES));
        quizzes = quizzes.filter(q => q.id !== id);
        localStorage.setItem(DB_KEYS.QUIZZES, JSON.stringify(quizzes));
    },

    // --- RESULTS ---
    saveResult: (resultData) => {
        const results = JSON.parse(localStorage.getItem(DB_KEYS.RESULTS));
        resultData.id = 'r_' + Date.now();
        resultData.date = new Date().toISOString();
        results.push(resultData);
        localStorage.setItem(DB_KEYS.RESULTS, JSON.stringify(results));
        return resultData;
    },

    getResultsByUser: (userId) => {
        const results = JSON.parse(localStorage.getItem(DB_KEYS.RESULTS));
        return results.filter(r => r.userId === userId);
    }
};

// Initialize on load
initDB();
window.db = db; // Export to global scope
