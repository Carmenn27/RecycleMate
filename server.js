console.log("RUNNING COMPLETE ECO REWARD SERVER - COMBINED VERSION");

const express = require("express");
const { Pool } = require("pg");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const multer = require("multer");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");

const app = express();

// ================================
// JWT SECRET
// ================================
const JWT_SECRET = "recyclemate_secret_key_2026_secure";
const SALT_ROUNDS = 10;

// ================================
// MIDDLEWARE
// ================================
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Serve frontend files
app.use(express.static(__dirname));

// Serve uploaded images
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ================================
// POSTGRESQL CONNECTION
// ================================
const pool = new Pool({
    user: "postgres",
    host: "localhost",
    database: "RecycleMate",
    password: "0127ctfp",
    port: 5433,
});

pool.connect()
    .then((client) => {
        console.log("PostgreSQL connected successfully");
        client.release();
    })
    .catch((err) => {
        console.error("PostgreSQL connection error:", err.message);
    });

// ================================
// MULTER IMAGE UPLOAD CONFIG
// ================================
const rewardUploadDir = path.join(__dirname, "uploads", "rewards");

if (!fs.existsSync(rewardUploadDir)) {
    fs.mkdirSync(rewardUploadDir, { recursive: true });
}

const rewardStorage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, rewardUploadDir);
    },
    filename: function (req, file, cb) {
        const ext = path.extname(file.originalname);
        const filename = "reward-" + Date.now() + ext;
        cb(null, filename);
    }
});

const uploadRewardImage = multer({
    storage: rewardStorage,
    fileFilter: function (req, file, cb) {
        const allowedTypes = ["image/jpeg", "image/png", "image/jpg", "image/webp"];

        if (!allowedTypes.includes(file.mimetype)) {
            return cb(new Error("Only JPG, PNG, and WEBP image files are allowed."));
        }

        cb(null, true);
    }
});

// ================================
// JWT VERIFY MIDDLEWARE
// ================================
function verifyToken(req, res, next) {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            success: false,
            message: "Access denied. No token provided."
        });
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token."
        });
    }
}

// Alias for compatibility
const authenticateToken = verifyToken;


function isBcryptHash(value) {
    return typeof value === "string" && (
        value.startsWith("$2a$") ||
        value.startsWith("$2b$") ||
        value.startsWith("$2y$")
    );
}

async function hashPassword(plainPassword) {
    return bcrypt.hash(String(plainPassword), SALT_ROUNDS);
}

async function verifyPassword(plainPassword, storedPassword) {
    if (!storedPassword) return false;

    if (isBcryptHash(storedPassword)) {
        return bcrypt.compare(String(plainPassword), storedPassword);
    }

    // Temporary fallback for old plain-text passwords during migration.
    return String(plainPassword) === String(storedPassword);
}

function getRole(req) {
    return String(req.user?.role || "").toLowerCase();
}

function isAdmin(req) {
    return getRole(req) === "admin";
}

function isCollector(req) {
    return getRole(req) === "collector";
}

function isUser(req) {
    return getRole(req) === "user";
}

// ================================
// PAGE ROUTES
// ================================
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "login.html"));
});

app.get("/login.html", (req, res) => {
    res.sendFile(path.join(__dirname, "login.html"));
});

app.get("/register.html", (req, res) => {
    res.sendFile(path.join(__dirname, "register.html"));
});

app.get("/dashboard.html", (req, res) => {
    res.sendFile(path.join(__dirname, "dashboard.html"));
});

app.get("/schedule.html", (req, res) => {
    res.sendFile(path.join(__dirname, "schedule.html"));
});

app.get("/reward.html", (req, res) => {
    res.sendFile(path.join(__dirname, "reward.html"));
});

app.get("/recyclecategory.html", (req, res) => {
    res.sendFile(path.join(__dirname, "recyclecategory.html"));
});

app.get("/history.html", (req, res) => {
    res.sendFile(path.join(__dirname, "history.html"));
});

app.get("/setting.html", (req, res) => {
    res.sendFile(path.join(__dirname, "setting.html"));
});

app.get("/admin_register.html", (req, res) => {
    res.sendFile(path.join(__dirname, "admin_register.html"));
});

app.get("/admin_usermngt.html", (req, res) => {
    res.sendFile(path.join(__dirname, "admin_usermngt.html"));
});

app.get("/admin_reward.html", (req, res) => {
    res.sendFile(path.join(__dirname, "admin_reward.html"));
});

app.get("/admin_logistic.html", (req, res) => {
    res.sendFile(path.join(__dirname, "admin_logistic.html"));
});

app.get("/admin_analytic.html", (req, res) => {
    res.sendFile(path.join(__dirname, "admin_analytic.html"));
});

app.get("/admin_activitylog.html", (req, res) => {
    res.sendFile(path.join(__dirname, "admin_activitylog.html"));
});

app.get("/collector_pickup.html", (req, res) => {
    res.sendFile(path.join(__dirname, "collector_pickup.html"));
});


// ================================
// TEST API
// ================================
app.get("/api/test", (req, res) => {
    res.json({
        success: true,
        message: "Backend is working"
    });
});

// ================================
// VERIFY TOKEN API
// ================================
app.post("/api/verify-token", (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        const token = authHeader && authHeader.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                success: false,
                valid: false,
                message: "No token provided"
            });
        }

        const decoded = jwt.verify(token, JWT_SECRET);

        return res.json({
            success: true,
            valid: true,
            user: decoded
        });

    } catch (err) {
        return res.status(401).json({
            success: false,
            valid: false,
            message: "Invalid or expired token"
        });
    }
});

// ================================
// GET CURRENT USER (ME)
// ================================
app.get("/api/me", verifyToken, async (req, res) => {
    try {
        const result = await pool.query(
            `
            SELECT
                user_id,
                full_name,
                email,
                "role",
                status,
                current_points
            FROM public."user"
            WHERE user_id = $1
            `,
            [req.user.userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        const user = result.rows[0];

        return res.json({
            success: true,
            user: {
                id: user.user_id,
                name: user.full_name,
                email: user.email,
                role: user.role,
                status: user.status,
                current_points: Number(user.current_points || 0)
            }
        });

    } catch (err) {
        console.error("Get current user error:", err);

        return res.status(500).json({
            success: false,
            message: "Server error",
            error: err.message
        });
    }
});

// ================================
// REGISTER API
// ================================
app.post("/api/register", async (req, res) => {
    try {
        const {
            full_name,
            email,
            password,
            phone_no,
            address,
            state,
            city,
            area
        } = req.body;

        if (
            !full_name ||
            !email ||
            !password ||
            !phone_no ||
            !address ||
            !state ||
            !city ||
            !area
        ) {
            return res.status(400).json({
                success: false,
                message: "Please fill in all required fields."
            });
        }

        const existingUser = await pool.query(
            `SELECT user_id FROM public."user" WHERE email = $1`,
            [email]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                success: false,
                message: "This email is already registered."
            });
        }

        const hashedPassword = await hashPassword(password);

        const result = await pool.query(
            `
            INSERT INTO public."user"
            (
                full_name,
                email,
                "password",
                phone_no,
                address,
                "role",
                status,
                current_points,
                vehicle_no,
                vehicle_type,
                state,
                city,
                area
            )
            VALUES
            (
                $1, $2, $3, $4, $5,
                $6, $7, $8, NULL, NULL,
                $9, $10, $11
            )
            RETURNING
                user_id,
                full_name,
                email,
                phone_no,
                address,
                "role",
                status,
                current_points,
                vehicle_no,
                vehicle_type,
                state,
                city,
                area,
                created_at
            `,
            [
                full_name,
                email,
                hashedPassword,
                phone_no,
                address,
                "user",
                "Active",
                0,
                state,
                city,
                area
            ]
        );

        return res.status(201).json({
            success: true,
            message: "Registration successful.",
            user: result.rows[0]
        });

    } catch (err) {
        console.error("Register error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Registration failed.",
            error: err.message
        });
    }
});

// ================================
// LOGIN API
// ================================
app.post("/api/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please enter email and password."
            });
        }

        const result = await pool.query(
            `
            SELECT
                user_id,
                full_name,
                email,
                "password",
                phone_no,
                address,
                "role",
                status,
                current_points,
                vehicle_no,
                vehicle_type,
                state,
                city,
                area,
                created_at
            FROM public."user"
            WHERE email = $1
            `,
            [email]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const user = result.rows[0];
        const passwordMatches = await verifyPassword(password, user.password);

        if (!passwordMatches) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // If this account still has an old plain-text password, upgrade it to bcrypt after successful login.
        if (!isBcryptHash(user.password)) {
            const upgradedHash = await hashPassword(password);
            await pool.query(
                `UPDATE public."user" SET "password" = $1 WHERE user_id = $2`,
                [upgradedHash, user.user_id]
            );
        }

        const token = jwt.sign(
            {
                userId: user.user_id,
                email: user.email,
                role: user.role,
                name: user.full_name
            },
            JWT_SECRET,
            { expiresIn: "24h" }
        );

        return res.json({
            success: true,
            message: "Login successful",
            token: token,
            user: {
                id: user.user_id,
                name: user.full_name,
                email: user.email,
                phone: user.phone_no,
                address: user.address,
                role: user.role,
                status: user.status,
                current_points: user.current_points,
                vehicle_no: user.vehicle_no,
                vehicle_type: user.vehicle_type,
                state: user.state,
                city: user.city,
                area: user.area
            }
        });

    } catch (err) {
        console.error("Login error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error",
            error: err.message
        });
    }
});

// ================================
// GET USER BY ID
// ================================
app.get("/api/users/:id", verifyToken, async (req, res) => {
    try {
        const userId = Number(req.params.id);
        const loggedInUserId = Number(req.user.userId);

        if (loggedInUserId !== userId && !isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. You can only access your own data."
            });
        }

        const result = await pool.query(
            `
            SELECT
                user_id,
                full_name,
                email,
                phone_no,
                address,
                "role",
                status,
                current_points,
                vehicle_no,
                vehicle_type,
                state,
                city,
                area,
                created_at
            FROM public."user"
            WHERE user_id = $1
            `,
            [userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        return res.json({
            success: true,
            user: result.rows[0]
        });

    } catch (err) {
        console.error("Get user error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot get user.",
            error: err.message
        });
    }
});

// ================================
// GET ALL USERS - ADMIN ONLY
// User Management page
// ================================
app.get("/api/users", verifyToken, async (req, res) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin only."
            });
        }

        const result = await pool.query(
            `
            SELECT
                u.user_id,
                u.full_name,
                u.email,
                u.phone_no,
                u.address,
                u."role",
                u.status,
                COALESCE(u.current_points, 0) AS current_points,
                u.vehicle_no,
                u.vehicle_type,
                u.state,
                u.city,
                u.area,
                u.created_at,
                COALESCE(pickup_kg.total_pickup_kg, 0) + COALESCE(dropoff_kg.total_dropoff_kg, 0) AS kg_recycled
            FROM public."user" u
            LEFT JOIN (
                SELECT
                    pr.user_id,
                    COALESCE(SUM(pi.actual_weight_kg), 0)::numeric(10,2) AS total_pickup_kg
                FROM public.pickup_request pr
                JOIN public.pickup_item pi
                    ON pr.pickup_request_id = pi.pickup_request_id
                WHERE pr.status = 'completed'
                GROUP BY pr.user_id
            ) pickup_kg
                ON u.user_id = pickup_kg.user_id
            LEFT JOIN (
                SELECT
                    re.user_id,
                    COALESCE(SUM(re.actual_weight_kg), 0)::numeric(10,2) AS total_dropoff_kg
                FROM public.recycling_entry re
                WHERE re.status = 'verified'
                AND re.entry_type = 'dropoff'
                GROUP BY re.user_id
            ) dropoff_kg
                ON u.user_id = dropoff_kg.user_id
            ORDER BY u.user_id DESC
            `
        );

        return res.json({
            success: true,
            users: result.rows
        });

    } catch (err) {
        console.error("Get users error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot get users.",
            error: err.message
        });
    }
});

// ================================
// CREATE USER - ADMIN ONLY
// User Management page
// ================================
app.post("/api/users", verifyToken, async (req, res) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin only."
            });
        }

        const {
            full_name,
            email,
            password,
            phone_no,
            address,
            role,
            status,
            current_points,
            vehicle_no,
            vehicle_type,
            state,
            city,
            area
        } = req.body;

        if (!full_name || !email || !password || !phone_no || !address || !role) {
            return res.status(400).json({
                success: false,
                message: "Full name, email, password, phone number, address, and role are required."
            });
        }

        if (String(password).length > 15) {
            return res.status(400).json({
                success: false,
                message: "Password must be 15 characters or less."
            });
        }

        const normalizedRole = String(role).toLowerCase();
        const hashedPassword = await hashPassword(password);

        const result = await pool.query(
            `
            INSERT INTO public."user"
            (
                full_name,
                email,
                "password",
                phone_no,
                address,
                "role",
                status,
                current_points,
                vehicle_no,
                vehicle_type,
                state,
                city,
                area
            )
            VALUES
            ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
            RETURNING
                user_id,
                full_name,
                email,
                phone_no,
                address,
                "role",
                status,
                current_points,
                vehicle_no,
                vehicle_type,
                state,
                city,
                area,
                created_at
            `,
            [
                full_name,
                email,
                hashedPassword,
                phone_no,
                address,
                normalizedRole,
                status || "Active",
                Number(current_points || 0),
                normalizedRole === "collector" ? vehicle_no : null,
                normalizedRole === "collector" ? (vehicle_type || "Van") : null,
                state || "Negeri Sembilan",
                city || "Seremban",
                area || "Seremban 2"
            ]
        );

        return res.status(201).json({
            success: true,
            message: "User created successfully.",
            user: result.rows[0]
        });

    } catch (err) {
        console.error("Create user error:", err);

        if (err.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "Email already exists."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Server error. Cannot create user.",
            error: err.message
        });
    }
});

