'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const config = require('../config');
// Avoid applying a locally saved group-only restriction to simulated private chats.
const readFile = fs.readFileSync;
const ownerMode = path.join(__dirname, '../database/ownerMode.json');
const readMock = test.mock.method(fs, 'readFileSync', (file, ...args) =>
    file === ownerMode ? '{}' : readFile(file, ...args)
);
const handleMessage = require('../case');
readMock.mock.restore();

async function getReply(t, command, ownerNumber = '') {
    const savedNumber = global.ownerNumber;
    t.after(() => { global.ownerNumber = savedNumber; });
    global.ownerNumber = ownerNumber;
    const calls = [];
    const socket = {
        user: { id: '99999@s.whatsapp.net' },
        sendMessage: async (jid, content, options) => calls.push({ jid, content, options })
    };
    const message = {
        key: { remoteJid: '12345@s.whatsapp.net', id: 'test', fromMe: false },
        pushName: 'Test',
        message: { conversation: command }
    };
    await handleMessage(socket, message, [message], null);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].jid, message.key.remoteJid);
    return calls[0];
}

test('package metadata points to the Zerofern organization and direct Baileys dependency', () => {
    const pkg = require('../package.json');
    const lock = require('../package-lock.json');
    assert.equal(pkg.name, '@zerofernhq/whatsapp-bot');
    assert.equal(pkg.repository.url, 'git+https://github.com/zerofernhq/whatsapp-bot.git');
    assert.equal(lock.name, pkg.name);
    assert.deepEqual(lock.packages[''].dependencies, pkg.dependencies);
    const baileys = lock.packages['node_modules/@whiskeysockets/baileys'];
    assert.equal(baileys.version, pkg.dependencies['@whiskeysockets/baileys']);
    assert.match(baileys.resolved, /^https:\/\/registry\.npmjs\.org\/@whiskeysockets\/baileys\//);
});

for (const command of ['.ping', '.owner']) {
    test(command + ' includes a local thumbnail and the Zerofern website', async (t) => {
        const { content, options } = await getReply(t, command);
        const preview = content.contextInfo.externalAdReply;
        assert.equal(preview.title, config.botName);
        assert.equal(preview.body, 'zerofern.com');
        assert.equal(preview.sourceUrl, 'https://zerofern.com');
        assert.equal(preview.mediaUrl, preview.sourceUrl);
        assert.deepEqual(preview.thumbnail, fs.readFileSync(path.join(__dirname, '../assets/img/logo.png')));
        assert.equal(options.quoted.message.extendedTextMessage.text, config.botName);
        if (command === '.owner') {
            assert.equal(content.text, 'Nama: ' + config.ownerName + '\nhttps://zerofern.com');
        } else {
            assert.ok(content.text.includes(config.botName));
        }
    });
}

test('.owner uses the configured contact when present', async (t) => {
    const { content } = await getReply(t, '.owner', '12345');
    assert.match(content.text, /https:\/\/wa\.me\/12345$/);
});
