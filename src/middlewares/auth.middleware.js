const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_key_agri_youth_connect_2026';

/**
 * Middleware verifying incoming Bearer JWT tokens in request headers
 */
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token missing.' });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired access token.' });
    }
    
    // Store decoded user info (including id, phone_number, and role) in request context
    req.user = decoded;
    next();
  });
}

/**
 * Role-Based Access Control (RBAC) middleware verifying that the logged-in user
 * possesses one of the allowed privileges.
 */
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied. Insufficient privileges.' });
    }

    next();
  };
}

module.exports = {
  authenticateToken,
  requireRole,
};
