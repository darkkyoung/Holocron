import base from './playwright.config.mjs';

export default {
  ...base,
  projects: [{name:'core',testMatch:'mobile-news.spec.mjs'}],
  use: {...base.use, launchOptions: process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {}},
  webServer: {
    ...base.webServer,
    command: 'pnpm start --port 5173',
    env: {...base.webServer.env, HOLOCRON_ASSISTANT_ENABLED:'false'},
  },
};
