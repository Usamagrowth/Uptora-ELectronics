import { getDb } from "../mongodb";
import { ObjectId } from "mongodb";

const COLLECTION = "analytics_events";

/**
 * Format analytics event document
 */
function formatEvent(doc) {
  if (!doc) return null;
  return {
    id: doc._id.toString(),
    eventType: doc.eventType,
    timestamp: doc.timestamp,
    visitorId: doc.visitorId,
    sessionId: doc.sessionId,
    pageUrl: doc.pageUrl,
    referrer: doc.referrer,
    productId: doc.productId,
    productName: doc.productName,
    productCategory: doc.productCategory,
    value: doc.value,
    currency: doc.currency,
    utmSource: doc.utmSource,
    utmMedium: doc.utmMedium,
    utmCampaign: doc.utmCampaign,
    utmContent: doc.utmContent,
    utmTerm: doc.utmTerm,
    deviceCategory: doc.deviceCategory,
  };
}

/**
 * Create an analytics event
 */
export async function createEvent(eventData) {
  const db = await getDb();
  
  const doc = {
    eventType: eventData.eventType,
    timestamp: eventData.timestamp || new Date(),
    visitorId: eventData.visitorId,
    sessionId: eventData.sessionId,
    pageUrl: eventData.pageUrl,
    referrer: eventData.referrer || null,
    productId: eventData.productId || null,
    productName: eventData.productName || null,
    productCategory: eventData.productCategory || null,
    value: eventData.value || null,
    currency: eventData.currency || "NGN",
    utmSource: eventData.utmSource || null,
    utmMedium: eventData.utmMedium || null,
    utmCampaign: eventData.utmCampaign || null,
    utmContent: eventData.utmContent || null,
    utmTerm: eventData.utmTerm || null,
    deviceCategory: eventData.deviceCategory || null,
  };
  
  const result = await db.collection(COLLECTION).insertOne(doc);
  return formatEvent({ _id: result.insertedId, ...doc });
}

/**
 * Get events by date range
 */
export async function getEventsByDateRange(startDate, endDate, filters = {}) {
  const db = await getDb();
  
  const query = {
    timestamp: {
      $gte: new Date(startDate),
      $lte: new Date(endDate),
    },
  };
  
  if (filters.eventType) {
    query.eventType = filters.eventType;
  }
  
  if (filters.visitorId) {
    query.visitorId = filters.visitorId;
  }
  
  if (filters.sessionId) {
    query.sessionId = filters.sessionId;
  }
  
  if (filters.productId) {
    query.productId = filters.productId;
  }
  
  const docs = await db
    .collection(COLLECTION)
    .find(query)
    .sort({ timestamp: -1 })
    .toArray();
  
  return docs.map(formatEvent);
}

/**
 * Get overview metrics for date range
 */
export async function getOverviewMetrics(startDate, endDate) {
  const db = await getDb();
  
  const matchStage = {
    timestamp: {
      $gte: new Date(startDate),
      $lte: new Date(endDate),
    },
  };
  
  const pipeline = [
    { $match: matchStage },
    {
      $group: {
        _id: null,
        totalEvents: { $sum: 1 },
        uniqueVisitors: { $addToSet: "$visitorId" },
        uniqueSessions: { $addToSet: "$sessionId" },
        pageViews: {
          $sum: {
            $cond: [{ $eq: ["$eventType", "PageView"] }, 1, 0],
          },
        },
        productViews: {
          $sum: {
            $cond: [{ $eq: ["$eventType", "ViewContent"] }, 1, 0],
          },
        },
        addToCarts: {
          $sum: {
            $cond: [{ $eq: ["$eventType", "AddToCart"] }, 1, 0],
          },
        },
        removeFromCarts: {
          $sum: {
            $cond: [{ $eq: ["$eventType", "RemoveFromCart"] }, 1, 0],
          },
        },
        checkouts: {
          $sum: {
            $cond: [{ $eq: ["$eventType", "InitiateCheckout"] }, 1, 0],
          },
        },
        whatsappClicks: {
          $sum: {
            $cond: [{ $eq: ["$eventType", "WhatsAppClick"] }, 1, 0],
          },
        },
        purchases: {
          $sum: {
            $cond: [{ $eq: ["$eventType", "Purchase"] }, 1, 0],
          },
        },
        totalRevenue: {
          $sum: {
            $cond: [
              { $eq: ["$eventType", "Purchase"] },
              { $ifNull: ["$value", 0] },
              0,
            ],
          },
        },
      },
    },
    {
      $project: {
        _id: 0,
        totalEvents: 1,
        uniqueVisitors: { $size: "$uniqueVisitors" },
        uniqueSessions: { $size: "$uniqueSessions" },
        pageViews: 1,
        productViews: 1,
        addToCarts: 1,
        removeFromCarts: 1,
        checkouts: 1,
        whatsappClicks: 1,
        purchases: 1,
        totalRevenue: 1,
        averageOrderValue: {
          $cond: [
            { $gt: ["$purchases", 0] },
            { $divide: ["$totalRevenue", "$purchases"] },
            0,
          ],
        },
      },
    },
  ];
  
  const result = await db.collection(COLLECTION).aggregate(pipeline).toArray();
  return result[0] || null;
}

/**
 * Get traffic source breakdown
 */
