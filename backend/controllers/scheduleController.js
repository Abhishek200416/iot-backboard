// backend/controllers/scheduleController.js
const { Schedule } = require('../models');
const { registerCronJob, cancelCronJob } = require('../cronWorker');

async function createSchedule(req, res, next) {
    try {
        const { deviceId, cron, level } = req.body;
        if (!deviceId || !cron || typeof level !== 'number') {
            return res.status(400).json({ error: 'Missing fields or invalid level.' });
        }

        const newSched = await Schedule.create({ deviceId, cron, level });
        // Immediately register with cron
        await registerCronJob(newSched);
        return res.status(201).json(newSched);
    } catch (err) {
        next(err);
    }
}

async function listSchedules(req, res, next) {
    try {
        const { deviceId } = req.query;
        const where = deviceId ? { deviceId } : {};
        const all = await Schedule.findAll({ where });
        return res.json(all);
    } catch (err) {
        next(err);
    }
}

async function updateSchedule(req, res, next) {
    try {
        const { id } = req.params;
        const { isActive, cron, level } = req.body;
        const sched = await Schedule.findByPk(id);
        if (!sched) {
            return res.status(404).json({ error: 'Schedule not found.' });
        }
        if (isActive !== undefined) sched.isActive = isActive;
        if (cron) sched.cron = cron;
        if (typeof level === 'number') sched.level = level;
        await sched.save();

        // Cancel previous job & re-register if still active
        await cancelCronJob(id);
        if (sched.isActive) {
            await registerCronJob(sched);
        }
        return res.json(sched);
    } catch (err) {
        next(err);
    }
}

async function deleteSchedule(req, res, next) {
    try {
        const { id } = req.params;
        const sched = await Schedule.findByPk(id);
        if (!sched) {
            return res.status(404).json({ error: 'Schedule not found.' });
        }
        await sched.destroy();
        await cancelCronJob(id);
        return res.json({ message: 'Schedule deleted.' });
    } catch (err) {
        next(err);
    }
}

module.exports = {
    createSchedule,
    listSchedules,
    updateSchedule,
    deleteSchedule,
};