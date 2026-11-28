import { handler as expressHandler } from '../../server/netlifyHandler.js';

export const handler = async (event, context) => {
  context.callbackWaitsForEmptyEventLoop = false;
  return expressHandler(event, context);
};