// ================================
// UPDATE USER - ADMIN ONLY
// User Management page
// ================================
app.put("/api/users/:id", verifyToken, async (req, res) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin only."
            });
        }

        const userId = Number(req.params.id);
        const {
            full_name,
            email,
            password,
            phone_no,
            address,
            role,
            status,
            vehicle_no,
            vehicle_type,
            state,
            city,
            area
        } = req.body;

        if (!full_name || !email || !phone_no || !address || !role) {
            return res.status(400).json({
                success: false,
                message: "Full name, email, phone number, address, and role are required."
            });
        }

        if (password && String(password).length > 15) {
            return res.status(400).json({
                success: false,
                message: "Password must be 15 characters or less."
            });
        }

        const normalizedRole = String(role).toLowerCase();

        let result;

        if (password) {
            const hashedPassword = await hashPassword(password);

            result = await pool.query(
                `
                UPDATE public."user"
                SET
                    full_name = $1,
                    email = $2,
                    "password" = $3,
                    phone_no = $4,
                    address = $5,
                    "role" = $6,
                    status = $7,
                    vehicle_no = $8,
                    vehicle_type = $9,
                    state = $10,
                    city = $11,
                    area = $12
                WHERE user_id = $13
                RETURNING
                    user_id,
                    full_name,
                    email,
                    phone_no,
                    address,
                    "role",
                    status,
                    current_points,
                    vehicle_no,
                    vehicle_type,
                    state,
                    city,
                    area,
                    created_at
                `,
                [
                    full_name,
                    email,
                    hashedPassword,
                    phone_no,
                    address,
                    normalizedRole,
                    status || "Active",
                    normalizedRole === "collector" ? vehicle_no : null,
                    normalizedRole === "collector" ? (vehicle_type || "Van") : null,
                    state || "Negeri Sembilan",
                    city || "Seremban",
                    area || "Seremban 2",
                    userId
                ]
            );
        } else {
            result = await pool.query(
                `
                UPDATE public."user"
                SET
                    full_name = $1,
                    email = $2,
                    phone_no = $3,
                    address = $4,
                    "role" = $5,
                    status = $6,
                    vehicle_no = $7,
                    vehicle_type = $8,
                    state = $9,
                    city = $10,
                    area = $11
                WHERE user_id = $12
                RETURNING
                    user_id,
                    full_name,
                    email,
                    phone_no,
                    address,
                    "role",
                    status,
                    current_points,
                    vehicle_no,
                    vehicle_type,
                    state,
                    city,
                    area,
                    created_at
                `,
                [
                    full_name,
                    email,
                    phone_no,
                    address,
                    normalizedRole,
                    status || "Active",
                    normalizedRole === "collector" ? vehicle_no : null,
                    normalizedRole === "collector" ? (vehicle_type || "Van") : null,
                    state || "Negeri Sembilan",
                    city || "Seremban",
                    area || "Seremban 2",
                    userId
                ]
            );
        }

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        return res.json({
            success: true,
            message: "User updated successfully.",
            user: result.rows[0]
        });

    } catch (err) {
        console.error("Update user error:", err);

        if (err.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "Email already exists."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Server error. Cannot update user.",
            error: err.message
        });
    }
});


// ================================
// RESET USER PASSWORD - ADMIN ONLY
// Generates a temporary password, stores bcrypt hash, returns temp password once.
// ================================
app.patch("/api/users/:id/reset-password", verifyToken, async (req, res) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin only."
            });
        }

        const userId = Number(req.params.id);

        const userResult = await pool.query(
            `SELECT user_id, full_name, email FROM public."user" WHERE user_id = $1`,
            [userId]
        );

        if (userResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        const temporaryPassword = "RM" + Math.floor(100000 + Math.random() * 900000);
        const hashedPassword = await hashPassword(temporaryPassword);

        await pool.query(
            `UPDATE public."user" SET "password" = $1 WHERE user_id = $2`,
            [hashedPassword, userId]
        );

        return res.json({
            success: true,
            message: "Password reset successfully.",
            temporaryPassword,
            user: {
                user_id: userResult.rows[0].user_id,
                full_name: userResult.rows[0].full_name,
                email: userResult.rows[0].email
            }
        });

    } catch (err) {
        console.error("Reset password error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot reset password.",
            error: err.message
        });
    }
});

// ================================
// DELETE USER - ADMIN ONLY
// User Management page
// ================================
app.delete("/api/users/:id", verifyToken, async (req, res) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin only."
            });
        }

        const userId = Number(req.params.id);
        const loggedInUserId = Number(req.user.userId);

        if (userId === loggedInUserId) {
            return res.status(400).json({
                success: false,
                message: "You cannot delete your own admin account while logged in."
            });
        }

        const result = await pool.query(
            `
            DELETE FROM public."user"
            WHERE user_id = $1
            RETURNING user_id
            `,
            [userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        return res.json({
            success: true,
            message: "User deleted successfully."
        });

    } catch (err) {
        console.error("Delete user error:", err);

        return res.status(500).json({
            success: false,
            message: "Cannot delete this user because the account is linked to other system records. Set the status to Inactive instead.",
            error: err.message
        });
    }
});

// ================================
// WASTE CATEGORIES API
// ================================
app.get("/api/waste-categories", async (req, res) => {
    try {
        const result = await pool.query(
            `
            SELECT
                category_id,
                category_name,
                category_type,
                description,
                examples,
                eco_tip,
                reason,
                points_per_kg,
                icon
            FROM public.waste_category
            ORDER BY category_id ASC
            `
        );

        return res.json({
            success: true,
            categories: result.rows
        });

    } catch (err) {
        console.error("Get waste categories error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot get waste categories.",
            error: err.message
        });
    }
});

// ================================
// REWARDS API - USER
// ================================
app.get("/api/rewards", async (req, res) => {
    try {
        const result = await pool.query(
            `
            SELECT
                reward_id,
                reward_name,
                points_required,
                category,
                description,
                image_url,
                icon,
                external_link,
                promo_code,
                stock_quantity,
                status,
                valid_until,
                how_to_use,
                terms_conditions,
                address,
                created_at
            FROM public.reward
            WHERE LOWER(status) = 'active'
            AND stock_quantity > 0
            AND valid_until >= CURRENT_DATE
            ORDER BY reward_id ASC
            `
        );

        return res.json({
            success: true,
            rewards: result.rows
        });

    } catch (err) {
        console.error("Get rewards error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot get rewards.",
            error: err.message
        });
    }
});

// ================================
// REWARDS API - ADMIN
// admin_reward.html
// ================================
app.get("/api/admin/rewards", verifyToken, async (req, res) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin only."
            });
        }

        const result = await pool.query(
            `
            SELECT
                reward_id,
                reward_name,
                points_required,
                category,
                description,
                image_url,
                icon,
                external_link,
                promo_code,
                stock_quantity,
                status,
                valid_until,
                how_to_use,
                terms_conditions,
                address,
                created_at
            FROM public.reward
            ORDER BY reward_id DESC
            `
        );

        return res.json({
            success: true,
            rewards: result.rows
        });

    } catch (err) {
        console.error("Admin get rewards error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot load rewards.",
            error: err.message
        });
    }
});

app.post("/api/admin/rewards", verifyToken, async (req, res) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin only."
            });
        }

        const {
            reward_name,
            points_required,
            category,
            description,
            image_url,
            icon,
            external_link,
            promo_code,
            stock_quantity,
            status,
            valid_until,
            how_to_use,
            terms_conditions,
            address
        } = req.body;

        if (!reward_name || !points_required || !category || !valid_until || !how_to_use || !terms_conditions) {
            return res.status(400).json({
                success: false,
                message: "Please fill in all required reward fields."
            });
        }

        const result = await pool.query(
            `
            INSERT INTO public.reward
            (
                reward_name,
                points_required,
                category,
                description,
                image_url,
                icon,
                external_link,
                promo_code,
                stock_quantity,
                status,
                valid_until,
                how_to_use,
                terms_conditions,
                address
            )
            VALUES
            ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
            RETURNING *
            `,
            [
                reward_name,
                Number(points_required),
                category,
                description || null,
                image_url || null,
                icon || null,
                external_link || null,
                promo_code || null,
                Number(stock_quantity ?? 999),
                status || "active",
                valid_until,
                how_to_use,
                terms_conditions,
                address || null
            ]
        );

        return res.status(201).json({
            success: true,
            message: "Reward added successfully.",
            reward: result.rows[0]
        });

    } catch (err) {
        console.error("Admin add reward error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot add reward.",
            error: err.message
        });
    }
});

app.put("/api/admin/rewards/:id", verifyToken, async (req, res) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin only."
            });
        }

        const rewardId = Number(req.params.id);

        const {
            reward_name,
            points_required,
            category,
            description,
            image_url,
            icon,
            external_link,
            promo_code,
            stock_quantity,
            status,
            valid_until,
            how_to_use,
            terms_conditions,
            address
        } = req.body;

        if (!reward_name || !points_required || !category || !valid_until || !how_to_use || !terms_conditions) {
            return res.status(400).json({
                success: false,
                message: "Please fill in all required reward fields."
            });
        }

        const result = await pool.query(
            `
            UPDATE public.reward
            SET
                reward_name = $1,
                points_required = $2,
                category = $3,
                description = $4,
                image_url = $5,
                icon = $6,
                external_link = $7,
                promo_code = $8,
                stock_quantity = $9,
                status = $10,
                valid_until = $11,
                how_to_use = $12,
                terms_conditions = $13,
                address = $14
            WHERE reward_id = $15
            RETURNING *
            `,
            [
                reward_name,
                Number(points_required),
                category,
                description || null,
                image_url || null,
                icon || null,
                external_link || null,
                promo_code || null,
                Number(stock_quantity ?? 999),
                status || "active",
                valid_until,
                how_to_use,
                terms_conditions,
                address || null,
                rewardId
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Reward not found."
            });
        }

        return res.json({
            success: true,
            message: "Reward updated successfully.",
            reward: result.rows[0]
        });

    } catch (err) {
        console.error("Admin update reward error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot update reward.",
            error: err.message
        });
    }
});

app.delete("/api/admin/rewards/:id", verifyToken, async (req, res) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin only."
            });
        }

        const rewardId = Number(req.params.id);

        const redemptionCheck = await pool.query(
            `
            SELECT COUNT(*)::int AS total
            FROM public.redemption
            WHERE reward_id = $1
            `,
            [rewardId]
        );

        const hasRedemptionHistory = Number(redemptionCheck.rows[0]?.total || 0) > 0;

        if (hasRedemptionHistory) {
            const inactiveResult = await pool.query(
                `
                UPDATE public.reward
                SET status = 'inactive'
                WHERE reward_id = $1
                RETURNING *
                `,
                [rewardId]
            );

            if (inactiveResult.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Reward not found."
                });
            }

            return res.json({
                success: true,
                message: "Reward has redemption history, so it was set to inactive instead of deleted.",
                reward: inactiveResult.rows[0]
            });
        }

        const deleteResult = await pool.query(
            `
            DELETE FROM public.reward
            WHERE reward_id = $1
            RETURNING reward_id
            `,
            [rewardId]
        );

        if (deleteResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Reward not found."
            });
        }

        return res.json({
            success: true,
            message: "Reward deleted successfully."
        });

    } catch (err) {
        console.error("Admin delete reward error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot delete reward.",
            error: err.message
        });
    }
});

// ================================
// UPLOAD REWARD IMAGE API
// ================================
app.post("/api/upload-reward-image", verifyToken, uploadRewardImage.single("rewardImage"), (req, res) => {
    try {
        if (!isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin only."
            });
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "No image uploaded."
            });
        }

        return res.json({
            success: true,
            message: "Image uploaded successfully.",
            image_url: `/uploads/rewards/${req.file.filename}`
        });

    } catch (err) {
        console.error("Upload reward image error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot upload image.",
            error: err.message
        });
    }
});

// ================================
// HELPER: CATEGORY NAME MATCHING
// ================================
function getCategorySearchKeyword(categoryName) {
    const name = String(categoryName || "").toLowerCase();

    if (name.includes("paper")) return "%paper%";
    if (name.includes("plastic")) return "%plastic%";
    if (name.includes("metal")) return "%metal%";
    if (name.includes("glass")) return "%glass%";
    if (name.includes("electronic")) return "%electronic%";
    if (name.includes("appliance")) return "%appliance%";
    if (name.includes("furniture")) return "%furniture%";

    return `%${name}%`;
}

// ================================
// CREATE PICKUP REQUEST API
// ================================
app.post("/api/pickup-requests", verifyToken, async (req, res) => {
    const client = await pool.connect();

    try {
        const {
            user_id,
            pickup_date,
            time_slot,
            estimated_weight,
            pickup_address,
            pickup_state,
            pickup_city,
            pickup_area,
            postal_code,
            contact_no,
            notes,
            categories
        } = req.body;

        const loggedInUserId = Number(req.user.userId);
        const requestUserId = Number(user_id);

        if (loggedInUserId !== requestUserId && !isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. You can only create requests for yourself."
            });
        }

        if (
            !user_id ||
            !pickup_date ||
            !time_slot ||
            !estimated_weight ||
            !pickup_address ||
            !pickup_state ||
            !pickup_city ||
            !pickup_area ||
            !postal_code ||
            !contact_no ||
            !Array.isArray(categories) ||
            categories.length === 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Please fill in all pickup request fields."
            });
        }

        const pickupDateString = String(pickup_date).slice(0, 10);
        const pickupDateParts = pickupDateString.split("-").map(Number);

        if (
            pickupDateParts.length !== 3 ||
            pickupDateParts.some(Number.isNaN)
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid pickup date."
            });
        }

        const selectedPickupDate = new Date(
            pickupDateParts[0],
            pickupDateParts[1] - 1,
            pickupDateParts[2]
        );
        selectedPickupDate.setHours(0, 0, 0, 0);

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);

        const maxAllowedDate = new Date(today);
        maxAllowedDate.setDate(today.getDate() + 14);

        if (selectedPickupDate < tomorrow || selectedPickupDate > maxAllowedDate) {
            return res.status(400).json({
                success: false,
                message: "Pickup date must start from tomorrow and be within 14 days."
            });
        }

        await client.query("BEGIN");

        const requestResult = await client.query(
            `
            INSERT INTO public.pickup_request
            (
                user_id,
                pickup_date,
                time_slot,
                estimated_weight,
                pickup_address,
                pickup_state,
                pickup_city,
                pickup_area,
                postal_code,
                contact_no,
                notes,
                status
            )
            VALUES
            ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'pending')
            RETURNING pickup_request_id
            `,
            [
                requestUserId,
                pickup_date,
                time_slot,
                estimated_weight,
                pickup_address,
                pickup_state,
                pickup_city,
                pickup_area,
                postal_code,
                contact_no,
                notes || null
            ]
        );

        const pickupRequestId = requestResult.rows[0].pickup_request_id;

        for (const categoryName of categories) {
            const keyword = getCategorySearchKeyword(categoryName);

            const categoryResult = await client.query(
                `
                SELECT category_id
                FROM public.waste_category
                WHERE LOWER(category_name) LIKE LOWER($1)
                AND category_type = 'Collectable'
                ORDER BY category_id ASC
                LIMIT 1
                `,
                [keyword]
            );

            if (categoryResult.rows.length === 0) {
                await client.query("ROLLBACK");

                return res.status(400).json({
                    success: false,
                    message: `Waste category not found: ${categoryName}`
                });
            }

            const categoryId = categoryResult.rows[0].category_id;

            await client.query(
                `
                INSERT INTO public.pickup_item
                (
                    pickup_request_id,
                    category_id,
                    actual_weight_kg
                )
                VALUES
                ($1, $2, NULL)
                `,
                [pickupRequestId, categoryId]
            );
        }

        await client.query("COMMIT");

        return res.status(201).json({
            success: true,
            message: "Pickup request submitted successfully.",
            pickup_request_id: pickupRequestId
        });

    } catch (err) {
        await client.query("ROLLBACK");
        console.error("Create pickup request error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot create pickup request.",
            error: err.message
        });
    } finally {
        client.release();
    }
});

