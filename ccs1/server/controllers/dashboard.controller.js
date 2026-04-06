const Ticket = require('../models/ticket.model');
const Chat = require('../models/chat.model');
const Customer = require('../models/customer.model');
const Email = require('../models/email.model');

// @desc    Get dashboard stats
// @route   GET /api/dashboard/stats
const getStats = async (req, res, next) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - 7);

    const [
      totalTickets,
      openTickets,
      resolvedTickets,
      urgentTickets,
      totalCustomers,
      activeChats,
      totalEmails,
      newCustomersThisMonth,
      ticketsThisWeek,
    ] = await Promise.all([
      Ticket.countDocuments(),
      Ticket.countDocuments({ status: 'open' }),
      Ticket.countDocuments({ status: 'resolved' }),
      Ticket.countDocuments({ priority: 'urgent', status: { $ne: 'closed' } }),
      Customer.countDocuments(),
      Chat.countDocuments({ status: 'active' }),
      Email.countDocuments({ direction: 'outbound', status: 'sent' }),
      Customer.countDocuments({ createdAt: { $gte: startOfMonth } }),
      Ticket.countDocuments({ createdAt: { $gte: startOfWeek } }),
    ]);

    // Tickets by status
    const ticketsByStatus = await Ticket.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    // Tickets by priority
    const ticketsByPriority = await Ticket.aggregate([
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]);

    // Recent activity (last 7 days)
    const recentTickets = await Ticket.find({ createdAt: { $gte: startOfWeek } })
      .populate('customer', 'name email')
      .populate('assignedTo', 'name')
      .sort('-createdAt')
      .limit(5);

    res.json({
      stats: {
        totalTickets,
        openTickets,
        resolvedTickets,
        urgentTickets,
        totalCustomers,
        activeChats,
        totalEmails,
        newCustomersThisMonth,
        ticketsThisWeek,
        resolutionRate: totalTickets ? Math.round((resolvedTickets / totalTickets) * 100) : 0,
      },
      ticketsByStatus,
      ticketsByPriority,
      recentTickets,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getStats };
