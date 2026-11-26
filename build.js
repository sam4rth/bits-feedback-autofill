// Rebuild the share page after editing fill-feedback.js:  node build.js
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/fill-feedback.js', 'utf8');
if (src.includes('</script')) throw new Error('script must not contain </script');
const tpl = fs.readFileSync(__dirname + '/share-page.template.html', 'utf8');
fs.writeFileSync(__dirname + '/index.html', tpl.replace('__SCRIPT__', () => src));
console.log('wrote index.html');
