const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const pageSource = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

function sourceBetween(startMarker, endMarker) {
  const start = pageSource.indexOf(startMarker);
  assert.notEqual(start, -1, `source contains ${startMarker}`);
  const end = pageSource.indexOf(endMarker, start + startMarker.length);
  assert.notEqual(end, -1, `source contains ${endMarker} after ${startMarker}`);
  return pageSource.slice(start, end);
}

let security = {};
try {
  security = require('../security-utils.js');
} catch {
  // Keep RED runs focused on missing behavior instead of failing at module load.
}

test('escapeHtml renders markup characters as inert text', () => {
  assert.equal(typeof security.escapeHtml, 'function', 'escapeHtml export exists');
  assert.equal(
    security.escapeHtml(`<img src=x onerror="run()"> ' &`),
    '&lt;img src=x onerror=&quot;run()&quot;&gt; &#39; &amp;'
  );
  assert.equal(security.escapeHtml(null), '');
  assert.equal(security.escapeHtml('Aotearoa 日本語 🙂'), 'Aotearoa 日本語 🙂');
});

test('safeImageUrl allows same-site paths, HTTPS and raster data images only', () => {
  assert.equal(typeof security.safeImageUrl, 'function', 'safeImageUrl export exists');
  assert.equal(security.safeImageUrl('/avatars/student.png'), '/avatars/student.png');
  assert.equal(security.safeImageUrl('./assets/avatar.webp'), './assets/avatar.webp');
  assert.equal(security.safeImageUrl('https://cdn.example.test/avatar.jpg'), 'https://cdn.example.test/avatar.jpg');
  for (const type of ['png', 'jpeg', 'gif', 'webp']) {
    assert.equal(security.safeImageUrl(`data:image/${type};base64,AAAA`), `data:image/${type};base64,AAAA`);
  }

  for (const value of [
    'javascript:alert(1)',
    'data:image/svg+xml;base64,PHN2Zz4=',
    '//tracker.example.test/pixel.png',
    'http://cdn.example.test/avatar.png',
    'https://',
    'https://example.test/\n" onerror="alert(1)',
    'data:image/png;base64,not base64!'
  ]) {
    assert.equal(security.safeImageUrl(value), '', `rejects ${JSON.stringify(value)}`);
  }
});

test('jsStringArgument stays a valid inert JS string inside a quoted HTML attribute', () => {
  assert.equal(typeof security.jsStringArgument, 'function', 'jsStringArgument export exists');
  const value = `x');alert(1)// <img src=x onerror="run()"> & 日本語`;
  const encoded = security.jsStringArgument(value);
  assert.equal(typeof encoded, 'string');
  assert.equal(encoded.includes('<'), false);
  assert.equal(encoded.includes('"'), false);

  const decodedAttribute = encoded
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
  assert.equal(JSON.parse(decodedAttribute), value);
});

