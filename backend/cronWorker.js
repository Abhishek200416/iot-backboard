// backend/cronWorker.js
const cron = require('node-cron');
const { Schedule } = require('./models');
const { controlBatteryViaMQTT } = require('./services/mqttService');
const activeJobs = {}; // { scheduleId: CronTask }

// Helper: Register a single schedule with node-cron
async function registerCronJob(schedule) {
    if (!cron.validate(schedule.cron)) {
        console.warn(`[cronWorker] Invalid cron: ${schedule.cron}`);
        return;
    }

    // Cancel existing job if present
    if (activeJobs[schedule.id]) {
        activeJobs[schedule.id].stop();
    }

    // Schedule with explicit timezone (UTC here; change as needed)
    const task = cron.schedule(
        schedule.cron,
        async() => {
            console.log(
                `[cronWorker] [${new Date().toLocaleString()}] Firing schedule ${schedule.id}: device ${schedule.deviceId} → ${schedule.level}%`
            );
            try {
                await controlBatteryViaMQTT(schedule.deviceId, 'SET_LEVEL', schedule.level);

                // If one-time (D & M not '*'), disable after firing
                const parts = schedule.cron.split(' ');
                if (!parts[2].includes('*') && !parts[3].includes('*') && parts[4] === '*') {
                    schedule.isActive = false;
                    await schedule.save();
                    await cancelCronJob(schedule.id);
                    console.log(`[cronWorker] Disabled one-time schedule ${schedule.id}.`);
                }
            } catch (err) {
                console.error(`[cronWorker] Error firing schedule ${schedule.id}:`, err);
            }
        }, {
            scheduled: true,
            timezone: 'UTC', // change to your server’s timezone if needed
        }
    );

    activeJobs[schedule.id] = task;
    console.log(`[cronWorker] Registered schedule ${schedule.id} (${schedule.cron})`);
}

// Helper: Cancel a single schedule
async function cancelCronJob(scheduleId) {
    const task = activeJobs[scheduleId];
    if (task) {
        task.stop();
        delete activeJobs[scheduleId];
        console.log(`[cronWorker] Cancelled schedule ${scheduleId}`);
    }
}

// On server start, register all active schedules from DB
async function startCronJobs() {
    const schedules = await Schedule.findAll({ where: { isActive: true } });
    for (const sched of schedules) {
        await registerCronJob(sched);
    }
    console.log('[cronWorker] Completed initial registration of cron jobs.');
}

module.exports = { startCronJobs, registerCronJob, cancelCronJob };