// ================================
// GET PICKUP REQUESTS FOR LOGGED-IN USER (NO PARAM)
// ================================
app.get("/api/pickup-requests", verifyToken, async (req, res) => {
    try {
        const userId = req.user.userId;

        const result = await pool.query(
            `
            SELECT
                pr.pickup_request_id,
                pr.user_id,
                TO_CHAR(pr.pickup_date, 'YYYY-MM-DD') AS pickup_date,
                pr.time_slot,
                pr.estimated_weight,
                pr.pickup_address,
                pr.pickup_state,
                pr.pickup_city,
                pr.pickup_area,
                pr.postal_code,
                pr.contact_no,
                pr.notes,
                pr.status,
                COALESCE(pr.points_earned, 0) AS points_earned,
                pr.cancellation_reason,
                pr.cancelled_at,
                pr.completed_at,
                pr.created_at,
                COALESCE(
                    JSON_AGG(
                        JSON_BUILD_OBJECT(
                            'pickup_item_id', pi.pickup_item_id,
                            'category_id', wc.category_id,
                            'category_name', wc.category_name,
                            'actual_weight_kg', pi.actual_weight_kg,
                            'points_per_kg', wc.points_per_kg,
                            'item_points',
                                CASE
                                    WHEN pr.status = 'completed'
                                    THEN ROUND(COALESCE(pi.actual_weight_kg, 0) * COALESCE(wc.points_per_kg, 0))::int
                                    ELSE 0
                                END
                        )
                    ) FILTER (WHERE pi.pickup_item_id IS NOT NULL),
                    '[]'
                ) AS items
            FROM public.pickup_request pr
            LEFT JOIN public.pickup_item pi
                ON pr.pickup_request_id = pi.pickup_request_id
            LEFT JOIN public.waste_category wc
                ON pi.category_id = wc.category_id
            WHERE pr.user_id = $1
            GROUP BY pr.pickup_request_id
            ORDER BY pr.created_at DESC
            `,
            [userId]
        );

        return res.json({
            success: true,
            requests: result.rows
        });

    } catch (err) {
        console.error("Get pickup requests error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot get pickup requests.",
            error: err.message
        });
    }
});

// ================================
// GET PICKUP REQUESTS BY USER ID
// ================================
app.get("/api/pickup-requests/:userId", verifyToken, async (req, res) => {
    try {
        const userId = Number(req.params.userId);
        const loggedInUserId = Number(req.user.userId);
        const role = String(req.user.role || "").toLowerCase();

        if (loggedInUserId !== userId && role !== "admin" && role !== "collector") {
            return res.status(403).json({
                success: false,
                message: "Access denied."
            });
        }

        const result = await pool.query(
            `
            SELECT
                pr.pickup_request_id,
                pr.user_id,
                TO_CHAR(pr.pickup_date, 'YYYY-MM-DD') AS pickup_date,
                pr.time_slot,
                pr.estimated_weight,
                pr.pickup_address,
                pr.pickup_state,
                pr.pickup_city,
                pr.pickup_area,
                pr.postal_code,
                pr.contact_no,
                pr.notes,
                pr.status,
                COALESCE(pr.points_earned, 0) AS points_earned,
                pr.cancellation_reason,
                pr.cancelled_at,
                pr.completed_at,
                pr.created_at,
                COALESCE(
                    JSON_AGG(
                        JSON_BUILD_OBJECT(
                            'pickup_item_id', pi.pickup_item_id,
                            'category_id', wc.category_id,
                            'category_name', wc.category_name,
                            'actual_weight_kg', pi.actual_weight_kg,
                            'points_per_kg', wc.points_per_kg,
                            'item_points',
                                CASE
                                    WHEN pr.status = 'completed'
                                    THEN ROUND(COALESCE(pi.actual_weight_kg, 0) * COALESCE(wc.points_per_kg, 0))::int
                                    ELSE 0
                                END
                        )
                    ) FILTER (WHERE pi.pickup_item_id IS NOT NULL),
                    '[]'
                ) AS items
            FROM public.pickup_request pr
            LEFT JOIN public.pickup_item pi
                ON pr.pickup_request_id = pi.pickup_request_id
            LEFT JOIN public.waste_category wc
                ON pi.category_id = wc.category_id
            WHERE pr.user_id = $1
            GROUP BY pr.pickup_request_id
            ORDER BY pr.created_at DESC
            `,
            [userId]
        );

        return res.json({
            success: true,
            requests: result.rows
        });

    } catch (err) {
        console.error("Get pickup requests by user error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot get pickup requests.",
            error: err.message
        });
    }
});

// ================================
// GET TOTAL PICKUP POINTS FOR USER
// ================================
app.get("/api/pickup-points/:userId", verifyToken, async (req, res) => {
    try {
        const userId = Number(req.params.userId);
        const loggedInUserId = Number(req.user.userId);
        const role = String(req.user.role || "").toLowerCase();

        if (loggedInUserId !== userId && role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Access denied."
            });
        }

        const result = await pool.query(
            `
            SELECT
                COALESCE(SUM(points_earned), 0)::int AS total_points_earned,
                COUNT(*) FILTER (WHERE status = 'completed')::int AS completed_pickups,
                COUNT(*)::int AS total_pickup_requests
            FROM public.pickup_request
            WHERE user_id = $1
            `,
            [userId]
        );

        return res.json({
            success: true,
            total_points_earned: result.rows[0].total_points_earned,
            completed_pickups: result.rows[0].completed_pickups,
            total_pickup_requests: result.rows[0].total_pickup_requests
        });

    } catch (err) {
        console.error("Get pickup points error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot get pickup points.",
            error: err.message
        });
    }
});

// ================================
// CANCEL PICKUP REQUEST
// ================================
app.patch("/api/pickup-requests/:id/cancel", verifyToken, async (req, res) => {
    try {
        const pickupRequestId = req.params.id;
        const { user_id, cancellation_reason } = req.body;

        if (!user_id) {
            return res.status(400).json({
                success: false,
                message: "Missing user_id."
            });
        }

        const loggedInUserId = Number(req.user.userId);
        const requestUserId = Number(user_id);

        if (loggedInUserId !== requestUserId && !isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Access denied."
            });
        }

        const result = await pool.query(
            `
            UPDATE public.pickup_request
            SET
                status = 'cancelled',
                cancellation_reason = $1,
                cancelled_at = CURRENT_TIMESTAMP
            WHERE pickup_request_id = $2
            AND user_id = $3
            AND status IN ('pending', 'in progress')
            RETURNING *
            `,
            [
                cancellation_reason || "Cancelled by user.",
                pickupRequestId,
                requestUserId
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Pickup request not found or cannot be cancelled."
            });
        }

        return res.json({
            success: true,
            message: "Pickup request cancelled successfully.",
            request: result.rows[0]
        });

    } catch (err) {
        console.error("Cancel pickup request error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot cancel pickup request.",
            error: err.message
        });
    }
});

// ================================
// ADMIN / COLLECTOR VIEW ALL PICKUP REQUESTS
// ================================
app.get("/api/admin/pickup-requests", verifyToken, async (req, res) => {
    try {
        if (!isAdmin(req) && !isCollector(req)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin or Collector only."
            });
        }

        const result = await pool.query(
            `
            SELECT
                pr.pickup_request_id,
                pr.user_id,
                u.full_name,
                u.email,
                TO_CHAR(pr.pickup_date, 'YYYY-MM-DD') AS pickup_date,
                pr.time_slot,
                pr.estimated_weight,
                pr.pickup_address,
                pr.pickup_state,
                pr.pickup_city,
                pr.pickup_area,
                pr.postal_code,
                pr.contact_no,
                pr.notes,
                pr.status,
                pr.cancellation_reason,
                pr.cancelled_at,
                pr.completed_at,
                pr.created_at,
                COALESCE(pr.points_earned, 0) AS points_earned,
                COALESCE(
                    JSON_AGG(
                        JSON_BUILD_OBJECT(
                            'pickup_item_id', pi.pickup_item_id,
                            'category_id', wc.category_id,
                            'category_name', wc.category_name,
                            'actual_weight_kg', pi.actual_weight_kg
                        )
                    ) FILTER (WHERE pi.pickup_item_id IS NOT NULL),
                    '[]'
                ) AS items
            FROM public.pickup_request pr
            JOIN public."user" u
                ON pr.user_id = u.user_id
            LEFT JOIN public.pickup_item pi
                ON pr.pickup_request_id = pi.pickup_request_id
            LEFT JOIN public.waste_category wc
                ON pi.category_id = wc.category_id
            GROUP BY pr.pickup_request_id, u.full_name, u.email
            ORDER BY pr.created_at DESC
            `
        );

        return res.json({
            success: true,
            requests: result.rows
        });

    } catch (err) {
        console.error("Get admin pickup requests error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot get pickup requests.",
            error: err.message
        });
    }
});

// ================================
// COLLECTOR TASKS API
// ================================
app.get("/api/collector/tasks/:collectorId", verifyToken, async (req, res) => {
    try {
        const collectorId = Number(req.params.collectorId);
        const loggedInUserId = Number(req.user.userId);

        if (!isCollector(req) && !isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Collector or Admin only."
            });
        }

        if (isCollector(req) && loggedInUserId !== collectorId) {
            return res.status(403).json({
                success: false,
                message: "Access denied. You can only view your own assigned tasks."
            });
        }

        const result = await pool.query(
            `
            SELECT
                ct.collector_task_id,
                ct.pickup_request_id,
                ct.collector_id,
                ct.assigned_by,

                CASE
                    WHEN ct.task_status = 'in progress' THEN 'in_progress'
                    ELSE ct.task_status
                END AS task_status,

                ct.assigned_at,
                ct.started_at,
                ct.completed_at,
                ct.cancelled_at,

                pr.user_id AS customer_id,
                customer.full_name AS customer_name,
                customer.email AS customer_email,
                customer.phone_no AS customer_phone,

                TO_CHAR(pr.pickup_date, 'YYYY-MM-DD') AS pickup_date,
                pr.time_slot,
                pr.estimated_weight,
                pr.pickup_address,
                pr.pickup_state,
                pr.pickup_city,
                pr.pickup_area,
                pr.postal_code,
                pr.contact_no,
                pr.notes,
                pr.status AS pickup_status,
                pr.cancellation_reason,
                pr.created_at AS pickup_created_at,

                COALESCE(
                    JSON_AGG(
                        JSON_BUILD_OBJECT(
                            'pickup_item_id', pi.pickup_item_id,
                            'category_id', wc.category_id,
                            'category_name', wc.category_name,
                            'actual_weight_kg', pi.actual_weight_kg,
                            'points_per_kg', wc.points_per_kg
                        )
                    ) FILTER (WHERE pi.pickup_item_id IS NOT NULL),
                    '[]'
                ) AS items

            FROM public.collector_task ct
            JOIN public.pickup_request pr
                ON ct.pickup_request_id = pr.pickup_request_id
            JOIN public."user" customer
                ON pr.user_id = customer.user_id
            LEFT JOIN public.pickup_item pi
                ON pr.pickup_request_id = pi.pickup_request_id
            LEFT JOIN public.waste_category wc
                ON pi.category_id = wc.category_id
            WHERE ct.collector_id = $1
            GROUP BY
                ct.collector_task_id,
                pr.pickup_request_id,
                customer.user_id,
                customer.full_name,
                customer.email,
                customer.phone_no
            ORDER BY
                CASE ct.task_status
                    WHEN 'in progress' THEN 1
                    WHEN 'assigned' THEN 2
                    WHEN 'completed' THEN 3
                    WHEN 'cancelled' THEN 4
                    ELSE 5
                END,
                pr.pickup_date ASC,
                ct.assigned_at ASC
            `,
            [collectorId]
        );

        return res.json({
            success: true,
            tasks: result.rows
        });

    } catch (err) {
        console.error("Get collector tasks error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot get collector tasks.",
            error: err.message
        });
    }
});

