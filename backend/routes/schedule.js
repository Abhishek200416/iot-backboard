// backend/routes/schedule.js
const express = require('express');
const router = express.Router();
const {
    createSchedule,
    listSchedules,
    updateSchedule,
    deleteSchedule
} = require('../controllers/scheduleController');

// POST   /api/schedules       → create a new schedule
router.post('/', createSchedule);

// GET    /api/schedules       → list schedules (optionally filtered by ?deviceId=...)
router.get('/', listSchedules);

// PATCH  /api/schedules/:id   → update or disable a schedule
router.patch('/:id', updateSchedule);

// DELETE /api/schedules/:id   → delete a schedule
router.delete('/:id', deleteSchedule);

module.exports = router;