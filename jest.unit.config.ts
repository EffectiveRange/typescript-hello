import type { Config } from '@jest/types';

const config: Config.InitialOptions = {
  preset: 'ts-jest/presets/default-esm',
  testEnvironment: 'node',
  extensionsToTreatAsEsm: ['.ts'],
  transform: {
    '^.+\\.ts$': [
      'ts-jest',
      {
        tsconfig: 'tsconfig.spec.json',
        useESM: true
      }
    ]
  },
  setupFilesAfterEnv: ['<rootDir>/test/unit/jest.setup.unit.ts'],
  setupFiles: ['<rootDir>/test/jest.env.setup.ts'],
  moduleNameMapper: {
    '^(\\.{1,2}/.*)\\.js$': '$1'
  },
  testMatch: ['<rootDir>/test/unit/**/*.spec.ts']
};

export default config;
