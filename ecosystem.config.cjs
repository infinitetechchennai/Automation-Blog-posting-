module.exports = {
  apps: [
    {
      name: 'autoposter',
      script: 'server/index.js',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        PORT: 5005
      }
    }
  ]
};
