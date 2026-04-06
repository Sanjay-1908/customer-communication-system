const express = require('express');
const router = express.Router();
const { getUsers, getUser, updateProfile, updateUser, deactivateUser, inviteUser } = require('../controllers/user.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

router.use(protect);
router.get('/', getUsers);
router.get('/:id', getUser);
router.put('/profile', updateProfile);
router.post('/invite', authorize('admin'), inviteUser);
router.put('/:id', authorize('admin'), updateUser);
router.delete('/:id', authorize('admin'), deactivateUser);

module.exports = router;
