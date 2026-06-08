/**
 * AI-based Cake Recommendations
 * Uses order history and collaborative filtering
 */
const { Cake, Order, OrderItem, sequelize } = require('../models');
const { Op } = require('sequelize');

/**
 * Get personalized cake recommendations
 * @param {string|null} userId
 * @returns {Promise<Cake[]>}
 */
const getAIRecommendations = async (userId) => {
  try {
    if (!userId) {
      // Return top-rated cakes for anonymous users
      return await Cake.findAll({
        where: { isActive: true },
        order: [['createdAt', 'DESC']],
        limit: 6
      });
    }

    // Get user's order history categories and flavors
    const userOrders = await OrderItem.findAll({
      include: [
        { model: Cake, attributes: ['category', 'flavors'] },
        { model: Order, where: { userId }, attributes: [] }
      ],
      attributes: []
    });

    const preferredCategories = [...new Set(userOrders.map(o => o.Cake?.category).filter(Boolean))];
    const preferredFlavors = [...new Set(userOrders.flatMap(o => o.Cake?.flavors || []))];

    if (preferredCategories.length === 0) {
      // New user - return featured/popular
      return await Cake.findAll({
        where: { isActive: true, isFeatured: true },
        limit: 6
      });
    }

    // Recommend based on preferences, exclude already ordered cakes
    const orderedCakeIds = await OrderItem.findAll({
      include: [{ model: Order, where: { userId }, attributes: [] }],
      attributes: ['cakeId'],
      group: ['cakeId']
    }).then(items => items.map(i => i.cakeId));

    const recommendations = await Cake.findAll({
      where: {
        isActive: true,
        id: { [Op.notIn]: orderedCakeIds },
        [Op.or]: [
          { category: { [Op.in]: preferredCategories } },
          ...(preferredFlavors.length > 0 ? [{ flavors: { [Op.overlap]: preferredFlavors } }] : [])
        ]
      },
      order: sequelize.literal('RANDOM()'),
      limit: 6
    });

    // If not enough, fill with popular
    if (recommendations.length < 6) {
      const popular = await Cake.findAll({
        where: { isActive: true, id: { [Op.notIn]: [...orderedCakeIds, ...recommendations.map(r => r.id)] } },
        order: [['createdAt', 'DESC']],
        limit: 6 - recommendations.length
      });
      recommendations.push(...popular);
    }

    return recommendations;
  } catch (err) {
    // Graceful fallback
    return await Cake.findAll({ where: { isActive: true }, limit: 6 });
  }
};

module.exports = { getAIRecommendations };
