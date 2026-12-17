export const projects = ['<rootDir>/jest.int.config.ts', '<rootDir>/jest.unit.config.ts'];
export const coverageDirectory = '<rootDir>/coverage';
export const collectCoverageFrom = ['src/**/*.ts', '!src/**/*.d.ts', '!src/**/index.ts'];
export const coveragePathIgnorePatterns = ['<rootDir>/test/**'];
export const coverageReporters = [['text', { file: 'coverage.txt', path: './coverage' }], 'json', 'json-summary'];
export const coverageThreshold = { global: { lines: 95, functions: 95, statements: 95, branches: 90 } };
