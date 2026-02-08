// ========================================
// DATABASE INITIALIZATION SCRIPT
// Run this ONCE to create database and tables
// Using sqlite3 (no compilation needed)
// ========================================

const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');

console.log('========================================');
console.log('🗄️  INITIALIZING DATABASE');
console.log('========================================\n');

// Create database file
const db = new sqlite3.Database('registration.db', (err) => {
    if (err) {
        console.error('Error creating database:', err);
        process.exit(1);
    }
    console.log('✅ Database file created: registration.db\n');
});

console.log('📋 Creating tables...\n');

// Create tables
db.serialize(() => {
    // Registrations table
    db.run(`
        CREATE TABLE IF NOT EXISTS registrations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            firstName TEXT NOT NULL,
            lastName TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            dateOfBirth TEXT NOT NULL,
            country TEXT NOT NULL,
            ipAddress TEXT,
            userAgent TEXT,
            registeredAt DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `, (err) => {
        if (err) {
            console.error('Error creating registrations table:', err);
        } else {
            console.log('✅ Created table: registrations');
        }
    });

    // Admins table
    db.run(`
        CREATE TABLE IF NOT EXISTS admins (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            email TEXT,
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `, (err) => {
        if (err) {
            console.error('Error creating admins table:', err);
        } else {
            console.log('✅ Created table: admins');
        }
    });

    // Stats table
    db.run(`
        CREATE TABLE IF NOT EXISTS stats (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            totalVisitors INTEGER DEFAULT 0,
            totalRegistrations INTEGER DEFAULT 0,
            lastUpdated DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `, (err) => {
        if (err) {
            console.error('Error creating stats table:', err);
        } else {
            console.log('✅ Created table: stats');
        }
    });

    // Initialize stats
    db.run(`INSERT OR IGNORE INTO stats (id, totalVisitors, totalRegistrations) VALUES (1, 0, 0)`, (err) => {
        if (err) {
            console.error('Error initializing stats:', err);
        } else {
            console.log('✅ Initialized stats\n');
        }
    });

    // Create default admin
    console.log('👤 Creating default admin account...\n');

    const hashedPassword = bcrypt.hashSync('admin123', 10);

    db.run(`
        INSERT OR IGNORE INTO admins (username, password, email) 
        VALUES (?, ?, ?)
    `, ['admin', hashedPassword, 'admin@example.com'], function (err) {
        if (err) {
            console.log('ℹ️  Admin account already exists\n');
        } else if (this.changes > 0) {
            console.log('========================================');
            console.log('✅ DEFAULT ADMIN CREATED');
            console.log('========================================');
            console.log('Username: admin');
            console.log('Password: admin123');
            console.log('========================================\n');
            console.log('⚠️  IMPORTANT: Change this password after first login!\n');
        }

        console.log('========================================');
        console.log('🎉 DATABASE SETUP COMPLETE!');
        console.log('========================================');
        console.log('You can now run: npm start');
        console.log('========================================\n');

        db.close();
    });
});