test('profile and directory rendering validates avatars and keeps account IDs out of inline code', () => {
  assert.ok(/<script src="\.\/security-utils\.js"><\/script>/.test(pageSource), 'shared utility loads before app code');
  const directory = sourceBetween('function populateDirectory()', 'function openStudentProfileModal(');
  assert.ok(/safeImageUrl\(acc\.avatar\)/.test(directory), 'directory validates avatar URLs');
  assert.ok(/data-student-id=/.test(directory), 'directory stores account IDs as data');
  assert.ok(!/onclick="openStudentProfileModal\('\$\{acc\.id\}'\)"/.test(directory), 'account ID is absent from inline JavaScript');
  assert.ok(/openStudentProfileModal\(row\.dataset\.studentId\)/.test(pageSource), 'directory action uses delegated row data');

  const profile = sourceBetween('function openStudentProfileModal(', 'function closeStudentProfileModal(');
  assert.ok(/safeImageUrl\(student\.avatar\)/.test(profile), 'profile validates avatar URLs');
  assert.ok(/escapeHtml\(student\.id\)/.test(profile), 'profile escapes account IDs');
  assert.ok(!/src="\$\{student\.avatar\}"/.test(profile), 'profile never interpolates raw avatar URLs');

  const collection = sourceBetween('function renderUserCollection()', 'function renderMarketplace(');
  assert.ok(/escapeHtml\(item\.item\)/.test(collection), 'inventory item names are escaped');
  assert.ok(/escapeHtml\(item\.date/.test(collection), 'inventory dates are escaped');

  const marketplace = sourceBetween('function renderMarketplace()', 'async function listCollectionItem(');
  assert.ok(/buyMarketListing\(\$\{jsStringArgument\(x\.id\)\}\)/.test(marketplace), 'market listing IDs are encoded for handlers');
  assert.ok(/cancelMarketListing\(\$\{jsStringArgument\(x\.id\)\}\)/.test(marketplace), 'seller listing IDs are encoded for handlers');

  const transferSelect = sourceBetween('function populateTransferDropdown()', 'async function handleTransfer(');
  assert.ok(/escapeHtml\(acc\.id\)/.test(transferSelect), 'transfer recipient IDs are escaped');
  assert.ok(/escapeHtml\(getDisplayName\(acc\)\)/.test(transferSelect), 'transfer recipient names are escaped');

  const developerAccounts = sourceBetween('function renderDeveloperAccounts()', 'async function toggleAccountSuspend(');
  assert.ok(/toggleAccountBan\(\$\{jsStringArgument\(a\.id\)\}\)/.test(developerAccounts), 'staff account IDs are encoded for handlers');
});

test('shop and published lesson/quiz text and image fields use context-safe rendering', () => {
  const shop = sourceBetween('function renderShopItems()', 'function addToCart(');
  assert.ok(/safeImageUrl\(item\.imageUrl\)/.test(shop), 'shop validates item image URLs');
  assert.ok(/escapeHtml\(item\.name\)/.test(shop), 'shop escapes item names');
  assert.ok(!/<img src="\$\{item\.imageUrl\}"/.test(shop), 'shop does not interpolate raw image URLs');

  assert.ok(/escapeHtml\(lesson\.title\)/.test(pageSource), 'lesson titles are escaped');
  assert.ok(/escapeHtml\(lesson\.content\)/.test(pageSource), 'lesson content is escaped');
  assert.ok(/escapeHtml\(q\.question\)/.test(pageSource), 'quiz questions are escaped');
  assert.ok(/escapeHtml\(opt\)/.test(pageSource), 'quiz options are escaped');
});

test('purchase, history and account selector rendering escape stored values', () => {
  const cart = sourceBetween('function renderCart()', 'function reviewCheckout(');
  assert.ok(/escapeHtml\(item\.name\)/.test(cart), 'cart item names are escaped');
  assert.ok(/jsStringArgument\(item\.id\)/.test(cart), 'cart actions encode item IDs as JS strings');

  const receipt = sourceBetween('function reviewCheckout()', 'async function confirmCheckout(');
  assert.ok(/escapeHtml\(getDisplayName\(currentUser\)\)/.test(receipt), 'receipt buyer name is escaped');
  assert.ok(/escapeHtml\(item\.name\)/.test(receipt), 'receipt item names are escaped');

  const history = sourceBetween('function renderPurchaseHistory()', 'function populateAdminDropdown(');
  assert.ok(/escapeHtml\(order\.date\)/.test(history), 'purchase history date is escaped');
  const adminSelect = sourceBetween('function populateAdminDropdown()', 'async function handleAdminDeposit(');
  assert.ok(/escapeHtml\(acc\.id\)/.test(adminSelect), 'account IDs are escaped in options');
  assert.ok(/escapeHtml\(getDisplayName\(acc\)\)/.test(adminSelect), 'account names are escaped in options');

  assert.ok(/editPatchNote\(\$\{jsStringArgument\(note\.id\)\}\)/.test(pageSource), 'patch-note ID is encoded for the handler context');
  const announcements = sourceBetween('const announcements=FT_ANNOUNCEMENTS.filter', 'const chapters=FT_TUTORIALS');
  assert.ok(/ftTogglePin\(\$\{jsStringArgument\(a\.id\)\}\)/.test(announcements), 'announcement IDs are encoded for handlers');
  const notifications = sourceBetween('function ftRenderNotifications()', 'async function ftNotificationRequest(');
  assert.ok(/ftMarkNotificationRead\(\$\{jsStringArgument\(n\.id\)\}\)/.test(notifications), 'notification IDs are encoded for handlers');
  assert.ok(/ftArchiveNotification\(\$\{jsStringArgument\(n\.id\)\}\)/.test(notifications), 'archive IDs are encoded for handlers');
});

test('each inline script in the single-page app parses as JavaScript', () => {
  const vm = require('node:vm');
  const scriptTags = pageSource.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi);
  let inlineCount = 0;
  for (const [, attributes, source] of scriptTags) {
    if (/\bsrc\s*=/.test(attributes) || !source.trim()) continue;
    inlineCount += 1;
    assert.doesNotThrow(() => new vm.Script(source), `inline script ${inlineCount} parses`);
  }
  assert.ok(inlineCount > 0, 'page contains inline scripts to verify');
});