// ================================
// START COLLECTOR TASK
// ================================
app.patch("/api/collector/tasks/:taskId/start", verifyToken, async (req, res) => {
    const client = await pool.connect();

    try {
        const taskId = req.params.taskId;

        if (!isCollector(req) && !isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Collector or Admin only."
            });
        }

        await client.query("BEGIN");

        const taskResult = await client.query(
            `
            UPDATE public.collector_task
            SET
                task_status = 'in progress',
                started_at = CURRENT_TIMESTAMP
            WHERE collector_task_id = $1
            AND task_status = 'assigned'
            RETURNING *
            `,
            [taskId]
        );

        if (taskResult.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                success: false,
                message: "Task not found or cannot be started."
            });
        }

        const pickupRequestId = taskResult.rows[0].pickup_request_id;

        await client.query(
            `
            UPDATE public.pickup_request
            SET status = 'in progress'
            WHERE pickup_request_id = $1
            AND status = 'pending'
            `,
            [pickupRequestId]
        );

        await client.query("COMMIT");

        return res.json({
            success: true,
            message: "Task started successfully.",
            task: taskResult.rows[0]
        });

    } catch (err) {
        await client.query("ROLLBACK");
        console.error("Start collector task error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot start task.",
            error: err.message
        });
    } finally {
        client.release();
    }
});

// ================================
// COMPLETE COLLECTOR TASK (WITH POINTS CALCULATION)
// ================================
app.patch("/api/collector/tasks/:taskId/complete", verifyToken, async (req, res) => {
    const client = await pool.connect();

    try {
        const taskId = req.params.taskId;

        if (!isCollector(req) && !isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Collector or Admin only."
            });
        }

        await client.query("BEGIN");

        const taskResult = await client.query(
            `
            SELECT ct.*, pr.user_id
            FROM public.collector_task ct
            JOIN public.pickup_request pr ON ct.pickup_request_id = pr.pickup_request_id
            WHERE ct.collector_task_id = $1
            AND ct.task_status IN ('assigned', 'in progress')
            `,
            [taskId]
        );

        if (taskResult.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                success: false,
                message: "Task not found or cannot be completed."
            });
        }

        const task = taskResult.rows[0];
        const pickupRequestId = task.pickup_request_id;
        const customerId = task.user_id;

        const pointsResult = await client.query(
            `
            SELECT 
                COALESCE(SUM(pi.actual_weight_kg * wc.points_per_kg), 0) as total_points
            FROM public.pickup_item pi
            JOIN public.waste_category wc ON pi.category_id = wc.category_id
            WHERE pi.pickup_request_id = $1
            AND pi.actual_weight_kg IS NOT NULL
            AND pi.actual_weight_kg > 0
            `,
            [pickupRequestId]
        );

        const totalPoints = Math.round(parseFloat(pointsResult.rows[0].total_points));

        console.log(`Calculated ${totalPoints} points for pickup request ${pickupRequestId}`);

        await client.query(
            `
            UPDATE public.collector_task
            SET
                task_status = 'completed',
                completed_at = CURRENT_TIMESTAMP
            WHERE collector_task_id = $1
            `,
            [taskId]
        );

        await client.query(
            `
            UPDATE public.pickup_request
            SET
                status = 'completed',
                completed_at = CURRENT_TIMESTAMP,
                points_earned = $1
            WHERE pickup_request_id = $2
            `,
            [totalPoints, pickupRequestId]
        );

        await client.query(
            `
            UPDATE public."user"
            SET current_points = current_points + $1
            WHERE user_id = $2
            `,
            [totalPoints, customerId]
        );

        await client.query("COMMIT");

        return res.json({
            success: true,
            message: "Task completed successfully.",
            points_earned: totalPoints,
            task: taskResult.rows[0]
        });

    } catch (err) {
        await client.query("ROLLBACK");
        console.error("Complete collector task error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot complete task.",
            error: err.message
        });
    } finally {
        client.release();
    }
});

// ================================
// CANCEL COLLECTOR TASK
// ================================
app.patch("/api/collector/tasks/:taskId/cancel", verifyToken, async (req, res) => {
    const client = await pool.connect();

    try {
        const taskId = req.params.taskId;
        const { cancellation_reason } = req.body;

        if (!isCollector(req) && !isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Collector or Admin only."
            });
        }

        await client.query("BEGIN");

        const taskResult = await client.query(
            `
            UPDATE public.collector_task
            SET
                task_status = 'cancelled',
                cancelled_at = CURRENT_TIMESTAMP
            WHERE collector_task_id = $1
            AND task_status IN ('assigned', 'in progress')
            RETURNING *
            `,
            [taskId]
        );

        if (taskResult.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                success: false,
                message: "Task not found or cannot be cancelled."
            });
        }

        const pickupRequestId = taskResult.rows[0].pickup_request_id;

        await client.query(
            `
            UPDATE public.pickup_request
            SET
                status = 'cancelled',
                cancellation_reason = $1,
                cancelled_at = CURRENT_TIMESTAMP
            WHERE pickup_request_id = $2
            `,
            [
                cancellation_reason || "Cancelled by collector.",
                pickupRequestId
            ]
        );

        await client.query("COMMIT");

        return res.json({
            success: true,
            message: "Task cancelled successfully.",
            task: taskResult.rows[0]
        });

    } catch (err) {
        await client.query("ROLLBACK");
        console.error("Cancel collector task error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot cancel task.",
            error: err.message
        });
    } finally {
        client.release();
    }
});

// ================================
// UPDATE PICKUP REQUEST STATUS
// ================================
app.patch("/api/pickup-requests/:id/status", verifyToken, async (req, res) => {
    try {
        const pickupRequestId = req.params.id;
        const { status } = req.body;

        if (!isCollector(req) && !isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Collector or Admin only."
            });
        }

        let dbStatus = String(status || "").toLowerCase().trim();

        if (dbStatus === "in_progress" || dbStatus === "in-progress") {
            dbStatus = "in progress";
        }

        if (!["pending", "in progress", "cancelled", "completed"].includes(dbStatus)) {
            return res.status(400).json({
                success: false,
                message: "Invalid pickup request status."
            });
        }

        const result = await pool.query(
            `
            UPDATE public.pickup_request
            SET
                status = $1,
                completed_at = CASE WHEN $1 = 'completed' THEN CURRENT_TIMESTAMP ELSE completed_at END,
                cancelled_at = CASE WHEN $1 = 'cancelled' THEN CURRENT_TIMESTAMP ELSE cancelled_at END
            WHERE pickup_request_id = $2
            RETURNING *
            `,
            [dbStatus, pickupRequestId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Pickup request not found."
            });
        }

        return res.json({
            success: true,
            message: "Pickup request status updated.",
            request: result.rows[0]
        });

    } catch (err) {
        console.error("Update pickup request status error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot update pickup request status.",
            error: err.message
        });
    }
});

// ================================
// UPDATE ACTUAL WEIGHT
// ================================
app.patch("/api/pickup-items/:pickupItemId/weight", verifyToken, async (req, res) => {
    try {
        if (!isCollector(req) && !isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Collector or Admin only."
            });
        }

        const pickupItemId = req.params.pickupItemId;
        const { actual_weight_kg } = req.body;

        if (actual_weight_kg === undefined || actual_weight_kg === null || Number(actual_weight_kg) < 0) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid actual weight."
            });
        }

        const result = await pool.query(
            `
            UPDATE public.pickup_item
            SET actual_weight_kg = $1
            WHERE pickup_item_id = $2
            RETURNING *
            `,
            [Number(actual_weight_kg), pickupItemId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Pickup item not found."
            });
        }

        return res.json({
            success: true,
            message: "Actual weight updated successfully.",
            item: result.rows[0]
        });

    } catch (err) {
        console.error("Update actual weight error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot update actual weight.",
            error: err.message
        });
    }
});

// ================================
// UPDATE USER POINTS
// ================================
app.patch("/api/users/:id/points", verifyToken, async (req, res) => {
    try {
        const userId = req.params.id;
        const { points_to_add } = req.body;

        if (!isAdmin(req) && !isCollector(req)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin or Collector only."
            });
        }

        if (!points_to_add || isNaN(points_to_add)) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid points to add."
            });
        }

        const result = await pool.query(
            `
            UPDATE public."user"
            SET current_points = current_points + $1
            WHERE user_id = $2
            RETURNING user_id, full_name, current_points
            `,
            [Number(points_to_add), userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        return res.json({
            success: true,
            message: `Added ${points_to_add} points to user.`,
            user: result.rows[0]
        });

    } catch (err) {
        console.error("Update user points error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot update points.",
            error: err.message
        });
    }
});

// ================================
// DIRECTLY UPDATE USER POINTS (FOR TESTING/FIXING)
// ================================
app.post("/api/user/set-points/:userId", verifyToken, async (req, res) => {
    try {
        const userId = Number(req.params.userId);
        const loggedInUserId = Number(req.user.userId);
        const { points } = req.body;

        if (loggedInUserId !== userId && !isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. You can only update your own points."
            });
        }

        if (points === undefined || isNaN(points)) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid points value."
            });
        }

        const result = await pool.query(
            `
            UPDATE public."user"
            SET current_points = $1
            WHERE user_id = $2
            RETURNING user_id, full_name, current_points
            `,
            [Number(points), userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        return res.json({
            success: true,
            message: "Points updated successfully.",
            user: result.rows[0]
        });

    } catch (err) {
        console.error("Set points error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot update points.",
            error: err.message
        });
    }
});

// ================================
// RECYCLING ENTRY API (Capture Proof)
// ================================

app.get("/api/recycling/entries/:userId", verifyToken, async (req, res) => {
    try {
        const userId = req.params.userId;

        if (req.user.userId != userId && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: "Access denied."
            });
        }

        const result = await pool.query(
            `SELECT 
                re.*,
                wc.category_name as waste_category_name
             FROM public.recycling_entry re
             LEFT JOIN public.waste_category wc ON re.category_id = wc.category_id
             WHERE re.user_id = $1 
             ORDER BY re.created_at DESC`,
            [userId]
        );

        console.log(`Found ${result.rows.length} entries for user ${userId}`);

        return res.json({
            success: true,
            entries: result.rows
        });

    } catch (err) {
        console.error("Get recycling entries error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot get entries.",
            error: err.message
        });
    }
});

app.get("/api/recycling/today-count/:userId", verifyToken, async (req, res) => {
    try {
        const userId = req.params.userId;

        if (req.user.userId != userId && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: "Access denied."
            });
        }

        const result = await pool.query(
            `SELECT COUNT(*) as count 
             FROM public.recycling_entry 
             WHERE user_id = $1 
             AND entry_type = 'snapthrow' 
             AND status = 'verified' 
             AND DATE(created_at) = CURRENT_DATE`,
            [userId]
        );

        return res.json({
            success: true,
            count: parseInt(result.rows[0].count)
        });

    } catch (err) {
        console.error("Get today's snap count error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error.",
            error: err.message
        });
    }
});

app.post("/api/recycling/entry", verifyToken, async (req, res) => {
    try {
        const {
            user_id,
            entry_type,
            item_type,
            category_name,
            photo_1_url,
            photo_2_url,
            dropoff_location,
            notes,
            points_earned
        } = req.body;

        if (req.user.userId != user_id && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: "Access denied."
            });
        }

        let category_id = null;
        if (category_name) {
            const categoryResult = await pool.query(
                `SELECT category_id FROM public.waste_category WHERE category_name ILIKE $1`,
                [`%${category_name}%`]
            );
            if (categoryResult.rows.length > 0) {
                category_id = categoryResult.rows[0].category_id;
            }
        }

        const result = await pool.query(
            `INSERT INTO public.recycling_entry 
             (user_id, entry_type, item_type, category_id, photo_1_url, photo_2_url, dropoff_location, notes, points_earned, status, created_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, CURRENT_TIMESTAMP)
             RETURNING *`,
            [user_id, entry_type, item_type, category_id, photo_1_url, photo_2_url, dropoff_location, notes, points_earned || 0, 'pending']
        );

        console.log(`Created new ${entry_type} entry for user ${user_id}`);

        return res.status(201).json({
            success: true,
            message: "Entry created successfully.",
            entry: result.rows[0]
        });

    } catch (err) {
        console.error("Create recycling entry error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot create entry.",
            error: err.message
        });
    }
});

app.patch("/api/recycling/entry/:id/verify", verifyToken, async (req, res) => {
    const client = await pool.connect();

    try {
        const entryId = req.params.id;
        const { actual_weight_kg, points_awarded, admin_notes } = req.body;

        if (req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin only."
            });
        }

        await client.query("BEGIN");

        const entryResult = await client.query(
            `SELECT * FROM public.recycling_entry WHERE recycling_entry_id = $1`,
            [entryId]
        );

        if (entryResult.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                success: false,
                message: "Entry not found."
            });
        }

        const entry = entryResult.rows[0];
        const finalPoints = points_awarded || entry.points_earned;

        await client.query(
            `UPDATE public.recycling_entry
             SET actual_weight_kg = COALESCE($1, actual_weight_kg),
                 points_earned = $2,
                 status = 'verified',
                 verified_by = $3,
                 verified_at = CURRENT_TIMESTAMP,
                 notes = COALESCE($4, notes)
             WHERE recycling_entry_id = $5`,
            [actual_weight_kg || entry.actual_weight_kg, finalPoints, req.user.userId, admin_notes || null, entryId]
        );

        await client.query(
            `UPDATE public."user"
             SET current_points = current_points + $1
             WHERE user_id = $2`,
            [finalPoints, entry.user_id]
        );

        await client.query("COMMIT");

        return res.json({
            success: true,
            message: "Entry verified and points awarded.",
            points_awarded: finalPoints
        });

    } catch (err) {
        await client.query("ROLLBACK");
        console.error("Verify entry error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot verify entry.",
            error: err.message
        });
    } finally {
        client.release();
    }
});

app.patch("/api/recycling/entry/:id/reject", verifyToken, async (req, res) => {
    try {
        const entryId = req.params.id;
        const { rejection_reason } = req.body;

        if (req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin only."
            });
        }

        const result = await pool.query(
            `UPDATE public.recycling_entry
             SET status = 'rejected',
                 rejected_at = CURRENT_TIMESTAMP,
                 notes = COALESCE($1, notes)
             WHERE recycling_entry_id = $2
             RETURNING *`,
            [rejection_reason || null, entryId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Entry not found."
            });
        }

        return res.json({
            success: true,
            message: "Entry rejected.",
            entry: result.rows[0]
        });

    } catch (err) {
        console.error("Reject entry error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot reject entry.",
            error: err.message
        });
    }
});

