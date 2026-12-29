import { defineFunction } from '@aws-amplify/backend';

/**
 * Wardrobe lab background jobs (docs/wardrobe/CONTEXT.md): suggests details for
 * an Item photo with Claude on Amazon Bedrock, and pulls product pictures from a
 * pasted link. Invoked asynchronously; the result is written to
 * `jobs/{jobId}.json` in the private `wardrobeImages` bucket.
 *
 * Model and region can be overridden at deploy time with the Amplify env vars
 * `WARDROBE_BEDROCK_MODEL_ID` / `WARDROBE_BEDROCK_REGION`.
 */
export const wardrobeAssist = defineFunction({
  name: 'wardrobe-assist',
  entry: './handler.ts',
  timeoutSeconds: 90,
  memoryMB: 1024,
  environment: {
    BEDROCK_MODEL_ID:
      process.env.WARDROBE_BEDROCK_MODEL_ID?.trim() || 'eu.anthropic.claude-sonnet-4-6',
    BEDROCK_REGION: process.env.WARDROBE_BEDROCK_REGION?.trim() || 'eu-west-2',
  },
});
