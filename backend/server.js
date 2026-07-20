const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const jwt = require('jsonwebtoken');
const openid = require('openid');
const db = require('./db');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const crypto = require('crypto');
const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_key_change_me';
const WRITE_KEY_SECRET = process.env.WRITE_KEY_SECRET || 'dev_write_key_secret_key_change_me_in_production';

function generateWriteKey(userId) {
  return crypto.createHmac('sha256', WRITE_KEY_SECRET).update(userId).digest('hex');
}

function verifyWriteKey(userId, writeKey) {
  if (!userId || !writeKey) return false;
  const expectedKey = generateWriteKey(userId);
  if (writeKey.length !== expectedKey.length) return false;
  return crypto.timingSafeEqual(Buffer.from(writeKey, 'hex'), Buffer.from(expectedKey, 'hex'));
}

// Configure CORS
const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.indexOf(origin) !== -1 || origin.startsWith('http://localhost:')) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));

app.use(express.json());
app.use(cookieParser());

const getRelyingParty = (req) => {
  const protocol = req.headers['x-forwarded-proto'] || req.protocol;
  const host = req.headers['x-forwarded-host'] || req.get('host');
  const baseUrl = process.env.HOST_URL || `${protocol}://${host}`;
  return new openid.RelyingParty(
    `${baseUrl}/api/auth/steam/return`, // Verification URL
    baseUrl, // Realm
    true, // Stateless
    false, // Strict
    [] // Extensions
  );
};

// Authentication Middleware
const authenticateToken = (req, res, next) => {
  const token = req.cookies.token;
  if (!token) {
    return res.status(401).json({ error: 'Unauthorized: No token provided' });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ error: 'Forbidden: Invalid token' });
    }
    req.user = decoded;
    next();
  });
};

// --- AUTHENTICATION ROUTES ---

// Route to initiate Steam OpenID Authentication
app.get('/api/auth/steam', (req, res) => {
  const rp = getRelyingParty(req);
  rp.authenticate('https://steamcommunity.com/openid', false, (err, authUrl) => {
    if (err) {
      console.error('Steam authenticate failed:', err);
      return res.status(500).json({ error: 'Failed to initiate Steam login' });
    }
    if (!authUrl) {
      return res.status(500).json({ error: 'Failed to retrieve Steam login URL' });
    }
    res.redirect(authUrl);
  });
});

// Steam return route after user logs in on Steam
app.get('/api/auth/steam/return', (req, res) => {
  const rp = getRelyingParty(req);
  rp.verifyAssertion(req, async (err, result) => {
    if (err) {
      console.error('Steam verifyAssertion failed:', err);
      return res.status(401).send('Authentication failed');
    }
    if (!result.authenticated) {
      return res.status(401).send('Authentication not verified');
    }

    // Extract SteamID from claimedIdentifier
    // Claimed identifier format: https://steamcommunity.com/openid/id/<SteamID64>
    const match = result.claimedIdentifier.match(/\/id\/(\d+)$/);
    if (!match) {
      return res.status(400).send('Invalid claimed identifier');
    }
    const steamId = match[1];

    // Fetch user profile name and image from Steam API if key is available
    let username = `Steam User (${steamId.substring(0, 6)}...)`;
    let avatar = 'https://avatars.steamstatic.com/fef49e7fa7e1997310d705b2a6158ff8dc1cdfeb_full.jpg'; // default Gabe avatar
    
    const STEAM_API_KEY = process.env.STEAM_API_KEY;
    if (STEAM_API_KEY) {
      try {
        const steamApiUrl = `https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v0002/?key=${STEAM_API_KEY}&steamids=${steamId}`;
        const steamRes = await fetch(steamApiUrl);
        const steamData = await steamRes.json();
        const player = steamData.response?.players?.[0];
        if (player) {
          username = player.personaname || username;
          avatar = player.avatarfull || avatar;
        }
      } catch (steamErr) {
        console.error('Failed to retrieve Steam user profile details:', steamErr);
      }
    }

    // Generate JWT token containing steamId, username, and avatar
    const token = jwt.sign({ steamId, username, avatar }, JWT_SECRET, { expiresIn: '7d' });

    // Set secure cookie
    const isProd = process.env.NODE_ENV === 'production';
    res.cookie('token', token, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'none' : 'lax', // 'none' allows cookies to be sent across different domains
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    // Redirect user back to frontend home page
    const frontendRedirect = process.env.FRONTEND_URL || 'http://localhost:5173';
    res.redirect(frontendRedirect);
  });
});

// Check if current user is logged in (returns name and avatar, completely shields SteamID)
app.get('/api/auth/me', (req, res) => {
  const token = req.cookies.token;
  if (!token) {
    return res.json({ authenticated: false });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.json({ authenticated: false });
    }
    res.json({ 
      authenticated: true, 
      username: decoded.username, 
      avatar: decoded.avatar 
    });
  });
});