// ================================
// GET USER AVAILABLE POINTS
// reward.html
// ================================
app.get("/api/user/total-points/:userId", verifyToken, async (req, res) => {
    try {
        const userId = Number(req.params.userId);
        const loggedInUserId = Number(req.user.userId);
        const role = String(req.user.role || "").toLowerCase();

        if (loggedInUserId !== userId && role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Access denied."
            });
        }

        const result = await pool.query(
            `
            SELECT
                current_points
            FROM public."user"
            WHERE user_id = $1
            `,
            [userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        return res.json({
            success: true,
            total_points: Number(result.rows[0].current_points || 0),
            available_points: Number(result.rows[0].current_points || 0)
        });

    } catch (err) {
        console.error("Get user available points error:", err);

        return res.status(500).json({
            success: false,
            message: "Server error. Cannot get user points.",
            error: err.message
        });
    }
});

// ================================
// REDEEM REWARD - Deduct points and save redemption
// reward.html
// ================================
app.post("/api/user/redeem", verifyToken, async (req, res) => {
    const client = await pool.connect();

    try {
        const { reward_id } = req.body;
        const userId = Number(req.user.userId);

        if (!reward_id) {
            return res.status(400).json({
                success: false,
                message: "Missing reward information."
            });
        }

        await client.query("BEGIN");

        const userCheck = await client.query(
            `
            SELECT user_id, current_points
            FROM public."user"
            WHERE user_id = $1
            FOR UPDATE
            `,
            [userId]
        );

        if (userCheck.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        const rewardCheck = await client.query(
            `
            SELECT
                reward_id,
                reward_name,
                points_required,
                category,
                promo_code,
                stock_quantity,
                status,
                valid_until
            FROM public.reward
            WHERE reward_id = $1
            FOR UPDATE
            `,
            [Number(reward_id)]
        );

        if (rewardCheck.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                success: false,
                message: "Reward not found."
            });
        }

        const user = userCheck.rows[0];
        const reward = rewardCheck.rows[0];
        const currentPoints = Number(user.current_points || 0);
        const pointsRequired = Number(reward.points_required || 0);
        const stockQuantity = Number(reward.stock_quantity || 0);

        if (String(reward.status || "").toLowerCase() !== "active") {
            await client.query("ROLLBACK");
            return res.status(400).json({
                success: false,
                message: "This reward is currently inactive."
            });
        }

        if (reward.valid_until && new Date(reward.valid_until) < new Date(new Date().toDateString())) {
            await client.query("ROLLBACK");
            return res.status(400).json({
                success: false,
                message: "This reward has expired."
            });
        }

        if (stockQuantity <= 0) {
            await client.query("ROLLBACK");
            return res.status(400).json({
                success: false,
                message: "This reward is out of stock."
            });
        }

        if (currentPoints < pointsRequired) {
            await client.query("ROLLBACK");
            return res.status(400).json({
                success: false,
                message: `Insufficient points. You have ${currentPoints} but need ${pointsRequired}.`
            });
        }

        const redemptionResult = await client.query(
            `
            INSERT INTO public.redemption
            (
                user_id,
                reward_id,
                points_used,
                redemption_status,
                category
            )
            VALUES ($1, $2, $3, 'redeemed', $4)
            RETURNING redemption_id, redeemed_at
            `,
            [userId, reward.reward_id, pointsRequired, reward.category || null]
        );

        const updateUserResult = await client.query(
            `
            UPDATE public."user"
            SET current_points = current_points - $1
            WHERE user_id = $2
            RETURNING current_points
            `,
            [pointsRequired, userId]
        );

        await client.query(
            `
            UPDATE public.reward
            SET stock_quantity = stock_quantity - 1
            WHERE reward_id = $1
            `,
            [reward.reward_id]
        );

        await client.query("COMMIT");

        return res.json({
            success: true,
            message: "Reward redeemed successfully!",
            points_remaining: Number(updateUserResult.rows[0].current_points || 0),
            redemption_id: redemptionResult.rows[0].redemption_id,
            redeemed_at: redemptionResult.rows[0].redeemed_at,
            reward: {
                reward_id: reward.reward_id,
                reward_name: reward.reward_name,
                points_required: pointsRequired,
                category: reward.category,
                promo_code: reward.promo_code
            }
        });

    } catch (err) {
        await client.query("ROLLBACK");
        console.error("Redemption error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot process redemption.",
            error: err.message
        });
    } finally {
        client.release();
    }
});

// ================================
// GET USER REDEMPTION HISTORY
// reward.html
// ================================
app.get("/api/user/redemptions/:userId", verifyToken, async (req, res) => {
    try {
        const userId = Number(req.params.userId);
        const loggedInUserId = Number(req.user.userId);

        if (loggedInUserId !== userId && !isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Access denied."
            });
        }

        const result = await pool.query(
            `
            SELECT
                r.redemption_id,
                r.user_id,
                r.reward_id,
                r.points_used,
                r.redemption_status,
                r.category,
                r.redeemed_at,
                rew.reward_name,
                rew.promo_code,
                rew.image_url,
                rew.icon
            FROM public.redemption r
            LEFT JOIN public.reward rew
                ON r.reward_id = rew.reward_id
            WHERE r.user_id = $1
            ORDER BY r.redemption_id DESC
            `,
            [userId]
        );

        const formattedRedemptions = result.rows.map(row => ({
            id: row.redemption_id,
            redemption_id: row.redemption_id,
            rewardId: row.reward_id,
            reward_id: row.reward_id,
            rewardName: row.reward_name || "Reward",
            reward_name: row.reward_name || "Reward",
            points: Number(row.points_used || 0),
            points_used: Number(row.points_used || 0),
            category: row.category || "General",
            promoCode: row.promo_code || "N/A",
            promo_code: row.promo_code || "N/A",
            image_url: row.image_url,
            icon: row.icon,
            date: row.redeemed_at ? new Date(row.redeemed_at).toISOString().split("T")[0] : "",
            redeemed_at: row.redeemed_at,
            status: row.redemption_status || "redeemed",
            redemption_status: row.redemption_status || "redeemed"
        }));

        return res.json({
            success: true,
            redemptions: formattedRedemptions
        });

    } catch (err) {
        console.error("Get redemptions error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot get redemptions.",
            error: err.message
        });
    }
});

// ================================
// RECALCULATE AND FIX USER POINTS (ADMIN ONLY)
// ================================
app.post("/api/admin/fix-user-points", verifyToken, async (req, res) => {
    const client = await pool.connect();

    try {
        if (!isAdmin(req)) {
            return res.status(403).json({
                success: false,
                message: "Access denied. Admin only."
            });
        }

        await client.query("BEGIN");

        const users = await client.query(
            `SELECT user_id, full_name FROM public."user" WHERE LOWER(role) = 'user'`
        );

        let updatedCount = 0;
        const results = [];

        for (const user of users.rows) {
            const userId = user.user_id;

            const recyclingResult = await client.query(
                `
                SELECT COALESCE(SUM(points_earned), 0) AS total
                FROM public.recycling_entry
                WHERE user_id = $1
                AND status = 'verified'
                `,
                [userId]
            );

            const pickupResult = await client.query(
                `
                SELECT COALESCE(SUM(points_earned), 0) AS total
                FROM public.pickup_request
                WHERE user_id = $1
                AND status = 'completed'
                `,
                [userId]
            );

            const redemptionResult = await client.query(
                `
                SELECT COALESCE(SUM(points_used), 0) AS total
                FROM public.redemption
                WHERE user_id = $1
                AND redemption_status IN ('redeemed', 'used', 'completed')
                `,
                [userId]
            );

            const recyclingPoints = parseInt(recyclingResult.rows[0].total, 10) || 0;
            const pickupPoints = parseInt(pickupResult.rows[0].total, 10) || 0;
            const redemptionPoints = parseInt(redemptionResult.rows[0].total, 10) || 0;
            const calculatedPoints = recyclingPoints + pickupPoints - redemptionPoints;

            await client.query(
                `
                UPDATE public."user"
                SET current_points = $1
                WHERE user_id = $2
                `,
                [calculatedPoints, userId]
            );

            results.push({
                user_id: userId,
                name: user.full_name,
                new_points: calculatedPoints,
                recycling_points: recyclingPoints,
                pickup_points: pickupPoints,
                redemption_points: redemptionPoints
            });

            updatedCount++;
            console.log(`[FIX] User ${userId} (${user.full_name}) points set to ${calculatedPoints}`);
        }

        await client.query("COMMIT");

        return res.json({
            success: true,
            message: `Recalculated points for ${updatedCount} users.`,
            updated_count: updatedCount,
            results
        });

    } catch (err) {
        await client.query("ROLLBACK");
        console.error("Fix user points error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot fix user points.",
            error: err.message
        });
    } finally {
        client.release();
    }
});


