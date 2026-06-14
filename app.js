const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 3001;

app.use(cors({ origin: '*' }));
app.use(express.json());

// In-memory data store
let keys = [];

/**
 * Helper: Find key by value
 */
const findKey = (val) => keys.find(k => k.key_value === val);

// --- ADMIN ENDPOINTS ---

// GET /keys: List all keys
app.get('/keys', (req, res) => {
    res.json(keys);
});

// POST /keys: Create a new key
app.post('/keys', (req, res) => {
    const { key_name, key_value, key_description } = req.body;
    const newKey = {
        key_name,
        key_value,
        key_description,
        key_nextAvailable: Date.now(), // Initialized to now
        key_isActive: true,
        key_isUsing: false
    };
    keys.push(newKey);
    res.status(201).json(newKey);
});

// PUT /keys/:value: Update key fields
app.put('/keys/:value', (req, res) => {
    const key = findKey(req.params.value);
    if (!key) return res.status(404).send("Key not found");
    
    Object.assign(key, req.body);
    res.json(key);
});

// DELETE /keys/:value: Remove key
app.delete('/keys/:value', (req, res) => {
    const index = keys.findIndex(k => k.key_value === req.params.value);
    if (index === -1) return res.status(404).send("Key not found");
    
    keys.splice(index, 1);
    res.status(204).send();
});

// --- ROBLOX SCRIPT ENDPOINTS ---

// POST /check: Validate and lock key
app.post('/check', (req, res) => {
    const { key_value } = req.body;
    const key = findKey(key_value);
    const now = Date.now();

    if (!key) return res.status(401).json({ success: false, message: "Invalid Key" });
    if (!key.key_isActive) return res.status(403).json({ success: false, message: "Key Disabled" });

    // Logic: If current time is past nextAvailable, the "lease" has expired and a new user can take it
    if (now > key.key_nextAvailable) {
        key.key_nextAvailable = now + 10000; // Lock for 10 seconds
        key.key_isUsing = true;
        return res.json({ success: true, message: "Access Granted" });
    } else {
        return res.status(429).json({ 
            success: false, 
            message: "Key currently in use. Please wait for the session to expire." 
        });
    }
});

// POST /heartbeat: Maintain the lock
app.post('/heartbeat', (req, res) => {
    const { key_value } = req.body;
    const key = findKey(key_value);
    const now = Date.now();

    if (key && key.key_isActive) {
        // Reset the lockout window to 10 seconds from now
        key.key_nextAvailable = now + 10000;
        return res.json({ success: true, next_check: key.key_nextAvailable });
    }
    res.status(400).json({ success: false });
});

app.listen(PORT, () => {
    console.log(`License Backend running on port ${PORT}`);
});
