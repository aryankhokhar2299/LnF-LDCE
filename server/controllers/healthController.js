import mongoose from 'mongoose';

/**
 * Health check controller
 * GET /api/health
 */
export const getHealth = (req, res) => {
  const dbStateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  const readyState = mongoose.connection.readyState;
  const dbStatus = dbStateMap[readyState] || 'unknown';

  res.status(200).json({
    success: true,
    status: 'ok',
    message: 'LnF LDCE Backend API is operational',
    service: 'LnF LDCE Backend API',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    database: {
      status: dbStatus,
      readyState,
      host: mongoose.connection.host || null,
      name: mongoose.connection.name || null,
      registeredModels: Object.keys(mongoose.models),
    },
    uptime: `${process.uptime().toFixed(2)} seconds`,
    timestamp: new Date().toISOString()
  });
};

export default {
  getHealth
};
