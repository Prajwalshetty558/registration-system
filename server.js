// ========================================
// COMPLETE BACKEND SERVER WITH SQLITE
// Using sqlite3 (no compilation issues)
// ========================================

const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const session = require('express-session');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const PORT = 3000;

// Initialize SQLite database
const db = new sqlite3.Database('registration.db', (err) => {
    if (err) {
        console.error('Error opening database:', err);
        process.exit(1);
    }
});

// ========================================
// MIDDLEWARE
// ========================================

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Session configuration
app.use(session({
    secret: 'your-secret-key-change-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 24 * 60 * 60 * 1000,
        httpOnly: true,
        secure: false
    }
}));

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// ========================================
// HELPER FUNCTIONS
// ========================================

function trackVisitor(callback) {
    db.run(`
        UPDATE stats 
        SET totalVisitors = totalVisitors + 1,
            lastUpdated = CURRENT_TIMESTAMP
        WHERE id = 1
    `, callback);
}

function getStats(callback) {
    db.get('SELECT * FROM stats WHERE id = 1', (err, stats) => {
        if (err) return callback(err);

        db.get('SELECT COUNT(*) as count FROM registrations', (err, result) => {
            if (err) return callback(err);

            callback(null, {
                totalVisitors: stats ? stats.totalVisitors : 0,
                totalRegistrations: result.count
            });
        });
    });
}

function getTodayCount(callback) {
    db.get(`
        SELECT COUNT(*) as count 
        FROM registrations 
        WHERE DATE(registeredAt) = DATE('now')
    `, (err, result) => {
        callback(err, result ? result.count : 0);
    });
}

function getWeekCount(callback) {
    db.get(`
        SELECT COUNT(*) as count 
        FROM registrations 
        WHERE DATE(registeredAt) >= DATE('now', '-7 days')
    `, (err, result) => {
        callback(err, result ? result.count : 0);
    });
}

function getMonthCount(callback) {
    db.get(`
        SELECT COUNT(*) as count 
        FROM registrations 
        WHERE DATE(registeredAt) >= DATE('now', 'start of month')
    `, (err, result) => {
        callback(err, result ? result.count : 0);
    });
}

// ========================================
// MIDDLEWARE - AUTHENTICATION
// ========================================

function isAuthenticated(req, res, next) {
    if (req.session && req.session.adminId) {
        return next();
    }
    res.redirect('/admin-login.html');
}

// ========================================
// PUBLIC ROUTES
// ========================================

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.post('/api/track-visitor', (req, res) => {
    trackVisitor((err) => {
        if (err) {
            return res.status(500).json({ success: false, message: err.message });
        }

        getStats((err, stats) => {
            if (err) {
                return res.status(500).json({ success: false, message: err.message });
            }
            res.json({ success: true, ...stats });
        });
    });
});

app.get('/api/stats', (req, res) => {
    getStats((err, stats) => {
        if (err) {
            return res.status(500).json({ success: false, message: err.message });
        }
        res.json({ success: true, ...stats });
    });
});

