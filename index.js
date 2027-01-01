const config = require('./config');
const chalk = require('chalk');
const caseHandler = require('./case');
const { Boom } = require('@hapi/boom');
const pino = require('pino');
const readline = require('node:readline/promises');
const NodeCache = require('node-cache');
const qrcode = require('qrcode-terminal');

function printConnectionBanner() {
    const accent = chalk.hex('#00D69A').bold;
    console.log(accent(config.botName));
    console.log(chalk.hex('#96C4B6')(config.website));
    if (!config.ownerNumber) {
        console.warn('Atur OWNER_NUMBER untuk mengaktifkan perintah pengelola.');
    }
}

function createSimpleStore() {
    const cachedMessages = new Map();
    const maxMessages = 1000;
    const keyFor = (remoteJid, id) => `${remoteJid}:${id}`;
    const saveMessage = (msg) => {
        const remoteJid = msg?.key?.remoteJid;
        const id = msg?.key?.id;
        if (!remoteJid || !id) return;
        const key = keyFor(remoteJid, id);
        cachedMessages.delete(key);
        cachedMessages.set(key, msg);
        if (cachedMessages.size > maxMessages) {
            cachedMessages.delete(cachedMessages.keys().next().value);
        }
    };

    return {
        bind(ev) {
            if (!ev?.on) return;
            ev.on('messages.upsert', ({ messages: newMessages }) => {
                for (const msg of newMessages || []) {
                    if (!msg?.message) continue;
                    saveMessage(msg);
                }
            });
        },
        async loadMessage(remoteJid, id) {
            if (!remoteJid || !id) return undefined;
            return cachedMessages.get(keyFor(remoteJid, id));
        },
        saveMessage
    };
}

async function askPhoneNumber() {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    try {
        while (true) {
            const input = await rl.question('Nomor WhatsApp bot (awali dengan 62): ');
            const phoneNumber = input.replace(/\D/g, '');
            if (/^62\d{8,13}$/.test(phoneNumber)) return phoneNumber;
            console.log('Nomor tidak valid. Masukkan 10–15 digit, diawali 62.');
        }
    } finally {
        rl.close();
    }
}

let activeSocket = null;
let startPromise = null;
let reconnectTimeout = null;
let reconnectAttempt = 0;

function scheduleReconnect() {
    if (reconnectTimeout) return;
    const delay = Math.min(2000 * (2 ** reconnectAttempt), 30000);
    reconnectAttempt += 1;
    console.warn(`Mencoba menyambungkan ulang dalam ${Math.ceil(delay / 1000)} detik...`);
    reconnectTimeout = setTimeout(() => {
        reconnectTimeout = null;
        void startBot();
    }, delay);
}

async function connect() {
    if (activeSocket) {
        try { activeSocket.ev.removeAllListeners(); } catch {}
        try { activeSocket.ws?.close(); } catch {}
        try { activeSocket.end?.(); } catch {}
        activeSocket = null;
    }

    const {
        makeWASocket, useMultiFileAuthState, DisconnectReason,
        fetchLatestBaileysVersion, makeCacheableSignalKeyStore
    } = await import('@whiskeysockets/baileys');

    const { state, saveCreds } = await useMultiFileAuthState('./session');
    const phoneNumber = config.usePairingCode && !state.creds.registered
        ? await askPhoneNumber()
        : null;
    const { version } = await fetchLatestBaileysVersion();
    const store = createSimpleStore();
    const logger = pino({ level: process.env.LOG_LEVEL || 'silent' });
    const zerofern = makeWASocket({
        version,
        logger,
        auth: {
            creds: state.creds,
            keys: makeCacheableSignalKeyStore(state.keys, logger)
        },
        browser: ['Mac OS', 'Safari', '10.15.7'],
        patchMessageBeforeSending(message) {
            if (!(message.buttonsMessage || message.templateMessage ||
                message.listMessage || message.templateButtons)) return message;
            return {
                viewOnceMessage: {
                    message: {
                        messageContextInfo: { deviceListMetadataVersion: 2, deviceListMetadata: {} },
                        ...message
                    }
                }
            };
        },
        connectTimeoutMs: 60000,
        defaultQueryTimeoutMs: 60000,
        keepAliveIntervalMs: 10000,
        emitOwnEvents: true,
        fireInitQueries: true,
        generateHighQualityLinkPreview: false,
        syncFullHistory: false,
        markOnlineOnConnect: true,
        getMessage: async (key) => (await store.loadMessage(key.remoteJid, key.id))?.message,
        msgRetryCounterCache: new NodeCache({ stdTTL: 300, checkperiod: 60, useClones: false })
    });

    store.bind(zerofern.ev);
    activeSocket = zerofern;
    zerofern.ev.on('creds.update', saveCreds);

    let pairingRequested = false;
    zerofern.ev.on('connection.update', async ({ connection, lastDisconnect, qr }) => {
        if (zerofern !== activeSocket) return;
        if (connection === 'close') {
            const statusCode = new Boom(lastDisconnect?.error).output.statusCode;
            if (statusCode === DisconnectReason.loggedOut) {
                console.error('Sesi WhatsApp berakhir. Pindahkan folder session lalu tautkan ulang.');
            } else {
                scheduleReconnect();
            }
            return;
        }
        if (connection === 'open') {
            reconnectAttempt = 0;
            console.log(chalk.hex('#00D69A')(`${config.botName} terhubung.`));
        }
        if (!qr || state.creds.registered) return;
        if (!config.usePairingCode) {
            qrcode.generate(qr, { small: true });
        } else if (phoneNumber && !pairingRequested) {
            // Tunggu koneksi siap. Baileys membuat kode baru untuk setiap permintaan.
            pairingRequested = true;
            try {
                const code = await zerofern.requestPairingCode(phoneNumber);
                console.log(`Kode penautan ${config.botName}: ${code}`);
            } catch (error) {
                pairingRequested = false;
                console.error('Gagal meminta kode penautan:', error.message);
            }
        }
    });

    zerofern.ev.on('messages.upsert', async ({ messages = [] } = {}) => {
        for (const msg of messages) {
            if (!msg?.message || !msg?.key?.remoteJid || msg.key.fromMe) continue;
            if (msg.key.remoteJid === 'status@broadcast') continue;
            if (msg.key.id?.startsWith('BAE5') && msg.key.id.length === 16) continue;
            try {
                await caseHandler(zerofern, msg, messages, store);
            } catch (error) {
                console.error('Gagal memproses pesan WhatsApp:', error);
            }
        }
    });
}

function startBot() {
    if (startPromise) return startPromise;
    startPromise = connect().catch((error) => {
        console.error('Bot gagal dijalankan:', error);
        scheduleReconnect();
    }).finally(() => {
        startPromise = null;
    });
    return startPromise;
}

printConnectionBanner();
void startBot();
