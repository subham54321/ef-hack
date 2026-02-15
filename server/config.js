const router = require('express').Router();

router.get('/api/config', (req, res) => {
  res.json({
    phoneNumber: process.env.TWILIO_PHONE_NUMBER || '',
  });
});

module.exports = router;
