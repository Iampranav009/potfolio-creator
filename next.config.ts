import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

const config = (phase: string): NextConfig => ({
  agentRules: false,
  ...(phase === PHASE_DEVELOPMENT_SERVER && { assetPrefix: '/portfolio-link-dev' }),
});
export default config;
