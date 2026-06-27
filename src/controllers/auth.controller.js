const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_key_agri_youth_connect_2026';

/**
 * Register a new farmer user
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
      language_preference
    } = req.body;

    // Conformance Mapper: Extract fields with robust telecom fallbacks
    const fullName = name || 'Anonymous Farmer';
    const locationDistrict = district || 'Gasabo';
    const locationSector = sector || 'Kimironko';
    
    // Convert comma separated crops to pg array format: ['Maize', 'Beans']
    const cropInterests = cropType ? cropType.split(',') : ['Maize'];
    
    // Generate unique phone and default password if missing from Flutter client payload
    const phone = phone_number || `+25078${Math.floor(1000000 + Math.random() * 9000000)}`;
    const rawPassword = password || 'agriyouth2026';
    const langPref = language_preference || 'en';

    // Hash the password securely
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(rawPassword, salt);

    // Insert user into PostgreSQL
    const { rows } = await db.query(
      `INSERT INTO users (phone_number, full_name, language_preference, location_district, location_sector, crop_interests, hashed_password)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, phone_number, full_name, language_preference, location_district, location_sector, crop_interests`,
      [phone, fullName, langPref, locationDistrict, locationSector, cropInterests, hashedPassword]
    );

    const user = rows[0];

    // Generate JWT token
    const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '30d' });

    // Format response matching the Flutter AuthProvider expectations
    return res.status(201).json({
      token,
      profile: {
        name: user.full_name,
        district: user.location_district,
        sector: user.location_sector,
        cropType: user.crop_interests.join(','),
        farmSize: farmSize || 1.0,
        experienceLevel: experienceLevel || 'Beginner',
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
 * Log in a farmer user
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

    // Verify hashed password
    const isMatch = await bcrypt.compare(password, user.hashed_password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid phone number or password.' });
    }

    // Generate JWT token
    const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '30d' });

    return res.status(200).json({
      token,
      profile: {
        name: user.full_name,
        district: user.location_district,
        sector: user.location_sector,
        cropType: user.crop_interests.join(','),
        farmSize: 1.0, // Default fallback
        experienceLevel: 'Beginner',
      }
    });
  } catch (error) {
    console.error('Login failed:', error);
    return res.status(500).json({ error: 'Internal server error during login.' });
  }
}

/**
 * Update active farmer profile data (Sync endpoint)
 */
async function updateProfile(req, res) {
  try {
    const userId = req.user.id;
    const { name, district, sector, cropType, farmSize, experienceLevel } = req.body;

    if (!name || !district || !sector) {
      return res.status(400).json({ error: 'Required profile properties missing: name, district, sector.' });
    }

    const cropInterests = cropType ? cropType.split(',') : ['Maize'];

    const { rows } = await db.query(
      `UPDATE users 
       SET full_name = $1, location_district = $2, location_sector = $3, crop_interests = $4
       WHERE id = $5
       RETURNING id, phone_number, full_name, location_district, location_sector, crop_interests`,
      [name, district, sector, cropInterests, userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'User profile not found.' });
    }

    const user = rows[0];

    return res.status(200).json({
      profile: {
        name: user.full_name,
        district: user.location_district,
        sector: user.location_sector,
        cropType: user.crop_interests.join(','),
        farmSize: farmSize || 1.0,
        experienceLevel: experienceLevel || 'Beginner',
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