// ================================
// DASHBOARD DATA API
// dashboard.html
// Correct logic:
// - Total Points Earned = user.current_points
// - Pickup Requests = pickup_request only
// - Snap & Throw / Drop-Off = recycling_entry only
// - Total KG = completed pickup + verified dropoff only
// - Snap & Throw is NOT counted in kg
// ================================
app.get("/api/dashboard/:userId", verifyToken, async (req, res) => {
    try {
        const userId = Number(req.params.userId);
        const loggedInUserId = Number(req.user.userId);
        const role = String(req.user.role || "").toLowerCase();
        const period = String(req.query.period || "current").toLowerCase();

        if (loggedInUserId !== userId && role !== "admin") {
            return res.status(403).json({
                success: false,
                message: "Access denied."
            });
        }

        // The dashboard has 3 period filters for Monthly Scorecard + Recycling Trends:
        // current = current month only
        // past6   = past 6 months only
        // all     = all time
        let pickupDateFilter = "";
        let entryDateFilter = "";

        if (period === "current") {
            pickupDateFilter = `
                AND EXTRACT(MONTH FROM pr.pickup_date) = EXTRACT(MONTH FROM CURRENT_DATE)
                AND EXTRACT(YEAR FROM pr.pickup_date) = EXTRACT(YEAR FROM CURRENT_DATE)
            `;

            entryDateFilter = `
                AND EXTRACT(MONTH FROM re.created_at) = EXTRACT(MONTH FROM CURRENT_DATE)
                AND EXTRACT(YEAR FROM re.created_at) = EXTRACT(YEAR FROM CURRENT_DATE)
            `;
        } else if (period === "past6") {
            pickupDateFilter = `
                AND pr.pickup_date >= (CURRENT_DATE - INTERVAL '6 months')
            `;

            entryDateFilter = `
                AND re.created_at >= (CURRENT_DATE - INTERVAL '6 months')
            `;
        }

        // USER POINTS: Total Points Earned uses current_points from public."user".
        const userResult = await pool.query(
            `
            SELECT
                user_id,
                full_name,
                email,
                current_points,
                created_at
            FROM public."user"
            WHERE user_id = $1
            `,
            [userId]
        );

        if (userResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found."
            });
        }

        const user = userResult.rows[0];

        // PICKUP REQUESTS: count only pickup_request table.
        const pickupSummaryResult = await pool.query(
            `
            SELECT
                COUNT(*)::int AS total_pickup_requests,
                COUNT(*) FILTER (WHERE status = 'completed')::int AS completed_pickups,
                COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_pickups,
                COUNT(*) FILTER (WHERE status = 'in progress')::int AS in_progress_pickups,
                COUNT(*) FILTER (WHERE status = 'cancelled')::int AS cancelled_pickups,
                COALESCE(SUM(points_earned) FILTER (WHERE status = 'completed'), 0)::int AS pickup_points
            FROM public.pickup_request
            WHERE user_id = $1
            `,
            [userId]
        );

        // PICKUP KG: completed pickup only.
        const pickupKgResult = await pool.query(
            `
            SELECT
                COALESCE(SUM(pi.actual_weight_kg), 0)::numeric(10,2) AS pickup_recycled_kg
            FROM public.pickup_request pr
            JOIN public.pickup_item pi
                ON pr.pickup_request_id = pi.pickup_request_id
            WHERE pr.user_id = $1
            AND pr.status = 'completed'
            `,
            [userId]
        );

        // RECYCLING ENTRY SUMMARY:
        // Snap & Throw + Drop-off counts come only from recycling_entry.
        // Snap & Throw is counted as submission/points but NOT kg.
        const entrySummaryResult = await pool.query(
            `
            SELECT
                COUNT(*)::int AS total_submissions,
                COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_submissions,
                COUNT(*) FILTER (WHERE status = 'verified')::int AS verified_submissions,
                COUNT(*) FILTER (WHERE status = 'rejected')::int AS rejected_submissions,
                COUNT(*) FILTER (WHERE entry_type = 'snapthrow')::int AS snapthrow_count,
                COUNT(*) FILTER (WHERE entry_type = 'dropoff')::int AS dropoff_count,
                COALESCE(SUM(points_earned) FILTER (WHERE status = 'verified'), 0)::int AS recycling_entry_points,
                COALESCE(SUM(actual_weight_kg) FILTER (
                    WHERE status = 'verified'
                    AND entry_type = 'dropoff'
                ), 0)::numeric(10,2) AS dropoff_recycled_kg
            FROM public.recycling_entry
            WHERE user_id = $1
            `,
            [userId]
        );

        // CATEGORY BREAKDOWN FOR MONTHLY SCORECARD:
        // Uses the selected period.
        // Completed pickup kg + verified drop-off kg only.
        // Snap & Throw excluded from kg.
        // Glass is excluded from dashboard display.
        const categoryResult = await pool.query(
            `
            WITH pickup_category AS (
                SELECT
                    pi.category_id,
                    COALESCE(SUM(pi.actual_weight_kg), 0)::numeric(10,2) AS pickup_kg,
                    COALESCE(SUM(
                        ROUND(
                            COALESCE(pi.actual_weight_kg, 0)
                            * COALESCE(wc.points_per_kg, 0)
                        )
                    ), 0)::int AS pickup_points
                FROM public.pickup_request pr
                JOIN public.pickup_item pi
                    ON pr.pickup_request_id = pi.pickup_request_id
                JOIN public.waste_category wc
                    ON pi.category_id = wc.category_id
                WHERE pr.user_id = $1
                AND pr.status = 'completed'
                ${pickupDateFilter}
                GROUP BY pi.category_id
            ),
            dropoff_category AS (
                SELECT
                    re.category_id,
                    COALESCE(SUM(re.actual_weight_kg), 0)::numeric(10,2) AS dropoff_kg,
                    COALESCE(SUM(re.points_earned), 0)::int AS dropoff_points
                FROM public.recycling_entry re
                WHERE re.user_id = $1
                AND re.status = 'verified'
                AND re.entry_type = 'dropoff'
                ${entryDateFilter}
                GROUP BY re.category_id
            )
            SELECT
                wc.category_id,
                wc.category_name,
                wc.category_type,
                wc.points_per_kg,
                COALESCE(pc.pickup_kg, 0)::numeric(10,2) AS pickup_kg,
                COALESCE(dc.dropoff_kg, 0)::numeric(10,2) AS dropoff_kg,
                (
                    COALESCE(pc.pickup_kg, 0)
                    +
                    COALESCE(dc.dropoff_kg, 0)
                )::numeric(10,2) AS total_kg,
                (
                    COALESCE(pc.pickup_points, 0)
                    +
                    COALESCE(dc.dropoff_points, 0)
                )::int AS total_points
            FROM public.waste_category wc
            LEFT JOIN pickup_category pc
                ON wc.category_id = pc.category_id
            LEFT JOIN dropoff_category dc
                ON wc.category_id = dc.category_id
            WHERE LOWER(wc.category_name) NOT LIKE '%glass%'
            ORDER BY wc.category_id
            `,
            [userId]
        );

        // RECYCLING TRENDS:
        // Uses the selected period.
        // Completed pickup kg + verified drop-off kg only.
        // Snap & Throw excluded from kg.
        const monthlyResult = await pool.query(
            `
            WITH monthly_data AS (
                SELECT
                    EXTRACT(YEAR FROM pr.pickup_date)::int AS year_no,
                    EXTRACT(MONTH FROM pr.pickup_date)::int AS month_no,
                    TO_CHAR(pr.pickup_date, 'Mon') AS month_label,
                    COALESCE(SUM(pi.actual_weight_kg), 0)::numeric(10,2) AS total_kg,
                    COALESCE(SUM(
                        ROUND(
                            COALESCE(pi.actual_weight_kg, 0)
                            * COALESCE(wc.points_per_kg, 0)
                        )
                    ), 0)::int AS total_points
                FROM public.pickup_request pr
                JOIN public.pickup_item pi
                    ON pr.pickup_request_id = pi.pickup_request_id
                JOIN public.waste_category wc
                    ON pi.category_id = wc.category_id
                WHERE pr.user_id = $1
                AND pr.status = 'completed'
                ${pickupDateFilter}
                GROUP BY
                    EXTRACT(YEAR FROM pr.pickup_date),
                    EXTRACT(MONTH FROM pr.pickup_date),
                    TO_CHAR(pr.pickup_date, 'Mon')

                UNION ALL

                SELECT
                    EXTRACT(YEAR FROM re.created_at)::int AS year_no,
                    EXTRACT(MONTH FROM re.created_at)::int AS month_no,
                    TO_CHAR(re.created_at, 'Mon') AS month_label,
                    COALESCE(SUM(re.actual_weight_kg), 0)::numeric(10,2) AS total_kg,
                    COALESCE(SUM(re.points_earned), 0)::int AS total_points
                FROM public.recycling_entry re
                WHERE re.user_id = $1
                AND re.status = 'verified'
                AND re.entry_type = 'dropoff'
                ${entryDateFilter}
                GROUP BY
                    EXTRACT(YEAR FROM re.created_at),
                    EXTRACT(MONTH FROM re.created_at),
                    TO_CHAR(re.created_at, 'Mon')
            )
            SELECT
                year_no,
                month_no,
                month_label,
                COALESCE(SUM(total_kg), 0)::numeric(10,2) AS total_kg,
                COALESCE(SUM(total_points), 0)::int AS total_points
            FROM monthly_data
            GROUP BY year_no, month_no, month_label
            ORDER BY year_no, month_no
            `,
            [userId]
        );

        const pickupSummary = pickupSummaryResult.rows[0];
        const entrySummary = entrySummaryResult.rows[0];

        const pickupKg = Number(pickupKgResult.rows[0].pickup_recycled_kg || 0);
        const dropoffKg = Number(entrySummary.dropoff_recycled_kg || 0);
        const totalRecycledKg = pickupKg + dropoffKg;

        return res.json({
            success: true,
            period,
            user: {
                id: user.user_id,
                name: user.full_name,
                email: user.email,
                current_points: Number(user.current_points || 0),
                created_at: user.created_at
            },
            summary: {
                total_recycled_kg: Number(totalRecycledKg.toFixed(2)),
                total_points_earned: Number(user.current_points || 0),
                available_points: Number(user.current_points || 0),

                total_submissions: Number(entrySummary.total_submissions || 0),
                verified_submissions: Number(entrySummary.verified_submissions || 0),
                pending_submissions: Number(entrySummary.pending_submissions || 0),
                rejected_submissions: Number(entrySummary.rejected_submissions || 0),

                total_pickup_requests: Number(pickupSummary.total_pickup_requests || 0),
                completed_pickups: Number(pickupSummary.completed_pickups || 0),
                pending_pickups: Number(pickupSummary.pending_pickups || 0),
                in_progress_pickups: Number(pickupSummary.in_progress_pickups || 0),
                cancelled_pickups: Number(pickupSummary.cancelled_pickups || 0),

                snapthrow_count: Number(entrySummary.snapthrow_count || 0),
                dropoff_count: Number(entrySummary.dropoff_count || 0),

                pickup_recycled_kg: pickupKg,
                dropoff_recycled_kg: dropoffKg,
                active_recyclers: 0,
                trees_saved: Number((totalRecycledKg / 10).toFixed(1))
            },
            categories: categoryResult.rows.map(row => ({
                category_id: row.category_id,
                category_name: row.category_name,
                category_type: row.category_type,
                points_per_kg: Number(row.points_per_kg || 0),
                pickup_kg: Number(row.pickup_kg || 0),
                dropoff_kg: Number(row.dropoff_kg || 0),
                total_kg: Number(row.total_kg || 0),
                total_points: Number(row.total_points || 0)
            })),
            monthly: monthlyResult.rows.map(row => ({
                year_no: Number(row.year_no || 0),
                month_no: Number(row.month_no || 0),
                month_label: row.month_label,
                total_kg: Number(row.total_kg || 0),
                total_points: Number(row.total_points || 0)
            }))
        });

    } catch (err) {
        console.error("Dashboard API error:", err);
        return res.status(500).json({
            success: false,
            message: "Server error. Cannot load dashboard data.",
            error: err.message
        });
    }
});

// =========================================================
// ADMIN ACTIVITY LOGS API
// Add this route in server.js before app.listen(...) or before your /api 404 handler.
// It reads data from:
// - public.recycling_entry + public."user" + public.waste_category
// - public.pickup_request + public.pickup_item + public.collector_task + public."user" + public.waste_category
// - public.redemption + public.reward + public."user"
// =========================================================
app.get('/api/admin/activity-logs', verifyToken, async (req, res) => {
    try {
        const role = String(req.user.role || '').toLowerCase();

        if (role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Admin only.'
            });
        }

        const submissionsResult = await pool.query(`
            SELECT
                ('#SUB-' || re.recycling_entry_id) AS id,
                re.recycling_entry_id AS raw_id,
                'submission' AS type,
                CASE
                    WHEN re.entry_type = 'snapthrow' AND re.status = 'pending' THEN 'Snap & Throw Submitted'
                    WHEN re.entry_type = 'snapthrow' AND re.status = 'verified' THEN 'Snap & Throw Verified'
                    WHEN re.entry_type = 'snapthrow' AND re.status = 'rejected' THEN 'Snap & Throw Rejected'
                    WHEN re.entry_type = 'dropoff' AND re.status = 'pending' THEN 'Drop-off Submission Pending'
                    WHEN re.entry_type = 'dropoff' AND re.status = 'verified' THEN 'Drop-off Submission Verified'
                    WHEN re.entry_type = 'dropoff' AND re.status = 'rejected' THEN 'Drop-off Submission Rejected'
                    ELSE 'Recycling Submission'
                END AS title,
                COALESCE(u.full_name, 'Unknown User') AS "user",
                COALESCE(u."role", 'user') AS role,
                u.email AS user_email,
                u.phone_no AS user_phone,
                re.entry_type,
                CASE
                    WHEN re.entry_type = 'snapthrow' THEN 'Snap & Throw'
                    WHEN re.entry_type = 'dropoff' THEN 'Drop-off'
                    ELSE INITCAP(COALESCE(re.entry_type, 'submission'))
                END AS method,
                re.item_type,
                COALESCE(wc.category_name, re.item_type, 'Recycling Entry') AS category,
                CASE
                    WHEN re.entry_type = 'dropoff' AND re.status = 'verified'
                    THEN COALESCE(re.actual_weight_kg, 0)
                    ELSE 0
                END::numeric(10,2) AS weight,
                COALESCE(re.points_earned, 0)::int AS points,
                CASE
                    WHEN re.status = 'pending' THEN 'Pending Verification'
                    WHEN re.status = 'verified' THEN 'Verified'
                    WHEN re.status = 'rejected' THEN 'Rejected'
                    ELSE INITCAP(re.status)
                END AS status,
                CASE
                    WHEN re.entry_type = 'snapthrow' THEN 'Snap & Throw Proof'
                    ELSE COALESCE(re.dropoff_location, 'Drop-off Counter')
                END AS location,
                CASE
                    WHEN re.photo_1_url IS NOT NULL AND re.photo_2_url IS NOT NULL THEN '2 proof photos uploaded'
                    WHEN re.photo_1_url IS NOT NULL THEN '1 proof photo uploaded'
                    ELSE 'No proof photo uploaded'
                END AS proof,
                re.photo_1_url,
                re.photo_2_url,
                COALESCE(re.notes, 'Recycling proof submitted by user.') AS notes,
                re.verified_at,
                re.rejected_at,
                re.created_at AS event_date
            FROM public.recycling_entry re
            LEFT JOIN public."user" u
                ON re.user_id = u.user_id
            LEFT JOIN public.waste_category wc
                ON re.category_id = wc.category_id
        `);

        const pickupsResult = await pool.query(`
            WITH pickup_items AS (
                SELECT
                    pr.pickup_request_id,
                    COALESCE(SUM(COALESCE(pi.actual_weight_kg, 0)), 0)::numeric(10,2) AS total_weight,
                    STRING_AGG(DISTINCT COALESCE(wc.category_name, 'Unknown Category'), ', ' ORDER BY COALESCE(wc.category_name, 'Unknown Category')) AS categories,
                    JSON_OBJECT_AGG(
                        COALESCE(wc.category_name, 'Unknown Category'),
                        COALESCE(pi.actual_weight_kg, 0)
                    ) FILTER (WHERE pi.pickup_item_id IS NOT NULL) AS breakdown
                FROM public.pickup_request pr
                LEFT JOIN public.pickup_item pi
                    ON pr.pickup_request_id = pi.pickup_request_id
                LEFT JOIN public.waste_category wc
                    ON pi.category_id = wc.category_id
                GROUP BY pr.pickup_request_id
            )
            SELECT
                ('#PKP-' || pr.pickup_request_id) AS id,
                pr.pickup_request_id AS raw_id,
                'pickup' AS type,
                CASE
                    WHEN pr.status = 'completed' THEN 'Pickup Completed'
                    WHEN pr.status = 'in progress' THEN 'Pickup In Progress'
                    WHEN pr.status = 'pending' THEN 'Pickup Requested'
                    WHEN pr.status = 'cancelled' THEN 'Pickup Cancelled'
                    ELSE 'Pickup Activity'
                END AS title,
                COALESCE(customer.full_name, 'Unknown User') AS "user",
                COALESCE(customer."role", 'user') AS role,
                customer.email AS user_email,
                customer.phone_no AS user_phone,
                COALESCE(collector.full_name, 'Not assigned') AS collector,
                COALESCE(pi.categories, 'Mixed Recycling') AS category,
                CASE
                    WHEN pr.status = 'completed' THEN COALESCE(pi.total_weight, 0)
                    ELSE 0
                END::numeric(10,2) AS weight,
                CASE
                    WHEN pr.status = 'completed' THEN COALESCE(pr.points_earned, 0)
                    ELSE 0
                END::int AS points,
                CASE
                    WHEN pr.status = 'completed' THEN 'Completed'
                    WHEN pr.status = 'in progress' THEN 'In Progress'
                    WHEN pr.status = 'pending' THEN 'Pending Assignment'
                    WHEN pr.status = 'cancelled' THEN 'Cancelled'
                    ELSE INITCAP(pr.status)
                END AS status,
                CONCAT_WS(', ', pr.pickup_area, pr.pickup_city, pr.pickup_state) AS location,
                pi.breakdown,
                COALESCE(pr.notes, 'Pickup request activity.') AS notes,
                COALESCE(pr.completed_at, pr.cancelled_at, pr.created_at) AS event_date
            FROM public.pickup_request pr
            LEFT JOIN pickup_items pi
                ON pr.pickup_request_id = pi.pickup_request_id
            LEFT JOIN public."user" customer
                ON pr.user_id = customer.user_id
            LEFT JOIN public.collector_task ct
                ON pr.pickup_request_id = ct.pickup_request_id
            LEFT JOIN public."user" collector
                ON ct.collector_id = collector.user_id
        `);

        const redemptionsResult = await pool.query(`
            SELECT
                ('#RED-' || r.redemption_id) AS id,
                r.redemption_id AS raw_id,
                'redemption' AS type,
                'Reward Redeemed' AS title,
                COALESCE(u.full_name, 'Unknown User') AS "user",
                COALESCE(u."role", 'user') AS role,
                u.email AS user_email,
                u.phone_no AS user_phone,
                COALESCE(rw.reward_name, 'Reward') AS reward,
                COALESCE(r.category, rw.category, 'Reward Redemption') AS category,
                0::numeric(10,2) AS weight,
                (COALESCE(r.points_used, 0) * -1)::int AS points,
                CASE
                    WHEN LOWER(COALESCE(r.redemption_status, 'redeemed')) IN ('redeemed', 'completed', 'approved') THEN 'Redeemed'
                    WHEN LOWER(COALESCE(r.redemption_status, 'redeemed')) = 'used' THEN 'Used'
                    WHEN LOWER(COALESCE(r.redemption_status, 'redeemed')) = 'expired' THEN 'Expired'
                    WHEN LOWER(COALESCE(r.redemption_status, 'redeemed')) = 'cancelled' THEN 'Cancelled'
                    ELSE INITCAP(COALESCE(r.redemption_status, 'redeemed'))
                END AS status,
                COALESCE(rw.promo_code, rw.address, 'User Wallet') AS location,
                CONCAT('User redeemed ', COALESCE(rw.reward_name, 'a reward'), ' using ', COALESCE(r.points_used, 0), ' points.') AS notes,
                COALESCE(r.redeemed_at, CURRENT_TIMESTAMP) AS event_date
            FROM public.redemption r
            LEFT JOIN public.reward rw
                ON r.reward_id = rw.reward_id
            LEFT JOIN public."user" u
                ON r.user_id = u.user_id
        `);

        const logs = [
            ...submissionsResult.rows,
            ...pickupsResult.rows,
            ...redemptionsResult.rows
        ].sort((a, b) => new Date(b.event_date) - new Date(a.event_date));

        const stats = {
            total_activities: logs.length,
            pending_verifications: logs.filter(log => log.type === 'submission' && log.status === 'Pending Verification').length,
            total_weight: logs.reduce((sum, log) => sum + Number(log.weight || 0), 0),
            total_points: logs.reduce((sum, log) => sum + Math.abs(Number(log.points || 0)), 0)
        };

        return res.json({
            success: true,
            logs,
            stats
        });

    } catch (err) {
        console.error('Admin activity logs error:', err);
        return res.status(500).json({
            success: false,
            message: 'Server error. Cannot load admin activity logs.',
            error: err.message
        });
    }
});

