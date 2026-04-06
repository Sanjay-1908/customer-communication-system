const express = require('express');
const router = express.Router();
const { getChats, getChat, createChat, sendMessage, updateChat, deleteChat, deleteMessage, addFeedback } = require('../controllers/chat.controller');
const { protect } = require('../middleware/auth.middleware');

router.use(protect);
router.get('/', getChats);
router.post('/', createChat);
router.get('/:id', getChat);
router.put('/:id', updateChat);
router.post('/:id/messages', sendMessage);
router.delete('/:id', deleteChat);
router.delete('/:id/messages/:messageId', deleteMessage);
router.post('/:id/feedback', addFeedback);

module.exports = router;
