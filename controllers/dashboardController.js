const mongoose = require('mongoose');
const asyncHandler = require('express-async-handler');
const Activity = require('../models/Activity');   // ← Add this

const Contact = require('../models/Contact');
const Lead = require('../models/Lead');
const Deal = require('../models/Deal');
const Task = require('../models/Task');
const Property = require('../models/Property');
const User = require('../models/User');

const getDashboardMetrics = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const userRole = req.user.role;

  let matchCondition = {};

  if (userRole === 'AGENT') {
    matchCondition.assignedTo = new mongoose.Types.ObjectId(userId);
  }

  // Total Counts
  const [
    totalContacts,
    totalLeads,
    totalProperties,
    totalDeals,
    totalTasks
  ] = await Promise.all([
    Contact.countDocuments(userRole === 'AGENT' ? { assignedAgent: userId } : {}),
    Lead.countDocuments(matchCondition),
    Property.countDocuments(userRole === 'AGENT' ? { assignedAgent: userId } : {}),
    Deal.countDocuments(matchCondition),
    Task.countDocuments({ assignedTo: userId })
  ]);

  // Recent Activity (Last 10)
  const recentActivities = await Activity.find()
    .sort({ createdAt: -1 })
    .limit(10)
    .populate('userId', 'name email')
    .lean();

  // Leads by Stage, Deals by Status, Revenue etc. (existing code)
  const leadsByStage = await Lead.aggregate([
    { $match: matchCondition },
    { $group: { _id: "$stage", count: { $sum: 1 } } },
    { $sort: { _id: 1 } }
  ]);

  const dealsByStatus = await Deal.aggregate([
    { $match: matchCondition },
    { $group: { _id: "$status", count: { $sum: 1 } } }
  ]);

  const revenueData = await Deal.aggregate([
    { 
      $match: { 
        ...matchCondition,
        status: 'CLOSED_WON' 
      } 
    },
    {
      $group: {
        _id: null,
        totalRevenue: { $sum: "$amount" },
        totalCommission: { $sum: "$commission" },
        totalClosedDeals: { $sum: 1 }
      }
    }
  ]);

  const now = new Date();
  const overdueTasks = await Task.countDocuments({
    assignedTo: userId,
    completed: false,
    dueDate: { $lt: now }
  });

  const totalClosedWon = await Deal.countDocuments({
    ...matchCondition,
    status: 'CLOSED_WON'
  });

  const conversionRate = totalLeads > 0 
    ? ((totalClosedWon / totalLeads) * 100).toFixed(2) 
    : 0;

  res.json({
    success: true,
    data: {
      totalContacts,
      totalLeads,
      totalProperties,
      totalDeals,
      totalTasks,
      overdueTasks,
      conversionRate: parseFloat(conversionRate),

      pipeline: leadsByStage,
      dealsByStatus,

      financials: revenueData[0] || { totalRevenue: 0, totalCommission: 0, totalClosedDeals: 0 },

      // ✅ New: Recent Activity
      recentActivities: recentActivities.map(act => ({
        _id: act._id,
        action: act.action,
        user: act.user || (act.userId?.name || 'System'),
        createdAt: act.createdAt,
        entityType: act.entityType,
        details: act.details
      }))
    }
  });
});

// @desc    Get Monthly Performance (Last 6 Months)
const getMonthlyPerformance = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const userRole = req.user.role;

  let match = userRole === 'AGENT' 
    ? { assignedTo: new mongoose.Types.ObjectId(userId) } 
    : {};

  const monthlyData = await Deal.aggregate([
    {
      $match: {
        ...match,
        status: 'CLOSED_WON',
        closedAt: { 
          $gte: new Date(new Date().setMonth(new Date().getMonth() - 6)) 
        }
      }
    },
    {
      $group: {
        _id: { 
          year: { $year: "$closedAt" },
          month: { $month: "$closedAt" }
        },
        dealsClosed: { $sum: 1 },
        revenue: { $sum: "$amount" },
        commission: { $sum: "$commission" }
      }
    },
    { $sort: { "_id.year": 1, "_id.month": 1 } }
  ]);

  res.json({
    success: true,
    data: monthlyData
  });
});

// @desc    Agent Performance (For Admin & Manager)
const getAgentPerformance = asyncHandler(async (req, res) => {
  // Only Admin & Manager can see this
  if (req.user.role === 'AGENT') {
    return res.status(403).json({ success: false, message: "Access denied" });
  }

  const performance = await User.aggregate([
    { $match: { role: 'AGENT', isActive: true } },
    {
      $lookup: {
        from: 'deals',
        localField: '_id',
        foreignField: 'assignedTo',
        as: 'deals'
      }
    },
    {
      $project: {
        name: 1,
        email: 1,
        totalDeals: { $size: "$deals" },
        closedDeals: {
          $size: {
            $filter: {
              input: "$deals",
              as: "deal",
              cond: { $eq: ["$$deal.status", "CLOSED_WON"] }
            }
          }
        },
        totalRevenue: {
          $sum: {
            $map: {
              input: {
                $filter: {
                  input: "$deals",
                  as: "deal",
                  cond: { $eq: ["$$deal.status", "CLOSED_WON"] }
                }
              },
              as: "wonDeal",
              in: "$$wonDeal.amount"
            }
          }
        },
        totalCommission: {
          $sum: {
            $map: {
              input: {
                $filter: {
                  input: "$deals",
                  as: "deal",
                  cond: { $eq: ["$$deal.status", "CLOSED_WON"] }
                }
              },
              as: "wonDeal",
              in: "$$wonDeal.commission"
            }
          }
        }
      }
    },
    { $sort: { totalCommission: -1 } }
  ]);

  res.json({ success: true, data: performance });
});

module.exports = {
  getDashboardMetrics,
  getMonthlyPerformance,
  getAgentPerformance
};