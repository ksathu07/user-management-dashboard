const bcrypt = require('bcrypt');

(async () => {
  const password = 'Admin@123';        // this will be your login password
  const hash = await bcrypt.hash(password, 10);
  console.log('HASH FOR Admin@123:', hash);
})();