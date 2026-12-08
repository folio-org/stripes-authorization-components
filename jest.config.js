const path = require('path');
const stripesJestConfig = require('@folio/jest-config-stripes');

const config = (stripesJestConfig.default || stripesJestConfig).config;

module.exports = {
  ...config,
  moduleNameMapper: {
    ...config.moduleNameMapper,
    '^helpers$': '<rootDir>/test/jest/helpers/index.js',
    '^fixtures$': '<rootDir>/test/jest/fixtures/index.js',
  },
  setupFiles: [
    ...config.setupFiles,
    path.join(__dirname, './test/jest/jest.setup.js'),
  ],
};
