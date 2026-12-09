const path = require('node:path')

const deployRoot = process.env.DEPLOY_ROOT || 'C:\\WordSprint'
const appPort = Number(process.env.APP_PORT || 3100)

if (!Number.isInteger(appPort) || appPort < 1 || appPort > 65535) {
  throw new Error(`APP_PORT must be an integer from 1 to 65535; received "${process.env.APP_PORT}"`)
}

module.exports = {
  apps: [
    {
      name: 'wordsprint',
      cwd: path.join(deployRoot, 'current'),
      script: 'server/static-server.mjs',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      exp_backoff_restart_delay: 1000,
      max_restarts: 10,
      max_memory_restart: '256M',
      watch: false,
      env_production: {
        NODE_ENV: 'production',
        HOST: '127.0.0.1',
        APP_PORT: String(appPort),
        BASE_PATH: '/wordsprint',
        STATIC_ROOT: 'dist'
      },
      error_file: path.join(deployRoot, 'logs', 'wordsprint-error.log'),
      out_file: path.join(deployRoot, 'logs', 'wordsprint-out.log'),
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true
    }
  ]
}
