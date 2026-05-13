const express = require('express');
const router = express.Router();
const db = require('../db');
const axios = require('axios');
const fs = require('fs');
const path = require('path');

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const pendingImageSubmissions = new Map();

async function downloadImage(url) {
    try {
        const config = { url, method: 'GET', responseType: 'stream' };

        if (url.includes('twilio.com') || url.includes('Twilio')) {
            let sid = process.env.TWILIO_ACCOUNT_SID;
            let token = process.env.TWILIO_AUTH_TOKEN;

            if (!sid || !token || sid === 'YOUR_TWILIO_ACCOUNT_SID' || token === 'YOUR_TWILIO_AUTH_TOKEN') {
                console.error('❌ Twilio credentials missing! Cannot download image.');
                return null;
            }
            const auth = Buffer.from(`${sid}:${token}`).toString('base64');
            config.headers = { 'Authorization': `Basic ${auth}` };
        }

        const response = await axios(config);
        const extension = url.includes('.png') ? '.png' : '.jpg';
        const filename = `image_${Date.now()}_${Math.floor(Math.random() * 1000)}${extension}`;
        const filepath = path.join(uploadDir, filename);

        const writer = fs.createWriteStream(filepath);
        response.data.pipe(writer);

        return new Promise((resolve, reject) => {
            writer.on('finish', () => resolve(`/uploads/${filename}`));
            writer.on('error', reject);
        });
    } catch (error) {
        console.error('❌ Error downloading image:', error.message);
        return null;
    }
}

async function processImageSubmission(phone, message, mediaUrl) {
    console.log(`📸 Processing image from ${phone}`);

    if (pendingImageSubmissions.has(phone)) {
        const pendingImage = pendingImageSubmissions.get(phone);
        const caption = message.trim() || "చిత్రం వివరణ లేదు";
        console.log(`📝 User ${phone} is sending caption: "${caption.substring(0, 100)}..."`);

        try {
            const result = await db.query(
                "INSERT INTO news_submissions (phone, message, has_image) VALUES ($1, $2, $3) RETURNING id",
                [phone, caption, true]
            );
            const submissionId = result.rows[0].id;
            console.log(`✅ Submission saved. ID: ${submissionId}`);

            const imgResult = await db.query(
                "INSERT INTO images (submission_id, image_url) VALUES ($1, $2) RETURNING id",
                [submissionId, pendingImage.imageUrl]
            );
            console.log(`✅ Image URL saved immediately: ${pendingImage.imageUrl}`);

            downloadImage(pendingImage.imageUrl).then(async (localPath) => {
                if (localPath) {
                    try {
                        await db.query("UPDATE images SET image_url = $1 WHERE id = $2", [localPath, imgResult.rows[0].id]);
                        console.log(`✅ Updated image to local path: ${localPath}`);
                    } catch (e) { console.log('❌ Failed to update image path:', e.message); }
                }
            });
        } catch (e) { console.log('❌ Database error:', e.message); }

        pendingImageSubmissions.delete(phone);
        return `✅ ధన్యవాదాలు! మీ చిత్రం మరియు వివరణ సేవ్ చేయబడ్డాయి. నిర్వాహకులు సమీక్షిస్తారు.`;
    } else {
        if (message.trim() === '') {
            console.log(`📸 Standalone Image received without caption.`);
            try {
                const result = await db.query(
                    "INSERT INTO news_submissions (phone, message, has_image) VALUES ($1, $2, $3) RETURNING id",
                    [phone, "", true]
                );
                const submissionId = result.rows[0].id;

                pendingImageSubmissions.set(phone, { submissionId, timestamp: Date.now() });

                const imgResult = await db.query(
                    "INSERT INTO images (submission_id, image_url) VALUES ($1, $2) RETURNING id",
                    [submissionId, mediaUrl]
                );

                downloadImage(mediaUrl).then(async (localPath) => {
                    if (localPath) {
                        try {
                            await db.query("UPDATE images SET image_url = $1 WHERE id = $2", [localPath, imgResult.rows[0].id]);
                        } catch (e) { console.log('❌ Failed to update image path:', e.message); }
                    }
                });
            } catch (e) { console.log('❌ Database error:', e.message); }

            return `🖼️ చిత్రం స్వీకరించబడింది!\n\nదయచేసి ఈ చిత్రానికి వివరణ/వార్తను టైప్ చేయండి (గరిష్ఠంగా 5000 అక్షరాలు):\n\nఉదాహరణ:\n"హైదరాబాద్లో కొత్త మెట్రో నిర్మాణం. ఈ చిత్రం శివంపేటలో తీయబడింది."`;
        } else {
            console.log(`📸 Image with caption: "${message.substring(0, 100)}..."`);
            try {
                const result = await db.query(
                    "INSERT INTO news_submissions (phone, message, has_image) VALUES ($1, $2, $3) RETURNING id",
                    [phone, message, true]
                );
                const submissionId = result.rows[0].id;

                const imgResult = await db.query(
                    "INSERT INTO images (submission_id, image_url) VALUES ($1, $2) RETURNING id",
                    [submissionId, mediaUrl]
                );

                downloadImage(mediaUrl).then(async (localPath) => {
                    if (localPath) {
                        try {
                            await db.query("UPDATE images SET image_url = $1 WHERE id = $2", [localPath, imgResult.rows[0].id]);
                        } catch (e) { console.log('❌ Failed to update image path:', e.message); }
                    }
                });
            } catch (e) { console.log('❌ Database error:', e.message); }

            return `✅ చిత్రం మరియు వివరణ స్వీకరించబడ్డాయి! మీ వార్త సేవ్ చేయబడింది.`;
        }
    }
}

