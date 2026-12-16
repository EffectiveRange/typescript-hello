export const projects = ['<rootDir>/jest.int.config.ts', '<rootDir>/jest.unit.config.ts'];
export const coverageDirectory = '<rootDir>/coverage';
export const collectCoverageFrom = [
  'src/**/*.{js,jsx,ts,tsx}',
  '!src/**/*.d.ts',
  '!src/**/index.{js,ts}',
  '!src/generated/**'
];
export const coveragePathIgnorePatterns = ['<rootDir>/test/**'];
export const coverageReporters = [['text', { file: 'coverage.txt', path: './coverage' }], 'json', 'json-summary'];
