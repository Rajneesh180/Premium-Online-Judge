import express from 'express';
import { getUsers, updateUser, deleteUser, createUser, getLeaderboardUsers } from '../controllers/usersController.js';
import { protect } from '../middleware/middleauth.js';

const router = express.Router();

function requireAdmin(req, res, next) {
    if (req.user?.Role !== 'Admin') {
        return res.status(403).json({ message: 'Administrator access required' });
    }
    return next();
}

router.get('/leaderboard', getLeaderboardUsers);
router.use(protect, requireAdmin);
router.get('/', getUsers);
router.post('/', createUser);
router.put('/:userId', updateUser);
router.delete('/:userId', deleteUser);

export default router;
