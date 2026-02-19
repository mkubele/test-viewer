module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/tests/**/*.test.js'],
  maxWorkers: 1,
  clearMocks: true,
  coverageDirectory: 'coverage/backend',
  collectCoverageFrom: ['src/**/*.js', '!src/swagger.js'],
  forceExit: true,
};
