const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_key_agri_youth_connect_2026';

/**
 * Register a new platform actor (FARMER, EXPERT, or ADMIN)
 */
async function register(req, res) {
  try {
    const {
      name,
      district,
      sector,
      cropType,
      farmSize,
      experienceLevel,
      phone_number,
      password,
      language_preference,
      role,
      expert_specialization,
      verified_status
    } = req.body;

    // Validate inputs
    const fullName = name || 'Anonymous Farmer';
    const locationDistrict = district || null;
    const locationSector = sector || null;
    const cropInterests = cropType ? cropType.split(',') : null;
    const phone = phone_number || `+25078${Math.floor(1000000 + Math.random() * 9000000)}`;
    const rawPassword = password || 'agriyouth2026';
    const langPref = language_preference || 'en';
    
    // Default any entry originating from a basic phone USSD callback route to role 'FARMER'
    const userRole = role ? role.toUpperCase() : 'FARMER';

    // Verify role constraint
    if (!['FARMER', 'EXPERT', 'ADMIN'].includes(userRole)) {
      return res.status(400).json({ error: "Invalid role. Supported values: 'FARMER', 'EXPERT', 'ADMIN'." });
    }

    // Salt and hash passwords using bcryptjs
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(rawPassword, salt);

    // Insert user with role-based specifications
    const { rows } = await db.query(
      `INSERT INTO users (
        phone_number, full_name, language_preference, role, hashed_password,
        location_district, location_sector, crop_interests, farm_size_hectares,
        expert_specialization, verified_status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING id, phone_number, full_name, language_preference, role,
                location_district, location_sector, crop_interests, farm_size_hectares,
                expert_specialization, verified_status`,
      [
        phone,
        fullName,
        langPref,
        userRole,
        hashedPassword,
        userRole === 'FARMER' ? locationDistrict : null,
        userRole === 'FARMER' ? locationSector : null,
        userRole === 'FARMER' ? cropInterests : null,
        userRole === 'FARMER' ? (farmSize ? parseFloat(farmSize) : 1.0) : null,
        userRole === 'EXPERT' ? (expert_specialization || null) : null,
        userRole === 'EXPERT' ? (verified_status === true || false) : false
      ]
    );

    const user = rows[0];

    // Generate JWT token containing actor's ID, phone, and role
    const token = jwt.sign(
      { id: user.id, phone_number: user.phone_number, role: user.role },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    // Return profile mapped to model constraints
    return res.status(201).json({
      token,
      profile: {
        name: user.full_name,
        role: user.role,
        district: user.location_district,
        sector: user.location_sector,
        cropType: user.crop_interests ? user.crop_interests.join(',') : '',
        farmSize: user.farm_size_hectares ? parseFloat(user.farm_size_hectares) : 1.0,
        experienceLevel: experienceLevel || 'Beginner',
        expertSpecialization: user.expert_specialization,
        verifiedStatus: user.verified_status
      }
    });
  } catch (error) {
    console.error('Registration failed:', error);
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Phone number already registered.' });
    }
    return res.status(500).json({ error: 'Internal server error during registration.' });
  }
}

/**
 * Log in a system actor
 */
async function login(req, res) {
  try {
    const { phone, password } = req.body;

    if (!phone || !password) {
      return res.status(400).json({ error: 'Phone number and password are required.' });
    }

    // Query database for user
    const { rows } = await db.query('SELECT * FROM users WHERE phone_number = $1', [phone]);
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid phone number or password.' });
    }

    const user = rows[0];

    // Verify hashed password using bcrypt.compare
    const isMatch = await bcrypt.compare(password, user.hashed_password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid phone number or password.' });
    }

    // Generate JWT token containing actor's ID, phone, and role
    const token = jwt.sign(
      { id: user.id, phone_number: user.phone_number, role: user.role },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    return res.status(200).json({
      token,
      profile: {
        name: user.full_name,
        role: user.role,
        district: user.location_district,
        sector: user.location_sector,
        cropType: user.crop_interests ? user.crop_interests.join(',') : '',
        farmSize: user.farm_size_hectares ? parseFloat(user.farm_size_hectares) : 1.0,
        experienceLevel: 'Beginner',
        expertSpecialization: user.expert_specialization,
        verifiedStatus: user.verified_status
      }
    });
  } catch (error) {
    console.error('Login failed:', error);
    return res.status(500).json({ error: 'Internal server error during login.' });
  }
}

/**
 * Update active profile (Sync endpoint)
 */
async function updateProfile(req, res) {
  try {
    const userId = req.user.id;
    const { name, district, sector, cropType, farmSize, experienceLevel, expertSpecialization } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Required profile parameter missing: name.' });
    }

    const cropInterests = cropType ? cropType.split(',') : null;

    const { rows } = await db.query(
      `UPDATE users 
       SET full_name = $1, location_district = $2, location_sector = $3, crop_interests = $4,
           farm_size_hectares = $5, expert_specialization = $6
       WHERE id = $7
       RETURNING id, phone_number, full_name, language_preference, role,
                 location_district, location_sector, crop_interests, farm_size_hectares,
                 expert_specialization, verified_status`,
      [
        name,
        district || null,
        sector || null,
        cropInterests,
        farmSize ? parseFloat(farmSize) : null,
        expertSpecialization || null,
        userId
      ]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'User profile not found.' });
    }

    const user = rows[0];

    return res.status(200).json({
      profile: {
        name: user.full_name,
        role: user.role,
        district: user.location_district,
        sector: user.location_sector,
        cropType: user.crop_interests ? user.crop_interests.join(',') : '',
        farmSize: user.farm_size_hectares ? parseFloat(user.farm_size_hectares) : 1.0,
        experienceLevel: experienceLevel || 'Beginner',
        expertSpecialization: user.expert_specialization,
        verifiedStatus: user.verified_status
      }
    });
  } catch (error) {
    console.error('Update profile failed:', error);
    return res.status(500).json({ error: 'Internal server error updating user profile.' });
  }
}

module.exports = {
  register,
  login,
  updateProfile,
};
