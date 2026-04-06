const express = require('express');
const router = express.Router();
const { getEmails, getEmail, sendEmail, saveDraft, deleteEmail } = require('../controllers/email.controller');
const { protect } = require('../middleware/auth.middleware');

router.use(protect);
router.get('/', getEmails);
router.post('/send', sendEmail);
router.post('/draft', saveDraft);
router.get('/:id', getEmail);
router.delete('/:id', deleteEmail);

module.exports = router;