export async function getTrafficSources(startDate, endDate) {
  const db = await getDb();
  
  const pipeline = [
    {
      $match: {
        timestamp: {
          $gte: new Date(startDate),
          $lte: new Date(endDate),
        },
      },
    },
    {
      $addFields: {
        source: {
          $cond: [
            { $and: [{ $ne: ["$utmSource", null] }, { $ne: ["$utmSource", ""] }] },
            "paid",
            {
              $cond: [
                { $and: [{ $ne: ["$referrer", null] }, { $ne: ["$referrer", ""] }] },
                "referral",
                "direct",
              ],
            },
          ],
        },
      },
    },
    {
      $group: {
        _id: "$source",
        count: { $sum: 1 },
        uniqueVisitors: { $addToSet: "$visitorId" },
      },
    },
    {
      $project: {
        _id: 0,
        source: "$_id",
        count: 1,
        uniqueVisitors: { $size: "$uniqueVisitors" },
      },
    },
  ];
  
  const result = await db.collection(COLLECTION).aggregate(pipeline).toArray();
  return result;
}

/**
 * Get UTM campaign performance
 */
export async function getUTMCampaigns(startDate, endDate) {
  const db = await getDb();
  
  const pipeline = [
    {
      $match: {
        timestamp: {
          $gte: new Date(startDate),
          $lte: new Date(endDate),
        },
        utmCampaign: { $ne: null, $ne: "" },
      },
    },
    {
      $group: {
        _id: "$utmCampaign",
        count: { $sum: 1 },
        uniqueVisitors: { $addToSet: "$visitorId" },
        purchases: {
          $sum: {
            $cond: [{ $eq: ["$eventType", "Purchase"] }, 1, 0],
          },
        },
        revenue: {
          $sum: {
            $cond: [
              { $eq: ["$eventType", "Purchase"] },
              { $ifNull: ["$value", 0] },
              0,
            ],
          },
        },
      },
    },
    {
      $project: {
        _id: 0,
        campaign: "$_id",
        count: 1,
        uniqueVisitors: { $size: "$uniqueVisitors" },
        purchases: 1,
        revenue: 1,
      },
    },
    { $sort: { count: -1 } },
  ];
  
  const result = await db.collection(COLLECTION).aggregate(pipeline).toArray();
  return result;
}

/**
 * Get product performance metrics
 */
export async function getProductPerformance(startDate, endDate, limit = 20) {
  const db = await getDb();
  
  const pipeline = [
    {
      $match: {
        timestamp: {
          $gte: new Date(startDate),
          $lte: new Date(endDate),
        },
        productId: { $ne: null, $ne: "" },
      },
    },
    {
      $group: {
        _id: {
          productId: "$productId",
          productName: "$productName",
          productCategory: "$productCategory",
        },
        views: {
          $sum: {
            $cond: [{ $eq: ["$eventType", "ViewContent"] }, 1, 0],
          },
        },
        addToCarts: {
          $sum: {
            $cond: [{ $eq: ["$eventType", "AddToCart"] }, 1, 0],
          },
        },
        whatsappClicks: {
          $sum: {
            $cond: [{ $eq: ["$eventType", "WhatsAppClick"] }, 1, 0],
          },
        },
        purchases: {
          $sum: {
            $cond: [{ $eq: ["$eventType", "Purchase"] }, 1, 0],
          },
        },
        revenue: {
          $sum: {
            $cond: [
              { $eq: ["$eventType", "Purchase"] },
              { $ifNull: ["$value", 0] },
              0,
            ],
          },
        },
      },
    },
    {
      $project: {
        _id: 0,
        productId: "$_id.productId",
        productName: "$_id.productName",
        productCategory: "$_id.productCategory",
        views: 1,
        addToCarts: 1,
        whatsappClicks: 1,
        purchases: 1,
        revenue: 1,
        conversionRate: {
          $cond: [
            { $gt: ["$views", 0] },
            { $multiply: [{ $divide: ["$purchases", "$views"] }, 100] },
            0,
          ],
        },
      },
    },
    { $sort: { views: -1 } },
    { $limit: limit },
  ];
  
  const result = await db.collection(COLLECTION).aggregate(pipeline).toArray();
  return result;
}

/**
 * Get daily metrics for chart
 */
export async function getDailyMetrics(startDate, endDate) {
  const db = await getDb();
  
  const pipeline = [
    {
      $match: {
        timestamp: {
          $gte: new Date(startDate),
          $lte: new Date(endDate),
        },
      },
    },
    {
      $group: {
        _id: {
          $dateToString: {
            format: "%Y-%m-%d",
            date: "$timestamp",
          },
        },
        visitors: { $addToSet: "$visitorId" },
        pageViews: { $sum: 1 },
        purchases: {
          $sum: {
            $cond: [{ $eq: ["$eventType", "Purchase"] }, 1, 0],
          },
        },
        revenue: {
          $sum: {
            $cond: [
              { $eq: ["$eventType", "Purchase"] },
              { $ifNull: ["$value", 0] },
              0,
            ],
          },
        },
      },
    },
    {
      $project: {
        _id: 0,
        date: "$_id",
        uniqueVisitors: { $size: "$visitors" },
        pageViews: 1,
        purchases: 1,
        revenue: 1,
      },
    },
    { $sort: { date: 1 } },
  ];
  
  const result = await db.collection(COLLECTION).aggregate(pipeline).toArray();
  return result;
}

/**
 * Ensure analytics collection has proper indexes
 */
export async function ensureAnalyticsIndexes() {
  const db = await getDb();
  
  const collection = db.collection(COLLECTION);
  
  await collection.createIndex({ eventType: 1 });
  await collection.createIndex({ timestamp: -1 });
  await collection.createIndex({ visitorId: 1 });
  await collection.createIndex({ sessionId: 1 });
  await collection.createIndex({ productId: 1 });
  await collection.createIndex({ eventType: 1, timestamp: -1 });
  await collection.createIndex({ timestamp: -1, eventType: 1 });
  
  // Optional: TTL index for data retention (1 year)
  // await collection.createIndex({ timestamp: 1 }, { expireAfterSeconds: 365 * 24 * 60 * 60 });
}
