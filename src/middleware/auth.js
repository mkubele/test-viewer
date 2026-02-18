const basicAuth = require('express-basic-auth');

const auth = basicAuth({
  users: {
    [process.env.ADMIN_USER || 'admin']: process.env.ADMIN_PASS || 'changeme'
  },
  challenge: true,
  realm: 'Test Results Viewer'
});

module.exports = auth;
