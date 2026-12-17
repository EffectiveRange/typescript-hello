import logger from '../test.logger';

const testSuiteName = expect.getState().testPath?.split('/').pop();

beforeAll(async () => {
  logger.verbose(`=== Starting unit test suite: ${testSuiteName} ===`);
});

afterAll(async () => {
  logger.verbose(`=== Finished unit test suite: ${testSuiteName} ===`);
});

beforeEach(async () => {
  logger.verbose(`--- Running unit test case: ${expect.getState().currentTestName} ---`);
});