async function processTextMessage(phone, message) {
    const lowerMsg = message.toLowerCase().trim();
    const cleanMsg = message.trim();

    if (cleanMsg === 'hi' || cleanMsg === 'Hi' || cleanMsg === 'HI' ||
        cleanMsg === 'hello' || cleanMsg === 'Hello' ||
        lowerMsg.includes('హాయ్') || lowerMsg.includes('హలో')) {
        pendingImageSubmissions.delete(phone);
        return `Welcome to the Newspaper! \n\nPlease select:\n1. Text News\n2. Image News\n3. View Today's Newspaper\n\nReply with 1, 2, or 3`;
    } else if (cleanMsg === '1') {
        pendingImageSubmissions.delete(phone);
        return `📝 టెక్స్ట్ వార్తలు\n\nదయచేసి మీ వార్తను టైప్ చేయండి (గరిష్ఠంగా 5000 అక్షరాలు):\n\nఉదాహరణ:\n"హైదరాబాద్లో భారీ వర్షాలు. రోడ్లు నీటితో నిమజ్జనం..."`;
    } else if (cleanMsg === '2') {
        pendingImageSubmissions.delete(phone);
        return `🖼️ ఇమేజ్ వార్తలు\n\nదయచేసి మీ వార్త చిత్రాన్ని పంపండి. చిత్రం పంపిన తర్వాత, దాని వివరణను టెక్స్ట్గా పంపండి.`;
    } else if (cleanMsg === '3') {
        const url = process.env.FRONTEND_URL || 'http://localhost:5173';
        return `📰 నేటి వార్తాపత్రిక:\n${url}/newspaper\n\nలేదా వెబ్‌సైట్ చూడండి:\n${url}`;
    } else {
        try {
            const checkSql = `
                SELECT id FROM news_submissions 
                WHERE phone = $1 AND has_image = true AND message = '' 
                AND created_at > (NOW() - INTERVAL '15 MINUTE') 
                ORDER BY id DESC LIMIT 1
            `;
            const results = await db.query(checkSql, [phone]);

            if (results.rows && results.rows.length > 0) {
                const submissionId = results.rows[0].id;
                await db.query("UPDATE news_submissions SET message = $1 WHERE id = $2", [message, submissionId]);
                console.log(`✅ Appended text caption to existing image submission ID: ${submissionId}`);
            } else {
                await fallbackTextSave();
            }
        } catch (err) {
            console.log('❌ Database check error:', err.message);
            await fallbackTextSave();
        }

        async function fallbackTextSave() {
            try {
                const result = await db.query(
                    "INSERT INTO news_submissions (phone, message) VALUES ($1, $2) RETURNING id",
                    [phone, message]
                );
                console.log(`✅ Text submission from ${phone} saved. ID: ${result.rows[0].id}`);
            } catch (err) { console.log('❌ Database save error:', err.message); }
        }

        pendingImageSubmissions.delete(phone);
        return `✅ ధన్యవాదాలు! మీ వార్త సేవ్ చేయబడింది. వార్త పొడవు: ${message.length} అక్షరాలు. నిర్వాహకులు సమీక్షిస్తారు.`;
    }
}

