const { Pool } = require('pg');
const bcrypt = require('bcrypt');

const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'RecycleMate',
    password: '0127ctfp',
    port: 5433
});

const SALT_ROUNDS = 10;

async function hashExistingPasswords() {
    try {
        const result = await pool.query(`
            SELECT user_id, "password"
            FROM public."user"
        `);

        for (const user of result.rows) {
            const currentPassword = user.password;

            // Skip if already bcrypt hashed
            if (
                currentPassword &&
                (
                    currentPassword.startsWith('$2a$') ||
                    currentPassword.startsWith('$2b$') ||
                    currentPassword.startsWith('$2y$')
                )
            ) {
                console.log(`User ${user.user_id} already hashed. Skipped.`);
                continue;
            }

            const hashedPassword = await bcrypt.hash(currentPassword, SALT_ROUNDS);

            await pool.query(
                `UPDATE public."user"
                 SET "password" = $1
                 WHERE user_id = $2`,
                [hashedPassword, user.user_id]
            );

            console.log(`User ${user.user_id} password hashed.`);
        }

        console.log('All existing passwords have been hashed successfully.');
    } catch (error) {
        console.error('Hash migration error:', error);
    } finally {
        await pool.end();
    }
}

hashExistingPasswords();