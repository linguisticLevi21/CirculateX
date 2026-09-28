/**
 * utils/cronJobs.js
 *
 * Background scheduled tasks using node-cron.
 * Call startCronJobs(io) once after server starts.
 *
 * Jobs:
 *  1. Every hour  — auto-cancel PENDING requests older than 24h (lender didn't respond)
 *  2. Every day 9am — send "rental due tomorrow" reminder emails
 *  3. Every day midnight — mark ACTIVE requests as OVERDUE if endDate passed
 */

const cron = require('node-cron');
const BorrowRequest = require('../models/BorrowRequest');
const sendEmail = require('./sendEmail');

const startCronJobs = (io) => {
  // ── Job 1: Auto-cancel stale PENDING requests (every hour) ──────────────────
  cron.schedule('0 * * * *', async () => {
    try {
      const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000); // 24h ago
      const stale = await BorrowRequest.find({
        status: 'PENDING',
        createdAt: { $lt: cutoff },
      }).populate('borrowerId', 'name email').populate('listingId', 'title');

      for (const req of stale) {
        req.status = 'CANCELLED';
        req.cancelReason = 'Auto-cancelled: lender did not respond within 24 hours';
        await req.save();

        // Notify borrower via socket
        if (io) {
          io.to(`user_${req.borrowerId._id}`).emit('notification', {
            type: 'REQUEST_AUTO_CANCELLED',
            message: `Your request for "${req.listingId?.title}" was auto-cancelled (no response in 24h)`,
            requestId: req._id,
          });
        }

        // Email borrower
        if (req.borrowerId?.email) {
          try {
            await sendEmail({
              email: req.borrowerId.email,
              subject: 'Your CirculateX request was auto-cancelled',
              message: `Hi ${req.borrowerId.name}, your borrow request for "${req.listingId?.title}" was automatically cancelled because the lender did not respond within 24 hours. Please try another listing.`,
            });
          } catch (_) {}
        }
      }

      if (stale.length > 0) {
        console.log(`⏰ [CRON] Auto-cancelled ${stale.length} stale PENDING requests`);
      }
    } catch (err) {
      console.error('[CRON] Auto-cancel job error:', err.message);
    }
  });

  // ── Job 2: "Rental due tomorrow" reminder (every day at 9 AM IST) ──────────
  cron.schedule('30 3 * * *', async () => { // 9:00 AM IST = 3:30 UTC
    try {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowStart = new Date(tomorrow.setHours(0, 0, 0, 0));
      const tomorrowEnd   = new Date(tomorrow.setHours(23, 59, 59, 999));

      const dueRequests = await BorrowRequest.find({
        status: 'ACTIVE',
        endDate: { $gte: tomorrowStart, $lte: tomorrowEnd },
      }).populate('borrowerId', 'name email').populate('listingId', 'title');

      for (const req of dueRequests) {
        if (io) {
          io.to(`user_${req.borrowerId._id}`).emit('notification', {
            type: 'RENTAL_DUE_TOMORROW',
            message: `Reminder: "${req.listingId?.title}" is due for return tomorrow!`,
            requestId: req._id,
          });
        }
        if (req.borrowerId?.email) {
          try {
            await sendEmail({
              email: req.borrowerId.email,
              subject: '⏰ Reminder: Your CirculateX rental is due tomorrow',
              message: `Hi ${req.borrowerId.name}, this is a reminder that your rental of "${req.listingId?.title}" is due for return tomorrow. Please arrange the return with the lender to get your deposit back.`,
            });
          } catch (_) {}
        }
      }

      if (dueRequests.length > 0) {
        console.log(`⏰ [CRON] Sent ${dueRequests.length} "due tomorrow" reminders`);
      }
    } catch (err) {
      console.error('[CRON] Due-tomorrow reminder error:', err.message);
    }
  });

  // ── Job 3: Mark overdue rentals (every day at midnight) ──────────────────────
  cron.schedule('0 0 * * *', async () => {
    try {
      const now = new Date();
      const result = await BorrowRequest.updateMany(
        { status: 'ACTIVE', endDate: { $lt: now } },
        { status: 'OVERDUE' }
      );
      if (result.modifiedCount > 0) {
        console.log(`⏰ [CRON] Marked ${result.modifiedCount} requests as OVERDUE`);
      }
    } catch (err) {
      console.error('[CRON] Overdue marking error:', err.message);
    }
  });

  console.log('⏰ Background cron jobs started (auto-cancel, reminders, overdue marking)');
};

module.exports = { startCronJobs };