async function processWhatsAppMessage(phone, message, isImage, mediaUrl) {
    let reply = "Send 'hi' to start";
    phone = phone.replace('whatsapp:', '').replace('+', '');

    if (isImage && mediaUrl) {
        return await processImageSubmission(phone, message, mediaUrl);
    } else if (message && message.trim() !== '') {
        return await processTextMessage(phone, message);
    } else if (isImage && !mediaUrl) {
        return await processTextMessage(phone, message || "చిత్రం");
    }

    return reply;
}

router.get('/webhook', (req, res) => {
    res.send("Webhook GET endpoint is active!");
});

router.post('/webhook', async (req, res) => {
    console.log('\n📨 ===== WHATSAPP WEBHOOK RECEIVED =====');
    
    let message = '';
    let phone = '';
    let mediaUrl = '';
    let isImage = false;

    if (req.body.Body !== undefined || req.body.body !== undefined) {
        message = req.body.Body || req.body.body || '';
        phone = req.body.From || req.body.from || '';

        if (req.body.NumMedia && parseInt(req.body.NumMedia) > 0) {
            const mediaContentType = req.body.MediaContentType0 || '';
            if (mediaContentType && mediaContentType.startsWith('image/')) {
                isImage = true;
                mediaUrl = req.body.MediaUrl0 || req.body.MediaUrl || '';
            }
        }
        if (req.body.MediaContentType0 && req.body.MediaContentType0.startsWith('image/')) {
            isImage = true;
            mediaUrl = req.body.MediaUrl0 || req.body.MediaUrl || '';
        }
    } else if (req.body.entry && Array.isArray(req.body.entry)) {
        const entry = req.body.entry[0];
        if (entry.changes && Array.isArray(entry.changes)) {
            const change = entry.changes[0];
            if (change.value.messages && Array.isArray(change.value.messages)) {
                const msg = change.value.messages[0];
                phone = msg.from || '';

                if (msg.type === 'text') {
                    message = msg.text?.body || '';
                } else if (msg.type === 'image') {
                    isImage = true;
                    mediaUrl = msg.image?.link || msg.image?.id || '';
                    message = msg.image?.caption || '';
                }
            }
        }
    } else {
        message = req.body.message || req.body.text || req.body.Message || '';
        phone = req.body.phone || req.body.sender || req.body.Phone || '';

        if ((req.body.MediaUrl0 || req.body.media_url || req.body.image_url) && !message) {
            isImage = true;
            mediaUrl = req.body.MediaUrl0 || req.body.media_url || req.body.image_url || '';
        }
    }

    phone = phone.replace('whatsapp:', '').replace('+', '');
    
    // Process async
    const reply = await processWhatsAppMessage(phone, message, isImage, mediaUrl);

    const twilio = require('twilio');
    const twiml = new twilio.twiml.MessagingResponse();
    twiml.message(reply);

    res.set('Content-Type', 'text/xml');
    res.send(twiml.toString());
});

setInterval(() => {
    const now = Date.now();
    for (const [phone, data] of pendingImageSubmissions.entries()) {
        if (now - data.timestamp > 10 * 60 * 1000) {
            pendingImageSubmissions.delete(phone);
        }
    }
}, 10 * 60 * 1000);

module.exports = router;
