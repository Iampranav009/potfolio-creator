import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

const config = (phase: string): NextConfig => ({
  agentRules: false,
  ...(phase === PHASE_DEVELOPMENT_SERVER && {
    assetPrefix: '/portfolio-link-dev-v2',
    async headers() {
      return [{
        source: '/portfolio-link-dev-v2/_next/static/:asset*',
        headers: [{ key: 'Cache-Control', value: 'no-store' }],
      }];
    },
  }),
});
export default config;
