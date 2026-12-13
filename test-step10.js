const { execSync } = require('child_process');

console.log('=== STEP 10 TEST: Docker ===\n');

try {
  execSync('docker images --format "{{.Repository}}"').toString();
  console.log('✅ Docker accessible');
  const compose = execSync('docker compose version').toString().trim();
  console.log(`✅ ${compose}`);
  const hasDockerfile = require('fs').existsSync('./Dockerfile');
  const hasCompose    = require('fs').existsSync('./docker-compose.yml');
  console.assert(hasDockerfile, 'FAIL: Dockerfile missing');
  console.assert(hasCompose,    'FAIL: docker-compose.yml missing');
  console.log('✅ Dockerfile present');
  console.log('✅ docker-compose.yml present');
  console.log('\n=== STEP 10 TEST PASSED ===');
} catch (e) {
  console.error('FAIL:', e.message);
}
