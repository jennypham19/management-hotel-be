// src/routes/index.js
const express = require('express');
const authRoute = require('./auth.route'); // Đảm bảo file auth.route.js không có lỗi path
const roomRoute = require('./room.route');
const floorRoute = require('./floor.route');
const taskRoute = require('./task.route');
const userRoute = require('./user.route');
const config = require('../config');
const router = express.Router();
const roomActionsRoute = require('./roomActions.route');
const reportRoute = require('./report.route');


// Xóa route /hello-from-router-index nếu bạn muốn
// router.get('/hello-from-router-index', (req, res) => { ... });

const defaultRoutes = [
  {
    path: '/auth',
    route: authRoute,
  },
  {
    path: '/rooms',
    route: roomRoute,
  },
  {
    path: '/floors',
    route: floorRoute,
  },
  {
    path: '/tasks',
    route: taskRoute,
  },
  {
    path: '/users',
    route: userRoute,
  },
  {
    path: '/room-actions',
    route: roomActionsRoute,
  },
  {
    path: '/reports',
    route: reportRoute,
  },
];

defaultRoutes.forEach((routeEntry) => {
  if (routeEntry.route) {
    router.use(routeEntry.path, routeEntry.route);
  } else {
    console.warn(`[WARN routes/index.js] Route for path "${routeEntry.path}" is undefined.`);
  }
});

// if (config.env === 'development') { /* ... devRoutes ... */ }

module.exports = router;