// Logout route
app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ success: true });
});

// Mock Auth route for development / testing
if (process.env.NODE_ENV !== 'production') {
  app.get('/api/auth/mock', (req, res) => {
    const steamId = req.query.steamId || '76561197960287930';
    const username = req.query.username || 'Mock Gabe';
    const avatar = req.query.avatar || 'https://avatars.steamstatic.com/fef49e7fa7e1997310d705b2a6158ff8dc1cdfeb_full.jpg';
    
    const token = jwt.sign({ steamId, username, avatar }, JWT_SECRET, { expiresIn: '7d' });
    res.cookie('token', token, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });
    
    const redirectUrl = req.query.redirect || process.env.FRONTEND_URL || 'http://localhost:5173';
    res.redirect(redirectUrl);
  });
}

// --- CONFIGURATION API ROUTES ---

// Save Configuration API (Accepts Cookie Session Auth or Write-Key HMAC Auth)
app.post('/api/config/save', async (req, res) => {
  const { userId, mod, config, writeKey } = req.body;

  // 1. Try Cookie Session Auth first
  const token = req.cookies.token;
  if (token) {
    return jwt.verify(token, JWT_SECRET, async (err, decoded) => {
      if (err) {
        return res.status(401).json({ success: false, error: 'Unauthorized: Invalid or expired session token.' });
      }

      const resolvedUserId = decoded.steamId;
      if (!mod || !config) {
        return res.status(400).json({ success: false, error: 'Invalid payload parameters. Both mod and config are required.' });
      }

      try {
        await db.saveConfig(resolvedUserId, mod, config);
        return res.json({ success: true, message: 'Configuration saved successfully.' });
      } catch (dbErr) {
        console.error('Failed to save config via session:', dbErr);
        return res.status(500).json({ success: false, error: 'Internal server error.' });
      }
    });
  }

  // 2. Fall back to Write-Key Auth for headless game client
  if (userId && mod && config && writeKey) {
    const isValid = verifyWriteKey(userId, writeKey);
    if (!isValid) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Invalid write key or missing token session.' });
    }

    try {
      await db.saveConfig(userId, mod, config);
      return res.json({ success: true, message: 'Configuration saved successfully.' });
    } catch (dbErr) {
      console.error('Failed to save config via writeKey:', dbErr);
      return res.status(500).json({ success: false, error: 'Internal server error.' });
    }
  }

  // 3. Unauthorized fallback
  return res.status(401).json({ success: false, error: 'Unauthorized: Invalid write key or missing token session.' });
});

// Retrieve Personal Configuration API (For authenticated Web UI - completely shields SteamID)
app.get('/api/config/getMyConfig', authenticateToken, async (req, res) => {
  const { mod } = req.query;
  const userId = req.user.steamId;

  if (!mod) {
    return res.status(400).json({ success: false, error: 'Missing query parameters: mod is required.' });
  }

  try {
    const config = await db.getConfig(userId, mod);
    if (!config) {
      return res.status(404).json({ success: false, error: 'No configuration found.' });
    }
    res.json(config);
  } catch (err) {
    console.error('Failed to retrieve personal config:', err);
    res.status(500).json({ success: false, error: 'Internal server error.' });
  }
});

// Retrieve Configuration API (Public lookup by SteamID and Mod Name for in-game client)
app.get('/api/config/get', async (req, res) => {
  const { userId, mod } = req.query;

  if (!userId || !mod) {
    return res.status(400).json({ success: false, error: 'Missing query parameters: userId and mod are required.' });
  }

  try {
    const config = await db.getConfig(userId, mod);
    if (!config) {
      return res.status(404).json({ success: false, error: 'No configuration found for this User ID and Mod.' });
    }
    // Return config object and generated writeKey
    res.json({
      config,
      writeKey: generateWriteKey(userId)
    });
  } catch (err) {
    console.error('Failed to retrieve config:', err);
    res.status(500).json({ success: false, error: 'Internal server error.' });
  }
});

// Retrieve Combined Changelog API
app.get('/api/changelog', (req, res) => {
  const changelogPath = path.resolve(__dirname, '../react-app/public/changelog.json');
  if (fs.existsSync(changelogPath)) {
    try {
      const data = JSON.parse(fs.readFileSync(changelogPath, 'utf8'));
      return res.json(data);
    } catch (err) {
      console.error('Failed to parse changelog:', err);
      return res.status(500).json({ error: 'Failed to parse changelog.' });
    }
  } else {
    return res.status(404).json({ error: 'Changelog not found.' });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
