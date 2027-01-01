const path = require('node:path');

// Gunakan variabel lingkungan untuk menyimpan nomor di luar repositori.
global.usePairingCode = process.env.AUTH_METHOD !== 'qr';
global.prefa = ['!', '.', '#', '$', ','];

global.botName = 'Zerofern WhatsApp Bot';
global.ownerName = 'Zerofern';
global.ownerNumber = process.env.OWNER_NUMBER || ''; // Ditampilkan oleh .owner bila diisi
global.botNumber = process.env.BOT_NUMBER || '';
global.groupLink = process.env.GROUP_LINK || '';
global.assetPaths = {
    thumbnail: path.join(__dirname, 'assets', 'img', 'logo.png')
};

module.exports = {
    usePairingCode: global.usePairingCode,
    prefa: global.prefa,
    botName: global.botName,
    ownerName: global.ownerName,
    ownerNumber: global.ownerNumber,
    botNumber: global.botNumber,
    groupLink: global.groupLink,
    assetPaths: global.assetPaths,
    website: 'https://zerofern.com'
};