app.post('/api/register', (req, res) => {
    const { firstName, lastName, email, dateOfBirth, country } = req.body;

    if (!firstName || !lastName || !email || !dateOfBirth || !country) {
        return res.status(400).json({
            success: false,
            message: 'All fields are required'
        });
    }

    // Check if email exists
    db.get('SELECT id FROM registrations WHERE email = ?', [email.toLowerCase()], (err, row) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Database error' });
        }

        if (row) {
            return res.status(400).json({
                success: false,
                message: 'This email is already registered'
            });
        }

        // Validate age
        const birthDate = new Date(dateOfBirth);
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
            age--;
        }

        if (age < 12) {
            return res.status(400).json({
                success: false,
                message: 'You must be at least 12 years old to register'
            });
        }

        // Insert registration
        db.run(`
            INSERT INTO registrations (firstName, lastName, email, dateOfBirth, country, ipAddress, userAgent)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [
            firstName.trim(),
            lastName.trim(),
            email.toLowerCase().trim(),
            dateOfBirth,
            country,
            req.ip || req.connection.remoteAddress,
            req.headers['user-agent']
        ], function (err) {
            if (err) {
                console.error('Registration error:', err);
                return res.status(500).json({
                    success: false,
                    message: 'Registration failed. Please try again.'
                });
            }

            res.status(201).json({
                success: true,
                message: 'Registration successful!',
                data: {
                    id: this.lastID,
                    firstName,
                    lastName,
                    email
                }
            });
        });
    });
});

// ========================================
// ADMIN ROUTES
// ========================================

app.get('/admin-login.html', (req, res) => {
    if (req.session && req.session.adminId) {
        return res.redirect('/admin-dashboard.html');
    }
    res.sendFile(path.join(__dirname, 'public', 'admin-login.html'));
});

app.post('/api/admin/login', (req, res) => {
    const { username, password } = req.body;

    console.log('\n========== LOGIN ATTEMPT ==========');
    console.log('Username:', username);

    if (!username || !password) {
        return res.status(400).json({
            success: false,
            message: 'Username and password are required'
        });
    }

    db.get('SELECT * FROM admins WHERE username = ?', [username], (err, admin) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({
                success: false,
                message: 'Login failed. Please try again.'
            });
        }

        if (!admin) {
            console.log('❌ Admin not found');
            return res.status(401).json({
                success: false,
                message: 'Invalid username or password'
            });
        }

        console.log('✅ Admin found:', admin.username);

        const isPasswordValid = bcrypt.compareSync(password, admin.password);

        if (!isPasswordValid) {
            console.log('❌ Password invalid');
            return res.status(401).json({
                success: false,
                message: 'Invalid username or password'
            });
        }

        console.log('✅ Password valid');

        req.session.adminId = admin.id;
        req.session.username = admin.username;

        req.session.save((err) => {
            if (err) {
                console.error('❌ Session save error:', err);
                return res.status(500).json({
                    success: false,
                    message: 'Login failed. Please try again.'
                });
            }

            console.log('✅ Session saved successfully');
            console.log('Session ID:', req.sessionID);
            console.log('==================================\n');

            res.json({
                success: true,
                message: 'Login successful'
            });
        });
    });
});

app.post('/api/admin/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({ success: false, message: 'Logout failed' });
        }
        res.json({ success: true, message: 'Logged out successfully' });
    });
});

app.get('/api/admin/check-auth', (req, res) => {
    if (req.session && req.session.adminId) {
        res.json({
            success: true,
            authenticated: true,
            username: req.session.username
        });
    } else {
        res.json({ success: true, authenticated: false });
    }
});

app.get('/admin-dashboard.html', isAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin-dashboard.html'));
});

app.get('/api/admin/registrations', isAuthenticated, (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 100;
    const offset = (page - 1) * limit;

    db.all(`
        SELECT * FROM registrations 
        ORDER BY registeredAt DESC 
        LIMIT ? OFFSET ?
    `, [limit, offset], (err, registrations) => {
        if (err) {
            return res.status(500).json({ success: false, message: err.message });
        }

        db.get('SELECT COUNT(*) as total FROM registrations', (err, result) => {
            if (err) {
                return res.status(500).json({ success: false, message: err.message });
            }

            res.json({
                success: true,
                data: registrations,
                pagination: {
                    total: result.total,
                    page,
                    pages: Math.ceil(result.total / limit)
                }
            });
        });
    });
});

app.get('/api/admin/dashboard-stats', isAuthenticated, (req, res) => {
    getStats((err, stats) => {
        if (err) {
            return res.status(500).json({ success: false, message: err.message });
        }

        getTodayCount((err, todayCount) => {
            if (err) todayCount = 0;

            getWeekCount((err, weekCount) => {
                if (err) weekCount = 0;

                getMonthCount((err, monthCount) => {
                    if (err) monthCount = 0;

                    db.all(`
                        SELECT country, COUNT(*) as count 
                        FROM registrations 
                        GROUP BY country 
                        ORDER BY count DESC 
                        LIMIT 10
                    `, (err, countryStats) => {
                        if (err) countryStats = [];

                        res.json({
                            success: true,
                            stats: {
                                totalVisitors: stats.totalVisitors,
                                totalRegistrations: stats.totalRegistrations,
                                todayRegistrations: todayCount,
                                weekRegistrations: weekCount,
                                monthRegistrations: monthCount,
                                countryDistribution: countryStats
                            }
                        });
                    });
                });
            });
        });
    });
});

app.delete('/api/admin/registration/:id', isAuthenticated, (req, res) => {
    db.run('DELETE FROM registrations WHERE id = ?', [req.params.id], function (err) {
        if (err) {
            return res.status(500).json({ success: false, message: err.message });
        }

        if (this.changes === 0) {
            return res.status(404).json({
                success: false,
                message: 'Registration not found'
            });
        }

        res.json({
            success: true,
            message: 'Registration deleted successfully'
        });
    });
});

app.get('/api/admin/export-csv', isAuthenticated, (req, res) => {
    db.all('SELECT * FROM registrations ORDER BY registeredAt DESC', (err, registrations) => {
        if (err) {
            return res.status(500).json({ success: false, message: err.message });
        }

        const headers = ['ID', 'First Name', 'Last Name', 'Email', 'Date of Birth', 'Country', 'Registered At', 'IP Address'];
        const csvRows = [headers.join(',')];

        registrations.forEach(reg => {
            const row = [
                reg.id,
                reg.firstName,
                reg.lastName,
                reg.email,
                reg.dateOfBirth,
                reg.country,
                reg.registeredAt,
                reg.ipAddress || 'N/A'
            ];
            csvRows.push(row.map(field => `"${field}"`).join(','));
        });

        const csv = csvRows.join('\n');

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename=registrations_${Date.now()}.csv`);
        res.send(csv);
    });
});

// ========================================
// START SERVER
// ========================================

app.listen(PORT, () => {
    console.log('');
    console.log('========================================');
    console.log('🚀 SERVER RUNNING SUCCESSFULLY!');
    console.log('========================================');
    console.log(`📍 Server URL: http://localhost:${PORT}`);
    console.log('');
    console.log('📝 Registration Form:');
    console.log(`   👉 http://localhost:${PORT}`);
    console.log('');
    console.log('🔐 Admin Access:');
    console.log(`   👉 http://localhost:${PORT}/admin-login.html`);
    console.log('');
    console.log('🔑 Admin Credentials:');
    console.log('   Username: admin');
    console.log('   Password: admin123');
    console.log('');
    console.log('========================================');
    console.log('✅ Database: registration.db (SQLite)');
    console.log('✅ Using sqlite3 (no compilation needed)');
    console.log('✅ All systems operational');
    console.log('========================================');
    console.log('');
});

process.on('SIGINT', () => {
    console.log('\n\n🛑 Shutting down server...');
    db.close((err) => {
        if (err) {
            console.error('Error closing database:', err);
        } else {
            console.log('✅ Database closed');
        }
        console.log('👋 Goodbye!\n');
        process.exit(0);
    });
});