// =====================================================
// ADMIN LOGISTIC ROUTES
// Tables used:
// public.pickup_request, public.pickup_item, public.waste_category,
// public.collector_task, public."user"
// Paste this block into server.js BEFORE app.listen(...) or BEFORE any /api 404 handler.
// Requires: app, pool, verifyToken to already exist in server.js.
// =====================================================

function requireAdminRole(req, res) {
    const role = String(req.user?.role || req.user?.userRole || "").toLowerCase();
    if (role !== "admin") {
        res.status(403).json({ success: false, message: "Access denied. Admin only." });
        return false;
    }
    return true;
}

function normalizeTaskStatus(pickupStatus) {
    if (pickupStatus === "completed") return "completed";
    if (pickupStatus === "cancelled") return "cancelled";
    return "assigned";
}

// GET collectors and each collector's schedule for a selected date
app.get("/api/admin/logistics/collectors", verifyToken, async (req, res) => {
    try {
        if (!requireAdminRole(req, res)) return;

        const scheduleDate = req.query.date || new Date().toISOString().slice(0, 10);

        const result = await pool.query(
            `
            SELECT
                c.user_id AS collector_id,
                c.full_name AS collector_name,
                c.email,
                c.phone_no,
                c.vehicle_no,
                c.vehicle_type,
                c.state,
                c.city,
                c.area,
                COUNT(ct.collector_task_id) FILTER (WHERE pr.pickup_date = $1::date)::int AS total_tasks,
                COUNT(ct.collector_task_id) FILTER (WHERE pr.pickup_date = $1::date AND ct.task_status = 'assigned')::int AS assigned_tasks,
                COUNT(ct.collector_task_id) FILTER (WHERE pr.pickup_date = $1::date AND ct.task_status = 'in_progress')::int AS in_progress_tasks,
                COUNT(ct.collector_task_id) FILTER (WHERE pr.pickup_date = $1::date AND ct.task_status = 'completed')::int AS completed_tasks,
                COALESCE(
                    JSON_AGG(
                        JSON_BUILD_OBJECT(
                            'collector_task_id', ct.collector_task_id,
                            'pickup_request_id', pr.pickup_request_id,
                            'pickup_date', TO_CHAR(pr.pickup_date, 'YYYY-MM-DD'),
                            'time_slot', pr.time_slot,
                            'pickup_area', pr.pickup_area,
                            'pickup_city', pr.pickup_city,
                            'pickup_address', pr.pickup_address,
                            'customer_name', customer.full_name,
                            'task_status', ct.task_status,
                            'request_status', pr.status
                        ) ORDER BY pr.time_slot, pr.pickup_request_id
                    ) FILTER (WHERE ct.collector_task_id IS NOT NULL AND pr.pickup_date = $1::date),
                    '[]'
                ) AS tasks
            FROM public."user" c
            LEFT JOIN public.collector_task ct
                ON ct.collector_id = c.user_id
            LEFT JOIN public.pickup_request pr
                ON pr.pickup_request_id = ct.pickup_request_id
            LEFT JOIN public."user" customer
                ON customer.user_id = pr.user_id
            WHERE LOWER(c."role") = 'collector'
            GROUP BY
                c.user_id, c.full_name, c.email, c.phone_no, c.vehicle_no,
                c.vehicle_type, c.state, c.city, c.area
            ORDER BY c.full_name ASC
            `,
            [scheduleDate]
        );

        res.json({ success: true, collectors: result.rows });
    } catch (err) {
        console.error("Admin logistics collectors error:", err);
        res.status(500).json({ success: false, message: "Cannot load collectors.", error: err.message });
    }
});

// GET pickup requests for admin logistics page
app.get("/api/admin/logistics/requests", verifyToken, async (req, res) => {
    try {
        if (!requireAdminRole(req, res)) return;

        const mode = req.query.mode || "all"; // today, schedule, history, all
        const status = req.query.status || "all";
        const date = req.query.date || null;
        const collectorId = req.query.collector_id || "all";
        const from = req.query.from || null;
        const to = req.query.to || null;

        const params = [];
        const conditions = [];

        if (mode === "today") {
            params.push(date || new Date().toISOString().slice(0, 10));
            conditions.push(`pr.pickup_date = $${params.length}::date`);
        }

        if (mode === "schedule") {
            if (date) {
                params.push(date);
                conditions.push(`pr.pickup_date = $${params.length}::date`);
            } else {
                conditions.push(`pr.pickup_date >= CURRENT_DATE`);
            }
            conditions.push(`pr.status IN ('pending', 'in progress')`);
        }

        if (mode === "history") {
            if (from) {
                params.push(from);
                conditions.push(`pr.pickup_date >= $${params.length}::date`);
            }
            if (to) {
                params.push(to);
                conditions.push(`pr.pickup_date <= $${params.length}::date`);
            }
            conditions.push(`pr.status IN ('completed', 'cancelled')`);
        }

        if (status !== "all") {
            params.push(status);
            conditions.push(`pr.status = $${params.length}`);
        }

        if (collectorId !== "all") {
            params.push(Number(collectorId));
            conditions.push(`ct.collector_id = $${params.length}`);
        }

        const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

        const result = await pool.query(
            `
            SELECT
                pr.pickup_request_id,
                pr.user_id,
                customer.full_name AS customer_name,
                customer.email AS customer_email,
                TO_CHAR(pr.pickup_date, 'YYYY-MM-DD') AS pickup_date,
                pr.time_slot,
                pr.estimated_weight,
                pr.pickup_address,
                pr.pickup_state,
                pr.pickup_city,
                pr.pickup_area,
                pr.postal_code,
                pr.contact_no,
                pr.notes,
                pr.status,
                COALESCE(pr.points_earned, 0) AS points_earned,
                pr.cancellation_reason,
                pr.cancelled_at,
                pr.completed_at,
                pr.created_at,
                ct.collector_task_id,
                ct.collector_id,
                collector.full_name AS collector_name,
                collector.phone_no AS collector_phone,
                collector.vehicle_no,
                collector.vehicle_type,
                ct.task_status,
                ct.assigned_at,
                ct.started_at,
                ct.completed_at AS task_completed_at,
                ct.cancelled_at AS task_cancelled_at,
                COALESCE(SUM(pi.actual_weight_kg), 0)::numeric(10,2) AS actual_total_kg,
                COALESCE(
                    JSON_AGG(
                        JSON_BUILD_OBJECT(
                            'pickup_item_id', pi.pickup_item_id,
                            'category_id', wc.category_id,
                            'category_name', wc.category_name,
                            'actual_weight_kg', pi.actual_weight_kg,
                            'points_per_kg', wc.points_per_kg,
                            'item_points',
                                CASE
                                    WHEN pi.actual_weight_kg IS NOT NULL
                                    THEN ROUND(COALESCE(pi.actual_weight_kg, 0) * COALESCE(wc.points_per_kg, 0))::int
                                    ELSE 0
                                END
                        ) ORDER BY wc.category_name
                    ) FILTER (WHERE pi.pickup_item_id IS NOT NULL),
                    '[]'
                ) AS items
            FROM public.pickup_request pr
            JOIN public."user" customer
                ON customer.user_id = pr.user_id
            LEFT JOIN public.collector_task ct
                ON ct.pickup_request_id = pr.pickup_request_id
            LEFT JOIN public."user" collector
                ON collector.user_id = ct.collector_id
            LEFT JOIN public.pickup_item pi
                ON pi.pickup_request_id = pr.pickup_request_id
            LEFT JOIN public.waste_category wc
                ON wc.category_id = pi.category_id
            ${whereClause}
            GROUP BY
                pr.pickup_request_id, customer.full_name, customer.email,
                ct.collector_task_id, ct.collector_id, collector.full_name,
                collector.phone_no, collector.vehicle_no, collector.vehicle_type,
                ct.task_status, ct.assigned_at, ct.started_at, ct.completed_at, ct.cancelled_at
            ORDER BY pr.pickup_date DESC, pr.pickup_request_id DESC
            `,
            params
        );

        res.json({ success: true, requests: result.rows });
    } catch (err) {
        console.error("Admin logistics requests error:", err);
        res.status(500).json({ success: false, message: "Cannot load pickup requests.", error: err.message });
    }
});

// GET summary for admin logistics page
app.get("/api/admin/logistics/summary", verifyToken, async (req, res) => {
    try {
        if (!requireAdminRole(req, res)) return;

        const today = req.query.date || new Date().toISOString().slice(0, 10);

        const result = await pool.query(
            `
            SELECT
                COUNT(*) FILTER (WHERE pr.pickup_date = $1::date)::int AS today_requests,
                COUNT(*) FILTER (WHERE pr.pickup_date = $1::date AND ct.collector_task_id IS NOT NULL)::int AS today_assigned,
                COUNT(*) FILTER (WHERE pr.pickup_date = $1::date AND ct.collector_task_id IS NULL)::int AS today_unassigned,
                COUNT(*) FILTER (WHERE pr.status = 'pending')::int AS pending_requests,
                COUNT(*) FILTER (WHERE pr.status = 'in progress')::int AS in_progress_requests,
                COUNT(*) FILTER (WHERE pr.status = 'completed')::int AS completed_requests,
                COUNT(*) FILTER (WHERE pr.status = 'cancelled')::int AS cancelled_requests
            FROM public.pickup_request pr
            LEFT JOIN public.collector_task ct
                ON ct.pickup_request_id = pr.pickup_request_id
            `,
            [today]
        );

        res.json({ success: true, summary: result.rows[0] });
    } catch (err) {
        console.error("Admin logistics summary error:", err);
        res.status(500).json({ success: false, message: "Cannot load logistics summary.", error: err.message });
    }
});

// Assign or reassign pickup request to collector
// Uses collector_task table. Also updates pickup_request.time_slot when admin changes slot.
app.post("/api/admin/logistics/assign", verifyToken, async (req, res) => {
    const client = await pool.connect();

    try {
        if (!requireAdminRole(req, res)) {
            client.release();
            return;
        }

        const pickupRequestId = Number(req.body.pickup_request_id);
        const collectorId = Number(req.body.collector_id);
        const selectedTimeSlot = req.body.time_slot || null;
        const adminId = Number(req.user.userId || req.user.id || 1);

        if (!pickupRequestId || !collectorId) {
            client.release();
            return res.status(400).json({
                success: false,
                message: "Pickup request and collector are required."
            });
        }

        await client.query("BEGIN");

        const pickupResult = await client.query(
            `
            SELECT pickup_request_id, status, pickup_date, time_slot
            FROM public.pickup_request
            WHERE pickup_request_id = $1
            FOR UPDATE
            `,
            [pickupRequestId]
        );

        if (pickupResult.rows.length === 0) {
            await client.query("ROLLBACK");
            client.release();
            return res.status(404).json({ success: false, message: "Pickup request not found." });
        }

        const pickup = pickupResult.rows[0];
        const pickupStatus = String(pickup.status || "pending").toLowerCase();

        if (pickupStatus === "completed" || pickupStatus === "cancelled") {
            await client.query("ROLLBACK");
            client.release();
            return res.status(400).json({
                success: false,
                message: "Completed or cancelled requests cannot be reassigned."
            });
        }

        const collectorResult = await client.query(
            `
            SELECT user_id, full_name
            FROM public."user"
            WHERE user_id = $1
            AND LOWER("role") = 'collector'
            `,
            [collectorId]
        );

        if (collectorResult.rows.length === 0) {
            await client.query("ROLLBACK");
            client.release();
            return res.status(404).json({ success: false, message: "Collector not found." });
        }

        // If admin changes the time slot in the assignment modal,
        // store it in pickup_request because collector_task does not have a time_slot column.
        if (selectedTimeSlot) {
            await client.query(
                `
                UPDATE public.pickup_request
                SET
                    time_slot = $1,
                    status = CASE
                        WHEN status = 'pending' THEN 'in progress'
                        ELSE status
                    END
                WHERE pickup_request_id = $2
                `,
                [selectedTimeSlot, pickupRequestId]
            );
        } else {
            await client.query(
                `
                UPDATE public.pickup_request
                SET status = CASE
                    WHEN status = 'pending' THEN 'in progress'
                    ELSE status
                END
                WHERE pickup_request_id = $1
                `,
                [pickupRequestId]
            );
        }

        const taskResult = await client.query(
            `
            INSERT INTO public.collector_task
            (
                pickup_request_id,
                collector_id,
                assigned_by,
                task_status,
                assigned_at,
                started_at,
                completed_at,
                cancelled_at
            )
            VALUES ($1, $2, $3, 'assigned', CURRENT_TIMESTAMP, NULL, NULL, NULL)
            ON CONFLICT (pickup_request_id)
            DO UPDATE SET
                collector_id = EXCLUDED.collector_id,
                assigned_by = EXCLUDED.assigned_by,
                task_status = CASE
                    WHEN public.collector_task.task_status = 'completed'
                    THEN public.collector_task.task_status
                    ELSE 'assigned'
                END,
                assigned_at = CURRENT_TIMESTAMP,
                cancelled_at = NULL
            RETURNING *
            `,
            [pickupRequestId, collectorId, adminId]
        );

        await client.query("COMMIT");
        client.release();

        return res.json({
            success: true,
            message: "Task assigned successfully.",
            task: taskResult.rows[0]
        });

    } catch (err) {
        await client.query("ROLLBACK");
        client.release();
        console.error("Admin assign logistics task error:", err);
        return res.status(500).json({
            success: false,
            message: "Cannot assign task.",
            error: err.message
        });
    }
});