test('malicious account and shop values render as inert text and never become executable HTML', () => {
  const vm = require('node:vm');
  const malicious = `"><img src=x onerror="alert(1)">`;

  const shopHost = { innerHTML: '' };
  const shopContext = vm.createContext({
    ...security,
    document: { getElementById: () => shopHost },
    SHOP_CATEGORIES: [{
      id: 'ordinary',
      title: malicious,
      description: malicious,
      items: [{ id: malicious, name: malicious, icon: malicious, imageUrl: 'javascript:alert(1)', price: 10 }]
    }],
    shopEditMode: false,
    currentUser: null
  });
  new vm.Script(sourceBetween('function renderShopItems()', 'function addToCart(')).runInContext(shopContext);
  shopContext.renderShopItems();
  assert.match(shopHost.innerHTML, /&lt;img/);
  assert.doesNotMatch(shopHost.innerHTML, /<img src=x onerror=/i);
  assert.doesNotMatch(shopHost.innerHTML, /src="javascript:/i);
  assert.match(shopHost.innerHTML, /addToCart\(&quot;/);

  const account = {
    id: malicious,
    nickname: malicious,
    group: malicious,
    gender: malicious,
    balance: 50,
    avatar: 'javascript:alert(1)',
    privacy: {},
    inventory: [{ item: malicious, paid: 10, date: malicious }]
  };
  const directoryHost = {
    innerHTML: '',
    dataset: {},
    addEventListener() {},
    contains() { return true; }
  };
  const directoryContext = vm.createContext({
    ...security,
    document: { getElementById: () => directoryHost },
    ACCOUNTS_DATA: [account],
    currentUser: null,
    getDisplayName: value => value.nickname
  });
  new vm.Script(sourceBetween('function populateDirectory()', 'function openStudentProfileModal(')).runInContext(directoryContext);
  directoryContext.populateDirectory();
  assert.match(directoryHost.innerHTML, /data-student-id="&quot;&gt;&lt;img/);
  assert.doesNotMatch(directoryHost.innerHTML, /onclick="openStudentProfileModal/);
  assert.doesNotMatch(directoryHost.innerHTML, /<img src="javascript:/i);

  const elements = {
    modalStudentName: { innerText: '' },
    modalStudentBody: { innerHTML: '' },
    studentProfileModal: { classList: { remove() {} } }
  };
  const profileContext = vm.createContext({
    ...security,
    document: { getElementById: id => elements[id] },
    ACCOUNTS_DATA: [account],
    currentUser: null,
    getDisplayName: value => value.nickname
  });
  new vm.Script(sourceBetween('function openStudentProfileModal(', 'function closeStudentProfileModal(')).runInContext(profileContext);
  profileContext.openStudentProfileModal(malicious);
  assert.match(elements.modalStudentBody.innerHTML, /&lt;img/);
  assert.doesNotMatch(elements.modalStudentBody.innerHTML, /<img src="javascript:/i);
});

test('Arcade exposes only Code Snake and Code Runner with separate leaderboards', () => {
  const arcadeMarkup = sourceBetween('<div class="tab-content hidden" id="creaTechArcadeTab">', '<div class="tab-content hidden" id="feedbackTab">');
  assert.equal((arcadeMarkup.match(/data-ft-new-game=/g) || []).length, 2);
  assert.match(arcadeMarkup, /data-ft-new-game="snakeRobot"[^>]*>Code Snake/);
  assert.match(arcadeMarkup, /data-ft-new-game="codeDino"[^>]*>Code Runner/);
  assert.match(arcadeMarkup, /id="ftArcadeSnakeBoard"/);
  assert.match(arcadeMarkup, /id="ftArcadeDinoBoard"/);
  assert.doesNotMatch(arcadeMarkup, /data-ft-game=/);
  assert.doesNotMatch(arcadeMarkup, /ftArcadeGameBoardSelect/);

  const legacyScript = pageSource.match(/<script id="ftCreaTechArcadeScript"[^>]*>/)?.[0] || '';
  assert.match(legacyScript, /type="application\/legacy-javascript"/);
  assert.match(pageSource, /function randomCode\(\)/);
  assert.match(pageSource, /function spawnDinoObstacle\(\)/);
  assert.match(pageSource, /Math\.random\(\)/);
  assert.match(pageSource, /submitScore\('snakeRobot'/);
  assert.match(pageSource, /submitScore\('codeDino'/);
});
