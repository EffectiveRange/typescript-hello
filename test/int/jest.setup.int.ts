import logger from '../test.logger';

const testSuiteName = expect.getState().testPath?.split('/').pop();

beforeAll(async () => {
  logger.verbose(`=== Starting integration test suite: ${testSuiteName} ===`);
});

afterAll(async () => {
  logger.verbose(`=== Finished integration test suite: ${testSuiteName} ===`);
});

beforeEach(async () => {
  logger.verbose(`--- Running integration test case: ${expect.getState().currentTestName} ---`);
});