// =====================================================
// ADMIN ANALYTICS API
// Put this route in server.js BEFORE app.listen(...) or before the /api 404 handler.
// Requires existing: app, pool, verifyToken
// =====================================================
app.get('/api/admin/analytics', verifyToken, async (req, res) => {
    try {
        const role = String(req.user.role || '').toLowerCase();

        if (role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Admin only.'
            });
        }

        const categoryStyleMap = {
            'paper': { icon: 'file-text', color: '#3B82F6', gradient: 'gradient-paper', short: 'Paper' },
            'plastic': { icon: 'droplets', color: '#EAB308', gradient: 'gradient-plastic', short: 'Plastic' },
            'metal': { icon: 'beer', color: '#EA580C', gradient: 'gradient-metal', short: 'Metal' },
            'glass': { icon: 'wine', color: '#78350F', gradient: 'gradient-glass', short: 'Glass' },
            'electronic': { icon: 'smartphone', color: '#8B5CF6', gradient: 'gradient-electronics', short: 'E-waste' },
            'appliance': { icon: 'refrigerator', color: '#EF4444', gradient: 'gradient-appliances', short: 'Appliances' },
            'furniture': { icon: 'armchair', color: '#14B8A6', gradient: 'gradient-furniture', short: 'Furniture' }
        };

        function getCategoryStyle(categoryName) {
            const lowerName = String(categoryName || '').toLowerCase();
            const key = Object.keys(categoryStyleMap).find(k => lowerName.includes(k));
            return categoryStyleMap[key] || { icon: 'recycle', color: '#057A55', gradient: 'gradient-paper', short: categoryName || 'Other' };
        }

        const categoriesResult = await pool.query(`
            SELECT
                category_id,
                category_name,
                COALESCE(points_per_kg, 0) AS points_per_kg
            FROM public.waste_category
            ORDER BY category_id
        `);

        const wasteCategoriesList = categoriesResult.rows.map(row => {
            const style = getCategoryStyle(row.category_name);
            return {
                id: row.category_id,
                name: row.category_name,
                icon: style.icon,
                color: style.color,
                gradient: style.gradient,
                short: style.short,
                points_per_kg: Number(row.points_per_kg || 0)
            };
        });

        const categoryNames = wasteCategoriesList.map(cat => cat.name);

        const kgRowsResult = await pool.query(`
            WITH recycle_events AS (
                SELECT
                    pr.pickup_date::date AS activity_date,
                    pi.category_id,
                    wc.category_name,
                    COALESCE(pi.actual_weight_kg, 0)::numeric AS kg,
                    pr.pickup_area AS area,
                    pr.user_id
                FROM public.pickup_request pr
                JOIN public.pickup_item pi
                    ON pr.pickup_request_id = pi.pickup_request_id
                JOIN public.waste_category wc
                    ON pi.category_id = wc.category_id
                WHERE pr.status = 'completed'

                UNION ALL

                SELECT
                    re.created_at::date AS activity_date,
                    re.category_id,
                    wc.category_name,
                    COALESCE(re.actual_weight_kg, 0)::numeric AS kg,
                    COALESCE(u.area, 'Unknown') AS area,
                    re.user_id
                FROM public.recycling_entry re
                JOIN public.waste_category wc
                    ON re.category_id = wc.category_id
                JOIN public."user" u
                    ON re.user_id = u.user_id
                WHERE re.status = 'verified'
                AND re.entry_type = 'dropoff'
            )
            SELECT
                DATE_TRUNC('month', activity_date)::date AS month_start,
                TO_CHAR(DATE_TRUNC('month', activity_date), 'Mon YYYY') AS month_label,
                category_name,
                COALESCE(SUM(kg), 0)::numeric(10,2) AS kg
            FROM recycle_events
            WHERE kg > 0
            GROUP BY DATE_TRUNC('month', activity_date), category_name
            ORDER BY month_start, category_name
        `);

        const monthlySubmissionsResult = await pool.query(`
            WITH submission_events AS (
                SELECT pickup_date::date AS activity_date
                FROM public.pickup_request

                UNION ALL

                SELECT created_at::date AS activity_date
                FROM public.recycling_entry
            )
            SELECT
                DATE_TRUNC('month', activity_date)::date AS month_start,
                TO_CHAR(DATE_TRUNC('month', activity_date), 'Mon YYYY') AS month_label,
                COUNT(*)::int AS submissions
            FROM submission_events
            GROUP BY DATE_TRUNC('month', activity_date)
            ORDER BY month_start
        `);

        const monthlyCategoryKgData = {};
        const monthOrder = [];

        kgRowsResult.rows.forEach(row => {
            const month = row.month_label.trim();
            if (!monthlyCategoryKgData[month]) {
                monthlyCategoryKgData[month] = {};
                monthOrder.push({ month, month_start: row.month_start });
                categoryNames.forEach(name => {
                    monthlyCategoryKgData[month][name] = 0;
                });
            }
            monthlyCategoryKgData[month][row.category_name] = Number(row.kg || 0);
        });

        monthlySubmissionsResult.rows.forEach(row => {
            const month = row.month_label.trim();
            if (!monthlyCategoryKgData[month]) {
                monthlyCategoryKgData[month] = {};
                monthOrder.push({ month, month_start: row.month_start });
                categoryNames.forEach(name => {
                    monthlyCategoryKgData[month][name] = 0;
                });
            }
        });

        monthOrder.sort((a, b) => new Date(a.month_start) - new Date(b.month_start));

        const submissionsByMonth = {};
        monthlySubmissionsResult.rows.forEach(row => {
            submissionsByMonth[row.month_label.trim()] = Number(row.submissions || 0);
        });

        const monthlyCategoryPercentData = {};
        const allMonthlyData = monthOrder.map(item => {
            const month = item.month;
            const monthKgData = monthlyCategoryKgData[month] || {};
            const totalKg = Object.values(monthKgData).reduce((sum, value) => sum + Number(value || 0), 0);

            monthlyCategoryPercentData[month] = {};
            categoryNames.forEach(name => {
                monthlyCategoryPercentData[month][name] = totalKg > 0
                    ? Math.round((Number(monthKgData[name] || 0) / totalKg) * 100)
                    : 0;
            });

            return {
                month,
                kgRecycled: Number(totalKg.toFixed(1)),
                submissions: submissionsByMonth[month] || 0
            };
        });

        const overallCategoryKg = {};
        categoryNames.forEach(name => {
            overallCategoryKg[name] = 0;
        });

        Object.values(monthlyCategoryKgData).forEach(monthData => {
            categoryNames.forEach(name => {
                overallCategoryKg[name] += Number(monthData[name] || 0);
            });
        });

        const totalOverallKg = Object.values(overallCategoryKg).reduce((sum, value) => sum + Number(value || 0), 0);
        const overallCategoryData = {};
        categoryNames.forEach(name => {
            overallCategoryData[name] = totalOverallKg > 0
                ? Math.round((overallCategoryKg[name] / totalOverallKg) * 100)
                : 0;
        });

        const regionRowsResult = await pool.query(`
            WITH recycle_events AS (
                SELECT
                    pr.pickup_area AS area,
                    pi.category_id,
                    wc.category_name,
                    COALESCE(pi.actual_weight_kg, 0)::numeric AS kg,
                    pr.user_id
                FROM public.pickup_request pr
                JOIN public.pickup_item pi
                    ON pr.pickup_request_id = pi.pickup_request_id
                JOIN public.waste_category wc
                    ON pi.category_id = wc.category_id
                WHERE pr.status = 'completed'

                UNION ALL

                SELECT
                    COALESCE(u.area, 'Unknown') AS area,
                    re.category_id,
                    wc.category_name,
                    COALESCE(re.actual_weight_kg, 0)::numeric AS kg,
                    re.user_id
                FROM public.recycling_entry re
                JOIN public.waste_category wc
                    ON re.category_id = wc.category_id
                JOIN public."user" u
                    ON re.user_id = u.user_id
                WHERE re.status = 'verified'
                AND re.entry_type = 'dropoff'
            )
            SELECT
                COALESCE(area, 'Unknown') AS area,
                category_name,
                COUNT(DISTINCT user_id)::int AS households,
                COALESCE(SUM(kg), 0)::numeric(10,2) AS kg
            FROM recycle_events
            WHERE kg > 0
            GROUP BY COALESCE(area, 'Unknown'), category_name
            ORDER BY area, category_name
        `);

        const regionMap = new Map();
        regionRowsResult.rows.forEach(row => {
            const area = row.area || 'Unknown';
            if (!regionMap.has(area)) {
                const categories = {};
                categoryNames.forEach(name => {
                    categories[name] = 0;
                });
                regionMap.set(area, {
                    area,
                    households: 0,
                    totalKg: 0,
                    categories
                });
            }

            const region = regionMap.get(area);
            region.households = Math.max(region.households, Number(row.households || 0));
            region.categories[row.category_name] = Number(row.kg || 0);
        });

        const regionPerformanceData = Array.from(regionMap.values()).map(region => {
            region.totalKg = Object.values(region.categories).reduce((sum, value) => sum + Number(value || 0), 0);
            region.totalKg = Number(region.totalKg.toFixed(1));
            return region;
        }).sort((a, b) => b.totalKg - a.totalKg);

        const yearlyResult = await pool.query(`
            WITH recycle_events AS (
                SELECT
                    pr.pickup_date::date AS activity_date,
                    COALESCE(pi.actual_weight_kg, 0)::numeric AS kg
                FROM public.pickup_request pr
                JOIN public.pickup_item pi
                    ON pr.pickup_request_id = pi.pickup_request_id
                WHERE pr.status = 'completed'

                UNION ALL

                SELECT
                    re.created_at::date AS activity_date,
                    COALESCE(re.actual_weight_kg, 0)::numeric AS kg
                FROM public.recycling_entry re
                WHERE re.status = 'verified'
                AND re.entry_type = 'dropoff'
            ),
            yearly_kg AS (
                SELECT
                    EXTRACT(YEAR FROM activity_date)::int AS year,
                    COALESCE(SUM(kg), 0)::numeric(10,2) AS kg_recycled
                FROM recycle_events
                GROUP BY EXTRACT(YEAR FROM activity_date)
            ),
            submission_events AS (
                SELECT pickup_date::date AS activity_date
                FROM public.pickup_request

                UNION ALL

                SELECT created_at::date AS activity_date
                FROM public.recycling_entry
            ),
            yearly_submissions AS (
                SELECT
                    EXTRACT(YEAR FROM activity_date)::int AS year,
                    COUNT(*)::int AS submissions
                FROM submission_events
                GROUP BY EXTRACT(YEAR FROM activity_date)
            )
            SELECT
                COALESCE(yk.year, ys.year)::int AS year,
                COALESCE(yk.kg_recycled, 0)::numeric(10,2) AS kg_recycled,
                COALESCE(ys.submissions, 0)::int AS submissions
            FROM yearly_kg yk
            FULL JOIN yearly_submissions ys
                ON yk.year = ys.year
            ORDER BY COALESCE(yk.year, ys.year)
        `);

        const yearlyTrends = yearlyResult.rows.map(row => ({
            year: String(row.year),
            kgRecycled: Number(row.kg_recycled || 0),
            submissions: Number(row.submissions || 0)
        }));

        const summaryResult = await pool.query(`
            SELECT
                (SELECT COUNT(*)::int FROM public."user" WHERE LOWER("role") = 'user' AND LOWER(COALESCE(status, 'active')) = 'active') AS active_accounts,
                (SELECT COUNT(*)::int FROM public.redemption) AS total_redemptions
        `);

        return res.json({
            success: true,
            data: {
                summary: summaryResult.rows[0],
                wasteCategoriesList,
                monthlyCategoryKgData,
                monthlyCategoryPercentData,
                overallCategoryData,
                allMonthlyData,
                regionPerformanceData,
                yearlyTrends
            }
        });

    } catch (err) {
        console.error('Admin analytics API error:', err);
        return res.status(500).json({
            success: false,
            message: 'Server error. Cannot load admin analytics data.',
            error: err.message
        });
    }
});

// =====================================================
// ADMIN REDEMPTIONS API - For admin_reward.html
// =====================================================
app.get('/api/admin/redemptions', verifyToken, async (req, res) => {
    try {
        const role = String(req.user.role || '').toLowerCase();

        if (role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Admin only.'
            });
        }

        // Get total count only
        const result = await pool.query(`
            SELECT COUNT(*)::int AS total_redemptions
            FROM public.redemption
            WHERE redemption_status = 'redeemed'
        `);

        return res.json({
            success: true,
            total_redemptions: result.rows[0].total_redemptions,
            redemptions: []  // Empty array since you only want the count
        });

    } catch (err) {
        console.error('Admin redemptions API error:', err);
        return res.status(500).json({
            success: false,
            message: 'Server error. Cannot load redemptions.',
            error: err.message
        });
    }
});

// ================================
// 404 API HANDLER
// ================================
app.use("/api", (req, res) => {
    return res.status(404).json({
        success: false,
        message: "API route not found."
    });
});

// ================================
// START SERVER
// ================================
const PORT = 3000;

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log("JWT Authentication enabled");
    console.log("Roles: admin, collector, user");
});