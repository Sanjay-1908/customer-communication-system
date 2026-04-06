const express = require('express');
const router = express.Router();
const { getTickets, getTicket, createTicket, updateTicket, addComment, deleteTicket, deleteComment } = require('../controllers/ticket.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

router.use(protect);
router.get('/', getTickets);
router.post('/', createTicket);
router.get('/:id', getTicket);
router.put('/:id', updateTicket);
router.post('/:id/comments', addComment);
router.delete('/:id', authorize('admin'), deleteTicket);
router.delete('/:id/comments/:commentId', deleteComment);

module.exports = router;
